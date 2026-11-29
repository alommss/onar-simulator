// ===== LICENCY (kredit / lisensi model 3D), dibuka dari tombol LICENCY di home =====

// ===== MENU DALAM GAME (tombol garis 3): HOME + PENGATURAN =====

// ===== PENGATURAN > GRAFIK: kualitas (normal/tinggi) + resolusi 0-100 =====



// ===== KARAKTER / BAJU / CELANA =====
// Slot baju & celana sengaja KOSONG (null) karena file-nya belum ada.
// Nanti isi slot dengan {id:'baju1',nama:'Jaket Merah'} dst. Slot terisi otomatis bisa dipilih.
const WARDROBE={
 karakter:[{id:'pembalap',nama:'Pembalap'},null,null],
 baju:[null,null,null,null,null,null],
 celana:[null,null,null,null,null,null]
};
let CHSEL={karakter:'pembalap',baju:null,celana:null};
try{const o=JSON.parse(localStorage.getItem('dmChar')||'null');if(o&&typeof o==='object')CHSEL=Object.assign(CHSEL,o)}catch(e){}

// model karakter berdiri (kotak-kotak sewarna rider: jaket merah, celana gelap, helm putih)

const CHV={r:null,sc:null,cam:null,fig:null,raf:0,on:false,yaw:0,drag:null,last:0,w:0,h:0,mixer:null,model:null,loading:false};
// muat model GLB karakter (kerangka 69 tulang + animasi bawaan file). Gagal dimuat -> pakai model kotak cadangan.





const CH_SOON=true; // true = semua slot karakter/baju/celana tampil COMING SOON (belum bisa dipilih). Ubah ke false kalau file sudah ada.

// ===== KENDARAAN (upgrade / modifikasi) =====
// [id, label, jumlah slot]. Semua slot masih KOSONG karena file part belum ada.
const UPG=[['repaint','REPAINT',5],['knalpot','KNALPOT',5],['velg','VELG & BAN',5],['mounting','MOUNTING',5],['downsize','DOWNSIZE',5],['mesin','MESIN',5]];

