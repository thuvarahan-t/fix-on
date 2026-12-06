"""Transactional FIX-ON domain service. Local/staging demo, not live identity verification."""
import hashlib
import json
import re
import secrets
import sqlite3
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
CATALOG = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
CATS = {c["id"]: c for c in CATALOG}
DEMO_RATES = json.loads((ROOT / "demo_rates.json").read_text(encoding="utf-8"))
AREAS = ("Batticaloa Town", "Kallady", "Kattankudy", "Eravur", "Arayampathy", "Valaichchenai", "Chenkalady", "Kaluwanchikudy")
ZONE = ZoneInfo("Asia/Colombo")
HOUR = 3600000
BLOCKING = ("pending", "accepted", "on_the_way", "in_progress")
NEXT = {"pending": "accepted", "accepted": "on_the_way", "on_the_way": "in_progress", "in_progress": "completed"}

class ApiError(Exception):
    def __init__(self, status, code):
        self.status, self.code = status, code
        super().__init__(code)

def now_ms():
    return int(time.time() * 1000)

def uid():
    return uuid.uuid4().hex

def require_text(value, minimum=1, maximum=400):
    if not isinstance(value, str) or not minimum <= len(value.strip()) <= maximum:
        raise ApiError(400, "invalid_text")
    return value.strip()

def require_int(value, minimum, maximum):
    if type(value) is not int or not minimum <= value <= maximum:
        raise ApiError(400, "invalid_number")
    return value

def check_category_area(category, area):
    if not isinstance(category, str) or category not in CATS or not isinstance(area, str) or area not in AREAS:
        raise ApiError(400, "invalid_category_or_area")

