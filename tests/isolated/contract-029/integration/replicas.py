"""Two disposable Next servers. Requires local rootless Docker and the cold029 CLI project."""
from concurrent.futures import ThreadPoolExecutor
from base64 import b64decode
import re
import http.client
import socket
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
import math
import urllib.request

root=Path(os.environ["LOCAL029_WORK"]).resolve()
app=Path(__file__).resolve().parents[1]
stage=root/"runtime"
image="axia-029-runtime:cold"
ports=("3149","3150")
# A separate port pair permits startup-only sampling without waking idle servers.
sampling="--startup-sample" in sys.argv
def listener(port):
    return str(int(port)+12) if sampling else port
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
    for f in [app/"worker.mjs",app/"export.py",app/"officekit.py",app/"review_pdf.py",app/"integration/compile-cache.mjs",app/"integration/container-server.mjs"]:
        shutil.copyfile(f,target/f.name)
    subprocess.run([sys.executable,"-c","from pathlib import Path; from export import prepare_styles; "
                    "import sys; prepare_styles(Path(sys.argv[1]))",str(target)],cwd=app,check=True)
    # The local PDF backend uses a small, deterministic Latin/Arabic font set.
    # Keep the original font index available for the OfficeKit comparison path.
    fonts=target/"review-fonts"
    fonts.mkdir()
    for family,styles in [("liberation/LiberationSans",["Regular","Bold"]),
                          ("noto/NotoSansArabic",["Regular","Bold"])]:
        for style in styles:
            font=Path("/usr/share/fonts/truetype")/(family+"-"+style+".ttf")
            shutil.copyfile(font,fonts/font.name)
    (target/"review-fonts.conf").write_text(
        "<fontconfig><dir>/work/tests/isolated/contract-029/review-fonts</dir>"
        "<cachedir prefix='xdg'>fontconfig</cachedir></fontconfig>")
    for p in [stage,*stage.rglob("*")]:
        if not p.is_symlink():
            p.chmod(0o755 if p.is_dir() else 0o644)
    if not (target/"server.js").is_file():
        raise RuntimeError("Expected a standalone Next build")
    if fast_pdf():
        compile_cache()

def spec(port):
    if port not in ports:
        raise ValueError("Invalid test replica")
    return ("axia-quick-" if sampling else "axia-cold-")+port

def fast_pdf():
    backend=os.getenv("AXIA_PDF_029","pango")
    if backend not in ("pango","officekit"):
        raise ValueError("Unknown local PDF backend")
    return backend=="pango"

class Engine(http.client.HTTPConnection):
    """The fixed local Docker socket only. Never exposed to application containers."""
    def connect(self):
        if os.getenv("DOCKER_HOST","unix:///var/run/docker.sock")!="unix:///var/run/docker.sock" or os.getenv("DOCKER_CONTEXT","default")!="default":
            raise RuntimeError("Default local Docker engine required")
        self.sock=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
        self.sock.settimeout(self.timeout)
        self.sock.connect("/var/run/docker.sock")

def engine(path,body=None,raw=False):
    client=Engine("localhost",timeout=20)
    try:
        client.request("GET" if body is None else "POST","/v1.48/containers/"+path,
                       None if body is None else json.dumps(body),{"Content-Type":"application/json"})
        res=client.getresponse()
        data=res.read()
        if res.status not in (200,201,204):
            raise RuntimeError(f"Local Docker API returned {res.status}")
        return data if raw or not data else json.loads(data)
    finally:
        client.close()

