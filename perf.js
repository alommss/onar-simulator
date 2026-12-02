/* ===== MONITOR PERFORMA =====
   Buka/tutup: ketuk 5x cepat di pojok kiri-atas layar (area 70x70 px), di menu maupun saat main.
   FPS    = frame per detik rata-rata 1 detik terakhir
   JS     = waktu CPU (JS + kirim perintah gambar) per frame: rata-rata / terburuk
   JANK   = jumlah frame lebih lama dari 20 ms dalam 1 detik terakhir (patah-patah yang terasa)
   DRAW   = jumlah draw call, TRI = jumlah segitiga yang digambar per frame (frame terakhir)
   Cara baca: JS tinggi (>10 ms)  -> beban di CPU/kode game.
              JS rendah tapi FPS turun/JANK banyak -> beban di GPU (resolusi, bloom, bayangan, banyak objek).
   LIM 60 = pembatas 60 FPS aktif (layar 120Hz terdeteksi). */
(function(){
'use strict';
if(typeof document==='undefined'||typeof loop!=='function'||typeof renderer==='undefined')return;
const box=document.createElement('div');
box.style.cssText='position:fixed;left:calc(8px + env(safe-area-inset-left,0px));top:calc(8px + env(safe-area-inset-top,0px));z-index:2147483000;display:none;padding:6px 9px;border-radius:8px;background:#000c;color:#7dffb0;font:700 11px/1.45 ui-monospace,Menlo,monospace;white-space:pre;pointer-events:none;letter-spacing:.02em';
document.body.appendChild(box);
const hot=document.createElement('div');
hot.style.cssText='position:fixed;left:0;top:0;width:70px;height:70px;z-index:2147483001;background:transparent;touch-action:manipulation';
document.body.appendChild(hot);
let on=false;try{on=localStorage.getItem('dmPerf')==='1'}catch(e){}
box.style.display=on?'block':'none';
let taps=[];
hot.addEventListener('pointerdown',e=>{const t=performance.now();taps=taps.filter(x=>t-x<1600);taps.push(t);if(taps.length>=5){taps=[];on=!on;box.style.display=on?'block':'none';try{localStorage.setItem('dmPerf',on?'1':'0')}catch(_){}}});
try{renderer.info.autoReset=false}catch(e){}
let fr=0,sumJs=0,maxJs=0,jank=0,maxGap=0,t0=performance.now(),prev=0,dc=0,tr=0;
const orig=loop;
loop=function(n){
 const a=performance.now();
 try{renderer.info.reset()}catch(e){}
 orig(n);
 const js=performance.now()-a;
 fr++;sumJs+=js;if(js>maxJs)maxJs=js;
 if(prev){const g=n-prev;if(g>maxGap)maxGap=g;if(g>20)jank++}
 prev=n;
 try{dc=renderer.info.render.calls;tr=renderer.info.render.triangles}catch(e){}
 const now=performance.now();
 if(now-t0>=1000){
  if(on){box.textContent='FPS '+(fr*1000/(now-t0)).toFixed(0)+(LIM&&LIM.on?'  LIM 60':'')+'\nJS  '+(sumJs/fr).toFixed(1)+' / '+maxJs.toFixed(0)+' ms\nJANK '+jank+'  (maks '+maxGap.toFixed(0)+' ms)\nDRAW '+dc+'  TRI '+(tr>9999?(tr/1000).toFixed(0)+'k':tr)}
  fr=0;sumJs=0;maxJs=0;jank=0;maxGap=0;t0=now}
};
})();

/* ===== PENGHAPUS OBJEK + HAPUS POHON =====
   1) Pohon: semua pohon di kotak POHON_HAPUS (x0..x1, z0..z1; default area Green Pramuka + sekitarnya) dihapus.
      Pohon dikenali dari bentuk modelnya (jumlah titik 3331/5718/882/1854 = model pohon di model-data.js). POHON_HAPUS.on=false untuk mematikan.
   2) Tombol "🧹 HAPUS" (toolbar kanan atas): masuk MODE HAPUS, lalu ketuk objek di layar buat menghapusnya (satu per ketukan).
      Objek yang terlalu besar (tanah/jalan/langit, >150 m) tidak dihapus. Tombol BATAL = urungkan yang terakhir, RESET = kembalikan semua, SELESAI = keluar mode.
      Hasil hapus disimpan di HP (localStorage 'onarErase') dan dipasang lagi tiap game dibuka. Objek dikenali dari bentuk + posisi, bukan dihapus dari file. */
