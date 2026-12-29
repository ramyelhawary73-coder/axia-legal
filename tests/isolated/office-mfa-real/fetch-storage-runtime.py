import json,urllib.request,pathlib,hashlib,tarfile,os
repo='supabase/storage-api';digest='sha256:8f347ba181d882fc166469ecd6cdadbc9df396ed6fc2c680cfc7d381348fdc33'
token=json.load(urllib.request.urlopen('https://auth.docker.io/token?service=registry.docker.io&scope=repository:'+repo+':pull',timeout=25))['token']
def req(path,accept='application/octet-stream'):
 return urllib.request.urlopen(urllib.request.Request('https://registry-1.docker.io/v2/'+repo+'/'+path,headers={'Authorization':'Bearer '+token,'Accept':accept}),timeout=180)
with req('manifests/'+digest,'application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json') as r:data=r.read()
assert hashlib.sha256(data).hexdigest()==digest.split(':')[1];m=json.loads(data)
dest=pathlib.Path('storage-image')
for x in m['layers'][:2]+[m['layers'][3]]:
 d=x['digest'];p=pathlib.Path('blobs')/d.split(':')[1]
 if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest()!=d.split(':')[1]:
  with req('blobs/'+d) as r,p.open('wb') as f:
   h=hashlib.sha256()
   while chunk:=r.read(1024*1024):h.update(chunk);f.write(chunk)
  assert h.hexdigest()==d.split(':')[1]
 with tarfile.open(p) as tf:
  for a in tf:
   n=a.name.lstrip('./')
   if n=='usr/local/bin/node' or ((n.startswith('lib/') or n.startswith('usr/lib/') or n.startswith('usr/local/lib/')) and ('.so' in pathlib.PurePosixPath(n).name or a.isdir())):
    try:tf.extract(a,dest,filter='data')
    except (tarfile.FilterError,FileExistsError) as e:print('skip link',a.name)
print('node', (dest/'usr/local/bin/node').is_file(),'loader', (dest/'lib/ld-musl-x86_64.so.1').is_file())
