"""Exercise a real partial Storage failure and lost browser acknowledgement in the isolated local stack."""
from pathlib import Path
import os
import sys
import subprocess
import time
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import browser_test as test
from playwright.sync_api import sync_playwright

assert os.getenv("AXIA_FULL_029")=="1"
def sql(query):
    return subprocess.check_output(["docker","exec","supabase_db_cold029" if os.getenv("AXIA_COLD_029")=="1" else "supabase_db_duo029","psql","-U","postgres","-v","ON_ERROR_STOP=1","-Atc",query],text=True).strip()

def counts():
    return sql("""select (select count(*) from public.documents),(select count(*) from storage.objects),
        (select count(*) from private.review_uploads where abandoned_at is not null and cleaned_at is null)""")

def wait_clean(before):
    for _ in range(50):
        if counts()==before:return
        time.sleep(.2)
    raise AssertionError(counts())

click=test.click
with sync_playwright() as pw:
    test.browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),headless=True)
    mobile=test.start(390,844)
    before=counts()
    docs,objects,waiting=map(int,before.split("|"))
    assert docs==objects and docs>=2 and not waiting
    expected=f"{docs+2}|{docs+2}|0"
    abandoned=int(sql("select count(*) from private.review_uploads where abandoned_at is not null"))
    rev=int(sql("select max(revision) from legal_drafts where matter_id='00000000-0000-4000-8000-000000000021'"))+1
    mobile.get_by_label("مكان الاتفاق").fill("القاهرة التجريبية "+str(rev))
    click(mobile,"حفظ مراجعة")
    test.saved(mobile,rev)
    # Only in the disposable stack, refuse PDF inserts. Word can finish independently.
    sql("""create policy fault_029_pdf on storage.objects as restrictive for insert to authenticated
        with check(bucket_id<>'legal-documents' or name not like '%/029-%.pdf')""")
    try:
        click(mobile,"أرشفة Word وPDF")
        mobile.get_by_text("لم يتأكد اكتمال الأرشفة",exact=False).wait_for()
        test.check(mobile)
        test.shot(mobile,"retry-mobile")
        assert int(sql("select count(*) from private.review_uploads where abandoned_at is not null"))==abandoned+1
        wait_clean(before)
        print("PASS rejected PDF, failed job quarantined and cleaned, prior pair retained",flush=True)
    finally:
        sql("drop policy fault_029_pdf on storage.objects")
    desktop=test.start(1440,900)
    test.shot(desktop,"desktop")
    lost=[]
    def lose(route):
        if route.request.post_data_json.get("action")=="archive" and not lost:
            result=route.fetch()
            assert result.status==200
            lost.append(True)
            route.abort()
        else:route.continue_()
    mobile.route("**/api/pilot-029",lose)
    click(mobile,"إعادة الأرشفة")
    mobile.get_by_text("تعذّر الاتصال بالمكتب",exact=False).wait_for()
    assert lost and counts()==expected
    click(mobile,"إعادة الأرشفة")
    mobile.get_by_text("ارتبطت نسختا الاختبار",exact=False).wait_for()
    assert counts()==expected
    test.shot(mobile,"restored-mobile")
    click(desktop,"السجل")
    desktop.get_by_role("button",name=f"AX-DOC-029-R{rev}-TEST.pdf",exact=True).wait_for()
    desktop.locator("fieldset[aria-busy=false]").wait_for()
    test.shot(desktop,"restored-desktop")
    for ext in ["docx","pdf"]:
        title=f"AX-DOC-029-R{rev}-TEST."+ext
        with mobile.expect_download() as download:click(mobile,title)
        download.value.save_as(test.out/title)
    assert not test.errors and not test.external
    print("PASS lost acknowledgement, retry reused both files, desktop history + touch downloads R"+str(rev))
    test.browser.close()