(function(){
 'use strict';
 if(typeof document==='undefined')return;
 const TREE_SIG=new Set([3331,5718,882,1854]);
 const PH=window.POHON_HAPUS={on:true,x0:-200,x1:40,z0:-120,z1:120,n:0};
 const KEY='onarErase',MAXN=600;
 let tries=0;
 const iv=setInterval(()=>{
  let ok=false;
  try{ok=typeof scene!=='undefined'&&typeof cam!=='undefined'&&typeof renderer!=='undefined'&&!!document.getElementById('tr')}catch(e){}
  if(ok){clearInterval(iv);try{init()}catch(e){console.error('penghapus',e)}}
  else if(++tries>600)clearInterval(iv)},200);

 function init(){
  const toast=t=>{try{camToast(t)}catch(e){}};
  const tmp=new THREE.Vector3(),bx=new THREE.Box3(),sz=new THREE.Vector3(),rc=new THREE.Raycaster(),v2=new THREE.Vector2();
  const inR=(x,z)=>x>=PH.x0&&x<=PH.x1&&z>=PH.z0&&z<=PH.z1;
  const cnt=o=>(o.geometry&&o.geometry.attributes&&o.geometry.attributes.position)?o.geometry.attributes.position.count:0;
  const sigOf=o=>cnt(o)+'|'+(o.name||'')+(o.isInstancedMesh?'|I':'');
  const ctr=o=>{const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();o.updateWorldMatrix(true,false);return g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld)};
  const zero=(el,i)=>{const b=i*16;el[b]=el[b+1]=el[b+2]=el[b+4]=el[b+5]=el[b+6]=el[b+8]=el[b+9]=el[b+10]=0};
  const isZero=(el,b)=>el[b]===0&&el[b+5]===0&&el[b+10]===0;
  let saved=[];try{saved=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
  if(!Array.isArray(saved))saved=[];
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(saved.slice(-MAXN)))}catch(e){}};
  const near=(e,p)=>Math.abs(e.x-p.x)<.4&&Math.abs(e.y-p.y)<.6&&Math.abs(e.z-p.z)<.4;
  const tracked=new Map(); /* mesh -> {ver,es,tree,chk,hide} */
  let treeToast=false;

  function applyRec(o,rec){
   if(o.isInstancedMesh){
    const im=o.instanceMatrix;if(rec.ver===im.version)return;
    const el=im.array,n=o.count;o.updateWorldMatrix(true,false);let ch=false;
    for(let i=0;i<n;i++){const b=i*16;if(isZero(el,b))continue;
     tmp.set(el[b+12],el[b+13],el[b+14]).applyMatrix4(o.matrixWorld);
     let kill=rec.tree&&inR(tmp.x,tmp.z);
     if(!kill)for(let k=0;k<rec.es.length;k++){const e=rec.es[k];if(e.i&&near(e,tmp)){kill=true;break}}
     if(kill){zero(el,i);ch=true;if(rec.tree)PH.n++}}
    if(ch)im.needsUpdate=true;
    rec.ver=im.version}
   else{
    if(!rec.chk){rec.chk=true;const c=ctr(o);
     if(rec.tree&&inR(c.x,c.z)){rec.hide=true;PH.n++}
     for(let k=0;k<rec.es.length;k++){const e=rec.es[k];if(!e.i&&near(e,c))rec.hide=true}}
    if(rec.hide&&o.visible)o.visible=false}}

  function scan(){
   const by=new Map();saved.forEach(e=>{let a=by.get(e.s);if(!a){a=[];by.set(e.s,a)}a.push(e)});
   scene.traverse(o=>{
    if(!o.isMesh)return;const c=cnt(o);if(!c)return;
    const tree=PH.on&&TREE_SIG.has(c),es=by.get(sigOf(o));
    if(!tree&&!es){if(tracked.has(o)&&!tracked.get(o).hide){tracked.delete(o)}return}
    let r=tracked.get(o);if(!r){r=tracked.set(o,{ver:-1,es:es||[],tree,chk:false,hide:false}).get(o)}else{r.es=es||[];r.tree=tree}});
   if(!treeToast&&PH.n>0){treeToast=true;toast('Pohon di area Green Pramuka dihapus ('+PH.n+')')}}

  let lastScan=0;
  const rr=renderer.render;
  renderer.render=function(s,c){
   if(s===scene){const n=performance.now();if(n-lastScan>2000){lastScan=n;try{scan()}catch(e){console.error('scan hapus',e)}}
    tracked.forEach((r,o)=>{if(o.parent)applyRec(o,r)})}
   return rr.call(this,s,c)};

  /* ---------- MODE HAPUS ---------- */
  const css=document.createElement('style');
  css.textContent='#ersb{display:none}#w.ow #ersb{display:flex}'+
   '#ersP{position:fixed;z-index:40;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));display:none;align-items:center;gap:6px;padding:8px 10px;border-radius:14px;background:#10131fee;border:1px solid #ffffff2a;color:#fff;font:800 12px/1.2 system-ui,sans-serif;max-width:96vw;flex-wrap:wrap;justify-content:center}'+
   '#ersP.on{display:flex}#ersP button{height:36px;border:0;border-radius:10px;background:#ffffff1f;color:#fff;font:800 12px/1 system-ui,sans-serif;padding:0 12px;touch-action:manipulation}'+
   '#ersP button:active{filter:brightness(1.4)}#ersP #ersD{background:#ffb020;color:#1a1204}';
  document.head.appendChild(css);
  const bar=document.createElement('div');bar.id='ersP';
  bar.innerHTML='<span>🧹 MODE HAPUS: ketuk objek di layar</span><button id="ersU" type="button">↩ BATAL</button><button id="ersX" type="button">🗑 RESET</button><button id="ersD" type="button">✔ SELESAI</button>';
  document.body.appendChild(bar);
  ['pointerdown','touchstart'].forEach(n=>bar.addEventListener(n,e=>e.stopPropagation()));
  const tb=document.createElement('button');tb.type='button';tb.className='tb';tb.id='ersb';tb.textContent='🧹 HAPUS';
  /* tombol HAPUS di toolbar dihapus (permintaan); objek yang pernah dihapus tetap hilang */
  let mode=false;
  const setMode=v=>{mode=v;bar.classList.toggle('on',v);tb.classList.toggle('on',v);if(v)toast('Mode hapus: ketuk objek buat menghapus')};
  tb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();setMode(!mode)});
  document.getElementById('ersD').onclick=()=>setMode(false);

  const undo=[]; /* {restore(), e} */
  document.getElementById('ersU').onclick=()=>{const u=undo.pop();if(!u)return toast('Tidak ada yang bisa dibatalkan');u.restore();const i=saved.indexOf(u.e);if(i>=0)saved.splice(i,1);persist();toast('Dibatalkan')};
  document.getElementById('ersX').onclick=()=>{while(undo.length){const u=undo.pop();u.restore()}saved=[];persist();toast('Reset. Muat ulang game kalau ada objek lama yang belum balik')};

  const mine=o=>{for(let p=o;p;p=p.parent){if(!p.visible)return true;if((typeof walker!=='undefined'&&p===walker)||(window.CWE&&p===CWE.obj))return true}return false};
  function erase(cx,cy){
   const r=renderer.domElement.getBoundingClientRect();
   v2.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height*2-1));
   cam.updateMatrixWorld(true);rc.setFromCamera(v2,cam);rc.far=800;
   const hs=rc.intersectObjects(scene.children,true);
   for(const h of hs){const o=h.object;
    if(!o.isMesh||o.isSprite||mine(o))continue;
    const nm=o.name||('objek '+cnt(o));
    if(o.isInstancedMesh&&h.instanceId!=null){
     const el=o.instanceMatrix.array,i=h.instanceId,b=i*16,old=Array.from(el.subarray(b,b+16));
     o.updateWorldMatrix(true,false);tmp.set(el[b+12],el[b+13],el[b+14]).applyMatrix4(o.matrixWorld);
     const e={s:sigOf(o),x:+tmp.x.toFixed(2),y:+tmp.y.toFixed(2),z:+tmp.z.toFixed(2),i:1};
     zero(el,i);o.instanceMatrix.needsUpdate=true;saved.push(e);persist();
     undo.push({e,restore(){for(let k=0;k<16;k++)el[b+k]=old[k];o.instanceMatrix.needsUpdate=true;const rc2=tracked.get(o);if(rc2)rc2.ver=-1}});
     toast('Dihapus: '+nm+' (satu dari banyak)');return}
    bx.setFromObject(o);bx.getSize(sz);
    if(sz.x>150||sz.z>150){toast('Terlalu besar (tanah/jalan/langit), tidak dihapus');return}
    const c=ctr(o),e={s:sigOf(o),x:+c.x.toFixed(2),y:+c.y.toFixed(2),z:+c.z.toFixed(2),i:0};
    o.visible=false;saved.push(e);persist();
    let rec=tracked.get(o);if(!rec){rec={ver:-1,es:[e],tree:false,chk:true,hide:true};tracked.set(o,rec)}else{rec.hide=true;rec.chk=true}
    undo.push({e,restore(){o.visible=true;const q=tracked.get(o);if(q)q.hide=false}});
    toast('Dihapus: '+nm);return}
   toast('Tidak ada objek di situ')}
  let d0=null;
  const okT=e=>{const t=e.target;return t===renderer.domElement||(t&&(t.id==='w'||t.id==='hud'||t.id==='cin'))};
  document.addEventListener('pointerdown',e=>{if(mode&&okT(e))d0={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId}},true);
  document.addEventListener('pointerup',e=>{if(!mode||!d0||e.pointerId!==d0.id)return;
   const mv=Math.hypot(e.clientX-d0.x,e.clientY-d0.y),dt=performance.now()-d0.t;d0=null;
   if(mv<12&&dt<500){try{erase(e.clientX,e.clientY)}catch(er){console.error('hapus',er);toast('Gagal menghapus: '+er.message)}}},true);
  scan();
 }
})();

