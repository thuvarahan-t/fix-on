"""Real browser tests for the shared-database connected demo."""
import tempfile
import threading
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright
from backend.service import Marketplace, ZONE
from backend.server import make_server

ARTIFACTS=Path("test-results")
ARTIFACTS.mkdir(exist_ok=True)

def login(page,account):
    if page.locator("#accountPanel").is_hidden():
        page.locator("#accountToggle").click()
    page.locator("#accountSelect").select_option(account)
    page.locator("#accountForm button[type=submit]").click()
    page.locator("#accountPanel").wait_for(state="hidden")

def view(page,name):
    page.locator(f'#desktopNav [data-view="{name}"]').click()

def run():
    with tempfile.TemporaryDirectory() as tmp:
        market=Marketplace(Path(tmp)/"test.sqlite3",demo=True)
        server=make_server(market,0)
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        base=f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch()
                errors=[]
                def new_page():
                    context=browser.new_context(viewport={"width":1440,"height":1000},locale="en-LK",timezone_id="Asia/Colombo",reduced_motion="reduce")
                    p=context.new_page()
                    p.on("pageerror",lambda e: errors.append(str(e)))
                    p.goto(base+"/connected.html",wait_until="domcontentloaded")
                    p.locator("#searchForm").wait_for()
                    return p
                customer=new_page()
                assert customer.locator(".tile-main").count()==8
                customer.locator('[data-action="toggle-all"]').click()
                assert customer.locator(".tile-main").count()==27
                customer.locator('[data-action="toggle-all"]').click()
                customer.screenshot(path=str(ARTIFACTS/"connected-desktop.png"),full_page=True)
                customer.set_viewport_size({"width":390,"height":844})
                customer.screenshot(path=str(ARTIFACTS/"connected-mobile.png"),full_page=True)
                for width in (320,390,768,1440):
                    customer.set_viewport_size({"width":width,"height":900})
                    assert customer.evaluate("document.documentElement.scrollWidth<=innerWidth+2"),f"English overflow {width}"
                customer.locator('[data-language="ta"]').click()
                customer.set_viewport_size({"width":390,"height":844})
                customer.screenshot(path=str(ARTIFACTS/"connected-tamil.png"),full_page=True)
                for width in (320,390,768,1440):
                    customer.set_viewport_size({"width":width,"height":900})
                    assert customer.evaluate("document.documentElement.scrollWidth<=innerWidth+2"),f"Tamil overflow {width}"
                customer.locator('[data-language="si"]').click()
                assert customer.locator("html").get_attribute("lang")=="si"
                customer.locator('[data-language="en"]').click()
                login(customer,"customer-demo")
                customer.locator('[data-category="electrician"]').click()
                customer.locator('[data-pick="p1"]').click()
                customer.locator("#bookingForm").wait_for()
                today=datetime.now(ZONE).date()
                day=next((today+timedelta(days=i)).isoformat() for i in range(1,8) if market.availability("p1",(today+timedelta(days=i)).isoformat()))
                customer.locator("#bookingDate").fill(day)
                customer.locator('[name="slot"]').first.check()
                customer.locator('[name="scope"][value="r0"]').check()
                assert "2,500" in customer.locator("#estimateTotal").inner_text()
                customer.locator('[name="address"]').fill("Fictional demo address")
                customer.locator('[name="problem"]').fill("Demo ceiling fan installation")
                customer.locator('#bookingForm button[type=submit]').click()
                customer.locator('[data-action="confirm-booking"]').wait_for()
                customer.screenshot(path=str(ARTIFACTS/"connected-review.png"),full_page=True)
                customer.locator('[data-action="confirm-booking"]').click()
                customer.locator("[data-cancel]").wait_for()
                with market.transaction(False) as db:
                    row=db.execute("SELECT id,status FROM bookings").fetchone()
                    bid=row["id"]
                    assert row["status"]=="accepted"
                    assert db.execute("SELECT price FROM booking_scopes WHERE booking_id=?",(bid,)).fetchone()["price"]==2500
                provider=new_page()
                login(provider,"p1")
                provider.locator(f'.statusForm[data-booking="{bid}"][data-target="on_the_way"]').wait_for()
                provider.screenshot(path=str(ARTIFACTS/"connected-provider.png"),full_page=True)
                for target in ("on_the_way","in_progress"):
                    provider.locator(f'.statusForm[data-booking="{bid}"][data-target="{target}"] button').click()
                complete=provider.locator(f'.statusForm[data-booking="{bid}"][data-target="completed"]')
                complete.locator('[name="amount"]').fill("3000")
                complete.locator('button').click()
                provider.locator(f'[data-chat-customer="customer-demo"]').wait_for()
                customer.locator('[data-action="refresh"]').click()
                customer.locator(f'.ratingForm[data-booking="{bid}"] button').click()
                customer.locator(f'.ratingForm[data-booking="{bid}"]').wait_for(state="hidden")
                customer.locator("details summary").click()
                customer.locator('.disputeForm [name="reason"]').fill("Fictional test dispute")
                customer.locator('.disputeForm button').click()
                customer.locator("#alert").wait_for()
                customer.locator('[data-chat-provider="p1"]').click()
                customer.locator("#chatForm input").fill("Test chat message")
                customer.locator("#chatForm button").click()
                customer.get_by_text("Test chat message",exact=True).wait_for()
                view(provider,"messages")
                provider.locator('[data-thread-customer="customer-demo"]').click()
                provider.get_by_text("Test chat message",exact=True).wait_for()
                provider.locator("#chatForm input").fill("Test provider response")
                provider.locator("#chatForm button").click()
                provider.get_by_text("Test provider response",exact=True).wait_for()
                customer.locator('[data-action="refresh-chat"]').click()
                customer.get_by_text("Test provider response",exact=True).wait_for()
                view(customer,"home")
                customer.locator('[data-view="apply"]').click()
                customer.locator('#applyForm [name="category"]').select_option("cleaner")
                customer.locator('#applyForm button[type=submit]').click()
                customer.locator("#searchForm").wait_for()
                admin=new_page()
                login(admin,"admin-demo")
                admin.locator('[data-review-app][data-decision="approved"]').click()
                admin.locator('[data-review-app][data-decision="approved"]').wait_for(state="hidden")
                admin.locator('.resolveForm [name="decision"]').fill("Fictional resolution")
                admin.locator('.resolveForm button').click()
                admin.locator('.resolveForm').wait_for(state="hidden")
                admin.screenshot(path=str(ARTIFACTS/"connected-admin.png"),full_page=True)
                for width in (320,390,768,1440):
                    admin.set_viewport_size({"width":width,"height":900})
                    assert admin.evaluate("document.documentElement.scrollWidth<=innerWidth+2"),f"Admin overflow {width}"
                with market.transaction(False) as db:
                    row=db.execute("SELECT status,rating,amount,fee FROM bookings WHERE id=?",(bid,)).fetchone()
                    assert tuple(row)==("completed",5,3000,300)
                    assert db.execute("SELECT status FROM disputes").fetchone()[0]=="resolved"
                    assert db.execute("SELECT status FROM applications").fetchone()[0]=="approved"
                    assert db.execute("SELECT COUNT(*) FROM messages").fetchone()[0]==2
                assert not errors,errors
                browser.close()
                print("PASS: connected browser demo, server-priced scope, persistent booking, isolated role sessions, provider completion, customer rating/dispute, bidirectional chat, provider application, admin approval/resolution and responsive layout")
        finally:
            server.shutdown()
            server.server_close()
            thread.join()

if __name__=="__main__":
    run()
