"""Local HTTP integration server. Never expose demo authentication to the public."""
import argparse
import json
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
from .service import ApiError, Marketplace, CATALOG, AREAS

ROOT = Path(__file__).resolve().parents[1]
MAX_BODY = 16384

def make_server(marketplace, port=8080):
    class Handler(BaseHTTPRequestHandler):
        server_version = "FIX-ON-demo"
        sys_version = ""

        def log_message(self, fmt, *args):
            # Avoid logging URLs, tokens, customer identifiers or request bodies.
            pass

        def headers_common(self):
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Frame-Options", "DENY")

        def json_reply(self, value, status=200):
            payload=json.dumps(value,ensure_ascii=False,separators=(",",":")).encode()
            self.send_response(status)
            self.headers_common()
            self.send_header("Content-Type","application/json; charset=utf-8")
            self.send_header("Content-Length",str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def body(self):
            if self.headers.get_content_type()!="application/json":
                raise ApiError(415,"json_required")
            try:
                n=int(self.headers.get("Content-Length","0"))
            except ValueError:
                raise ApiError(400,"invalid_length")
            if not 0<n<=MAX_BODY:
                raise ApiError(413,"invalid_length")
            try:
                value=json.loads(self.rfile.read(n))
            except (UnicodeError,ValueError):
                raise ApiError(400,"invalid_json")
            if not isinstance(value,dict):
                raise ApiError(400,"object_required")
            return value

        def token(self):
            header=self.headers.get("Authorization","")
            return header[7:] if header.startswith("Bearer ") else None

        def query(self, q, name):
            values=q.get(name,[])
            if len(values)>1:
                raise ApiError(400,"invalid_query")
            return values[0] if values else None

        def local_host(self):
            host=self.headers.get("Host","")
            if host not in (f"127.0.0.1:{self.server.server_port}",f"localhost:{self.server.server_port}"):
                raise ApiError(403,"local_host_required")
            origin=self.headers.get("Origin")
            if origin and origin not in (f"http://127.0.0.1:{self.server.server_port}",f"http://localhost:{self.server.server_port}"):
                raise ApiError(403,"origin_forbidden")

        def static(self,path):
            if path=="/":
                path="/portals.html"
            if path not in ("/index.html","/connected.html","/assets/app.css","/assets/connected.js","/assets/connected.css","/portals.html","/customer.html","/worker.html","/admin.html","/assets/portals.css","/assets/portal-core.js","/assets/portal-customer.js","/assets/portal-worker.js","/assets/portal-admin.js","/assets/portal-i18n.js","/assets/brand-icon.svg","/assets/brand-lockup.svg") and not path.startswith("/assets/photos/"):
                raise ApiError(404,"not_found")
            candidate=(ROOT/path.lstrip("/")).resolve()
            if not candidate.is_relative_to(ROOT) or (path.startswith("/assets/photos/") and (not candidate.is_relative_to(ROOT/"assets"/"photos") or candidate.suffix!=".webp")) or not candidate.is_file():
                raise ApiError(404,"not_found")
            payload=candidate.read_bytes()
            self.send_response(200)
            self.headers_common()
            mime=mimetypes.guess_type(candidate.name)[0] or "application/octet-stream"
            if candidate.suffix in (".html",".js",".css"):
                mime+="; charset=utf-8"
            if path in ("/portals.html","/customer.html","/worker.html","/admin.html"):
                self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
            self.send_header("Content-Type",mime)
            self.send_header("Content-Length",str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def dispatch(self,method):
            self.local_host()
            parts=urlsplit(self.path)
            path=unquote(parts.path)
            q=parse_qs(parts.query)
            if not path.startswith("/api/"):
                if method!="GET":
                    raise ApiError(405,"method_not_allowed")
                self.static(path)
                return
            seg=path.strip("/").split("/")
            if seg[:1]!=["api"] or any(not s for s in seg):
                raise ApiError(404,"not_found")
            route=seg[1:]
            if method=="GET":
                if route==["health"]:
                    return self.json_reply({"ok":True,"demo":marketplace.demo})
                if route==["demo","accounts"]:
                    return self.json_reply(marketplace.demo_accounts())
                if len(route)==3 and route[0]=="portal" and route[1] in ("customer","provider","admin") and route[2]=="accounts":
                    return self.json_reply(marketplace.demo_accounts(route[1]))
                if route==["feed"]:
                    return self.json_reply(marketplace.public_feed())
                if route==["catalog"]:
                    return self.json_reply({"services":CATALOG,"areas":AREAS})
                if route==["providers"]:
                    return self.json_reply(marketplace.list_providers(self.query(q,"category"),self.query(q,"area")))
                if len(route)==3 and route[0]=="providers" and route[2]=="availability":
                    return self.json_reply(marketplace.availability(route[1],self.query(q,"date")))
            if method=="POST" and route==["demo","login"]:
                return self.json_reply(marketplace.demo_login(self.body().get("account_id")),201)
            if method=="POST" and len(route)==3 and route[0]=="portal" and route[1] in ("customer","provider","admin") and route[2]=="login":
                return self.json_reply(marketplace.demo_login(self.body().get("account_id"),route[1]),201)
            actor=marketplace.authenticate(self.token())
            if method=="GET":
                if route==["bookings"]:
                    return self.json_reply(marketplace.list_bookings(actor))
                if route==["customer","applications"]:
                    return self.json_reply(marketplace.customer_applications(actor))
                if route==["worker","profile"]:
                    return self.json_reply(marketplace.worker_profile(actor))
                if route==["me"]:
                    return self.json_reply(actor)
                if route==["chat"]:
                    return self.json_reply(marketplace.chat_inbox(actor))
                if route==["admin","overview"]:
                    return self.json_reply(marketplace.admin_overview(actor))
                if len(route)==3 and route[0]=="chat":
                    return self.json_reply(marketplace.chat(actor,route[1],route[2]))
            if method=="POST":
                data=self.body()
                if route==["logout"]:
                    return self.json_reply(marketplace.logout(self.token()))
                if route==["provider","online"]:
                    return self.json_reply(marketplace.provider_online(actor,data.get("online")))
                if route==["worker","schedule"]:
                    return self.json_reply(marketplace.worker_schedule(actor,data))
                if route==["worker","rate"]:
                    return self.json_reply(marketplace.worker_rate(actor,data))
                if len(route)==4 and route[:2]==["admin","providers"] and route[3]=="status":
                    return self.json_reply(marketplace.admin_provider_status(actor,route[2],data.get("enabled")))
                if route==["admin","feed"]:
                    return self.json_reply(marketplace.admin_create_post(actor,data),201)
                if len(route)==4 and route[:2]==["admin","feed"] and route[3]=="status":
                    return self.json_reply(marketplace.admin_post_status(actor,route[2],data.get("status")))
                if len(route)==3 and route[0]=="feed" and route[2]=="report":
                    return self.json_reply(marketplace.report_post(actor,route[1],data.get("reason")),201)
                if route==["bookings"]:
                    return self.json_reply(marketplace.create_booking(actor,data),201)
                if len(route)==3 and route[0]=="bookings":
                    if route[2]=="status":
                        return self.json_reply(marketplace.transition(actor,route[1],data.get("status"),data.get("amount")))
                    if route[2]=="cancel":
                        return self.json_reply(marketplace.cancel_with_reason(actor,route[1],data.get("reason")))
                    if route[2]=="rating":
                        return self.json_reply(marketplace.rate(actor,route[1],data.get("stars")))
                    if route[2]=="dispute":
                        return self.json_reply(marketplace.dispute(actor,route[1],data.get("reason")),201)
                if len(route)==3 and route[0]=="chat":
                    if "message" not in data or data["message"] is None:
                        raise ApiError(400,"message_required")
                    return self.json_reply(marketplace.chat(actor,route[1],route[2],data["message"]),201)
                if route==["applications"]:
                    return self.json_reply(marketplace.apply(actor,data.get("category"),data.get("area")),201)
                if len(route)==3 and route[0]=="applications" and route[2]=="review":
                    return self.json_reply(marketplace.review_application(actor,route[1],data.get("decision"),data.get("reason")))
                if len(route)==3 and route[0]=="disputes" and route[2]=="resolve":
                    return self.json_reply(marketplace.resolve_dispute(actor,route[1],data.get("decision")))
            raise ApiError(404,"not_found")

        def handle_request(self,method):
            try:
                self.dispatch(method)
            except ApiError as error:
                self.json_reply({"error":error.code},error.status)
            except (BrokenPipeError,ConnectionResetError):
                return
            except Exception:
                self.json_reply({"error":"internal_error"},500)

        def do_GET(self):
            self.handle_request("GET")

        def do_POST(self):
            self.handle_request("POST")

    return ThreadingHTTPServer(("127.0.0.1",port),Handler)

def main():
    parser=argparse.ArgumentParser(description="FIX-ON local backend demo")
    parser.add_argument("--database",default="fixon-demo.sqlite3")
    parser.add_argument("--port",type=int,default=8080)
    parser.add_argument("--demo",action="store_true",help="Enable fictional accounts. Local use only.")
    args=parser.parse_args()
    market=Marketplace(args.database,demo=args.demo)
    server=make_server(market,args.port)
    print(f"FIX-ON local server: http://127.0.0.1:{server.server_port} (demo={args.demo})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__=="__main__":
    main()
