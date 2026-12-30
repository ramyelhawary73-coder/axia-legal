"""Local provisioning boundary. Issue one scoped, short-lived identity to a sandboxed process."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import time
import uuid
import jwt

parser=argparse.ArgumentParser()
parser.add_argument("role",choices=["clean","verify"])
parser.add_argument("--once",action="store_true")
parser.add_argument("--check",action="store_true")
args=parser.parse_args()
root=Path(os.environ["LOCAL029_WORK"]).resolve()
if os.environ.get("VERCEL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL"):
    raise RuntimeError("Local CLI only")
project="cold029" if os.getenv("AXIA_COLD_029")=="1" else "duo029" if os.getenv("AXIA_FULL_029")=="1" else "local029"
ports=subprocess.check_output(["docker","port","supabase_db_"+project,"5432/tcp"],text=True)
config=dict(line.split("=",1) for line in (root/"status.env").read_text().splitlines() if "=" in line)
if ":54322" not in ports or config["API_URL"]!='"http://127.0.0.1:54321"':
    raise RuntimeError("Unexpected stack")
now=int(time.time())
token=jwt.encode({"role":"ax029_"+args.role,"sub":str(uuid.uuid4()),"iss":"supabase",
                  "iat":now,"exp":now+1800},config["JWT_SECRET"].strip('"'),algorithm="HS256")
cred={"anon":config["ANON_KEY"].strip('"'),"token":token,"mode":args.role,"once":args.once,"check":args.check}
if args.check:
    cred["sample"]=subprocess.check_output(["docker","exec","supabase_db_"+project,"psql","-U","postgres","-Atc",
      "select storage_path from documents where archived_at is null order by id limit 1"],text=True).strip()
    if not cred["sample"]:
        raise RuntimeError("A published test pair is required")
script=Path(__file__).with_name("reconcile.mjs").resolve()
node=shutil.which("node")
r,w=os.pipe()
os.write(w,json.dumps(cred).encode())
os.close(w)
if r==0:
    os.set_inheritable(0,True)
else:
    os.dup2(r,0,inheritable=True)
    os.close(r)
os.chdir("/tmp")
os.execve(node,[node,"--permission",str(script)],{"LANG":"C.UTF-8"})