/* ===== HAPUS SEMUA MARKA GARIS KUNING DI JALAN =====
   Sumber garis kuning di game (semua digambar lewat canvas/warna, bukan file model):
   - owT   : tekstur jalan dasar 512 px (ubin 80 m) -> garis tengah putus-putus kuning (#d8c050). Ini yang paling banyak.
   - yel   : kanvas 8x8 kuning polos -> garis kuning putus-putus baru di ruas jalan yang dipersempit.
   - LKR   : tekstur jalan lebar sisi kiri 256 px -> garis tengah kuning ganda (#d9b020).
   - yl    : plat "garis kuning melintang" di depan Green Pramuka (warna 0xb89418) -> disembunyikan.
   Piksel kuning diganti warna aspal (#202127, sama seperti aspal sekitarnya; shader aspal foto ikut menutupinya).
   TIDAK disentuh: jalur pemandu kuning di trotoar dan kerb belang kuning-hitam di tepi jalan (bukan marka jalan).
   Matikan sebelum game mulai: GARIS_KUNING.hapus=false. */
(function(){
 'use strict';
 if(typeof document==='undefined')return;
 const G=window.GARIS_KUNING={hapus:true,n:0};
 const ASPH=[32,33,39];
 const yellow=(d,i)=>d[i]>170&&d[i+1]>130&&d[i+2]<115&&d[i]-d[i+2]>85;
 function clean(c){ /* ganti piksel kuning -> aspal; return jumlah piksel diganti */
  const W=c.width,H=c.height,g=c.getContext('2d'),im=g.getImageData(0,0,W,H),d=im.data;let n=0;
  for(let i=0;i<d.length;i+=4){if(yellow(d,i)){const k=(Math.random()*8-4)|0;d[i]=ASPH[0]+k;d[i+1]=ASPH[1]+k;d[i+2]=ASPH[2]+k;n++}}
  if(n)g.putImageData(im,0,0);return n}
 const px=(c,x,y)=>{const d=c.getContext('2d').getImageData(x,y,1,1).data;return yellow(d,0)};
 const done=new WeakSet();
 function fixTex(t){
  if(!t||!t.image||done.has(t.image))return;const c=t.image;
  if(!c.getContext||!c.width)return;
  let ok=false;
  try{
   if(c.width===8&&c.height===8)ok=px(c,4,4);                                     /* yel */
   else if(c.width===256&&c.height===256)ok=px(c,100,125)&&px(c,100,131)&&!px(c,100,100); /* tekstur LKR */
  }catch(e){return}
  done.add(c);
  if(ok){try{const n=clean(c);if(n){G.n+=n;t.needsUpdate=true}}catch(e){console.error('garis kuning',e)}}}
 function fixOwT(){
  try{if(typeof owT==='undefined'||!owT||!owT.image||done.has(owT.image))return;
   done.add(owT.image);const n=clean(owT.image);if(n){G.n+=n;owT.needsUpdate=true}}catch(e){console.error('garis kuning owT',e)}}
 function sweep(){
  if(!G.hapus)return;
  fixOwT();
  try{scene.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const ms=[].concat(o.material);
   for(let i=0;i<ms.length;i++){const m=ms[i];if(!m)continue;
    if(m.map)fixTex(m.map);
    if(m.color&&m.color.getHex()===0xb89418&&o.visible&&o.geometry&&o.geometry.type==='PlaneGeometry'){o.visible=false;G.n++}}})}
  catch(e){console.error('garis kuning sweep',e)}}
 let t=0;
 const iv=setInterval(()=>{
  if(typeof scene!=='undefined'&&scene){sweep();if(++t>=20)clearInterval(iv)}
  else if(++t>100)clearInterval(iv)},1500);
})();
