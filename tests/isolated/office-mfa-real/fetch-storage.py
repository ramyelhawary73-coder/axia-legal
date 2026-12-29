import json,urllib.request,pathlib,hashlib,tarfile,concurrent.futures
repo='supabase/storage-api';digest='sha256:8f347ba181d882fc166469ecd6cdadbc9df396ed6fc2c680cfc7d381348fdc33'
token=json.load(urllib.request.urlopen('https://auth.docker.io/token?service=registry.docker.io&scope=repository:'+repo+':pull',timeout=25))['token']
def req(path,accept='application/octet-stream'):
 return urllib.request.urlopen(urllib.request.Request('https://registry-1.docker.io/v2/'+repo+'/'+path,headers={'Authorization':'Bearer '+token,'Accept':accept}),timeout=180)
with req('manifests/'+digest,'application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json') as r:data=r.read()
assert hashlib.sha256(data).hexdigest()==digest.split(':')[1];m=json.loads(data)
def layer(x):
 d=x['digest'];p=pathlib.Path('blobs')/d.split(':')[1]
 if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest()!=d.split(':')[1]:
  with req('blobs/'+d) as r,p.open('wb') as f:
   h=hashlib.sha256()
   while chunk:=r.read(1024*1024):h.update(chunk);f.write(chunk)
  assert h.hexdigest()==d.split(':')[1]
 with tarfile.open(p) as tf:
  app=[x for x in tf if x.name.lstrip('./').startswith('app/')]
  print(d[:25], 'app members',len(app),'sample',[x.name for x in app[:5]],flush=True)
 return p
# Only extract app from official layers after digest verification; no OS or entrypoint scripts.
layers=m['layers'][2:]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: paths=list(pool.map(layer,layers))
dest=pathlib.Path('storage-image');dest.mkdir(exist_ok=True)
for p in paths:
 with tarfile.open(p) as tf:
  for x in tf:
   if x.name.lstrip('./').startswith('app/') and not pathlib.PurePosixPath(x.name).name.startswith('.wh.'):
    try:tf.extract(x,dest,filter='data')
    except (tarfile.FilterError,FileExistsError) as e:print('skip nonlocal image link',x.name,flush=True)
print('storage app extracted', (dest/'app/dist/start/server.js').is_file())
