#!/bin/bash
# Arma la versión web desde _dev/src + recursos del repo y la deja en la raíz del repo. Uso: bash _dev/build.sh
set -e; R="$(cd "$(dirname "$0")/.." && pwd)"; W=/tmp/pacman-web; rm -rf $W; mkdir -p $W
cp "$R"/_dev/src/index.html "$R"/_dev/src/*.js "$R"/_dev/src/alimentos.json $W/
cd "$R" && cp -r icono.png modelo-*.jpg plantilla-*.jpg lib platos rutina $W/
cd $W && R="$R" python3 - <<'PY'
from PIL import Image
import json,os,hashlib,time
R=os.environ['R']
src=Image.open(R+'/_dev/pd/icon.png').convert('RGBA')
for n in (192,512): src.resize((n,n),Image.LANCZOS).save(f'icon-{n}.png')
json.dump({"name":"Pacman","short_name":"Pacman","start_url":"./index.html#evaluacion","display":"standalone","background_color":"#0b5d63","theme_color":"#0b5d63","lang":"es","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]},open('manifest.webmanifest','w'),ensure_ascii=False)
s=open('index.html').read()
s=s.replace('<title>Pacman</title>','<title>Pacman</title>\n<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#0b5d63"><link rel="apple-touch-icon" href="icon-192.png">',1)
s=s.replace('</body>','<script>if("serviceWorker"in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{})</script>\n</body>',1)
open('index.html','w').write(s)
files=sorted(os.path.join(r,f)[2:] for r,d,fs in os.walk('.') for f in fs)
ver=hashlib.md5(b''.join(open(f,'rb').read() for f in files)).hexdigest()[:8]
open('sw.js','w').write(f"""const V='pacman-{ver}',F={json.dumps(['./']+files)};
self.addEventListener('install',e=>{{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F)))}});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('notificationclick',e=>{{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./';e.waitUntil(clients.matchAll({{type:'window',includeUncontrolled:true}}).then(l=>{{for(const c of l){{if('navigate'in c)return c.focus().then(()=>c.navigate(u))}}return clients.openWindow(u)}}))}});
self.addEventListener('fetch',e=>{{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}}).catch(()=>caches.match(e.request,{{ignoreSearch:true}})))}});
""")
vj={'v':int(time.time()),'minApp':'1.9.0','files':['index.html']+[f for f in files if f!='index.html']+['sw.js']}
json.dump(vj,open('version.json','w'))
h=open('index.html').read().replace('<script src="lib/firebase.js">','<script>window.PACMAN_V='+str(vj['v'])+'</script>\n<script src="lib/firebase.js">',1)
assert 'PACMAN_V' in h
open('index.html','w').write(h)
import re,sys
falta=[x for x in re.findall(r'(?:src|href)="([^":#]+\.(?:js|css|json|png|jpg|webmanifest))"',h) if not os.path.exists(x)]
if falta: print('FALTAN:',falta); sys.exit(1)
print('web',ver,'v',vj['v'])
PY
# copia a la raíz del repo (sin tocar _dev ni .git)
cd "$R" && find . -mindepth 1 -maxdepth 1 ! -name .git ! -name _dev -exec rm -rf {} + && cp -r $W/. "$R"/ && touch "$R"/.nojekyll
echo "listo para publicar v $(python3 -c "import json;print(json.load(open('$R/version.json'))['v'])")"
