"""Run against a freshly started fixture. No requests leave loopback."""
import os
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(os.environ["AXIA_029_OUTPUT"])
out.mkdir(exist_ok=True, parents=True)
base = "http://127.0.0.1:3149"
stack = os.getenv("LOCAL029_WORK")
errors = []
external = []

def click(page, text):
    button=page.get_by_role("button", name=text, exact=True)
    if page.viewport_size["width"]<1100:
        button.tap()
    else:
        button.click()

def start(w, h):
    page = browser.new_page(viewport={"width":w, "height":h}, has_touch=w<1100, is_mobile=w<650)
    page.set_default_timeout(45000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    def route(request):
        if request.request.url.startswith((base+"/","blob:","data:")):
            request.continue_()
        else:
            external.append(request.request.url)
            request.abort()
    page.route("**/*", route)
    if stack:
        cookies = json.loads((Path(stack)/"sessions.json").read_text())["1"]["cookies"]
        page.context.add_cookies([{"name":k,"value":v,"url":base} for k,v in cookies.items()])
        page.goto(base+"/office")
        page.get_by_role("button",name="فتح عقد الخدمات التقنية").wait_for()
        assert page.evaluate("w => innerWidth===w && document.documentElement.scrollWidth<=w",w),w
        if w in [390,1440]:
            shot(page, "library-"+str(w))
        click(page, "فتح عقد الخدمات التقنية")
    else:
        page.goto(base)
    click(page, "أوافق على التعبئة وفتح العقد")
    page.get_by_label("مكان الاتفاق").wait_for()
    return page

def check(p):
    assert p.evaluate("w => innerWidth===w && document.documentElement.scrollWidth<=w",p.viewport_size["width"]),p.viewport_size
    assert p.evaluate("""[...document.querySelectorAll('button,input,select,textarea')]
      .filter(el=>el.offsetWidth>0).every(el=>el.offsetHeight>=44 && el.getBoundingClientRect().right<=innerWidth+1 && el.getBoundingClientRect().left>=-1)"""),p.viewport_size

def shot(p, name):
    p.evaluate("window.scrollTo(0,0)")
    p.screenshot(path=out/(name+".png"), animations="disabled")

def saved(page,n):
    page.get_by_text("حُفظت المراجعة "+str(n)+" في سجل القضية.",exact=True).wait_for()

def step(page,n):
    page.locator("#steps button").nth(n).click()

if __name__=="__main__":
  with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),headless=True)
    assert browser.new_context().request.post(base+"/api/pilot-029",data={"action":"open"}).status==403
    d = start(1440,900)
    shot(d,"desktop")
    click(d,"حفظ مراجعة")
    saved(d,1)
    m = start(390,844)
    shot(m,"mobile")
    m.get_by_label("مكان الاتفاق").fill("الجيزة")
    d.get_by_label("مكان الاتفاق").fill("الإسكندرية")
    click(d,"حفظ مراجعة")
    saved(d,2)
    click(m,"حفظ مراجعة")
    m.get_by_text("توجد مراجعة أحدث.",exact=False).wait_for()
    m.locator("summary").first.click()
    assert "الجيزة" in m.locator("details").first.inner_text() and "الإسكندرية" in m.locator("details").first.inner_text()
    shot(m,"conflict")
    m.on("dialog",lambda dialog:dialog.accept())
    click(m,"تحميل المراجعة 1 كنسخة جديدة")
    assert m.get_by_label("مكان الاتفاق").input_value()=="القاهرة"
    m.context.set_offline(True)
    click(m,"حفظ مراجعة")
    m.get_by_text("تعذّر الاتصال بالمكتب",exact=False).wait_for()
    m.context.set_offline(False)
    click(m,"حفظ مراجعة")
    saved(m,3)
    d.reload()
    if stack:
        click(d,"فتح عقد الخدمات التقنية")
    click(d,"أوافق على التعبئة وفتح العقد")
    assert d.get_by_label("مكان الاتفاق").input_value()=="القاهرة"
    print("PASS consent, desktop → touch conflict, comparison, offline retry, revision 3 → desktop",flush=True)
    step(m,1)
    m.get_by_label("الدفعة الأولى").fill("4000")
    assert m.get_by_role("button",name="حفظ مراجعة").is_disabled()
    m.get_by_label("الدفعة الأولى").fill("10000")
    step(m,2)
    m.get_by_label("آلية الاستخدام").select_option("license")
    m.get_by_label("نطاق الترخيص").fill("للعمل الداخلي")
    m.get_by_label("آلية الاستخدام").select_option("assignment")
    click(m,"إضافة حق")
    for i in range(2):
        for label,val in zip(["الحق المالي","المدى","الغرض","المدة","المكان"],
                             ["نسخ الدليل" if not i else "ترجمة الدليل","لفرعين","التدريب","سنتين","مصر"]):
            if i==1 and label=="المكان":
                assert m.get_by_role("button",name="حفظ مراجعة").is_disabled()
                assert "المكان للحق 2" in m.locator("main [role=alert]").inner_text()
            m.get_by_label(label,exact=True).nth(i).fill(val)
    click(m,"المعاينة")
    assert "ترجمة الدليل" in m.locator("article").inner_text()
    shot(m,"mobile-preview")
    click(m,"حفظ مراجعة")
    saved(m,4)
    click(m,"أرشفة Word وPDF")
    m.get_by_text("ارتبطت نسختا الاختبار",exact=False).wait_for(timeout=90000)
    shot(m,"archive")
    for ext in ["docx","pdf"]:
        title="AX-DOC-029-R4-TEST."+ext
        with m.expect_download() as download:
            click(m,title)
        download.value.save_as(out/title)
    if stack:
        for page,name in [(m,"mobile"),(d,"desktop")]:
            click(page,"الوثائق")
            page.get_by_text("AX-DOC-029-R4-TEST.pdf",exact=True).filter(visible=True).first.wait_for()
            page.get_by_text("مسودة قيد المراجعة",exact=False).filter(visible=True).first.wait_for()
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            shot(page,"documents-"+name)
            page.get_by_role("button",name="فتح المسودة المرتبطة").first.click()
            click(page,"أوافق على التعبئة وفتح العقد")
            page.get_by_text("مراجعة 4",exact=True).first.wait_for()
            click(page,"السجل")
            click(page,"الوثائق")
            click(page,"المسودات")
            reopen=page.get_by_role("button",name="فتح مسودة الخدمات التقنية",exact=False)
            reopen.first.wait_for()
            assert "لا توجد مسودات محفوظة" not in page.locator("main").inner_text()
            shot(page,"drafts-"+name)
            reopen.first.click()
            click(page,"أوافق على التعبئة وفتح العقد")
            click(page,"المعاينة")
            assert "ترجمة الدليل" in page.locator("article").inner_text()
        print("PASS integrated library, archive, persistent editor and case-bound reopen",flush=True)
    print("PASS two rights, local archive R4 and both downloads",flush=True)
    for w,h in [(320,720),(390,844),(430,932),(768,1024),(844,390),(1024,768),(1440,900)]:
        page = start(w,h)
        check(page)
        if w==768:shot(page,"tablet")
        for i in range(4):
            step(page,i)
            check(page)
        click(page,"المعاينة")
        check(page)
        assert "ترجمة الدليل" in page.locator("article").inner_text()
        click(page,"السجل")
        check(page)
        click(page,"راجح")
        click(page,"فحص السند محليًا")
        page.get_by_text("لا أستطيع",exact=False).wait_for()
        click(page,"بحث")
        page.get_by_text("لا مصادر مؤهلة مطابقة").wait_for()
        check(page)
        if w==1440:
            shot(page,"evidence")
            page.pdf(path=out/"print-test.pdf",prefer_css_page_size=True)
        print("PASS RTL, controls ≥44px high, form x4, preview, history, Rajih, search",w,h,flush=True)
        page.close()
    assert not errors,errors
    assert not external,external
    print("PASS no page errors or external requests")
    browser.close()
