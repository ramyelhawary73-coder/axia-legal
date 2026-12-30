"""Mobile and desktop contexts using different AXIA listeners and the same authorized matter."""
import os
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import browser_test as test
from playwright.sync_api import sync_playwright

assert os.getenv("AXIA_FULL_029")=="1"
with sync_playwright() as pw:
    test.browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),headless=True)
    phone=test.start(390,844)
    test.click(phone,"السجل")
    phone.locator('fieldset[aria-busy=false]').wait_for()
    test.check(phone)
    test.shot(phone,"phone-a")
    titles=phone.locator("main button bdi").all_text_contents()
    assert len(titles)>=4
    test.base="http://127.0.0.1:3150"
    desktop=test.start(1440,900)
    test.click(desktop,"السجل")
    desktop.locator('fieldset[aria-busy=false]').wait_for()
    test.check(desktop)
    assert sorted(desktop.locator("main button bdi").all_text_contents())==sorted(titles)
    test.shot(desktop,"desktop-b")
    print("PASS mobile 3149 and desktop 3150 see the same",len(titles),"archive items",flush=True)
    tablet=test.start(768,1024)
    test.click(tablet,"المعاينة")
    test.check(tablet)
    test.shot(tablet,"tablet-b")
    assert "ترجمة الدليل" in tablet.locator("article").inner_text()
    assert not test.errors and not test.external
    print("PASS tablet 3150 preview and touch controls without external traffic")
    test.browser.close()
