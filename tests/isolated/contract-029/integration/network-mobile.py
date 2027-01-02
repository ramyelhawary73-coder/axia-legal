"""Throttle only the pilot's real HTTP calls. No mocked success or hosted target."""
from hashlib import sha256
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys
from threading import Thread
from time import monotonic, sleep

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import browser_test as ui

assert os.environ.get("AXIA_COLD_029") == "1" and ui.stack
endpoint = "/api/pilot-029"
primary = ui.base
peer = "http://127.0.0.1:3150"
scope = {"matterId": "00000000-0000-4000-8000-000000000021",
         "clientId": "00000000-0000-4000-8000-000000000031"}
save, archive, retry = "حفظ مراجعة", "أرشفة Word وPDF", "إعادة الأرشفة"
up, down, latency = 8000, 32000, .4  # bytes/s and extra seconds per API call


class Link(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if not self.path.startswith("/") or self.path.startswith("//"):
            return self.send_error(403)
        conn = HTTPConnection("127.0.0.1", 3149, timeout=20)
        try:
            conn.request("GET", self.path, headers={"Cookie": self.headers.get("Cookie", "")})
            res = conn.getresponse()
            data = res.read()
        finally:
            conn.close()
        self.send_response(res.status)
        self.send_header("Content-Type", res.getheader("Content-Type", "application/octet-stream"))
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        size = int(self.headers.get("Content-Length", 0))
        if (self.path != endpoint or self.headers.get("Origin") != ui.base
                or not self.headers.get("Cookie") or not 0 < size < 64000):
            return self.send_error(403)
        body = self.rfile.read(size)
        action = json.loads(body)["action"]
        sleep(latency + size/up)
        conn = HTTPConnection("127.0.0.1", 3149, timeout=20)
        try:
            conn.request("POST", endpoint, body, {"Origin": primary,
                         "Content-Type": "application/json", "Accept": self.headers.get("Accept", "*/*"),
                         "Cookie": self.headers["Cookie"]})
            res = conn.getresponse()
            data = res.read()
        finally:
            conn.close()
        cut = action == self.server.cut and res.status == 200
        if cut:
            self.server.cut = None
        sent = len(data)//2 if cut else len(data)
        self.server.events.append((action, res.status, sent, len(data)))
        self.send_response(res.status)
        self.send_header("Content-Type", res.getheader("Content-Type"))
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        # Close the socket while the declared body is incomplete.
        for pos in range(0, sent, 2048):
            block = data[pos:min(sent, pos+2048)]
            sleep(len(block)/down)
            self.wfile.write(block)


def run(p, link):
    def read(action="history", host=peer, **kwargs):
        res = p.context.request.post(host+endpoint, headers={"Origin": host},
                                     data={"action": action, **kwargs}, max_redirects=0)
        assert res.status == 200, res.status
        return res.body() if action == "download" else res.json()

    def history():
        result = read(**scope)
        result["files"].sort(key=lambda f: f["id"])
        return result

    def error():
        p.get_by_text("تعذّر الاتصال بالمكتب", exact=False).wait_for()
        p.locator('fieldset[aria-busy=false]').wait_for()
        ui.check(p)

    def attempt(label, action, cut=False):
        link.cut = action if cut else None
        count = len(link.events)
        start = monotonic()
        ui.click(p, label)
        p.locator('fieldset[aria-busy=true]').wait_for(timeout=2500)
        assert p.get_by_role("button", name=label, exact=True).is_disabled()
        p.locator('fieldset[aria-busy=false]').wait_for(timeout=20000)
        elapsed = round(1000*(monotonic()-start))
        events = link.events[count:]
        assert events and events[0][0] == action and all(e[1] == 200 for e in events), events
        _, _, sent, size = events[0]
        assert (sent < size) == cut and elapsed >= 1000*(latency+sent/down)
        if cut:
            error()
        print("PASS mobile", action, "cut" if cut else "full", sent, "of", size,
              "bytes, tap to idle ms", elapsed, flush=True)

    prior = history()
    rev = prior["versions"][0]["revision"]+1
    assert 5 < rev < 50
    place = "القاهرة · اختبار الهاتف "+str(rev)
    field = p.get_by_label("مكان الاتفاق")
    field.fill(place)
    p.context.set_offline(True)
    assert not p.evaluate("navigator.onLine")
    ui.click(p, save)
    error()
    assert field.input_value() == place
    ui.shot(p, "network-offline")
    p.context.set_offline(False)
    assert history() == prior
    print("PASS offline edit retained in open tab, history unchanged", flush=True)

    link.events = []
    attempt(save, "save", True)
    assert field.input_value() == place
    saved = history()
    assert saved["versions"][1:] == prior["versions"]
    latest = saved["versions"][0]
    assert latest["revision"] == rev and latest["values"]["location"] == place
    attempt(save, "save")
    ui.saved(p, rev)
    assert history() == saved
    print("PASS lost save reply retried, one new revision", rev, flush=True)

    attempt(archive, "archive", True)
    p.get_by_role("button", name=retry).wait_for()
    ui.shot(p, "network-archive")
    snapshot = history()
    pair = [f for f in snapshot["files"] if f["revision"] == rev]
    assert sorted(f["kind"] for f in pair) == ["docx", "pdf"]
    assert len(snapshot["files"]) == len(prior["files"])+2
    attempt(retry, "archive")
    assert history() == snapshot
    print("PASS lost archive reply retried, same file IDs and version", flush=True)

    downloads = []
    p.on("download", lambda item: downloads.append(item))
    for f in pair:
        attempt(f["title"], "download", True)
        assert not downloads
        with p.expect_download() as event:
            attempt(f["title"], "download")
        data = event.value.path().read_bytes()
        assert downloads.pop() == event.value and not downloads
        assert all(data == read("download", server, id=f["id"]) for server in [primary, peer])
        print("PASS sample", rev, f["kind"], sha256(data).hexdigest(), flush=True)
    assert not ui.errors and not ui.external and history() == snapshot
    ui.check(p)
    ui.shot(p, "network-recovered")
    print("PASS both truncated files blocked, retries match both servers, no page errors or external requests")


with ThreadingHTTPServer(("127.0.0.1", 0), Link) as link, sync_playwright() as pw:
    ui.base = f"http://127.0.0.1:{link.server_port}"
    link.cut, link.events = None, []
    Thread(target=link.serve_forever, daemon=True).start()
    ui.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
    try:
        run(ui.start(390, 844), link)
    finally:
        ui.browser.close()
        link.shutdown()
