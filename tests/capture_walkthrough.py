"""Capture the exact V2 demo with real browser actions. No production data."""
import json, tempfile, threading, time
from datetime import datetime,timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
from backend.service import Marketplace, ZONE
from backend.server import make_server

OUT=Path("walkthrough")
OUT.mkdir(exist_ok=True)
scenes=[]
errors=[]
def capture(p,chapter,title,caption,selector=None,seconds=6):
    if selector:
        el=p.locator(selector).first
        el.wait_for(state="visible",timeout=10000)
        el.scroll_into_view_if_needed()
    p.wait_for_timeout(220)
    rect=None
    if selector:
        rect=p.locator(selector).first.bounding_box()
    name=f"{len(scenes)+1:02d}.png"
    p.screenshot(path=str(OUT/name),animations="disabled")
    scenes.append(dict(file=name,chapter=chapter,title=title,caption=caption,seconds=seconds,focus=rect,viewport=p.viewport_size))
    print("Captured",name,title,flush=True)

def login(p,account):
    if p.locator("#accountPanel").is_hidden():
        p.locator("#accountToggle").click()
    p.locator("#accountSelect").select_option(account)
    p.locator("#accountForm button[type=submit]").click()
    p.locator("#accountPanel").wait_for(state="hidden")

def nav(p,name):
    p.locator(f'#desktopNav [data-view="{name}"]').click()

