"""Portal contract, role isolation, business invariants and regression tests."""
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
from backend.service import Marketplace, ZONE, HOUR, fee_for

def stamp(day,hour):
    return int(datetime(2030,1,day,hour,tzinfo=ZONE).timestamp()*1000)

class PortalTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.clock=stamp(7,7)
        self.market=Marketplace(Path(self.tmp.name)/"portal.sqlite3",demo=True,clock=lambda:self.clock)
        self.server=make_server(self.market,0)
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True)
        self.thread.start()
        self.url=f"http://127.0.0.1:{self.server.server_port}"
        self.c=self.login("customer","customer-demo")
        self.c2=self.login("customer","customer-other")
        self.w=self.login("provider","p1")
        self.a=self.login("admin","admin-demo")

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.tmp.cleanup()

    def req(self,path,data=None,token=None):
        headers={"Accept":"application/json"}
        if token:
            headers["Authorization"]="Bearer "+token
        raw=None
        if data is not None:
            headers["Content-Type"]="application/json"
            raw=json.dumps(data).encode()
        try:
            with urlopen(Request(self.url+path,data=raw,headers=headers),timeout=10) as res:
                return res.status,json.load(res)
        except HTTPError as err:
            return err.code,json.load(err)

    def login(self,role,account):
        code,value=self.req(f"/api/portal/{role}/login",{"account_id":account})
        self.assertEqual(code,201,value)
        self.assertEqual(value["account"]["role"],role)
        return value["token"]

    def ok(self,path,data=None,token=None,status=200):
        code,value=self.req(path,data,token)
        self.assertEqual(code,status,(path,value))
        return value

    def payload(self,key="portal-key-001",provider="p1",start=None,**extra):
        return dict(category="electrician",area="Batticaloa Town",provider_id=provider,start_ms=start or stamp(7,9),address="Fictional address",problem="Demo ceiling fan installation",request_key=key,**extra)

    def book(self,**extra):
        return self.ok("/api/bookings",self.payload(**extra),self.c,201)

    def transition(self,bid,status,token=None,**extra):
        return self.req(f"/api/bookings/{bid}/status",dict(status=status,**extra),token or self.w)

    def complete(self,bid,amount=3000):
        for s in ("on_the_way","in_progress"):
            self.assertEqual(self.transition(bid,s)[0],200)
        code,b=self.transition(bid,"completed",amount=amount)
        self.assertEqual(code,200,b)
        return b

    def test_portal_scoped_login_and_static_routes(self):
        for role in ("customer","provider","admin"):
            accounts=self.ok(f"/api/portal/{role}/accounts")
            self.assertTrue(accounts)
            self.assertTrue(all(a["role"]==role for a in accounts))
        self.assertEqual(self.req("/api/portal/admin/login",{"account_id":"customer-demo"})[0],403)
        self.assertEqual(self.req("/api/portal/provider/login",{"account_id":"admin-demo"})[0],403)
        self.assertEqual(self.req("/api/admin/overview",token=self.c)[0],403)
        self.assertEqual(self.req("/api/worker/profile",token=self.a)[0],403)
        self.assertEqual(self.req("/api/customer/applications",token=self.w)[0],403)
        self.assertEqual(self.req("/api/worker/profile")[0],401)
        for page,script in [("/","portal-core.js"),("/customer.html","portal-customer.js"),("/worker.html","portal-worker.js"),("/admin.html","portal-admin.js")]:
            with urlopen(self.url+page,timeout=5) as res:
                self.assertEqual(res.status,200)
                self.assertIn("script-src 'self'",res.headers["Content-Security-Policy"])
                self.assertIn(script,res.read().decode())
        self.assertEqual(self.req("/backend/schema.sql")[0],404)
        self.assertEqual(self.req("/assets/photos/../../backend/schema.sql")[0],404)

    def test_provider_comparison_and_booking_snapshot(self):
        providers=self.ok("/api/providers?category=electrician")
        self.assertEqual({p["id"] for p in providers},{"p1","demo-alt-electrician"})
        self.assertEqual(len({p["area"] for p in providers}),2)
        self.assertEqual(len({p["rate"] for p in providers}),2)
        rates=self.ok("/api/worker/profile",token=self.w)["rates"]
        r=next(r for r in rates if r["id"]=="r0")
        old={"scope_ids":["r0"],"expected_estimate":r["price"],"expected_scope":[r]}
        self.ok("/api/worker/rate",{**r,"price":2800},self.w)
        self.assertEqual(self.req("/api/bookings",self.payload(**old),self.c),(409,{"error":"price_changed"}))
        new={"scope_ids":["r0"],"expected_estimate":2800,"expected_scope":[{**r,"price":2800}]}
        b=self.book(**new)
        self.assertEqual(b["estimate"],2800)
        self.assertEqual(b["scope"][0]["price"],2800)
        self.ok("/api/worker/rate",{**r,"price":3100},self.w)
        own=self.ok("/api/bookings",token=self.c)[0]
        self.assertEqual(own["estimate"],2800)
        again=self.ok("/api/bookings",self.payload(**new),self.c,201)
        self.assertEqual(again["id"],b["id"])
        self.assertEqual(self.req("/api/worker/rate",{**r,"price":1},self.c)[0],403)
        self.assertEqual(self.req("/api/worker/rate",{**r,"price":-1},self.w)[0],400)

    def test_schedule_time_off_and_existing_booking_conflict(self):
        p=self.ok("/api/worker/profile",token=self.w)
        hours=p["hours"]
        self.assertEqual(len(self.ok("/api/providers/p1/availability?date=2030-01-07")),4)
        self.ok("/api/worker/schedule",{"hours":hours,"days_off":["2030-01-08"]},self.w)
        self.assertEqual(self.ok("/api/providers/p1/availability?date=2030-01-08"),[])
        self.assertEqual(self.req("/api/bookings",self.payload(start=stamp(8,9)),self.c)[0],409)
        b=self.book()
        self.assertEqual(self.req("/api/worker/schedule",{"hours":hours,"days_off":["2030-01-07","2030-01-08"]},self.w),(409,{"error":"schedule_conflicts_with_booking"}))
        closed=[{**h,"start_min":-1,"end_min":-1} if h["weekday"]==0 else h for h in hours]
        self.assertEqual(self.req("/api/worker/schedule",{"hours":closed,"days_off":[]},self.w)[0],409)
        self.assertEqual(self.req("/api/worker/schedule",{"hours":[hours[0]]*7,"days_off":[]},self.w)[0],400)
        self.assertEqual(self.req("/api/worker/schedule",{"hours":hours,"days_off":["2030-01-06"]},self.w)[0],400)
        self.ok(f"/api/bookings/{b['id']}/cancel",{"reason":"Fictional cancellation"},self.c)
        self.ok("/api/worker/schedule",{"hours":closed,"days_off":[]},self.w)
        self.assertEqual(self.ok("/api/providers/p1/availability?date=2030-01-07"),[])

    def test_open_request_offline_and_acceptance_race(self):
        b=self.book(provider=None)
        self.ok("/api/provider/online",{"online":False},self.w)
        self.assertEqual(self.ok("/api/bookings",token=self.w),[])
        self.assertEqual(self.transition(b["id"],"accepted")[0],409)
        self.ok("/api/provider/online",{"online":True},self.w)
        app=self.ok("/api/applications",{"category":"electrician","area":"Batticaloa Town"},self.c2,201)
        approved=self.ok(f"/api/applications/{app['id']}/review",{"decision":"approved"},self.a)
        w2=self.login("provider",approved["provider_id"])
        self.ok("/api/provider/online",{"online":True},w2)
        for token in (self.w,w2):
            rows=self.ok("/api/bookings",token=token)
            self.assertEqual(rows[0]["id"],b["id"])
            self.assertNotIn("customer_id",rows[0])
            self.assertNotIn("customer_name",rows[0])
            self.assertNotIn("address",rows[0])
        barrier=threading.Barrier(2)
        def accept(token):
            barrier.wait(timeout=5)
            return self.transition(b["id"],"accepted",token)[0]
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
            codes=list(pool.map(accept,[self.w,w2]))
        self.assertEqual(codes.count(200),1,codes)
        self.assertTrue(any(code in (403,409) for code in codes),codes)
        result=self.ok("/api/bookings",token=self.c)[0]
        self.assertIn(result["provider_id"],("p1",approved["provider_id"]))
        self.assertEqual(result["status"],"accepted")

    def test_cancel_suspend_and_session_revocation(self):
        b=self.book()
        bid=b["id"]
        self.assertEqual(self.req("/api/admin/providers/p1/status",{"enabled":False},self.a),(409,{"error":"provider_has_active_jobs"}))
        self.assertEqual(self.req(f"/api/bookings/{bid}/cancel",{"reason":"Not my booking"},self.c2)[0],403)
        self.assertEqual(self.req(f"/api/bookings/{bid}/cancel",{"reason":"x"},self.w)[0],400)
        cancelled=self.ok(f"/api/bookings/{bid}/cancel",{"reason":"Fictional worker cancellation"},self.w)
        self.assertEqual(cancelled["cancellation"]["reason"],"Fictional worker cancellation")
        self.assertEqual([e["status"] for e in cancelled["events"]],["accepted","cancelled"])
        self.assertEqual(self.ok("/api/bookings",token=self.c)[0]["status"],"cancelled")
        self.ok("/api/admin/providers/p1/status",{"enabled":False},self.a)
        self.assertEqual(self.req("/api/me",token=self.w)[0],401)
        self.assertNotIn("p1",[p["id"] for p in self.ok("/api/providers?category=electrician")])
        self.assertEqual(self.req("/api/portal/provider/login",{"account_id":"p1"})[0],404)
        self.ok("/api/admin/providers/p1/status",{"enabled":True},self.a)
        self.login("provider","p1")

    def test_rating_dispute_timeline_and_earnings(self):
        b=self.book()
        bid=b["id"]
        completed=self.complete(bid)
        self.assertEqual([e["status"] for e in completed["events"]],["accepted","on_the_way","in_progress","completed"])
        self.assertEqual(self.req(f"/api/bookings/{bid}/rating",{"stars":5},self.c2)[0],403)
        self.ok(f"/api/bookings/{bid}/rating",{"stars":5},self.c)
        self.assertEqual(self.req(f"/api/bookings/{bid}/rating",{"stars":4},self.c)[0],409)
        d=self.ok(f"/api/bookings/{bid}/dispute",{"reason":"Demo request to review job"},self.c,201)
        self.assertEqual(self.req(f"/api/disputes/{d['id']}/resolve",{"decision":"Not allowed"},self.w)[0],403)
        self.ok(f"/api/disputes/{d['id']}/resolve",{"decision":"Fictional resolution"},self.a)
        own=self.ok("/api/bookings",token=self.c)[0]
        self.assertEqual(own["dispute"]["status"],"resolved")
        self.assertEqual(own["dispute"]["decision"],"Fictional resolution")
        self.assertEqual(self.ok("/api/bookings",token=self.c2),[])
        ledger=self.ok("/api/worker/profile",token=self.w)["earnings"]
        self.assertEqual((ledger[0]["amount"],ledger[0]["fee"],ledger[0]["net"]),(3000,300,2700))
        self.assertEqual(fee_for(1,"electrician"),1)

    def test_application_tracking_rejection_and_separate_approval(self):
        body={"category":"cleaner","area":"Kallady"}
        app=self.ok("/api/applications",body,self.c,201)
        self.assertEqual(self.req("/api/applications",body,self.c)[0],409)
        self.ok(f"/api/applications/{app['id']}/review",{"decision":"rejected","reason":"Fictional review reason"},self.a)
        own=self.ok("/api/customer/applications",token=self.c)
        self.assertEqual(own[0]["review_reason"],"Fictional review reason")
        self.assertEqual(own[0]["status"],"rejected")
        self.assertEqual(self.ok("/api/customer/applications",token=self.c2),[])
        app2=self.ok("/api/applications",body,self.c,201)
        approved=self.ok(f"/api/applications/{app2['id']}/review",{"decision":"approved"},self.a)
        own=self.ok("/api/customer/applications",token=self.c)
        self.assertEqual(own[0]["provider_id"],approved["provider_id"])
        self.assertEqual(self.ok("/api/me",token=self.c)["role"],"customer")
        self.assertEqual(self.req("/api/applications",body,self.c)[0],409)
        worker=self.login("provider",approved["provider_id"])
        self.assertEqual(self.ok("/api/worker/profile",token=worker)["category"],"cleaner")
        self.assertEqual(self.req("/api/portal/customer/login",{"account_id":approved["provider_id"]})[0],403)

    def test_feed_moderation_and_readable_historical_chat(self):
        post={"kind":"tip","title":"Fictional maintenance tip","body":"Sample information for demo."}
        self.assertEqual(self.req("/api/admin/feed",post,self.c)[0],403)
        p=self.ok("/api/admin/feed",post,self.a,201)
        pid=p["id"]
        self.assertIn(pid,[x["id"] for x in self.ok("/api/feed")])
        self.ok(f"/api/feed/{pid}/report",{"reason":"Sample report"},self.c,201)
        self.assertEqual(self.req(f"/api/feed/{pid}/report",{"reason":"Duplicate"},self.c)[0],409)
        self.assertEqual(self.req(f"/api/feed/{pid}/report",{"reason":"Wrong role"},self.w)[0],403)
        self.ok(f"/api/admin/feed/{pid}/status",{"status":"hidden"},self.a)
        self.assertNotIn(pid,[x["id"] for x in self.ok("/api/feed")])
        self.ok(f"/api/admin/feed/{pid}/status",{"status":"published"},self.a)
        admin=self.ok("/api/admin/overview",token=self.a)
        row=next(x for x in admin["posts"] if x["id"]==pid)
        self.assertEqual(row["reports"],1)
        self.assertEqual(row["report_details"][0]["reason"],"Sample report")
        self.assertTrue(any(x["action"]=="post_hidden" for x in admin["audit"]))
        self.ok("/api/chat/customer-demo/p1",{"message":"Demo chat before suspension"},self.c,201)
        self.ok("/api/admin/providers/p1/status",{"enabled":False},self.a)
        self.assertEqual(len(self.ok("/api/chat/customer-demo/p1",token=self.c)),1)
        self.assertEqual(self.req("/api/chat/customer-demo/p1",{"message":"Blocked message"},self.c)[0],409)
        self.assertEqual(self.req("/api/chat/customer-demo/p1",token=self.c2)[0],403)

    def test_expired_session(self):
        self.clock+=9*HOUR
        self.assertEqual(self.req("/api/me",token=self.c)[0],401)
        self.login("customer","customer-demo")

if __name__=="__main__":
    unittest.main()
