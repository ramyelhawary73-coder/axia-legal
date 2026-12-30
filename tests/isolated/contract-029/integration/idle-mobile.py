"""Read-only follow-up on a restored local sample. No fixture reset or new draft."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import browser_test as ui

assert os.environ.get("AXIA_COLD_029")=="1" and ui.stack
sizes=[(390,844),(1440,900),(320,720),(430,932),(768,1024),(844,390),(1024,768)]
titles=None
with sync_playwright() as pw:
    ui.browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"))
    for width,height in sizes:
        port=3149 if width<768 or width==844 else 3150
        ui.base=f"http://127.0.0.1:{port}"
        p=ui.start(width,height)
        assert p.evaluate("getComputedStyle(document.body).direction==='rtl'")
        ui.check(p)
        if width in (390,1440):
            ui.shot(p,"mobile" if width==390 else "desktop")
        for step in range(4):
            ui.step(p,step)
            ui.check(p)
        ui.click(p,"المعاينة")
        ui.check(p)
        assert "ترجمة الدليل" in p.locator("article").inner_text()
        if width in (390,768,1440):
            ui.shot(p,{390:"mobile-preview",768:"tablet-b",1440:"desktop-preview"}[width])
        if width==1440:
            p.pdf(path=ui.out/"print-test.pdf",prefer_css_page_size=True)
        ui.click(p,"السجل")
        p.locator('fieldset[aria-busy=false]').wait_for()
        ui.check(p)
        files=sorted(p.locator("main button bdi").all_text_contents())
        if titles is None:
            titles=files
        assert files==titles and len(files)>=4
        ui.shot(p,{390:"phone-a",1440:"desktop-b"}.get(width,f"history-{width}"))
        if width==390:
            for ext in ["docx","pdf"]:
                revision=int(os.getenv("AXIA_SAMPLE_REVISION","5"))
                name=f"AX-DOC-029-R{revision}-TEST."+ext
                with p.expect_download() as download:
                    ui.click(p,name)
                download.value.save_as(ui.out/name)
        ui.click(p,"راجح")
        ui.click(p,"فحص السند محليًا")
        p.get_by_text("لا أستطيع",exact=False).wait_for()
        ui.click(p,"بحث")
        p.get_by_text("لا مصادر مؤهلة مطابقة").wait_for()
        ui.check(p)
        if width==1440:
            ui.shot(p,"evidence")
        p.close()
        print("PASS RTL, 44px, form, preview, history, Rajih, search",port,width,height,flush=True)
    assert not ui.errors and not ui.external
    print("PASS same archive on seven viewports, mobile downloads, no external requests or page errors")
    ui.browser.close()
