"""Two disposable Next servers. Requires local rootless Docker and the cold029 CLI project."""
from concurrent.futures import ThreadPoolExecutor
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request

root=Path(os.environ["LOCAL029_WORK"]).resolve()
app=Path(__file__).resolve().parents[1]
stage=root/"runtime"
image="axia-029-runtime:cold"
ports=("3149","3150")
label="axia.test=cold029"
network="supabase_network_cold029"
if (root.name!="cold029" or os.getenv("AXIA_COLD_029")!="1" or os.getenv("VERCEL")
    or os.getenv("NEXT_PUBLIC_SUPABASE_URL")):
    raise RuntimeError("Isolated local test environment required")

def docker(*args):
    return subprocess.check_output(["docker",*args],text=True).strip()

def setup():
    # Minimal filesystem. Only public runtime libraries and application code are mounted.
    data=io.BytesIO()
    with tarfile.open(fileobj=data,mode="w") as tar:
        for name in ("tmp","lib","lib64","usr","usr/bin","etc","work","office","python"):
            item=tarfile.TarInfo(name)
            item.mode=0o755
            item.type=tarfile.DIRTYPE
            tar.addfile(item)
        for name,dest in [("lib64/ld-linux-x86-64.so.2","/lib/x86_64-linux-gnu/ld-linux-x86-64.so.2"),("usr/lib","/lib")]:
            item=tarfile.TarInfo(name)
            item.type=tarfile.SYMTYPE
            item.linkname=dest
            tar.addfile(item)
        for name,body in [("etc/passwd",b"axia:x:1000:1000:axia:/tmp:/bin/false\n"),("etc/group",b"axia:x:1000:\n")]:
            item=tarfile.TarInfo(name)
            item.size=len(body)
            tar.addfile(item,io.BytesIO(body))
    subprocess.run(["docker","import","-",image],input=data.getvalue(),check=True)
    stage.mkdir(exist_ok=False)
    source=app/".next"/"standalone"
    if any(p.name.startswith(".env") for p in source.rglob("*")):
        raise RuntimeError("Do not mount env files")
    shutil.copytree(source,stage,dirs_exist_ok=True,symlinks=True)
    target=stage/"tests/isolated/contract-029"
    shutil.copytree(app/".next/static",target/".next/static",dirs_exist_ok=True)
    # Prepare only system font metadata once, outside the container boot path.
    # No document, user profile or application cache is part of the index.
    with tempfile.TemporaryDirectory() as home:
        subprocess.run(["fc-list"],env={"HOME":home,"PATH":os.environ["PATH"]},
                       stdout=subprocess.DEVNULL,check=True,timeout=60)
        for font in (Path(home)/".cache/fontconfig").glob("*-*.cache-[0-9]*"):
            if font.is_file() and not font.is_symlink():
                (target/"font-index").mkdir(exist_ok=True)
                shutil.copyfile(font,target/"font-index"/font.name)
    for f in [app/"worker.mjs",app/"export.py",app/"officekit.py",app/"integration/container-server.mjs"]:
        shutil.copyfile(f,target/f.name)
    for p in [stage,*stage.rglob("*")]:
        if not p.is_symlink():
            p.chmod(0o755 if p.is_dir() else 0o644)
    if not (target/"server.js").is_file():
        raise RuntimeError("Expected a standalone Next build")

def spec(port):
    if port not in ports:
        raise ValueError("Invalid test replica")
    return "axia-cold-"+port

def args(port):
    office=Path(os.environ["LIBREOFFICE_PROGRAM"]).resolve().parent
    mounts=[("/usr/lib/x86_64-linux-gnu","/lib/x86_64-linux-gnu"),
        (shutil.which("node"),"/usr/bin/node"),(sys.base_prefix,"/python"),
        (office,"/office"),(stage,"/work")]
    for f in ["/usr/bin/fc-list","/etc/fonts","/usr/share/fontconfig","/usr/share/fonts","/usr/share/zoneinfo",
              "/usr/share/mime","/usr/share/locale","/usr/share/hunspell"]:
        if Path(f).exists():
            mounts.append((f,f))
    opts=["--label",label,"--read-only","--user","1000:1000","--cap-drop=ALL",
          "--security-opt=no-new-privileges","--tmpfs","/tmp:rw,nosuid,nodev,mode=1777,size=256m",
          "-w","/work/tests/isolated/contract-029"]
    for src,dst in mounts:
        opts.extend(["--mount",f"type=bind,src={src},dst={dst},readonly"])
    env={"PATH":"/usr/bin:/python/bin","LANG":"C.UTF-8","HOME":"/tmp/.axia-029-fonts-"+port,
         "LIBREOFFICE_PROGRAM":"/office/program","NEXT_TELEMETRY_DISABLED":"1",
         "AXIA_PREPARE_029":"1","AXIA_TEST_PORT":port,"PORT":port,"HOSTNAME":"0.0.0.0",
         "NEXT_PUBLIC_SUPABASE_URL":"http://127.0.0.1:54321","AXIA_CONTROL_CENTER_ENABLED":"1","NODE_ENV":"production"}
    for k,v in env.items():
        opts.extend(["-e",k+"="+v])
    return opts

