"""Capture live queue feedback while fifteen independent local jobs are running."""
import os
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import browser_test as ui

assert os.getenv("AXIA_COLD_029") == "1" and os.getenv("AXIA_FULL_029") == "1" and ui.stack


def run(width, height):
    p = ui.start(width, height)
    p.get_by_label("مكان الاتفاق").fill(f"القاهرة · اختبار الدور {width}")
    ui.click(p, "حفظ مراجعة")
    p.get_by_text("في سجل القضية.", exact=False).wait_for()
    p.evaluate("""() => {
      window.phases = [];
      new MutationObserver(entries => {
        const bar = document.querySelector('[role=status][data-phase]');
        if(bar && window.phases.at(-1) !== bar.dataset.phase) window.phases.push(bar.dataset.phase);
      }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-phase']});
    }""")
    with subprocess.Popen(["node", "integration/concurrency.mjs", "--queue-ui", "--fresh-matters"],
                          stdout=subprocess.PIPE, text=True) as load:
        assert load.stdout.readline().strip() == "START foreground queue test"
        try:
            p.wait_for_timeout(180)
            ui.click(p, "أرشفة Word وPDF")
            bar = p.locator('[role=status][data-phase=waiting]')
            bar.wait_for(timeout=8000)
            assert "طابور التصدير" in bar.inner_text()
            assert p.get_by_role("button", name="أرشفة Word وPDF", exact=True).is_disabled()
            ui.shot(p, f"queue-{width}")
            ui.check(p)
            p.get_by_text("ارتبطت نسختا الاختبار", exact=False).wait_for(timeout=20000)
            phases = p.evaluate("window.phases")
            assert phases == ["sending","waiting","preparing","verifying","refreshing"], phases
            assert p.locator("[data-phase]").count() == 0
            ui.check(p)
            ui.shot(p, f"done-{width}")
            print("PASS UI", width, *phases, "complete and controls restored", flush=True)
        finally:
            for line in load.stdout:
                if line.startswith(("phase ", "concurrency ", "PASS screen")):
                    print(line.strip(), flush=True)
            assert load.wait(timeout=30) == 0
    p.close()


with sync_playwright() as pw:
    ui.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
    assert sys.argv[1:] in ([], ["--desktop"], ["--phone"])
    if "--desktop" not in sys.argv:
        run(390, 844)
    if "--phone" not in sys.argv:
        run(1440, 900)
    assert not ui.errors and not ui.external
    ui.browser.close()