def settings(port):
    mounts=[("/usr/lib/x86_64-linux-gnu","/lib/x86_64-linux-gnu"),
        (shutil.which("node"),"/usr/bin/node"),(sys.base_prefix,"/python"),(stage,"/work")]
    if not fast_pdf():
        mounts.append((Path(os.environ["LIBREOFFICE_PROGRAM"]).resolve().parent,"/office"))
        for f in ["/usr/bin/fc-list","/etc/fonts","/usr/share/fontconfig","/usr/share/fonts","/usr/share/zoneinfo",
                  "/usr/share/mime","/usr/share/locale","/usr/share/hunspell"]:
            if Path(f).exists():
                mounts.append((f,f))
    env={"PATH":"/usr/bin:/python/bin","LANG":"C.UTF-8","HOME":"/tmp/.axia-029-fonts-"+port,
         "LIBREOFFICE_PROGRAM":"/office/program","NEXT_TELEMETRY_DISABLED":"1",
         "AXIA_PREPARE_029":"1","AXIA_TEST_PORT":port,"PORT":port,"HOSTNAME":"0.0.0.0",
         "NEXT_PUBLIC_SUPABASE_URL":"http://127.0.0.1:54321","AXIA_CONTROL_CENTER_ENABLED":"1","NODE_ENV":"production"}
    if os.getenv("AXIA_BATCH_READ_029")=="1":
        env["AXIA_BATCH_READ_029"]="1"
    if fast_pdf():
        # Both replicas and their Python renderers share this four-vCPU fixture.
        # Bound V8 background threads in the build probe and at runtime alike.
        env["NODE_OPTIONS"]="--v8-pool-size=1"
        env["AXIA_PDF_029"]="pango"
        if (stage/"bytecode").is_dir():
            env["NODE_COMPILE_CACHE"]="/work/bytecode"
    return env,mounts

def offline_args():
    env,mounts=settings("3149")
    opts=["--read-only","--user","1000:1000","--cap-drop=ALL","--security-opt=no-new-privileges",
          "--tmpfs","/tmp:rw,nosuid,nodev,mode=1777,size=256m","-w","/work/tests/isolated/contract-029"]
    for k,v in env.items():
        opts.extend(["-e",k+"="+v])
    for src,dst in mounts:
        opts.extend(["--mount",f"type=bind,src={src},dst={dst},readonly"])
    return opts

def compile_cache():
    # Only V8 bytecode created from this build and Node version. The disposable
    # producer has no network or credentials and cannot write to the host.
    output=subprocess.check_output(["docker","run","--rm","--network","none",*offline_args(),
        "-e","NODE_COMPILE_CACHE=/tmp/bytecode",image,"node","compile-cache.mjs"],timeout=90,text=True)
    count=0
    cache=stage/"bytecode"
    cache.mkdir()
    cache.chmod(0o755)
    for line in output.splitlines():
        if not line.startswith("cached "):
            continue
        _,name,data=line.split()
        if not re.fullmatch(r"v[0-9a-zA-Z_.-]+/[0-9a-f]+",name):
            raise ValueError("Unexpected bytecode path")
        path=cache/name
        path.parent.mkdir(exist_ok=True)
        path.parent.chmod(0o755)
        path.write_bytes(b64decode(data,validate=True))
        path.chmod(0o644)
        count+=1
    if not count:
        raise ValueError("No compile cache produced")
    print("PASS offline Node compile cache",count,flush=True)

def gateway():
    config=dict(line.split("=",1) for line in (root/"status.env").read_text().splitlines() if "=" in line)
    port=engine("supabase_kong_cold029/json")["NetworkSettings"]["Ports"]["8000/tcp"]
    if config["API_URL"]!='"http://127.0.0.1:54321"' or not any(v["HostPort"]=="54321" for v in port):
        raise RuntimeError("Expected local CLI gateway")
    return config["ANON_KEY"].strip('"')

def start(port,key):
    name=spec(port)
    env,mounts=settings(port)
    env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]=key
    tcp=port+"/tcp"
    host={"NetworkMode":network,"ReadonlyRootfs":True,"CapDrop":["ALL"],
          "SecurityOpt":["no-new-privileges"],"Tmpfs":{"/tmp":"rw,nosuid,nodev,mode=1777,size=256m"},
          "Mounts":[{"Type":"bind","Source":str(src),"Target":dst,"ReadOnly":True} for src,dst in mounts],
          "PortBindings":{tcp:[{"HostIp":"127.0.0.1","HostPort":listener(port)}]}}
    created=engine("create?name="+name,{"Image":image,"Cmd":["node","container-server.mjs"],
        "User":"1000:1000","WorkingDir":"/work/tests/isolated/contract-029","Labels":{"axia.test":"cold029"},
        "ExposedPorts":{tcp:{}},"HostConfig":host,"Env":[k+"="+v for k,v in env.items()]})
    engine(created["Id"]+"/start",{})