def start(port):
    name=spec(port)
    config=dict(line.split("=",1) for line in (root/"status.env").read_text().splitlines() if "=" in line)
    if config["API_URL"]!='"http://127.0.0.1:54321"' or ":54321" not in docker("port","supabase_kong_cold029","8000/tcp"):
        raise RuntimeError("Expected local CLI gateway")
    env=dict(os.environ,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=config["ANON_KEY"].strip('"'))
    subprocess.run(["docker","run","-d","--name",name,"--network",network,
        "-p",f"127.0.0.1:{port}:{port}",*args(port),"-e","NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
        image,"node","container-server.mjs"],check=True,env=env,stdout=subprocess.DEVNULL)

def wait_ready(port):
    until=time.monotonic()+90
    announced=False
    while time.monotonic()<until:
        if not announced:
            log=subprocess.run(["docker","logs",spec(port)],text=True,capture_output=True,check=True)
            ready=next((line for line in log.stdout.splitlines() if line.startswith("029 local converters ready ms ")),None)
            if ready is None:
                if docker("inspect","--format","{{.State.Running}}",spec(port))!="true":
                    raise RuntimeError("Container startup failed")
                time.sleep(.5)
                continue
            print("converter",port,"ms",int(ready.split()[-1]),flush=True)
            announced=True
        try:
            with urllib.request.urlopen("http://127.0.0.1:"+port+"/office",timeout=2) as res:
                if res.status==200:
                    return
        except OSError:
            pass
        time.sleep(.25)
    raise RuntimeError("Local server not ready")

def stop(port,crash=False):
    name=spec(port)
    meta=json.loads(docker("inspect",name))[0]
    if meta["Config"]["Labels"].get("axia.test")!="cold029" or meta["Config"]["Image"]!=image:
        raise RuntimeError("Unexpected container")
    if meta["State"]["Running"]:
        if crash:
            docker("kill","--signal","KILL",meta["Id"])
        else:
            docker("stop","--time","5",meta["Id"])
    docker("rm",meta["Id"])

def describe():
    entries=[]
    for port in ports:
        meta=json.loads(docker("inspect",spec(port)))[0]
        addr=meta["NetworkSettings"]["Networks"][network]["IPAddress"]
        assert meta["State"]["Running"] and meta["HostConfig"]["ReadonlyRootfs"] and addr
        assert not any(m["RW"] for m in meta["Mounts"] if m["Type"]=="bind")
        assert "/tmp" in meta["HostConfig"]["Tmpfs"]
        assert meta["HostConfig"]["PortBindings"][port+"/tcp"]==[{"HostIp":"127.0.0.1","HostPort":port}]
        assert not any(v.split("=")[0] in {"SERVICE_ROLE_KEY","JWT_SECRET","DATABASE_URL"} for v in meta["Config"]["Env"])
        entries.append((meta["Id"],meta["State"]["Pid"],addr,meta["NetworkSettings"]["SandboxID"]))
    assert all(a and b and a!=b for a,b in zip(*entries))
    print("PASS two read-only containers, distinct IDs, processes, IPs and network namespaces, private tmpfs",flush=True)

def workers(port):
    # Observe the test container without making an HTTP request or priming the app.
    meta=json.loads(docker("inspect",spec(port)))[0]
    if meta["Config"]["Labels"].get("axia.test")!="cold029" or meta["Config"]["Image"]!=image:
        raise RuntimeError("Not a local replica")
    code=r"""
from pathlib import Path
import json
ids=[]
for p in Path("/proc").glob("[0-9]*"):
    try:
        args=(p/"cmdline").read_bytes().split(bytes([0]))
        if len(args)>=3 and args[1].endswith(b"/export.py") and args[2]==b"--worker":
            ids.append(p.name+"-"+(p/"stat").read_text().split()[21])
    except FileNotFoundError:
        continue
print(json.dumps(ids))
"""
    return {"container":meta["Id"],"processes":json.loads(docker("exec",meta["Id"],"python3","-c",code))}

if __name__=="__main__":
    action=sys.argv[1]
    if action=="setup":
        setup()
    elif action=="crash-secondary":
        stop("3150",crash=True)
    elif action=="start-secondary":
        start("3150")
        wait_ready("3150")
        describe()
    elif action in ("start","recreate"):
        if action=="recreate":
            for p in ports:
                stop(p)
        begin=time.monotonic()
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(start,ports))
            list(pool.map(wait_ready,ports))
        describe()
        print("READY ms",round(1000*(time.monotonic()-begin)),flush=True)
    elif action=="stop":
        for p in ports:
            stop(p)
    elif action=="workers":
        print(json.dumps([workers(port) for port in ports]))
    elif action=="check":
        describe()
    elif action=="probe":
        subprocess.run(["docker","run","--rm","--network","none",*args("3149"),image,
          "node","--input-type=module","-e",'''
import {execFileSync} from "node:child_process";
import {mkdirSync} from "node:fs";
mkdirSync(process.env.HOME,{recursive:true});
execFileSync("fc-list",[],{stdio:"ignore"});
const result=execFileSync("python3",["export.py","--worker"],{input:JSON.stringify({warning:"TEST",number:"0",revision:0,sections:[]})+"\\n",env:{...process.env,LD_LIBRARY_PATH:process.env.LIBREOFFICE_PROGRAM,SAL_USE_VCLPLUGIN:"svp"},stdio:["pipe","pipe","inherit"]});
if(!JSON.parse(result).pdf.startsWith("JVBER"))throw Error("Invalid render");
console.log("PASS renderer");
'''],check=True)
    else:
        raise ValueError("Unknown action")
