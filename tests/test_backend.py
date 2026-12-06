"""Integration, authorization and concurrency tests for the local FIX-ON HTTP demo."""
import concurrent.futures
import json
import tempfile
import threading
import unittest
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from backend.server import make_server
from backend.service import Marketplace, ZONE, HOUR, ApiError, fee_for

def stamp(year,month,day,hour):
    return int(datetime(year,month,day,hour,tzinfo=ZONE).timestamp()*1000)

class BackendTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.db=Path(self.tmp.name)/"demo.sqlite3"
        self.now=stamp(2030,1,7,7)
        self.market=Marketplace(self.db,demo=True,clock=lambda:self.now)
        self.server=make_server(self.market,0)
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True)
        self.thread.start()
        self.url=f"http://127.0.0.1:{self.server.server_port}"
        self.customer=self.login("customer-demo")
        self.other=self.login("customer-other")
        self.provider=self.login("p1")
        self.plumber=self.login("p2")
        self.admin=self.login("admin-demo")

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.tmp.cleanup()

    def request(self,path,body=None,token=None):
        headers={}
        if token:
            headers["Authorization"]="Bearer "+token
        data=None
        if body is not None:
            headers["Content-Type"]="application/json"
            data=json.dumps(body).encode()
        req=Request(self.url+path,data=data,headers=headers)
        try:
            with urlopen(req,timeout=10) as res:
                return res.status,json.load(res)
        except HTTPError as err:
            return err.code,json.load(err)

    def login(self,account):
        code,data=self.request("/api/demo/login",{"account_id":account})
        self.assertEqual(code,201,data)
        return data["token"]

    def payload(self,key="request-0001",start=None,provider="p1"):
        return {"category":"electrician","area":"Batticaloa Town","provider_id":provider,
                "start_ms":start if start is not None else stamp(2030,1,7,9),
                "address":"Fictional test address","problem":"Demo light repair only","request_key":key}

    def book(self,payload=None,token=None):
        return self.request("/api/bookings",payload or self.payload(),token or self.customer)

    def change(self,bid,status,token=None,**extra):
        return self.request(f"/api/bookings/{bid}/status",{"status":status,**extra},token or self.provider)

    def test_catalog_and_availability(self):
        code,data=self.request("/api/catalog")
        self.assertEqual(code,200)
        self.assertEqual(len(data["services"]),27)
        self.assertEqual(len(data["areas"]),8)
        self.assertTrue(all(c.get("en") and c.get("ta") and c.get("si") for c in data["services"]))
        code,data=self.request("/api/providers?category=electrician")
        self.assertEqual({p["id"] for p in data},{"p1","demo-alt-electrician"})
        code,area_data=self.request("/api/providers?category=electrician&area=Batticaloa%20Town")
        self.assertEqual(code,200)
        self.assertEqual([p["id"] for p in area_data],["p1"])
        code,data=self.request("/api/providers/p1/availability?date=2030-01-07")
        self.assertEqual(code,200)
        self.assertEqual(len(data),4)
        self.assertEqual(self.request("/api/providers?category=unknown")[0],400)

    def test_login_and_authorization(self):
        self.assertEqual(self.request("/api/bookings")[0],401)
        self.assertEqual(self.request("/api/bookings",self.payload(),self.provider)[0],403)
        self.assertEqual(self.request("/api/admin/overview",token=self.customer)[0],403)
        code,b=self.book()
        self.assertEqual(code,201,b)
        self.assertEqual(self.request("/api/bookings",token=self.other),(200,[]))
        self.assertEqual(self.change(b["id"],"cancelled",self.other)[0],403)
        self.assertEqual(self.change(b["id"],"on_the_way",self.plumber)[0],403)
        self.assertEqual(self.request("/api/logout",{},self.customer)[0],200)
        self.assertEqual(self.request("/api/me",token=self.customer)[0],401)

    def test_booking_lifecycle_and_dispute(self):
        code,b=self.book()
        self.assertEqual(code,201,b)
        self.assertEqual(b["status"],"accepted")
        bid=b["id"]
        self.assertEqual(self.change(bid,"completed",amount=2500)[0],409)
        self.assertEqual(self.change(bid,"on_the_way")[0],200)
        self.assertEqual(self.change(bid,"in_progress")[0],200)
        code,done=self.change(bid,"completed",amount=2500)
        self.assertEqual(code,200,done)
        self.assertEqual(done["fee"],250)
        self.assertEqual(self.request(f"/api/bookings/{bid}/rating",{"stars":5},self.customer)[0],200)
        self.assertEqual(self.request(f"/api/bookings/{bid}/rating",{"stars":4},self.customer)[0],409)
        code,d=self.request(f"/api/bookings/{bid}/dispute",{"reason":"Demo work needs review"},self.customer)
        self.assertEqual(code,201,d)
        self.assertEqual(self.request(f"/api/disputes/{d['id']}/resolve",{"decision":"Demo resolution"},self.customer)[0],403)
        self.assertEqual(self.request(f"/api/disputes/{d['id']}/resolve",{"decision":"Demo resolution"},self.admin)[0],200)
        self.assertEqual(self.change(bid,None)[0],409)
        self.assertEqual(fee_for(100,"electrician"),100)
        self.assertEqual(fee_for(100000,"contractors"),5000)
        self.assertEqual(fee_for(2000,"contractors"),160)

    def test_idempotency_and_overlap(self):
        code,b=self.book()
        self.assertEqual(code,201,b)
        code,again=self.book()
        self.assertEqual(again["id"],b["id"])
        different=self.payload()
        different["problem"]="Different work request"
        self.assertEqual(self.book(different)[0],409)
        self.assertEqual(self.book(self.payload("request-0002",stamp(2030,1,7,10)),self.other)[0],409)
        self.assertEqual(self.book(self.payload("request-0003",stamp(2030,1,7,11)),self.other)[0],201)
        self.assertEqual(self.change(b["id"],"cancelled",self.customer)[0],200)
        self.assertEqual(self.book(self.payload("request-0004"),self.other)[0],201)

    def test_concurrent_booking_conflict(self):
        barrier=threading.Barrier(2)
        def submit(args):
            key,token=args
            barrier.wait(timeout=5)
            return self.book(self.payload(key),token)[0]
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            statuses=list(pool.map(submit,[("request-0001",self.customer),("request-0002",self.other)]))
        self.assertEqual(sorted(statuses),[201,409])

    def test_open_request_and_validation(self):
        code,b=self.book(self.payload(provider=None))
        self.assertEqual(code,201,b)
        self.assertEqual(b["status"],"pending")
        code,rows=self.request("/api/bookings",token=self.provider)
        self.assertEqual(code,200)
        self.assertNotIn("address",rows[0])
        self.assertNotIn("customer_id",rows[0])
        self.assertEqual(self.change(b["id"],"accepted",self.plumber)[0],403)
        self.assertEqual(self.change(b["id"],"accepted")[0],200)
        self.assertEqual(self.book(self.payload("request-0005",self.now-HOUR))[0],400)
        self.assertEqual(self.book(self.payload("request-0006",provider="p2"))[0],400)
        self.assertEqual(self.book(self.payload("request-0007",stamp(2030,1,8,23)))[0],409)

    def test_chat_and_application(self):
        path="/api/chat/customer-demo/p1"
        self.assertEqual(self.request(path,{"message":"Unsolicited"},self.provider)[0],403)
        code,msgs=self.request(path,{"message":"Demo question 0771234567"},self.customer)
        self.assertEqual(code,201,msgs)
        self.assertNotIn("0771234567",msgs[0]["body"])
        self.assertEqual(self.request(path,{"message":"Demo answer"},self.provider)[0],201)
        self.assertEqual(self.request(path,token=self.other)[0],403)
        code,app=self.request("/api/applications",{"category":"cleaner","area":"Kallady"},self.customer)
        self.assertEqual(code,201,app)
        self.assertEqual(self.request(f"/api/applications/{app['id']}/review",{"decision":"approved"},self.customer)[0],403)
        self.assertEqual(self.request(f"/api/applications/{app['id']}/review",{"decision":"approved"},self.admin)[0],200)
        code,data=self.request("/api/admin/overview",token=self.admin)
        self.assertEqual(code,200)
        self.assertEqual(data["applications"][0]["status"],"approved")
        self.assertTrue(data["audit"])

    def test_persistence_and_disabled_demo(self):
        code,b=self.book()
        self.assertEqual(code,201,b)
        reopened=Marketplace(self.db,demo=True,clock=lambda:self.now)
        actor=reopened.authenticate(self.customer)
        self.assertEqual(reopened.list_bookings(actor)[0]["id"],b["id"])
        locked=Marketplace(Path(self.tmp.name)/"locked.sqlite3",demo=False)
        with self.assertRaises(ApiError) as err:
            locked.demo_login("admin-demo")
        self.assertEqual(err.exception.status,403)

    def test_http_security(self):
        self.assertEqual(self.request("/backend/schema.sql")[0],404)
        self.assertEqual(self.request("/assets/photos/../../backend/schema.sql")[0],404)
        with self.assertRaises(HTTPError) as err:
            urlopen(Request(self.url+"/api/catalog",headers={"Origin":"https://untrusted.example"}),timeout=10)
        self.assertEqual(err.exception.code,403)
        with self.assertRaises(HTTPError) as err:
            urlopen(Request(self.url+"/api/demo/login",data=b"{}",headers={"Content-Type":"text/plain"}),timeout=10)
        self.assertEqual(err.exception.code,415)

if __name__=="__main__":
    unittest.main()