def wait_ready(port):
    started=time.monotonic()
    until=started+90
    while time.monotonic()<until:
        try:
            with urllib.request.urlopen("http://127.0.0.1:"+listener(port)+"/office",timeout=10) as res:
                if res.status==200 and "جارٍ فتح المكتب المحلي".encode() in res.read():
                    print("office",port,"ms",round(1000*(time.monotonic()-started)),flush=True)
                    break
        except (OSError,http.client.HTTPException):
            time.sleep(.08)
    else:
        raise RuntimeError("Local server not ready")
    # HTTP readiness alone cannot certify a successful conversion.
    log=engine(spec(port)+"/logs?stdout=1&tail=30",raw=True)
    match=re.search(rb"029 local converters ready ms (\d+)\n",log)
    if not match:
        raise RuntimeError("Missing converter readiness")
    print("converter",port,"ms",int(match[1]),flush=True)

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
    metadata=[engine(spec(port)+"/json") for port in ports]
    assert len(metadata)==2
    for port,meta in zip(ports,metadata):
        assert meta["Name"]=="/"+spec(port)
        addr=meta["NetworkSettings"]["Networks"][network]["IPAddress"]
        assert meta["State"]["Running"] and meta["HostConfig"]["ReadonlyRootfs"] and addr
        assert not any(m["RW"] for m in meta["Mounts"] if m["Type"]=="bind")
        assert "/tmp" in meta["HostConfig"]["Tmpfs"]
        assert meta["HostConfig"]["PortBindings"][port+"/tcp"]==[{"HostIp":"127.0.0.1","HostPort":listener(port)}]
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
    if sampling and action not in ("start","stop","check"):
        raise ValueError("Only readiness probes allowed")
    if action=="setup":
        setup()
    elif action=="crash-secondary":
        stop("3150",crash=True)
    elif action=="start-secondary":
        start("3150",gateway())
        wait_ready("3150")
        describe()
    elif action in ("start","recreate"):
        if action=="recreate":
            for p in ports:
                stop(p)
        begin=time.monotonic()
        key=gateway()
        def boot(port):
            start(port,key)
            print("started",port,"ms",round(1000*(time.monotonic()-begin)),flush=True)
            return pool.submit(wait_ready,port)
        with ThreadPoolExecutor(max_workers=4) as pool:
            checks=list(pool.map(boot,ports))
            describe()
            for task in checks:
                task.result()
        elapsed=time.monotonic()-begin
        print("READY ms",math.ceil(1000*elapsed),flush=True)
        if "--strict-start" in sys.argv and elapsed>=5:
            raise SystemExit("Initial readiness exceeded the 5s limit")
    elif action=="stop":
        for p in ports:
            stop(p)
    elif action=="workers":
        print(json.dumps([workers(port) for port in ports]))
    elif action=="check":
        describe()
    elif action=="probe":
        opts=offline_args()
        subprocess.run(["docker","run","--rm","--network","none",*opts,image,
          "node","--input-type=module","-e",'''
import {execFileSync} from "node:child_process";
import {mkdirSync} from "node:fs";
mkdirSync(process.env.HOME,{recursive:true});
if(process.env.AXIA_PDF_029!=="pango")execFileSync("fc-list",[],{stdio:"ignore"});
const result=execFileSync("python3",["export.py","--worker"],{input:JSON.stringify({warning:"TEST",number:"0",revision:0,sections:[]})+"\\n",env:{...process.env,LD_LIBRARY_PATH:process.env.LIBREOFFICE_PROGRAM,SAL_USE_VCLPLUGIN:"svp"},stdio:["pipe","pipe","inherit"]});
if(!JSON.parse(result).pdf.startsWith("JVBER"))throw Error("Invalid render");
console.log("PASS renderer");
'''],check=True)
    else:
        raise ValueError("Unknown action")