/* ===== REPAINT: warna BODY / VELG + pemilih warna (HSV) ===== */
var PAINT={b:null,v:null},PAINT_DIRTY=false,PU=null;
try{const o=JSON.parse(localStorage.getItem('dmPaint')||'null');if(o&&typeof o==='object')['b','v'].forEach(k=>{if(typeof o[k]==='string'&&/^#[0-9a-f]{6}$/i.test(o[k]))PAINT[k]=o[k]})}catch(e){}


const PDEF={b:[.92,.14,.6],v:[.74,.74,.76]};
/* KEMIRINGAN MOTOR SAAT BELOK: LEAN_MIN = miring dasar di 0 km/h, LEAN_RATE = tambahan per kecepatan, LEAN_MAX = batas. Naikkan LEAN_MIN/LEAN_RATE kalau masih kurang miring. */
window.LEAN_MIN=.2;window.LEAN_RATE=1/12;window.LEAN_MAX=.5;

/* BODY: selain material 'bodiputi', material berwarna pink muda (area sekitar speedometer) juga ikut di-repaint.
   Kalau masih ada bagian yang tidak berubah, lihat Console (log '[VARIO mat]') lalu isi window.BODY_EXTRA = /namaMaterial/i */
window.BODY_EXTRA=window.BODY_EXTRA||null;



const rgb2hex=a=>'#'+a.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();


const VH={r:null,sc:null,cam:null,piv:null,src:null,raf:0,on:false,yaw:Math.PI*.62,drag:null,w:0,h:0,px:0};





/* ===== TOKO: Kendaraan / Knalpot / Velg / Ban =====
   Model motor: "Honda Vario Modification" oleh seenkonkgrng (CC BY 4.0) - https://sketchfab.com/3d-models/honda-vario-modification-6a7938c7fa46451e8f9899be7add00a6
   File GLB asli (honda_vario_modification.glb) disimpan UTUH (hanya dikompres gzip tanpa kehilangan data) di file vario_model.js (satu folder dengan game). Mesh, warna, material tidak diubah. */
const SHOP_VEH=[{id:'vario150',nama:'HONDA VARIO 150',ket:'Motor awal kamu (gratis) · '+HPV.hp+' HP',ico:'🛵',harga:0},{id:'vario_mod',nama:'HONDA VARIO MODIFICATION',ket:'Motor modifikasi',ico:'🏍️',harga:25000000}];
const SHOP_CAT=[['kendaraan','KENDARAAN'],['knalpot','KNALPOT'],['velg','VELG'],['ban','BAN']];
const SH={r:null,sc:null,cam:null,piv:null,raf:0,on:false,yaw:Math.PI*.62,drag:null,w:0,h:0,model:null,loading:null,cat:'kendaraan',sel:'vario_mod',failed:false};



/* ===== VELG & BAN (item toko) =====
   Dua file model di folder models/: velg_jari_jari.glb (velg jari-jari + ban) dan velg_palang.glb (velg palang + ban).
   Tiap file berisi roda depan + roda belakang lengkap dengan bannya. Saat dipakai, velg + ban lama motor diganti: ban baru diskalakan
   supaya diameternya sama dengan ban lama (tinggi motor & tapak ban tidak berubah), titik pusatnya disamakan, lalu ikut berputar bersama roda.
   Piringan rem tidak diganti. Yang dipasang hanya di motor milik pemain (sama seperti REPAINT), motor pemain lain tetap standar.
   paint = nama material velg yang ikut berubah warna di REPAINT > VELG (null = semua bagian velg).
   Harga: velg jari-jari Rp 1.700.000, velg palang Rp 1.900.000. VELGSEL ('std' = velg bawaan) disimpan di localStorage 'onarVelg'. */
const SHOP_VELG=[
 {id:'velg_jari',nama:'VELG JARI-JARI',ket:'Velg jari-jari + ban',ico:'🛞',harga:1700000,file:'velg_jari_jari.glb',paint:/^ruji/i},
 {id:'velg_palang',nama:'VELG PALANG',ket:'Velg palang + ban',ico:'🛞',harga:1900000,file:'velg_palang.glb',paint:null}
];
const VELG_T={}; // id -> {p:Promise, T:template siap pakai}
function velgTemplate(id){
 if(VELG_T[id])return VELG_T[id].p;
 const d=SHOP_VELG.find(v=>v.id===id);if(!d)return Promise.reject(new Error('velg tidak dikenal: '+id));
 const e=VELG_T[id]={T:null,p:null};
 e.p=chB64ToBuf(null,d.file).then(buf=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no))).then(gl=>{
  gl.scene.updateMatrixWorld(true);
  const ms=[];gl.scene.traverse(o=>{if(o.isMesh)ms.push(o)});
  const info=ms.map(me=>{const bb=new THREE.Box3().setFromObject(me),m0=Array.isArray(me.material)?me.material[0]:me.material;
   return{me,ctr:bb.getCenter(new THREE.Vector3()),sz:bb.getSize(new THREE.Vector3()),tire:/^ban/i.test((m0&&m0.name)||'')}});
  const tires=info.filter(i=>i.tire).sort((a,b)=>a.ctr.z-b.ctr.z); // z kecil = roda depan, z besar = roda belakang
  if(tires.length<2)throw new Error('ban di '+d.file+' tidak ditemukan');
  const W=[tires[0],tires[1]].map(t=>({c:t.ctr.clone(),d:Math.max(t.sz.y,t.sz.z),parts:[]}));
  info.forEach(i=>{const k=Math.abs(i.ctr.z-W[0].c.z)<=Math.abs(i.ctr.z-W[1].c.z)?0:1;W[k].parts.push(i)});
  e.T={id,W,mats:new Map()};return e.T}).catch(err=>{console.error('Velg '+id,err);delete VELG_T[id];throw err});
 return e.p}
// bahan velg: salinan sendiri (dipakai bersama semua motor). clamp=true -> logam diturunkan seperti model motor standar (varioFromBuf)
function velgMat(T,m0,clamp){const key=m0.uuid+(clamp?'c':'n');let m=T.mats.get(key);if(m)return m;
 m=m0.clone();m.userData=Object.assign({},m0.userData);
 if(clamp&&m.metalness!==undefined){m.userData.mo=[m.metalness,m.roughness];m.metalness=Math.min(m.metalness,.3);m.roughness=Math.max(m.roughness,.35)}
 m.needsUpdate=true;T.mats.set(key,m);return m}
// susun meshes roda k (0 depan, 1 belakang) dari template: pusat ban di titik c dan diameter ban d (skala seragam); kembalikan daftar mesh
function velgBuild(T,k,c,d,clamp,paint){
 const w=T.W[k],s=d/w.d,out=[];
 const base=new THREE.Matrix4().makeTranslation(c.x,c.y,c.z).multiply(new THREE.Matrix4().makeScale(s,s,s)).multiply(new THREE.Matrix4().makeTranslation(-w.c.x,-w.c.y,-w.c.z));
 w.parts.forEach(({me,tire})=>{
  const m0=Array.isArray(me.material)?me.material[0]:me.material,mt=velgMat(T,m0,clamp),o=new THREE.Mesh(me.geometry,mt);
  new THREE.Matrix4().multiplyMatrices(base,me.matrixWorld).decompose(o.position,o.quaternion,o.scale);
  o.frustumCulled=true;o.userData.wp=tire?'tire':'rim';
  if(!tire&&(!paint||paint.test(m0.name||''))&&mt.color&&mt.emissive){o.userData.pk='v';o.userData.dc=mt.color.toArray();o.userData.de=mt.emissive.toArray();o.userData.dm=[mt.metalness,mt.roughness]} // REPAINT > VELG
  out.push(o)});
 return out}
/* Pasang velg yang dipilih (VELGSEL) ke salinan motor nb (hasil norm()). mod=true: motor Vario Modification, false: Vario 150.
   Template belum dimuat -> dimuat dulu, setelah siap motor pemain di-skin ulang otomatis. Gagal -> tetap pakai velg bawaan. */
function velgApply(nb,mod){
 try{
  const id=VELGSEL;if(!id||id==='std')return false;
  const d=SHOP_VELG.find(v=>v.id===id);if(!d)return false;
  const e=VELG_T[id];
  if(!e||!e.T){velgTemplate(id).then(()=>{try{if(P&&P.sk)skin(P,P.sk[0],P.sk[1]);HB.set();VH.src=null}catch(x){console.error(x)}}).catch(()=>{});return false}
  const T=e.T;let wf=null,wr=null;
  nb.traverse(o=>{if(o.name!=='wheel')return;let st=false;for(let p=o.parent;p&&p!==nb;p=p.parent)if(p.name==='steer'){st=true;break}if(st)wf=o;else wr=o});
  if(!wf||!wr)return false;
  let n=0;
  [wf,wr].forEach((wg,k)=>{
   const old=wg.children.filter(o=>o.isMesh&&o.userData&&(o.userData.wp==='tire'||o.userData.wp==='rim'));
   let tire=null,ta=-1;old.forEach(o=>{if(o.userData.wp!=='tire')return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const a=g.boundingBox.getSize(new THREE.Vector3()),sc=Math.max(a.y,a.z)*Math.max(o.scale.y,o.scale.z);if(sc>ta){ta=sc;tire=o}});
   if(!tire)return; // model motor tanpa penanda ban (mis. model LQ): biarkan velg bawaan
   tire.updateMatrix();const g=tire.geometry,bb=g.boundingBox.clone().applyMatrix4(tire.matrix),c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3()),D=Math.max(sz.y,sz.z);
   old.forEach(o=>wg.remove(o));
   velgBuild(T,k,c,D,!mod,d.paint).forEach(o=>wg.add(o));n++});
  return n===2
 }catch(err){console.error('velgApply',err);return false}}
// pasang & simpan pilihan (id atau 'std'), lalu bangun ulang motor pemain
async function velgEquip(id){
 if(id!=='std')await velgTemplate(id);
 VELGSEL=id;saveEco();
 try{if(P&&P.sk)skin(P,P.sk[0],P.sk[1])}catch(e){console.error(e)}
 try{HB.set()}catch(e){console.error(e)}
 try{VH.src=null}catch(e){} // pratinjau halaman KENDARAAN dibangun ulang
}
/* Halaman KENDARAAN > VELG & BAN: velg yang sudah dibeli mengisi slot (ketuk = pakai, ketuk lagi = balik ke velg original).
   Slot yang belum terisi tampil EMPTY. */
function velgVehSlots(slots,n){
 const own=SHOP_VELG.filter(v=>OWNED.includes(v.id)),clk=()=>{try{uiSound('click')}catch(e){}};
 slots.innerHTML=Array.from({length:n},(_,i)=>{const v=own[i];
  return v?'<button class="vSlot has'+(VELGSEL===v.id?' on':'')+'" data-id="'+v.id+'" type="button"><span>'+v.ico+'</span><small>'+v.nama+(VELGSEL===v.id?'<br>DIPAKAI':'')+'</small></button>':'<div class="vSlot"><span>+</span><small>EMPTY</small></div>'}).join('');
 slots.querySelectorAll('button.vSlot').forEach(b=>b.onclick=()=>{clk();
  const id=b.dataset.id,to=VELGSEL===id?'std':id,sm=b.querySelector('small'),again=()=>{const t=document.querySelector('#vehTabs .vTab.on');if(t&&t.dataset.k==='velg')velgVehSlots(slots,n)};
  if(sm)sm.textContent='MEMUAT…';b.disabled=true;
  velgEquip(to).then(again).catch(e=>{console.error(e);again()})})}
// pratinjau di toko: satu roda depan (velg + ban) di tengah layar
function velgShopShow(ld){
 const id=SH.vsel||SHOP_VELG[0].id;
 while(SH.piv.children.length)SH.piv.remove(SH.piv.children[0]);
 if(!SH.yawV){SH.yawV=1;SH.yaw=Math.PI*.5-.5}
 ld.textContent='MEMUAT MODEL…';ld.style.display='block';
 velgTemplate(id).then(T=>{
  if(!SH.on||SH.cat!=='velg'||(SH.vsel||SHOP_VELG[0].id)!==id)return;
  while(SH.piv.children.length)SH.piv.remove(SH.piv.children[0]);
  const g=new THREE.Group();
  velgBuild(T,0,new THREE.Vector3(0,0,0),2.4,false,null).forEach(o=>g.add(o));
  SH.piv.add(g);ld.style.display='none'}).catch(()=>{ld.textContent='GAGAL MEMUAT MODEL VELG';ld.style.display='block'})}
function velgShopRender(items,info,clk){
 const L=SHOP_VELG;if(!L.some(v=>v.id===SH.vsel))SH.vsel=L[0].id;
 items.innerHTML=L.map(v=>{const own=OWNED.includes(v.id),st=VELGSEL===v.id?'SEDANG DIPAKAI':own?'MILIKMU':fmtRp(v.harga);return '<button class="shItem'+(v.id===SH.vsel?' on':'')+'" data-id="'+v.id+'" type="button"><span>'+v.ico+'</span><div><b>'+v.nama+'</b><small>'+st+'</small></div></button>'}).join('')+Array.from({length:Math.max(0,5-L.length)},()=>'<div class="shSoon"><span>+</span><small>COMING SOON</small></div>').join('');
 items.querySelectorAll('.shItem').forEach(b=>b.onclick=()=>{clk();SH.vsel=b.dataset.id;SH.vcf=null;shopRender();shopShowModel()});
 const v=L.find(x=>x.id===SH.vsel),own=OWNED.includes(v.id),sel=VELGSEL===v.id;
 let t,cl,dis=false;
 if(sel){t='SEDANG DIPAKAI';cl='on';dis=true}
 else if(own){t='PAKAI';cl='use'}
 else if(MONEY<v.harga){t='UANG KURANG · '+fmtRp(v.harga);cl='no';dis=true}
 else{t=SH.vcf===v.id?'YAKIN? KETUK LAGI UNTUK BELI':'BELI · '+fmtRp(v.harga);cl='buy'}
 const ket='<div style="margin:0 0 10px;padding:10px 12px;border-radius:12px;background:#ffffff14;font:800 13px system-ui,sans-serif;text-align:center">'+v.ket+'<br><small style="font-weight:700;opacity:.75">dipasang ke motor yang kamu pakai</small></div>';
 info.innerHTML=ket+'<button id="shAct" class="shAct '+cl+'" type="button"'+(dis?' disabled':'')+'>'+t+'</button>'+(VELGSEL!=='std'?'<button id="shStd" class="shAct" type="button" style="margin-top:8px!important">PAKAI VELG ORIGINAL</button>':'');
 const ab=$('shAct');
 if(ab&&!dis)ab.onclick=()=>{clk();
  if(own){ab.textContent='MEMUAT…';ab.disabled=true;velgEquip(v.id).then(()=>shopRender()).catch(e=>{console.error(e);ab.textContent='GAGAL MEMUAT · COBA LAGI';ab.disabled=false})}
  else if(SH.vcf!==v.id){SH.vcf=v.id;shopRender();clearTimeout(SH.vcft);SH.vcft=setTimeout(()=>{if(SH.vcf===v.id){SH.vcf=null;shopRender()}},4000)}
  else if(MONEY>=v.harga){MONEY-=v.harga;OWNED.push(v.id);SH.vcf=null;saveEco();shopRender()}};
 const sb=$('shStd');if(sb)sb.onclick=()=>{clk();sb.textContent='MEMUAT…';sb.disabled=true;velgEquip('std').then(()=>shopRender()).catch(e=>{console.error(e);sb.disabled=false})}}

const fmtRp=n=>'Rp '+Math.round(n).toLocaleString('id-ID');




/* Susun model TOKO jadi motor yang bisa dikendarai: skala + posisi disamakan dengan motor lama (sumbu roda -0,72 & 0,90),
   roda depan/belakang dipisah supaya berputar. Mesh, warna, material TIDAK diubah. */





tapHome('hSH',()=>showShop());
showHome();

/* Peta lingkungan (pantulan cahaya) buatan sendiri, per renderer, supaya bagian logam motor tampil seperti aslinya (tidak putih pucat) */
const ENVC=new WeakMap();



