import json,urllib.request,hashlib,tarfile,pathlib,os,concurrent.futures
IMAGES={
'auth':('supabase/gotrue','sha256:b782026e322b3a6926c36cf2037b3d68e2a821f76e0c3fc5548d9cef47f395dd',('auth','gotrue')),
'postgrest':('postgrest/postgrest','sha256:560895fc1f6cb78f36ae64682c85bfc923c73da2d3a473ae2f55755fd7991ad1',('postgrest',)),
'mailpit':('axllent/mailpit','sha256:c77114b22db59fa1ce39612a85f000fd078fc518d8f75283310b7b08a54ade77',('mailpit',))
}
def pull(pair):
 name,(repo,digest,basenames)=pair
 token=json.load(urllib.request.urlopen('https://auth.docker.io/token?service=registry.docker.io&scope=repository:'+repo+':pull',timeout=25))['token']
 def req(path,accept='application/octet-stream'):
  return urllib.request.urlopen(urllib.request.Request('https://registry-1.docker.io/v2/'+repo+'/'+path,headers={'Authorization':'Bearer '+token,'Accept':accept}),timeout=120)
 def blob(d):
  path=pathlib.Path('blobs')/d.split(':')[1]
  if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest()==d.split(':')[1]:return path
  with req('blobs/'+d) as response, path.open('wb') as f:
   h=hashlib.sha256()
   while chunk:=response.read(1024*1024):h.update(chunk);f.write(chunk)
  if h.hexdigest()!=d.split(':')[1]:path.unlink();raise RuntimeError('digest mismatch')
  return path
 with req('manifests/'+digest,'application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json') as r:data=r.read()
 assert hashlib.sha256(data).hexdigest()==digest.split(':')[1];m=json.loads(data)
 conf=json.loads(blob(m['config']['digest']).read_text())
 print(name,'layers',[(round(x['size']/1048576,2),x['digest'][:17]) for x in m['layers']], 'entrypoint',conf.get('config',{}).get('Entrypoint'),'cmd',conf.get('config',{}).get('Cmd'),flush=True)
 out=pathlib.Path('bin')/name
 for layer in reversed(m['layers']):
  p=blob(layer['digest'])
  with tarfile.open(p) as tf:
   found=[x for x in tf if x.isfile() and pathlib.PurePosixPath(x.name).name in basenames and x.size>100000 and x.mode&0o111]
   if found:
    member=found[0];out.write_bytes(tf.extractfile(member).read());out.chmod(0o755)
    print(name,'binary layer',layer['digest'],'file',member.name,'sha256',hashlib.sha256(out.read_bytes()).hexdigest(),flush=True);return
 raise RuntimeError('binary unavailable '+name)
pathlib.Path('blobs').mkdir(exist_ok=True);pathlib.Path('bin').mkdir(exist_ok=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(pull,IMAGES.items()))