def run():
    with tempfile.TemporaryDirectory() as tmp:
        dbpath=Path(tmp)/"walkthrough.sqlite3"
        market=Marketplace(dbpath,demo=True)
        server=make_server(market,0)
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        base=f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch()
                contexts=[]
                def page(path="connected.html",mobile=False):
                    ctx=browser.new_context(viewport={"width":390,"height":844} if mobile else {"width":1440,"height":900},locale="en-LK",timezone_id="Asia/Colombo",reduced_motion="reduce",device_scale_factor=1)
                    contexts.append(ctx)
                    p=ctx.new_page()
                    p.on("pageerror",lambda e: errors.append(str(e)))
                    p.goto(base+"/"+path,wait_until="domcontentloaded")
                    p.locator("#searchForm" if path=="connected.html" else "#v-home").wait_for()
                    p.evaluate("document.fonts.ready")
                    return p
                offline=page("index.html")
                capture(offline,"01  PRODUCT","Approved V2 homepage","The standalone V2 uses photographic service cards, local area search and a clean yellow interface.",seconds=6)
                mobile=page("index.html",True)
                capture(mobile,"01  PRODUCT","Mobile-first navigation","The same service directory adapts to a phone, with a compact bottom navigation.",seconds=6)
                mobile.locator('.top [data-lang="ta"]').click()
                capture(mobile,"01  PRODUCT","Tamil interface","Switch to Tamil without losing the service catalog or navigation.",seconds=5)
                mobile.locator('.top [data-lang="si"]').click()
                capture(mobile,"01  PRODUCT","Sinhala interface","English, Tamil and Sinhala are available in the demo.",seconds=5)
                offline.locator("#qmBtn").click()
                capture(offline,"01  PRODUCT","Quick Match preview","The standalone demo supports a sample open request. It does not dispatch real workers.","#sheet",6)
                offline.locator("[data-close]").click()
                offline.locator('.desktopnav [data-nav="feed"]').click()
                offline.locator("#v-feed").wait_for()
                capture(offline,"01  PRODUCT","Local updates","Sample local tips, offers and news are part of the standalone V2 interface.",seconds=5)
                customer=page()
                capture(customer,"02  CUSTOMER","Connected customer app","Now we use the server-connected demo, which shares a persistent database across separate accounts.",seconds=6)
                customer.locator('[data-action="toggle-all"]').click()
                assert customer.locator(".tile-main").count()==27
                capture(customer,"02  CUSTOMER","Browse 27 service types","Explore the full service catalog, from home maintenance to professional services.","#catalogSection .head",6)
                customer.locator('[data-action="toggle-all"]').click()
                customer.locator("#accountToggle").click()
                customer.locator("#accountSelect").select_option("customer-demo")
                capture(customer,"02  CUSTOMER","Choose a demo account","Select a fictional customer. The server issues a role-scoped session.","#accountPanel",6)
                customer.locator("#accountForm button[type=submit]").click()
                customer.locator("#accountPanel").wait_for(state="hidden")
                customer.locator("#searchForm [name=category]").select_option("electrician")
                customer.locator("#searchForm [name=area]").select_option("Batticaloa Town")
                today=datetime.now(ZONE).date()
                day=next((today+timedelta(days=i)).isoformat() for i in range(1,8) if market.availability("p1",(today+timedelta(days=i)).isoformat()))
                customer.locator("#searchForm [name=date]").fill(day)
                capture(customer,"02  CUSTOMER","Filter by service, area and date","Find an electrician in Batticaloa Town with an available appointment.","#searchForm",7)
                customer.locator("#searchForm button[type=submit]").click()
                customer.locator('[data-pick="p1"]').wait_for()
                capture(customer,"02  CUSTOMER","Compare available providers","See the demo provider, area, starting price, rating and availability. Choose a provider or request nearby help.",'[data-pick="p1"]',7)
                customer.locator('[data-pick="p1"]').click()
                customer.locator("#bookingForm").wait_for()
                customer.locator('[name="slot"]').first.check()
                capture(customer,"02  CUSTOMER","Select an appointment","Available two-hour slots come from the database. The selected time is in Sri Lanka time.",".slot-group",7)
                customer.locator('[name="scope"][value="r0"]').check()
                assert "2,500" in customer.locator("#estimateTotal").inner_text()
                capture(customer,"02  CUSTOMER","Choose work and see the estimate","Select ceiling fan installation. The server-defined example estimate is LKR 2,500.","#estimateTotal",7)
                customer.locator('[name="address"]').fill("Fictional demo address, Batticaloa")
                customer.locator('[name="problem"]').fill("Install one ceiling fan in the living room.")
                capture(customer,"02  CUSTOMER","Enter the job details","Enter only fictional address and work details for this demonstration.",'#bookingForm button[type=submit]',6)
                customer.locator('#bookingForm button[type=submit]').click()
                customer.locator('[data-action="confirm-booking"]').wait_for()
                capture(customer,"02  CUSTOMER","Review before confirming","Check the service, date, area, address, work scope and estimate before saving.",'[data-action="confirm-booking"]',7)
                customer.locator('[data-action="confirm-booking"]').click()
                customer.locator("[data-cancel]").wait_for()
                with market.transaction(False) as db:
                    b=db.execute("SELECT id,status FROM bookings").fetchone()
                    bid=b["id"]
                    assert b["status"]=="accepted"
                    assert db.execute("SELECT price FROM booking_scopes WHERE booking_id=?",(bid,)).fetchone()["price"]==2500
                capture(customer,"02  CUSTOMER","Booking confirmed","The booking is saved to the shared database with a unique reference and confirmed status.",".card-grid .provider",7)
                customer.locator('[data-chat-provider="p1"]').click()
                customer.locator("#chatForm input").fill("Can you bring the necessary tools?")
                customer.locator("#chatForm button").click()
                customer.get_by_text("Can you bring the necessary tools?",exact=True).wait_for()
                capture(customer,"03  COMMUNICATION","Message the provider","The customer can send a question within FIX-ON. Messages are saved on the server.",".chatlog",6)
                provider=page()
                login(provider,"p1")
                provider.locator(f'.statusForm[data-booking="{bid}"][data-target="on_the_way"]').wait_for()
                capture(provider,"04  PROVIDER","Provider workspace","A separate electrician account sees the same confirmed booking in Active jobs.",".metrics",7)
                nav(provider,"messages")
                provider.locator('[data-thread-customer="customer-demo"]').click()
                provider.get_by_text("Can you bring the necessary tools?",exact=True).wait_for()
                provider.locator("#chatForm input").fill("Yes, I will bring the tools for the installation.")
                provider.locator("#chatForm button").click()
                provider.get_by_text("Yes, I will bring the tools for the installation.",exact=True).wait_for()
                capture(provider,"03  COMMUNICATION","Provider replies","The provider reads and replies from a different authenticated session.",".chatlog",6)
                customer.locator('[data-action="refresh-chat"]').click()
                customer.get_by_text("Yes, I will bring the tools for the installation.",exact=True).wait_for()
                capture(customer,"03  COMMUNICATION","Two-way conversation","Refresh to see the reply. This is database-backed messaging, not an automatic bot response.",".chatlog",6)
                nav(provider,"provider")
                provider.locator(f'.statusForm[data-booking="{bid}"][data-target="on_the_way"] button').click()
                provider.locator(f'.statusForm[data-booking="{bid}"][data-target="in_progress"]').wait_for()
                capture(provider,"04  PROVIDER","On the way","The provider advances the confirmed booking to On the way.",f'.statusForm[data-booking="{bid}"]',6)
                nav(customer,"my")
                customer.locator(".card-grid .provider").wait_for()
                capture(customer,"04  PROVIDER","Customer tracks status","The customer sees the updated status after refreshing the booking list.",".card-grid .provider",6)
                provider.locator(f'.statusForm[data-booking="{bid}"][data-target="in_progress"] button').click()
                complete=provider.locator(f'.statusForm[data-booking="{bid}"][data-target="completed"]')
                complete.wait_for()
                complete.locator('[name="amount"]').fill("3000")
                capture(provider,"04  PROVIDER","In progress and final amount","The provider marks work in progress, enters the agreed fictional amount of LKR 3,000 and completes the job.",f'.statusForm[data-booking="{bid}"]',7)
                complete.locator('button').click()
                complete.wait_for(state="hidden")
                capture(provider,"04  PROVIDER","Job completed","The completed job is stored with its final amount. No real payment is processed.","#screen .rolelist:last-child .provider",6)
                customer.locator('[data-action="refresh"]').click()
                customer.locator(f'.ratingForm[data-booking="{bid}"]').wait_for()
                capture(customer,"05  AFTER SERVICE","Review the completed job","The customer sees the completed booking, the final amount and the rating control.",f'.ratingForm[data-booking="{bid}"]',6)
                customer.locator(f'.ratingForm[data-booking="{bid}"] button').click()
                customer.locator(f'.ratingForm[data-booking="{bid}"]').wait_for(state="hidden")
                capture(customer,"05  AFTER SERVICE","Submit a five-star rating","The completed job can be rated once by its own customer.",".card-grid .provider",6)
                customer.locator("details summary").click()
                customer.locator('.disputeForm [name="reason"]').fill("Sample request: please review the final fitting.")
                capture(customer,"05  AFTER SERVICE","Raise a service issue","The customer can submit a fictional dispute for admin review.",".disputeForm",6)
                customer.locator('.disputeForm button').click()
                customer.locator("#alert").wait_for()
                nav(customer,"home")
                customer.locator('[data-view="apply"]').click()
                customer.locator('#applyForm [name="category"]').select_option("cleaner")
                customer.locator('#applyForm [name="area"]').select_option("Kallady")
                capture(customer,"06  ONBOARDING","Apply as a service provider","A customer can submit a fictional provider application with a service and area.","#applyForm",6)
                customer.locator('#applyForm button[type=submit]').click()
                customer.locator("#searchForm").wait_for()
                admin=page()
                login(admin,"admin-demo")
                admin.locator('[data-review-app][data-decision="approved"]').wait_for()
                capture(admin,"07  ADMIN","Admin review dashboard","The administrator sees pending provider applications and open disputes in a separate session.",".metrics",7)
                capture(admin,"07  ADMIN","Review the application","Approve or reject the fictional cleaner application. Approval creates a separate demo provider account.",'[data-review-app][data-decision="approved"]',6)
                admin.locator('[data-review-app][data-decision="approved"]').click()
                admin.locator('[data-review-app][data-decision="approved"]').wait_for(state="hidden")
                admin.locator('.resolveForm [name="decision"]').fill("Sample issue reviewed and resolved.")
                capture(admin,"07  ADMIN","Resolve a dispute","Review the reported issue, enter a resolution and save the decision.",".resolveForm",6)
                admin.locator('.resolveForm button').click()
                admin.locator('.resolveForm').wait_for(state="hidden")
                capture(admin,"07  ADMIN","Audit history","The database records administrative approval and dispute resolution for accountability.",".rolelist:last-child",7)
                with market.transaction(False) as db:
                    row=db.execute("SELECT status,rating,amount,fee FROM bookings WHERE id=?",(bid,)).fetchone()
                    assert tuple(row)==("completed",5,3000,300)
                    assert db.execute("SELECT status FROM disputes").fetchone()[0]=="resolved"
                    assert db.execute("SELECT status FROM applications").fetchone()[0]=="approved"
                    assert db.execute("SELECT COUNT(*) FROM messages").fetchone()[0]==2
                    result=dict(booking_id=bid,status=row["status"],rating=row["rating"],amount=row["amount"],fee=row["fee"],messages=2,application="approved",dispute="resolved",release="4d8da18a7cd2c641a5a5dd1d8f72f7914dc1306c")
                assert not errors,errors
                for ctx in contexts: ctx.close()
                browser.close()
                (OUT/"manifest.json").write_text(json.dumps({"scenes":scenes,"verified":result},ensure_ascii=False,indent=2))
                print("PASS: complete recorded demo",result,flush=True)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()

if __name__=="__main__":
    run()