def fee_for(amount, category):
    # Integer half-up rounding matches JavaScript Math.round for positive amounts.
    return min(amount, 5000, max(100, (amount * (8 if CATS[category]["group"] == 6 else 10) + 50) // 100))

def working_slot(start):
    local = datetime.fromtimestamp(start / 1000, ZONE)
    close = 13 if local.weekday() == 5 else 17
    return local.weekday() < 6 and 8 <= local.hour + local.minute / 60 <= close - 2

def as_dict(row):
    return dict(row) if row is not None else None

class Marketplace:
    def __init__(self, path, demo=False, clock=now_ms):
        self.path, self.demo, self.clock = str(path), demo, clock
        with self.transaction() as db:
            db.executescript((ROOT / "schema.sql").read_text())
            db.execute("INSERT OR IGNORE INTO application_providers SELECT a.id,p.id FROM applications a JOIN providers p ON p.id='demo-app-'||a.id WHERE a.status='approved'")
        if demo:
            self.seed()

    @contextmanager
    def transaction(self, write=True):
        db = sqlite3.connect(self.path, timeout=10, isolation_level=None)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        db.execute("PRAGMA busy_timeout=10000")
        try:
            db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield db
            db.commit()
        except BaseException:
            db.rollback()
            raise
        finally:
            db.close()

    def seed(self):
        with self.transaction() as db:
            db.executemany("INSERT OR IGNORE INTO accounts VALUES(?,?,?)", [
                ("customer-demo","customer","Demo customer"),
                ("customer-other","customer","Second demo customer"),
                ("admin-demo","admin","Demo administrator"),
                ("p1","provider","Demo electrician"),
                ("p2","provider","Demo plumber"),
                ("p3","provider","Demo cleaner"),
            ])
            db.executemany("INSERT OR IGNORE INTO providers VALUES(?,?,?,?,?,?)", [
                ("p1","electrician","Batticaloa Town","approved",1,1500),
                ("p2","plumber","Kallady","approved",1,1200),
                ("p3","cleaner","Batticaloa Town","approved",1,1000),
            ])
            for category, cat in CATS.items():
                if category not in ("electrician","plumber","cleaner"):
                    pid = "demo-" + category
                    db.execute("INSERT OR IGNORE INTO accounts VALUES(?,?,?)",(pid,"provider","Demo "+cat["en"]))
                    db.execute("INSERT OR IGNORE INTO providers VALUES(?,?,?,?,?,?)",(pid,category,"Batticaloa Town","approved",1,min(r["price"] for r in DEMO_RATES[category])))
            # Distinct fictional alternatives enable meaningful area/price comparison.
            for index,(category,cat) in enumerate(CATS.items()):
                pid="demo-alt-"+category
                other_area="Kattankudy" if category=="electrician" else "Batticaloa Town" if category=="plumber" else AREAS[1+index%(len(AREAS)-1)]
                db.execute("INSERT OR IGNORE INTO accounts VALUES(?,?,?)",(pid,"provider","Demo "+cat["en"]+" B"))
                db.execute("INSERT OR IGNORE INTO providers VALUES(?,?,?,?,?,?)",(pid,category,other_area,"approved",1,1000))
            for p in db.execute("SELECT id,category FROM providers WHERE status='approved'").fetchall():
                for r in DEMO_RATES[p["category"]]:
                    price=max(1,(r["price"]*9//100)*10) if p["id"].startswith("demo-alt-") else r["price"]
                    db.execute("INSERT OR IGNORE INTO provider_rates VALUES(?,?,?,?,?)",(p["id"],r["id"],r["name"],r["unit"],price))
                db.execute("UPDATE providers SET rate=(SELECT MIN(price) FROM provider_rates WHERE provider_id=?) WHERE id=?",(p["id"],p["id"]))
            db.executemany("INSERT OR IGNORE INTO feed_posts VALUES(?,?,?,?,?,?)",[
                ("demo-post-1","tip","Plan home maintenance","Sample tip: describe the job and agree its scope and estimate before booking.","published",self.clock()),
                ("demo-post-2","news","Welcome to the FIX-ON demo","Explore fictional local services and the three separate portals. No real booking is sent.","published",self.clock()-1000)
            ])

    def demo_login(self, account_id, expected_role=None):
        if not self.demo:
            raise ApiError(403, "demo_disabled")
        account_id=require_text(account_id,1,80)
        if account_id not in ("customer-demo","customer-other","admin-demo","p1","p2","p3") and not account_id.startswith("demo-"):
            raise ApiError(400, "unknown_demo_account")
        token = secrets.token_urlsafe(32)
        with self.transaction() as db:
            actor = db.execute("SELECT * FROM accounts WHERE id=?", (account_id,)).fetchone()
            if not actor:
                raise ApiError(404, "account_not_found")
            if expected_role is not None and actor["role"] != expected_role:
                raise ApiError(403, "wrong_portal")
            if actor["role"] == "provider":
                self.provider(db, actor["id"])
            db.execute("DELETE FROM sessions WHERE expires_ms<=?", (self.clock(),))
            db.execute("INSERT INTO sessions VALUES(?,?,?)", (hashlib.sha256(token.encode()).hexdigest(), account_id, self.clock()+8*HOUR))
        return {"token": token, "account": dict(actor), "demo": True}

    def demo_accounts(self, expected_role=None):
        if not self.demo:
            raise ApiError(403,"demo_disabled")
        with self.transaction(False) as db:
            rows = db.execute("SELECT a.id,a.role,a.display_name,p.category,p.area FROM accounts a LEFT JOIN providers p ON a.id=p.id WHERE a.role IN ('customer','admin') OR p.status='approved' ORDER BY CASE a.role WHEN 'customer' THEN 0 WHEN 'provider' THEN 1 ELSE 2 END,a.id")
            return [dict(r) for r in rows if expected_role is None or r["role"] == expected_role]

    def authenticate(self, token):
        if not self.demo:
            raise ApiError(403, "demo_disabled")
        if not isinstance(token,str) or not 30 <= len(token) <= 128:
            raise ApiError(401, "authentication_required")
        with self.transaction(False) as db:
            actor = db.execute("SELECT a.* FROM accounts a JOIN sessions s ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_ms>?", (hashlib.sha256(token.encode()).hexdigest(), self.clock())).fetchone()
            if not actor:
                raise ApiError(401, "invalid_session")
            if actor["role"] == "provider":
                self.provider(db, actor["id"])
            return dict(actor)

    def logout(self, token):
        if not isinstance(token,str):
            raise ApiError(401,"authentication_required")
        with self.transaction() as db:
            db.execute("DELETE FROM sessions WHERE token_hash=?", (hashlib.sha256(token.encode()).hexdigest(),))
        return {"ok":True}

    @staticmethod
    def role(actor, *roles):
        if actor["role"] not in roles:
            raise ApiError(403,"forbidden")

    @staticmethod
    def provider(db, provider_id):
        row = db.execute("SELECT * FROM providers WHERE id=? AND status='approved'", (provider_id,)).fetchone()
        if row is None:
            raise ApiError(404,"provider_not_found")
        return row

    @staticmethod
    def booking(db, booking_id):
        row = db.execute("SELECT * FROM bookings WHERE id=?", (booking_id,)).fetchone()
        if not row:
            raise ApiError(404,"booking_not_found")
        return row

    @staticmethod
    def busy(db, provider_id, start, end, exclude=""):
        return db.execute("SELECT 1 FROM bookings WHERE provider_id=? AND start_ms<? AND end_ms>? AND status IN ('pending','accepted','on_the_way','in_progress') AND id<>? LIMIT 1", (provider_id,end,start,exclude)).fetchone() is not None

    @staticmethod
    def event(db, booking_id, actor, status, at):
        db.execute("INSERT INTO booking_events(booking_id,actor_id,status,at_ms) VALUES(?,?,?,?)",(booking_id,actor["id"],status,at))

    @staticmethod
    def audit(db, actor, action, target, at):
        db.execute("INSERT INTO audit(actor_id,action,target_id,at_ms) VALUES(?,?,?,?)",(actor["id"],action,target,at))

    def list_providers(self, category=None, area=None):
        if category is not None and category not in CATS:
            raise ApiError(400,"invalid_category")
        if area is not None and area not in AREAS:
            raise ApiError(400,"invalid_area")
        with self.transaction(False) as db:
            rows=db.execute("SELECT p.id,p.category,p.area,p.online,p.rate,a.display_name FROM providers p JOIN accounts a ON p.id=a.id WHERE p.status='approved' AND (? IS NULL OR p.category=?) AND (? IS NULL OR p.area=?) ORDER BY p.rate,p.id",(category,category,area,area)).fetchall()
            result=[]
            for row in rows:
                item=dict(row)
                item["rates"]=[dict(r) for r in db.execute("SELECT id,name,unit,price FROM provider_rates WHERE provider_id=? ORDER BY id",(row["id"],))]
                stats=db.execute("SELECT COUNT(*) jobs,AVG(rating) rating FROM bookings WHERE provider_id=? AND status='completed'",(row["id"],)).fetchone()
                item["jobs"],item["rating"]=stats["jobs"],stats["rating"]
                if item["rates"]:
                    item["rate"]=min(r["price"] for r in item["rates"])
                result.append(item)
            return result

    def provider_online(self,actor,online):
        self.role(actor,"provider")
        if type(online) is not bool:
            raise ApiError(400,"invalid_online")
        with self.transaction() as db:
            self.provider(db,actor["id"])
            db.execute("UPDATE providers SET online=? WHERE id=?",(int(online),actor["id"]))
        return {"online":online}

    @staticmethod
    def present_booking(db, row):
        item=dict(row)
        item.pop("request_hash",None)
        item.pop("request_key",None)
        item["scope"]=[dict(r) for r in db.execute("SELECT rate_id,name,unit,price FROM booking_scopes WHERE booking_id=? ORDER BY rate_id",(row["id"],))]
        item["estimate"]=sum(r["price"] for r in item["scope"])
        item["events"]=[dict(r) for r in db.execute("SELECT status,at_ms FROM booking_events WHERE booking_id=? ORDER BY id",(row["id"],))]
        item["dispute"]=as_dict(db.execute("SELECT id,status,reason,decision,created_ms FROM disputes WHERE booking_id=?",(row["id"],)).fetchone())
        item["cancellation"]=as_dict(db.execute("SELECT reason,at_ms FROM booking_cancellations WHERE booking_id=?",(row["id"],)).fetchone())
        item["provider_name"]=as_dict(db.execute("SELECT display_name FROM accounts WHERE id=?",(row["provider_id"],)).fetchone())
        item["customer_name"]=as_dict(db.execute("SELECT display_name FROM accounts WHERE id=?",(row["customer_id"],)).fetchone())
        item["provider_name"]=item["provider_name"]["display_name"] if item["provider_name"] else None
        item["customer_name"]=item["customer_name"]["display_name"] if item["customer_name"] else None
        return item

    def availability(self, provider_id, day):
        try:
            date = datetime.strptime(day,"%Y-%m-%d").date()
        except (TypeError,ValueError):
            raise ApiError(400,"invalid_date")
        with self.transaction(False) as db:
            self.provider(db,provider_id)
            result=[]
            start_min,end_min=self.window(db,provider_id,date.weekday())
            if start_min<0 or db.execute("SELECT 1 FROM provider_days_off WHERE provider_id=? AND day=?",(provider_id,date.isoformat())).fetchone():
                return result
            midnight=int(datetime(date.year,date.month,date.day,tzinfo=ZONE).timestamp()*1000)
            for minute in range(start_min,end_min-119,120):
                start=midnight+minute*60000
                if self.clock()+HOUR<=start<=self.clock()+180*24*HOUR and not self.busy(db,provider_id,start,start+2*HOUR):
                    result.append({"start_ms":start,"end_ms":start+2*HOUR})
            return result

    def create_booking(self, actor, body):
        self.role(actor,"customer")
        key=require_text(body.get("request_key"),8,100)
        category,area=body.get("category"),body.get("area")
        check_category_area(category,area)
        provider=body.get("provider_id")
        if provider is not None:
            provider=require_text(provider,1,80)
        at=self.clock()
        start=require_int(body.get("start_ms"),0,4102444800000)
        address=require_text(body.get("address"),4,300)
        problem=require_text(body.get("problem"),6,1000)
        scope=body.get("scope_ids",[])
        if not isinstance(scope,list) or len(scope)>12 or any(not isinstance(s,str) or not 1<=len(s)<=40 for s in scope) or len(set(scope))!=len(scope) or (scope and not provider):
            raise ApiError(400,"invalid_scope")
        scope=sorted(scope)
        expected_estimate=body.get("expected_estimate")
        if expected_estimate is not None:
            expected_estimate=require_int(expected_estimate,0,120000000)
        expected_scope=body.get("expected_scope")
        if expected_scope is not None:
            if not isinstance(expected_scope,list) or len(expected_scope)!=len(scope) or any(not isinstance(r,dict) or not isinstance(r.get("id"),str) or type(r.get("price")) is not int or not isinstance(r.get("name"),str) or not isinstance(r.get("unit"),str) for r in expected_scope):
                raise ApiError(400,"invalid_scope")
            expected_scope=sorted([[r["id"],r["name"],r["unit"],r["price"]] for r in expected_scope])
        normalized=[category,area,provider,start,address,problem,scope]
        if expected_estimate is not None or expected_scope is not None:
            normalized.extend([expected_estimate,expected_scope])
        digest=hashlib.sha256(json.dumps(normalized,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
        with self.transaction() as db:
            existing=db.execute("SELECT * FROM bookings WHERE customer_id=? AND request_key=?",(actor["id"],key)).fetchone()
            if existing:
                if existing["request_hash"]!=digest:
                    raise ApiError(409,"idempotency_conflict")
                return self.present_booking(db,existing)
            if not at+HOUR<=start<=at+180*24*HOUR:
                raise ApiError(400,"invalid_booking_time")
            status="pending"
            selected=[]
            if provider:
                p=self.provider(db,provider)
                if p["category"]!=category or p["area"]!=area:
                    raise ApiError(400,"provider_scope_mismatch")
                for rate_id in scope:
                    r=db.execute("SELECT * FROM provider_rates WHERE provider_id=? AND id=?",(provider,rate_id)).fetchone()
                    if not r:
                        raise ApiError(400,"invalid_scope")
                    selected.append(r)
                if self.busy(db,provider,start,start+2*HOUR):
                    raise ApiError(409,"slot_taken")
                if self.scheduled(db,provider,start,start+2*HOUR):
                    status="accepted"
                else:
                    days=(datetime.fromtimestamp(start/1000,ZONE).date()-datetime.fromtimestamp(at/1000,ZONE).date()).days
                    if days<4:
                        raise ApiError(409,"slot_unavailable")
            total=sum(r["price"] for r in selected)
            if total>10000000:
                raise ApiError(400,"estimate_too_high")
            if expected_estimate is not None and total!=expected_estimate or expected_scope is not None and sorted([[r["id"],r["name"],r["unit"],r["price"]] for r in selected])!=expected_scope:
                raise ApiError(409,"price_changed")
            booking_id=uid()
            db.execute("INSERT INTO bookings(id,customer_id,provider_id,category,area,start_ms,end_ms,address,problem,status,request_key,request_hash,created_ms,updated_ms) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",(booking_id,actor["id"],provider,category,area,start,start+2*HOUR,address,problem,status,key,digest,at,at))
            for r in selected:
                db.execute("INSERT INTO booking_scopes VALUES(?,?,?,?,?)",(booking_id,r["id"],r["name"],r["unit"],r["price"]))
            self.event(db,booking_id,actor,status,at)
            return self.present_booking(db,self.booking(db,booking_id))

    def list_bookings(self, actor):
        with self.transaction(False) as db:
            if actor["role"]=="customer":
                rows=db.execute("SELECT * FROM bookings WHERE customer_id=? ORDER BY created_ms DESC,rowid DESC",(actor["id"],)).fetchall()
            elif actor["role"]=="provider":
                p=self.provider(db,actor["id"])
                rows=db.execute("SELECT * FROM bookings WHERE provider_id=? OR (provider_id IS NULL AND status='pending' AND category=? AND area=?) ORDER BY created_ms DESC,rowid DESC",(p["id"],p["category"],p["area"])).fetchall()
                if not p["online"]:
                    rows=[r for r in rows if r["provider_id"]==p["id"]]
            else:
                self.role(actor,"admin")
                rows=db.execute("SELECT * FROM bookings ORDER BY created_ms DESC,rowid DESC").fetchall()
            result=[]
            for row in rows:
                item=self.present_booking(db,row)
                if actor["role"]=="provider" and row["status"]=="pending":
                    item.pop("address",None)
                    item.pop("customer_id",None)
                    item.pop("customer_name",None)
                result.append(item)
            return result

    def transition(self, actor, booking_id, target, amount=None):
        at=self.clock()
        with self.transaction() as db:
            b=self.booking(db,booking_id)
            if actor["role"]=="customer":
                if b["customer_id"]!=actor["id"]:
                    raise ApiError(403,"forbidden")
                if target!="cancelled" or b["status"] not in ("pending","accepted"):
                    raise ApiError(409,"invalid_transition")
                db.execute("UPDATE bookings SET status=?,updated_ms=? WHERE id=?",(target,at,booking_id))
            else:
                self.role(actor,"provider")
                p=self.provider(db,actor["id"])
                if b["provider_id"] not in (None,p["id"]) or b["category"]!=p["category"] or b["area"]!=p["area"]:
                    raise ApiError(403,"forbidden")
                if target not in NEXT.values() or NEXT.get(b["status"])!=target:
                    raise ApiError(409,"invalid_transition")
                if target=="accepted":
                    if b["start_ms"]<at or self.busy(db,p["id"],b["start_ms"],b["end_ms"],b["id"]):
                        raise ApiError(409,"slot_taken")
                    if b["provider_id"] is None and not p["online"]:
                        raise ApiError(409,"provider_offline")
                    if not self.scheduled(db,p["id"],b["start_ms"],b["end_ms"]):
                        days=(datetime.fromtimestamp(b["start_ms"]/1000,ZONE).date()-datetime.fromtimestamp(at/1000,ZONE).date()).days
                        if days<4 and b["provider_id"] is None:
                            raise ApiError(409,"slot_unavailable")
                if target=="completed":
                    amount=require_int(amount,1,10000000)
                    db.execute("UPDATE bookings SET provider_id=?,status=?,updated_ms=?,amount=?,fee=? WHERE id=?",(p["id"],target,at,amount,fee_for(amount,b["category"]),booking_id))
                else:
                    db.execute("UPDATE bookings SET provider_id=?,status=?,updated_ms=? WHERE id=?",(p["id"],target,at,booking_id))
            self.event(db,booking_id,actor,target,at)
            return self.present_booking(db,self.booking(db,booking_id))

    def rate(self, actor, booking_id, stars):
        self.role(actor,"customer")
        stars=require_int(stars,1,5)
        with self.transaction() as db:
            b=self.booking(db,booking_id)
            if b["customer_id"]!=actor["id"]:
                raise ApiError(403,"forbidden")
            if b["status"]!="completed" or b["rating"] is not None:
                raise ApiError(409,"rating_unavailable")
            db.execute("UPDATE bookings SET rating=? WHERE id=?",(stars,booking_id))
            return self.present_booking(db,self.booking(db,booking_id))

    def chat(self, actor, customer_id, provider_id, message=None):
        self.role(actor,"customer","provider")
        if (actor["role"]=="customer" and actor["id"]!=customer_id) or (actor["role"]=="provider" and actor["id"]!=provider_id):
            raise ApiError(403,"forbidden")
        with self.transaction(message is not None) as db:
            p=db.execute("SELECT status FROM providers WHERE id=?",(provider_id,)).fetchone()
            if not p:
                raise ApiError(404,"provider_not_found")
            if p["status"]!="approved" and message is not None:
                raise ApiError(409,"provider_suspended")
            if not db.execute("SELECT 1 FROM accounts WHERE id=? AND role='customer'",(customer_id,)).fetchone():
                raise ApiError(404,"customer_not_found")
            # Providers cannot initiate arbitrary unsolicited conversations.
            if actor["role"]=="provider" and not db.execute("SELECT 1 FROM messages WHERE customer_id=? AND provider_id=? UNION SELECT 1 FROM bookings WHERE customer_id=? AND provider_id=?",(customer_id,provider_id,customer_id,provider_id)).fetchone():
                raise ApiError(403,"conversation_unavailable")
            if message is not None:
                body=require_text(message,1,400)
                body=re.sub(r"\+?\d[\d\s-]{7,}\d","[number hidden]",body)
                db.execute("INSERT INTO messages(customer_id,provider_id,sender_id,body,at_ms) VALUES(?,?,?,?,?)",(customer_id,provider_id,actor["id"],body,self.clock()))
            return [dict(r) for r in db.execute("SELECT id,sender_id,body,at_ms FROM messages WHERE customer_id=? AND provider_id=? ORDER BY id",(customer_id,provider_id))]

    def chat_inbox(self,actor):
        self.role(actor,"customer","provider")
        field="customer_id" if actor["role"]=="customer" else "provider_id"
        with self.transaction(False) as db:
            rows=db.execute("SELECT m.customer_id,m.provider_id,MAX(m.at_ms) last_ms,c.display_name customer_name,p.display_name provider_name FROM messages m JOIN accounts c ON c.id=m.customer_id JOIN accounts p ON p.id=m.provider_id WHERE m."+field+"=? GROUP BY m.customer_id,m.provider_id ORDER BY last_ms DESC",(actor["id"],)).fetchall()
            return [dict(r) for r in rows]

    def apply(self, actor, category, area):
        self.role(actor,"customer")
        check_category_area(category,area)
        with self.transaction() as db:
            if db.execute("SELECT 1 FROM applications WHERE applicant_id=? AND status='pending'",(actor["id"],)).fetchone():
                raise ApiError(409,"application_pending")
            if db.execute("SELECT 1 FROM applications WHERE applicant_id=? AND category=? AND area=? AND status='approved'",(actor["id"],category,area)).fetchone():
                raise ApiError(409,"application_exists")
            app=uid()
            db.execute("INSERT INTO applications VALUES(?,?,?,?,?,?)",(app,actor["id"],category,area,"pending",self.clock()))
            return {"id":app,"status":"pending"}

    def review_application(self, actor, app_id, decision, reason=None):
        self.role(actor,"admin")
        if decision not in ("approved","rejected"):
            raise ApiError(400,"invalid_decision")
        if reason is not None:
            reason=require_text(reason,3,300)
        with self.transaction() as db:
            app=db.execute("SELECT * FROM applications WHERE id=?",(app_id,)).fetchone()
            if not app:
                raise ApiError(404,"application_not_found")
            if app["status"]!="pending":
                raise ApiError(409,"application_reviewed")
            # In the local fictional demo, approval creates a separate provider account.
            # It never elevates the applicant's existing customer session or verifies identity.
            db.execute("UPDATE applications SET status=? WHERE id=?",(decision,app_id))
            result={"id":app_id,"status":decision}
            if decision=="approved" and self.demo:
                pid="demo-app-"+app_id
                db.execute("INSERT INTO accounts VALUES(?,?,?)",(pid,"provider","Demo applicant "+app_id[:6]))
                rates=DEMO_RATES[app["category"]]
                db.execute("INSERT INTO providers VALUES(?,?,?,?,?,?)",(pid,app["category"],app["area"],"approved",0,min(r["price"] for r in rates)))
                db.executemany("INSERT INTO provider_rates VALUES(?,?,?,?,?)",[(pid,r["id"],r["name"],r["unit"],r["price"]) for r in rates])
                result["provider_id"]=pid
                db.execute("INSERT INTO application_providers VALUES(?,?)",(app_id,pid))
            db.execute("INSERT INTO application_reviews VALUES(?,?,?,?)",(app_id,actor["id"],reason,self.clock()))
            self.audit(db,actor,"application_"+decision,app_id,self.clock())
            return result

    def dispute(self, actor, booking_id, reason):
        self.role(actor,"customer")
        reason=require_text(reason,6,1000)
        with self.transaction() as db:
            b=self.booking(db,booking_id)
            if b["customer_id"]!=actor["id"]:
                raise ApiError(403,"forbidden")
            if b["status"]!="completed" or self.clock()-b["updated_ms"]>48*HOUR:
                raise ApiError(409,"dispute_unavailable")
            if db.execute("SELECT 1 FROM disputes WHERE booking_id=?",(booking_id,)).fetchone():
                raise ApiError(409,"dispute_exists")
            d=uid()
            db.execute("INSERT INTO disputes VALUES(?,?,?,'open',NULL,?)",(d,booking_id,reason,self.clock()))
            return {"id":d,"status":"open"}

    def resolve_dispute(self, actor, dispute_id, decision):
        self.role(actor,"admin")
        decision=require_text(decision,3,1000)
        with self.transaction() as db:
            updated=db.execute("UPDATE disputes SET status='resolved',decision=? WHERE id=? AND status='open'",(decision,dispute_id)).rowcount
            if not updated:
                raise ApiError(409,"dispute_unavailable")
            self.audit(db,actor,"resolve_dispute",dispute_id,self.clock())
            return {"id":dispute_id,"status":"resolved","decision":decision}

    def admin_overview(self, actor):
        self.role(actor,"admin")
        with self.transaction(False) as db:
            result={table:[dict(r) for r in db.execute("SELECT * FROM "+table+" ORDER BY "+order+" DESC")] for table,order in (("applications","created_ms"),("disputes","created_ms"),("audit","id"))}
            result["applications"]=[dict(r) for r in db.execute("SELECT a.*,l.provider_id,r.reason review_reason FROM applications a LEFT JOIN application_providers l ON a.id=l.application_id LEFT JOIN application_reviews r ON a.id=r.application_id ORDER BY a.created_ms DESC,a.rowid DESC")]
            result["providers"]=[dict(r) for r in db.execute("SELECT p.*,a.display_name FROM providers p JOIN accounts a ON a.id=p.id ORDER BY p.status,p.category,p.id")]
            result["bookings"]=[self.present_booking(db,r) for r in db.execute("SELECT * FROM bookings ORDER BY created_ms DESC,rowid DESC")]
            result["posts"]=self.feed_rows(db,True)
            result["customers"]=[dict(r) for r in db.execute("SELECT id,display_name FROM accounts WHERE role='customer' ORDER BY id")]
            return result

    def customer_applications(self,actor):
        self.role(actor,"customer")
        with self.transaction(False) as db:
            return [dict(r) for r in db.execute("SELECT a.id,a.category,a.area,a.status,a.created_ms,l.provider_id,r.reason review_reason FROM applications a LEFT JOIN application_providers l ON a.id=l.application_id LEFT JOIN application_reviews r ON a.id=r.application_id WHERE a.applicant_id=? ORDER BY a.created_ms DESC,a.rowid DESC",(actor["id"],))]

    def cancel_with_reason(self,actor,booking_id,reason):
        reason=require_text(reason,3,300)
        at=self.clock()
        with self.transaction() as db:
            b=self.booking(db,booking_id)
            self.role(actor,"customer","provider","admin")
            if (actor["role"]=="customer" and b["customer_id"]!=actor["id"]) or (actor["role"]=="provider" and b["provider_id"]!=actor["id"]):
                raise ApiError(403,"forbidden")
            if b["status"] not in ("pending","accepted"):
                raise ApiError(409,"invalid_transition")
            db.execute("UPDATE bookings SET status='cancelled',updated_ms=? WHERE id=?",(at,booking_id))
            db.execute("INSERT INTO booking_cancellations VALUES(?,?,?,?)",(booking_id,actor["id"],reason,at))
            self.event(db,booking_id,actor,"cancelled",at)
            if actor["role"]=="admin":
                self.audit(db,actor,"cancel_booking",booking_id,at)
            return self.present_booking(db,self.booking(db,booking_id))

    @staticmethod
    def window(db,provider_id,weekday):
        r=db.execute("SELECT start_min,end_min FROM provider_hours WHERE provider_id=? AND weekday=?",(provider_id,weekday)).fetchone()
        if r:
            return r["start_min"],r["end_min"]
        return (-1,-1) if weekday==6 else (480,780 if weekday==5 else 1020)

    def scheduled(self,db,provider_id,start,end):
        a,b=datetime.fromtimestamp(start/1000,ZONE),datetime.fromtimestamp(end/1000,ZONE)
        if a.date()!=b.date() or db.execute("SELECT 1 FROM provider_days_off WHERE provider_id=? AND day=?",(provider_id,a.date().isoformat())).fetchone():
            return False
        lo,hi=self.window(db,provider_id,a.weekday())
        return lo>=0 and a.hour*60+a.minute+a.second/60>=lo and b.hour*60+b.minute+b.second/60<=hi

    def worker_profile(self,actor):
        self.role(actor,"provider")
        with self.transaction(False) as db:
            p=dict(self.provider(db,actor["id"]))
            p["hours"]=[{"weekday":d,"start_min":self.window(db,p["id"],d)[0],"end_min":self.window(db,p["id"],d)[1]} for d in range(7)]
            today=datetime.fromtimestamp(self.clock()/1000,ZONE).date().isoformat()
            p["days_off"]=[r["day"] for r in db.execute("SELECT day FROM provider_days_off WHERE provider_id=? AND day>=? ORDER BY day",(p["id"],today))]
            p["rates"]=[dict(r) for r in db.execute("SELECT id,name,unit,price FROM provider_rates WHERE provider_id=? ORDER BY id",(p["id"],))]
            p["earnings"]=[dict(r) for r in db.execute("SELECT id,updated_ms,amount,fee,amount-fee net FROM bookings WHERE provider_id=? AND status='completed' ORDER BY updated_ms DESC",(p["id"],))]
            return p

    def worker_schedule(self,actor,body):
        self.role(actor,"provider")
        hours,days=body.get("hours"),body.get("days_off",[])
        if not isinstance(hours,list) or len(hours)!=7 or not isinstance(days,list) or len(days)>60:
            raise ApiError(400,"invalid_schedule")
        parsed={}
        for r in hours:
            if not isinstance(r,dict):
                raise ApiError(400,"invalid_schedule")
            day=require_int(r.get("weekday"),0,6)
            a,b=r.get("start_min"),r.get("end_min")
            if day in parsed or type(a) is not int or type(b) is not int or not ((a,b)==(-1,-1) or 0<=a<b<=1439 and b-a>=120 and a%30==0 and b%30==0):
                raise ApiError(400,"invalid_schedule")
            parsed[day]=(a,b)
        clean=set()
        today=datetime.fromtimestamp(self.clock()/1000,ZONE).date()
        for day in days:
            try:
                if not isinstance(day,str) or datetime.strptime(day,"%Y-%m-%d").date().isoformat()!=day:
                    raise ValueError()
                value=datetime.strptime(day,"%Y-%m-%d").date()
                if not today<=value<=today+timedelta(days=180):
                    raise ValueError()
            except (ValueError,TypeError):
                raise ApiError(400,"invalid_day_off")
            clean.add(day)
        with self.transaction() as db:
            p=self.provider(db,actor["id"])
            for job in db.execute("SELECT start_ms,end_ms FROM bookings WHERE provider_id=? AND status IN ('pending','accepted','on_the_way','in_progress') AND end_ms>?",(p["id"],self.clock())):
                start,end=job["start_ms"],job["end_ms"]
                if not self.scheduled(db,p["id"],start,end):
                    continue
                a,b=datetime.fromtimestamp(start/1000,ZONE),datetime.fromtimestamp(end/1000,ZONE)
                lo,hi=parsed[a.weekday()]
                if a.date().isoformat() in clean or lo<0 or a.hour*60+a.minute<lo or b.hour*60+b.minute>hi or a.date()!=b.date():
                    raise ApiError(409,"schedule_conflicts_with_booking")
            db.execute("DELETE FROM provider_hours WHERE provider_id=?",(p["id"],))
            db.executemany("INSERT INTO provider_hours VALUES(?,?,?,?)",[(p["id"],d,*v) for d,v in parsed.items()])
            db.execute("DELETE FROM provider_days_off WHERE provider_id=?",(p["id"],))
            db.executemany("INSERT INTO provider_days_off VALUES(?,?)",[(p["id"],d) for d in clean])
        return self.worker_profile(actor)

    def worker_rate(self,actor,body):
        self.role(actor,"provider")
        rate_id=body.get("id")
        name=require_text(body.get("name"),2,80)
        price=require_int(body.get("price"),1,10000000)
        unit=body.get("unit")
        if unit not in ("fixed","hour","day","point"):
            raise ApiError(400,"invalid_unit")
        with self.transaction() as db:
            p=self.provider(db,actor["id"])
            if rate_id:
                rate_id=require_text(rate_id,1,40)
                if not db.execute("UPDATE provider_rates SET name=?,unit=?,price=? WHERE provider_id=? AND id=?",(name,unit,price,p["id"],rate_id)).rowcount:
                    raise ApiError(404,"rate_not_found")
            else:
                if db.execute("SELECT COUNT(*) FROM provider_rates WHERE provider_id=?",(p["id"],)).fetchone()[0]>=30:
                    raise ApiError(409,"rate_limit")
                rate_id="r"+uid()
                db.execute("INSERT INTO provider_rates VALUES(?,?,?,?,?)",(p["id"],rate_id,name,unit,price))
            db.execute("UPDATE providers SET rate=(SELECT MIN(price) FROM provider_rates WHERE provider_id=?) WHERE id=?",(p["id"],p["id"]))
        return self.worker_profile(actor)

    def admin_provider_status(self,actor,provider_id,enabled):
        self.role(actor,"admin")
        if type(enabled) is not bool:
            raise ApiError(400,"invalid_status")
        with self.transaction() as db:
            p=db.execute("SELECT * FROM providers WHERE id=?",(provider_id,)).fetchone()
            if not p:
                raise ApiError(404,"provider_not_found")
            if not enabled and db.execute("SELECT 1 FROM bookings WHERE provider_id=? AND status IN ('pending','accepted','on_the_way','in_progress')",(provider_id,)).fetchone():
                raise ApiError(409,"provider_has_active_jobs")
            db.execute("UPDATE providers SET status=?,online=0 WHERE id=?",("approved" if enabled else "rejected",provider_id))
            if not enabled:
                db.execute("DELETE FROM sessions WHERE account_id=?",(provider_id,))
            self.audit(db,actor,"provider_enabled" if enabled else "provider_suspended",provider_id,self.clock())
        return {"id":provider_id,"enabled":enabled}

    @staticmethod
    def feed_rows(db,admin=False):
        query="SELECT p.*, (SELECT COUNT(*) FROM feed_reports r WHERE r.post_id=p.id) AS reports FROM feed_posts p"
        if not admin:
            query+=" WHERE p.status='published'"
        rows=[dict(r) for r in db.execute(query+" ORDER BY p.created_ms DESC,p.id")]
        if admin:
            for p in rows:
                p["report_details"]=[dict(r) for r in db.execute("SELECT reason,created_ms FROM feed_reports WHERE post_id=? ORDER BY created_ms DESC,rowid DESC",(p["id"],))]
        return rows

    def public_feed(self):
        with self.transaction(False) as db:
            return self.feed_rows(db)

    def report_post(self,actor,post_id,reason):
        self.role(actor,"customer")
        reason=require_text(reason,3,300)
        with self.transaction() as db:
            if not db.execute("SELECT 1 FROM feed_posts WHERE id=? AND status='published'",(post_id,)).fetchone():
                raise ApiError(404,"post_not_found")
            if not db.execute("INSERT OR IGNORE INTO feed_reports VALUES(?,?,?,?)",(post_id,actor["id"],reason,self.clock())).rowcount:
                raise ApiError(409,"post_already_reported")
        return {"ok":True}

    def admin_create_post(self,actor,body):
        self.role(actor,"admin")
        kind=body.get("kind")
        if kind not in ("tip","offer","news"):
            raise ApiError(400,"invalid_post_kind")
        title=require_text(body.get("title"),3,100)
        content=require_text(body.get("body"),6,800)
        pid=uid()
        with self.transaction() as db:
            db.execute("INSERT INTO feed_posts VALUES(?,?,?,?,?,?)",(pid,kind,title,content,"published",self.clock()))
            self.audit(db,actor,"post_published",pid,self.clock())
        return {"id":pid,"status":"published"}

    def admin_post_status(self,actor,post_id,status):
        self.role(actor,"admin")
        if status not in ("published","hidden"):
            raise ApiError(400,"invalid_post_status")
        with self.transaction() as db:
            if not db.execute("UPDATE feed_posts SET status=? WHERE id=?",(status,post_id)).rowcount:
                raise ApiError(404,"post_not_found")
            self.audit(db,actor,"post_"+status,post_id,self.clock())
        return {"id":post_id,"status":status}
