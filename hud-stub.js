window.hudApply=function(){};

/* ===== TEMBOK GP RACEWAY (selang-seling dengan tembok polos) =====
   Dua model (folder models/): tembok_gp_raceway_20m.glb (muka bergambar "GP RACEWAY") dan tembok_polos_20m.glb.
   Ukuran tiap tembok 20 m x 3 m x 0,3 m. Dipasang berurutan lurus dari titik A ke titik B, urutan: GP, polos, GP, polos, ...
   Koordinat diambil dari kotak "X Z H" di game:  A = X 79,4 / Z -102,9   B = X 97,8 / Z -1123,8
   Ubah angka di bawah untuk menggeser. TEMBOK_GP.on=false untuk mematikan.
   MUKA_BARAT:true = muka bergambar menghadap ke barat (-X, ke arah jalan utama); false = menghadap timur (+X).
   Tabrakan: tiap tembok dimasukkan ke FENCE_RECTS (dibaca pillarWall di core.js), jadi motor & karakter tidak bisa menembus. TABRAK:false = tembus. */
window.TEMBOK_GP={on:true,a:{x:79.4,z:-102.9},b:{x:97.8,z:-1123.8},panjang:20,y:.02,MUKA_BARAT:true,TABRAK:true,tebal:.3};
(function(){try{
 const T=window.TEMBOK_GP;if(!T.on)return;
 if(typeof THREE==='undefined'||typeof owG==='undefined'||typeof chB64ToBuf!=='function'){console.warn('Tembok GP: game belum siap');return}
 const dx=T.b.x-T.a.x,dz=T.b.z-T.a.z,L=Math.hypot(dx,dz),N=Math.max(1,Math.round(L/T.panjang)),seg=L/N;
 const ux=dx/L,uz=dz/L;
 const rotY=Math.atan2(-uz,ux)+(T.MUKA_BARAT?Math.PI:0); // sumbu panjang model (x lokal) searah garis A->B; muka (+z lokal) menghadap barat/timur
 const load=f=>chB64ToBuf(null,f).then(buf=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no)));
 const night=gl=>gl.scene.traverse(o=>{if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{
  if(m&&m.map){m.emissiveMap=m.map;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=.38;m.needsUpdate=true} // malam: angkat sedikit supaya terbaca
  });o.frustumCulled=true});
 Promise.all([load('tembok_gp_raceway_20m.glb'),load('tembok_polos_20m.glb')]).then(([gp,pl])=>{
  night(gp);night(pl);
  const G=new THREE.Group();G.name='tembok_gp';
  window.FENCE_RECTS=window.FENCE_RECTS||[];
  const hl=seg/2,ht=T.tebal/2+.05,c=Math.cos(rotY),s=Math.sin(rotY);
  for(let i=0;i<N;i++){
   const t=(i+.5)/N,cx=T.a.x+dx*t,cz=T.a.z+dz*t;
   const m=(i%2===0?gp:pl).scene.clone(true); // geometri & tekstur dipakai bersama, hemat memori
   m.position.set(cx,T.y,cz);m.rotation.y=rotY;m.scale.x=seg/20;G.add(m);
   if(T.TABRAK){ // kotak tabrakan (sejajar sumbu) yang membungkus tembok miring tipis
    const ex=Math.abs(c)*hl+Math.abs(s)*ht,ez=Math.abs(s)*hl+Math.abs(c)*ht;
    window.FENCE_RECTS.push([cx-ex,cx+ex,cz-ez,cz+ez])}
  }
  owG.add(G);console.log('Tembok GP: '+N+' tembok, '+L.toFixed(1)+' m, tiap '+seg.toFixed(2)+' m');
 }).catch(e=>console.error('Tembok GP',e));
}catch(e){console.error('Tembok GP',e)}})();

/* ===== TANAH GELAP -> TEKSTUR ASPAL JALAN UMUM =====
   Dua bidang penimpa tanah di sisi kiri (X < 18,1; dibuat openworld.js: "HAPUS JALAN" & "HAPUS SEMUA BELOKAN KIRI") memakai warna #17181c polos,
   makanya kelihatan hitam rata. Di sini teksturnya diganti ke aspal yang sama dengan jalan umum (warna #202127 = tanda "aspal" di game,
   jadi dapat butiran, retak & tambalan yang sama). ASPAL_TANAH.on=false untuk mengembalikan seperti semula. */
window.ASPAL_TANAH={on:true};
(function(){try{
 if(!ASPAL_TANAH.on)return;
 if(typeof owG==='undefined'||typeof ctex!=='function'){console.warn('Aspal tanah: game belum siap');return}
 let n=0;
 owG.children.forEach(m=>{
  if(!m.isMesh||!m.geometry||m.geometry.type!=='PlaneGeometry'||!m.geometry.parameters||m.geometry.parameters.width!==20000)return;
  const mt=m.material;if(!mt||Array.isArray(mt)||!mt.map)return;
  const old=mt.map,t=ctex(512,512,(g,w,h)=>{g.fillStyle='#202127';g.fillRect(0,0,w,h);sgrain(g,w,h,2200,.05)},old.repeat.x,old.repeat.y);
  mt.map=t;mt.roughness=.35;mt.metalness=.2;mt.needsUpdate=true;old.dispose();n++});
 console.log('Aspal tanah: '+n+' bidang diganti');
}catch(e){console.error('Aspal tanah',e)}})();

/* ===== PAGAR LANJUTAN (model pagar galvanis yang sama dengan pagar di depan gerbang tol) =====
   Lurus ke arah -Z, melanjutkan pagar kanan (X 36,2) dan pagar sebelahnya (X 26,2): dari Z -570,1 (gambar 2) sampai Z -597,4 (gambar 3).
   Tiap item: x = posisi pagar, z0 = titik awal, z1 = titik akhir. Edit / tambah / hapus item untuk geser. PAGAR_LANJUT.on=false untuk mematikan.
   Tabrakan lewat FENCE_RECTS (sama seperti pagar lain). */
window.PAGAR_LANJUT={on:true,y:.03,list:[{x:36.2,z0:-570.1,z1:-597.4},{x:26.2,z0:-570.1,z1:-597.4}]};
(function(){try{
 const P=window.PAGAR_LANJUT;if(!P.on)return;
 if(typeof THREE==='undefined'||typeof owG==='undefined'||typeof FENCE_B64==='undefined'){console.warn('Pagar lanjutan: game belum siap');return}
 window.FENCE_RECTS=window.FENCE_RECTS||[];
 P.list.forEach(F=>window.FENCE_RECTS.push([F.x-.04,F.x+.04,Math.min(F.z0,F.z1),Math.max(F.z0,F.z1)]));
 const s=atob(FENCE_B64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
 new THREE.GLTFLoader().parse(u.buffer,'',gl=>{try{
  gl.scene.traverse(o=>{if(o.isMesh){const m=o.material;m.metalness=.3;m.roughness=.5;if(m.emissive)m.emissive.setRGB(.1,.11,.13);m.fog=false;m.side=THREE.DoubleSide;m.needsUpdate=true}});
  const PW=3.984,G=new THREE.Group();G.name='pagar_lanjutan';
  P.list.forEach(F=>{const len=Math.abs(F.z0-F.z1),dir=F.z1<F.z0?-1:1,n=Math.max(1,Math.round(len/PW)),pw=len/n;
   for(let i=0;i<n;i++){const c=gl.scene.clone(true);c.scale.set(pw/PW,1,1);c.rotation.y=Math.PI/2;c.position.set(F.x,P.y,F.z0+dir*(i+.5)*pw);G.add(c)}});
  owG.add(G);console.log('Pagar lanjutan: '+P.list.length+' pagar dipasang');
 }catch(e){console.error('Pagar lanjutan',e)}},e=>console.error('Pagar lanjutan gagal dimuat',e));
}catch(e){console.error('Pagar lanjutan',e)}})();

/* ===== TROTOAR KANAN (TRU, X 49,2): sambung yang terputus + putuskan di tempat baru =====
   Gambar 2: celah lama Z -679,2 s/d -692,4 DISAMBUNG (dihapus dari daftar celah).
   Gambar 3: celah baru dibuat di Z -865,5 s/d -893,2 (perkiraan dari tanda merah, +-1,5 m; motor & karakter bisa lewat/belok di situ).
   TRU_GAPS_BARU = daftar celah [Z atas, Z bawah]. Ubah angkanya untuk menggeser/melebarkan, kosongkan [] kalau tidak mau ada celah. */
window.TRU_GAPS_BARU=[[-865.5,-893.2]];
(function(){try{
 if(typeof TRU==='undefined'||typeof owG==='undefined'||typeof THREE==='undefined'){console.warn('Trotoar kanan: game belum siap');return}
 TRU.gaps.length=0;window.TRU_GAPS_BARU.forEach(g=>TRU.gaps.push(g.slice())); // tabrakan & tinggi trotoar langsung ikut
 const oldSG=TRU._sg;if(!oldSG){console.log('Trotoar kanan: celah diperbarui (trotoar belum terbangun, akan dibangun dengan celah baru)');return}
 // trotoar sudah terbangun dengan celah lama -> bangun ulang tampilannya dari geometri & material yang sama
 const grp=owG.children.find(o=>o.isGroup&&o.children.length&&o.children.every(c=>c.isInstancedMesh&&c.count===oldSG.length));
 if(!grp){console.warn('Trotoar kanan: grup trotoar tidak ditemukan, tampilan belum diperbarui');return}
 const ims=grp.children,bb=new THREE.Box3();
 ims.forEach(m=>{m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox)});
 const sx=bb.max.x-bb.min.x,sz=bb.max.z-bb.min.z,Lm=Math.max(sx,sz),alongX=sx>=sz,sy=TRU.h/Math.max(.01,bb.max.y-bb.min.y);
 const len=TRU.z0-TRU.z1,n=Math.max(1,Math.round(len/Lm)),pitch=len/n,SG=[];
 for(let i=0;i<n;i++){let parts=[[TRU.z0-pitch*i,TRU.z0-pitch*(i+1)]];
  TRU.gaps.forEach(gp=>{const np=[];parts.forEach(([pa,pb])=>{if(pb>=gp[0]||pa<=gp[1]){np.push([pa,pb]);return}if(pa>gp[0])np.push([pa,gp[0]]);if(pb<gp[1])np.push([gp[1],pb])});parts=np});
  parts.forEach(p=>{if(p[0]-p[1]>.05)SG.push(p)})}
 const d=new THREE.Object3D(),G=new THREE.Group();d.rotation.y=alongX?Math.PI/2:0;
 ims.forEach(o=>{const im=new THREE.InstancedMesh(o.geometry,o.material,SG.length);
  SG.forEach((p,i)=>{const sl=(p[0]-p[1])/Lm;d.scale.set(alongX?sl:1,sy,alongX?1:sl);d.position.set(TRU.x,TRU.y,(p[0]+p[1])/2);d.updateMatrix();im.setMatrixAt(i,d.matrix)});
  im.frustumCulled=false;G.add(im)});
 owG.remove(grp);owG.add(G);TRU._sg=SG;
 console.log('Trotoar kanan: '+SG.length+' potongan, celah: '+TRU.gaps.map(g=>g[0]+'..'+g[1]).join(' | '));
}catch(e){console.error('Trotoar kanan',e)}})();

/* ===== TROTOAR KIRI (NSW, X 14,85..18,9): disambung dari ujung lama (Z -534,7) sampai Z -1170 =====
   Gambar 1: trotoar yang sama (3 baris pelat + bibir hitam-putih) dilanjutkan lurus ke arah -Z sampai ujung jalan tol (sama dengan ujung trotoar kanan).
   NSW_EXT.z1 = ujung akhir (ubah kalau mau lebih pendek). NSW_EXT.on=false untuk mematikan. */
window.NSW_EXT={on:true,z0:-534.7,z1:-1170};
(function(){try{
 const E=window.NSW_EXT;if(!E.on)return;
 if(typeof NSW==='undefined'||typeof owG==='undefined'||typeof THREE==='undefined'){console.warn('Trotoar kiri: game belum siap');return}
 if(NSW.segs.some(q=>Math.abs(q[0]-E.z0)<.01&&Math.abs(q[1]-E.z1)<.01))return;
 const L=NSW.x0,R=NSW.x1,EW=.118,NR=3,w=(R-EW-L)/NR,sz=w/1.2;
 const tilesOf=segs=>{const t=[];segs.forEach(q=>{const len=q[0]-q[1],n=Math.max(1,Math.round(len/2)),Lt=len/n;for(let i=0;i<n;i++)t.push([q[0]-i*Lt+Lt/2,Lt/2])});return t};
 const old=tilesOf(NSW.segs),nw=tilesOf([[E.z0,E.z1]]);
 const ims=owG.children.filter(o=>o.isInstancedMesh),mt=new THREE.Matrix4();
 const px=im=>{im.getMatrixAt(0,mt);return mt.elements[12]};
 const stone=ims.find(o=>o.count===old.length*NR&&Math.abs(px(o)-(R-EW+.26*sz))<.01);
 const edge=ims.find(o=>o.count===old.length&&Math.abs(px(o)-(R+.142))<.01);
 if(stone){ // trotoar kiri sudah terbangun -> tambah potongan baru (geometri & material sama)
  const d=new THREE.Object3D();d.rotation.y=Math.PI/2;
  const im0=new THREE.InstancedMesh(stone.geometry,stone.material,nw.length*NR);let k=0;
  nw.forEach(t=>{for(let r=0;r<NR;r++){d.position.set(R-EW-r*w+.26*sz,NSW.y,t[0]);d.scale.set(t[1],1,sz);d.updateMatrix();im0.setMatrixAt(k++,d.matrix)}});
  im0.frustumCulled=false;owG.add(im0);
  if(edge){const im1=new THREE.InstancedMesh(edge.geometry,edge.material,nw.length);
   nw.forEach((t,i)=>{d.position.set(R+.142,NSW.y,t[0]);d.scale.set(t[1],1,1);d.updateMatrix();im1.setMatrixAt(i,d.matrix)});
   im1.frustumCulled=false;owG.add(im1)}
 }
 NSW.segs.push([E.z0,E.z1]); // kalau belum terbangun, pembangun aslinya ikut memakai potongan ini; tinggi trotoar (nswH) juga ikut
 try{GRD.cache.clear()}catch(e){}
 console.log('Trotoar kiri: '+(stone?'disambung '+nw.length+' ubin':'segmen ditambahkan (belum terbangun)')+', Z '+E.z0+' s/d '+E.z1);
}catch(e){console.error('Trotoar kiri',e)}})();

/* ===== HAPUS SEMUA POHON DI KAWASAN GP (spawn / jalan masuk) =====
   Pohon di area ini dibuat openworld.js lewat tree(): 5 pohon kiri + 3 kanan + 2 baris (kiri X -36, kanan X 36) = semua obyek LOD langsung di grup GP (window.GPG).
   Pohon di tempat lain (jalan layang / tol) tidak disentuh. HAPUS_POHON.on=false untuk mengembalikan. */
window.HAPUS_POHON={on:true};
(function(){try{
 if(!HAPUS_POHON.on)return;
 const G=window.GPG;if(!G){console.warn('Hapus pohon: kawasan GP belum siap');return}
 const t=G.children.filter(o=>o.isLOD);t.forEach(o=>G.remove(o));
 console.log('Hapus pohon: '+t.length+' pohon di kawasan GP dihapus');
}catch(e){console.error('Hapus pohon',e)}})();

/* ===== PERBAIKI KOTAK HITAM DI JALAN MASUK (rumput menembus aspal dari jauh) =====
   Penyebab: bidang rumput besar (gG, y .03) dan aspal jalan masuk (gA, y .06) cuma terpaut 3 cm dan keduanya diberi polygonOffset yang sama (-2),
   jadi dari jarak jauh GPU tidak bisa membedakan kedalamannya (z-fighting) dan rumput gelap "menembus" membentuk kotak/segitiga hitam; kalau didekati hilang sendiri.
   Perbaikan: rumput didorong sedikit ke belakang (offset -1, aspal tetap -2) supaya aspal & plaza selalu menang dari jauh. RUMPUT_FIX.on=false untuk mematikan. */
window.RUMPUT_FIX={on:true,f:-1,u:-1};
(function(){try{
 if(!RUMPUT_FIX.on)return;
 if(typeof gG==='undefined'||!gG){console.warn('Perbaikan rumput: material belum siap');return}
 gG.polygonOffset=true;gG.polygonOffsetFactor=RUMPUT_FIX.f;gG.polygonOffsetUnits=RUMPUT_FIX.u;gG.needsUpdate=true;
 console.log('Perbaikan rumput: offset rumput '+RUMPUT_FIX.f+' (aspal '+(typeof gA!=='undefined'&&gA?gA.polygonOffsetFactor:'?')+')');
}catch(e){console.error('Perbaikan rumput',e)}})();

/* ===== HAPUS AREA GREEN PRAMUKA -> LAHAN KOSONG =====
   Seluruh grup Green Pramuka (window.GPG: jalan masuk, plaza, rumput, trotoar, pembatas, kerucut, lampu, dll.) dilepas dari dunia.
   Sisanya: tanah kosong rata (tekstur aspal yang sama dengan sekitarnya; aspal:false = tanah gelap polos), tanpa tabrakan & tanpa tinggi trotoar.
   Kotak yang dibersihkan: X -180..15, Z -75,4..92 (sisi kiri titik spawn). Jalan lebar kiri (LKR, Z -51..-75) dan jalan layang tidak disentuh.
   LAHAN_GP.on=false (sebelum game dibuka) untuk mengembalikan Green Pramuka seperti semula. */
window.LAHAN_GP={on:true,x0:-180,x1:15,z0:-75.4,z1:92,aspal:true};
(function(){try{
 const L=window.LAHAN_GP;if(!L.on)return;
 if(typeof owG==='undefined'||!window.GPG||typeof THREE==='undefined'||typeof ctex!=='function'){console.warn('Lahan kosong GP: game belum siap');return}
 const inGP=(x,z)=>x>=L.x0&&x<=L.x1&&z>=-92&&z<=L.z1;
 owG.remove(window.GPG); // 1) lepas semua yang ada di Green Pramuka
 const A=window.GP_POLES=window.GP_POLES||[]; // 2) tiang lampu GP tidak lagi menabrak (termasuk yang didaftarkan belakangan)
 for(let i=A.length-1;i>=0;i--)if(inGP(A[i][0],A[i][1]))A.splice(i,1);
 A.push=function(){for(let i=0;i<arguments.length;i++){const q=arguments[i];if(!(q&&inGP(q[0],q[1])))Array.prototype.push.call(this,q)}return this.length};
 // 3) tinggi tanah: tanpa tanjakan trotoar / aspal / plaza / rumput GP (penyedia tinggi lain tetap dipakai)
 window.gpcH0=function(x,z){const spr=sprH(x,z);if(spr!=null)return spr;const tru=window.truH?window.truH(x,z):null;if(tru!=null)return tru;const nsw=nswH(x,z);if(nsw!=null)return nsw;const sw=trotH(x,z);if(sw!=null)return sw;const rh=roadH(x,z);if(rh!=null)return rh;const lk=lkrH(x,z);if(lk!=null)return lk;return 0};
 // 4) tutup tanah dasar (pola jalan kotak-kotak bawaan dunia) dengan lahan kosong rata
 const W=L.x1-L.x0,D=L.z1-L.z0;
 const tex=L.aspal?ctex(512,512,(g,w,h)=>{g.fillStyle='#202127';g.fillRect(0,0,w,h);sgrain(g,w,h,2200,.05)},W/80,D/80)
                  :ctex(512,512,(g,w,h)=>{g.fillStyle='#17181c';g.fillRect(0,0,w,h);sgrain(g,w,h,2200,.05)},W/80,D/80);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshStandardMaterial({map:tex,roughness:.35,metalness:.2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 m.rotation.x=-Math.PI/2;m.position.set((L.x0+L.x1)/2,.012,(L.z0+L.z1)/2);m.name='lahan_kosong_gp';owG.add(m);
 try{GRD.n=-1;GRD.cache.clear()}catch(e){}
 console.log('Lahan kosong GP: Green Pramuka dihapus, tanah kosong X '+L.x0+'..'+L.x1+' Z '+L.z0+'..'+L.z1);
}catch(e){console.error('Lahan kosong GP',e)}})();

/* ===== GAPURA GREEN PRAMUKA CITY (model 3D: models/gapura_green_pramuka.glb) =====
   Menggantikan gapura buatan kode. Letaknya sama dengan gapura lama: titik tengah gapura di lokal GP (x 0, z -1) = dunia X -21 / Z 0,
   lebar 41 m membentang searah sumbu Z dunia, muka depan (+z model) menghadap jalan raya (+X dunia).
   Z digeser dari 0 ke 22,7 = tepat di tengah celah antara gedung apartemen baru (tepi dalam Z -8,75 dan Z 54,2).
   x / y / z = posisi dunia (meter).  rot = putaran (radian; PI/2 = arah standar, PI/2+PI = dibalik kalau tulisan terlihat terbalik).
   glow = kekuatan lampu bawah balok (di GLB tertulis emissive_strength 4, tapi three r128 tidak membacanya jadi diatur manual di sini).
   signGlow = kekuatan nyala papan nama. TABRAK:true = tiang kiri-kanan menabrak (lewat FENCE_RECTS). on:false untuk mematikan.
   Kalau file models/gapura_green_pramuka.glb belum ada di repo, tidak ada yang dipasang (error tampil di log saja).
   Kalau Green Pramuka dikembalikan (LAHAN_GP.on=false), bagian gapura lama disembunyikan supaya tidak menumpuk. */
window.GAPURA={on:true,x:-21,y:0,z:22.7,rot:Math.PI/2,glow:4,signGlow:.85,TABRAK:true};
(function(){try{
 const G=window.GAPURA;if(!G.on)return;
 if(typeof THREE==='undefined'||typeof owG==='undefined'||typeof chB64ToBuf!=='function'){console.warn('Gapura: game belum siap');return}
 chB64ToBuf(null,'gapura_green_pramuka.glb').then(buf=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no))).then(gl=>{
  gl.scene.traverse(o=>{if(!o.isMesh)return;o.userData.noCast=1;o.castShadow=false;
   [].concat(o.material).forEach(m=>{if(!m)return;
    if(m.name==='light'){m.emissiveIntensity=G.glow;m.fog=false}
    else if(m.name==='sign'){if(m.map)m.emissiveMap=m.map;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=G.signGlow;m.fog=false}
    else if(m.name!=='side'&&m.color){m.emissive=m.color.clone().multiplyScalar(.3)} /* malam: angkat sedikit supaya warna gapura terbaca */
    m.needsUpdate=true})});
  const g=new THREE.Group();g.name='gapura_gp';g.add(gl.scene);g.position.set(G.x,G.y,G.z);g.rotation.y=G.rot;owG.add(g);G.obj=g;
  if(G.TABRAK){ /* tiang kiri & kanan (lokal x = +-19, tebal 1,8 m) jadi kotak tabrakan sejajar sumbu dunia */
   window.FENCE_RECTS=window.FENCE_RECTS||[];
   const c=Math.abs(Math.cos(G.rot)),s=Math.abs(Math.sin(G.rot)),hx=.95,hz=.95,ex=c*hx+s*hz,ez=s*hx+c*hz;
   [-19,19].forEach(lx=>{const X=G.x+lx*Math.cos(G.rot),Z=G.z-lx*Math.sin(G.rot);window.FENCE_RECTS.push([X-ex,X+ex,Z-ez,Z+ez])})}
  const old=window.GPG; /* gapura lama (hanya ada kalau Green Pramuka belum dihapus) */
  if(old&&old.parent){
   const hit=(o,w,h,d,x,y,z)=>{const p=o.geometry&&o.geometry.parameters;return !!p&&Math.abs(p.width-w)<.01&&Math.abs(p.height-h)<.01&&Math.abs(p.depth-d)<.01&&Math.abs(o.position.x-x)<.05&&Math.abs(o.position.y-y)<.05&&Math.abs(o.position.z-z)<.05};
   const L=[[1.7,7.4,1.7,-19,3.7,-1],[1.7,7.4,1.7,19,3.7,-1],[3.6,.5,4,-19,7.3,-1],[3.6,.5,4,19,7.3,-1],[41,1.5,3.8,0,6.9,-1],[41,.18,3.2,0,6.1,-1],
    [29,.2,.3,0,11.9,-1.3],[29,.2,.3,0,7.55,-1.3],[.2,4.4,.3,-14.4,9.72,-1.3],[.2,4.4,.3,0,9.72,-1.3],[.2,4.4,.3,14.4,9.72,-1.3]];
   old.children.forEach(o=>{if(!o.isMesh||!o.geometry)return;const p=o.geometry.parameters;
    if(L.some(a=>hit(o,a[0],a[1],a[2],a[3],a[4],a[5]))||(o.geometry.type==='PlaneGeometry'&&p&&Math.abs(p.width-28)<.01&&Math.abs(p.height-4.65)<.01))o.visible=false})}
  console.log('Gapura Green Pramuka (GLB) dipasang di X '+G.x+' Z '+G.z);
 }).catch(e=>console.error('Gapura GLB',e));
}catch(e){console.error('Gapura',e)}})();

/* ===== APARTEMEN BARU (model: models/gedung_apartemen_40x80m_kecil.glb, 40 m x 33,6 m, tinggi 80 m) =====
   DAFTAR GEDUNG = `daftar` di bawah (tiap item: x, z = titik tengah; yaw = putaran derajat, null = menghadap spawn; w = warna dinding/aksen/kaca '#rrggbb' atau null = asli).
   EDITOR DI GAME (editor:true): tombol "🏢 GEDUNG" di toolbar -> pilih gedung, geser X/Z, putar, ganti warna, DUPLIKAT, HAPUS. Tersimpan otomatis di HP (localStorage 'onarApart2').
   CARA "KUNCI" POSISI: atur gedung di game -> ketuk "📋 SALIN SEMUA" -> kirim teksnya ke Claude -> ditempel ke `daftar` & `editor:false`.
   Dengan editor:false panel/tombol tidak ada dan gedung selalu tampil persis sesuai `daftar` (data HP diabaikan).
   Muka depan model (+z: lobby & lampu). TABRAK:true = dinding menabrak (FENCE_RECTS). on:false untuk mematikan semua. */
window.APART_BARU={on:true,editor:false,file:'gedung_apartemen_40x80m_kecil.glb',y:.02,hadap:null,glow:.25,TABRAK:true,
 daftar:[{x:-80.68,z:-26.03,yaw:-1.4,w:{dinding:null,aksen:'#ff0080',kaca:null}},{x:-152.7,z:-28.91,yaw:-1.4,w:{dinding:null,aksen:'#0000ff',kaca:null}},{x:-242.71,z:-29.78,yaw:-1.4,w:{dinding:null,aksen:'#00ff00',kaca:null}},{x:-78.44,z:74.6,yaw:88.6,w:{dinding:null,aksen:'#ff9d00',kaca:null}},{x:-153.5,z:67.91,yaw:178.6,w:{dinding:null,aksen:'#00ffdd',kaca:null}},{x:-243.49,z:66.78,yaw:178.6,w:{dinding:null,aksen:'#5100ff',kaca:null}}]}; /* DIKUNCI dari hasil editor user; editor:true untuk mengaktifkan panel lagi */
(function(){try{
 const A=window.APART_BARU;if(!A.on)return;
 if(typeof THREE==='undefined'||typeof owG==='undefined'||typeof chB64ToBuf!=='function'){console.warn('Apartemen baru: game belum siap');return}
 const KEY='onarApart2',D2R=Math.PI/180,GR={dinding:['DindingPutih'],aksen:['AksenMerah'],kaca:['Kaca','KacaLobby']};
 const toast=t=>{try{camToast(t)}catch(e){}};
 const H=()=>A.hadap||(typeof SPAWN!=='undefined'?SPAWN:{x:40,z:-49.5});
 const clone=o=>JSON.parse(JSON.stringify(o));
 const faceYaw=(x,z)=>Math.atan2(H().x-x,H().z-z)/D2R; // +z model -> arah titik hadap
 const fill=sp=>({x:+sp.x,z:+sp.z,yaw:(sp.yaw==null||!isFinite(sp.yaw))?faceYaw(+sp.x,+sp.z):+sp.yaw,w:Object.assign({dinding:null,aksen:null,kaca:null},sp.w||{})});
 chB64ToBuf(null,A.file).then(buf=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no))).then(gl=>{
  /* PENTING: audio.js menyapu tiap 3 dtk & menyembunyikan objek yang namanya mengandung gedung/apart/tower/building/bldg (penghapus gedung GP). Nama di model & grup diganti supaya tidak ikut tersapu. */
  gl.scene.traverse(o=>{if(o.name)o.name=o.name.replace(/gedung|apart|tower|building|bldg/ig,'blk')});
  const orig={};
  gl.scene.traverse(o=>{if(!o.isMesh)return;o.userData.noCast=1;o.castShadow=false;
   [].concat(o.material).forEach(m=>{if(!m)return;
    if(m.name==='Lampu'){m.emissiveIntensity=Math.max(m.emissiveIntensity||1,2.5);m.fog=false}
    else if(!/^Kaca/.test(m.name||'')&&m.color){m.emissive=m.color.clone().multiplyScalar(A.glow)} /* malam: angkat sedikit supaya dinding terbaca */
    for(const k in GR)if(GR[k].indexOf(m.name)>=0&&!orig[k])orig[k]='#'+m.color.getHexString();
    m.needsUpdate=true})});
  gl.scene.updateMatrixWorld(true);
  const bb=new THREE.Box3().setFromObject(gl.scene),c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());
  gl.scene.position.set(-c.x,-bb.min.y,-c.z);
  /* tabrakan: 4 kotak per gedung (satu per sisi dinding, tebal 3,4 m seperti sebelumnya; sejajar sumbu dunia); angkanya ditimpa ulang tiap gedung digeser/diputar */
  const hx=sz.x/2,hz=sz.z/2,TH=1.7,loc=[[0,-hz+.5,hx,TH],[0,hz-.5,hx,TH],[-hx+.5,0,TH,hz],[hx-.5,0,TH,hz]]; /* [x lokal, z lokal, setengah panjang x, setengah panjang z] */
  const recs=[],SHARED=new Map();
  function make(sp){
   const s=fill(sp),root=gl.scene.clone(true),mats={dinding:[],aksen:[],kaca:[]},cache=new Map();
   /* material dipakai bersama antar gedung (lebih sedikit ganti-material di GPU & memori); hanya yang warnanya diubah (aksen/custom) dikloning per gedung. Editor aktif: semua dikloning supaya warna per gedung bebas diubah. */
   const grpOf=m=>{for(const k in GR)if(GR[k].indexOf(m.name)>=0)return k;return null};
   root.traverse(o=>{if(!o.isMesh)return;const f=m=>{if(!m)return m;let q=cache.get(m);if(!q){const k=grpOf(m),own=A.editor||(k&&(k==='aksen'||s.w[k]));
     if(own){q=m.clone();if(k)mats[k].push(q)}else{q=SHARED.get(m);if(!q){q=m;SHARED.set(m,q)}} /* bersama = material asli model */
     cache.set(m,q)}return q};
    o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)});
   const g=new THREE.Group();g.name='blok_hunian_baru';g.add(root);owG.add(g);
   const r={s,g,mats,rects:[]};
   if(A.TABRAK){window.FENCE_RECTS=window.FENCE_RECTS||[];loc.forEach(()=>{const q=[0,0,0,0];r.rects.push(q);window.FENCE_RECTS.push(q)})}
   recs.push(r);place(r);for(const k in mats)setCol(r,k,s.w[k]);return r}
  function place(r){const s=r.s,rot=s.yaw*D2R,cs=Math.cos(rot),sn=Math.sin(rot);
   r.g.position.set(s.x,A.y,s.z);r.g.rotation.y=rot;
   loc.forEach((q,i)=>{const X=s.x+q[0]*cs+q[1]*sn,Z=s.z-q[0]*sn+q[1]*cs,t=r.rects[i];if(!t)return;const ex=Math.abs(cs)*q[2]+Math.abs(sn)*q[3],ez=Math.abs(sn)*q[2]+Math.abs(cs)*q[3];t[0]=X-ex;t[1]=X+ex;t[2]=Z-ez;t[3]=Z+ez})}
  function setCol(r,k,hex){const col=hex||orig[k];if(!col)return;r.mats[k].forEach(m=>{m.color.set(col);if(m.emissive&&!/^Kaca/.test(m.name))m.emissive.copy(m.color).multiplyScalar(A.glow);m.needsUpdate=true})}
  function drop(r){const i=recs.indexOf(r);if(i<0)return;recs.splice(i,1);owG.remove(r.g);
r.rects.forEach(q=>{const j=window.FENCE_RECTS.indexOf(q);if(j>=0)window.FENCE_RECTS.splice(j,1)});
   r.mats.dinding.concat(r.mats.aksen,r.mats.kaca).forEach(m=>{if(!SHARED.has(m)&&m.dispose)m.dispose()})}
  /* daftar awal: dari `daftar`, atau (kalau editor aktif & ada simpanan di HP) dari simpanan */
  let list=A.daftar.map(clone);
  if(A.editor){try{let j=JSON.parse(localStorage.getItem(KEY)||'null');
   if(!j){const o=JSON.parse(localStorage.getItem('onarApart')||'null');if(o&&isFinite(o.x)&&isFinite(o.z))j={list:[o]}} /* format lama (1 gedung) */
   if(j&&Array.isArray(j.list))list=j.list.filter(q=>q&&isFinite(q.x)&&isFinite(q.z))}catch(e){}}
  list.forEach(make);
  console.log('Apartemen baru: '+recs.length+' gedung (model '+sz.x.toFixed(1)+' x '+sz.y.toFixed(1)+' x '+sz.z.toFixed(1)+' m), editor '+(A.editor?'ON':'OFF'));
  A.recs=recs;
  if(!A.editor)return;

  /* ---------- EDITOR ---------- */
  const tr=document.getElementById('tr');if(!tr)return;
  const css=document.createElement('style');
  css.textContent='#aptb{display:none}#w.ow #aptb{display:flex}'+
   '#apP{position:fixed;z-index:40;right:calc(10px + env(safe-area-inset-right,0px));top:calc(54px + env(safe-area-inset-top,0px));display:none;flex-direction:column;gap:6px;padding:10px;border-radius:14px;background:#10131fee;border:1px solid #ffffff2a;color:#fff;width:min(300px,64vw);max-height:calc(100vh - 70px);max-height:calc(100dvh - 70px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch;font:700 12px/1.2 system-ui,sans-serif}'+
   '#apP.on{display:flex}#apP h3{margin:0 0 2px;font:800 12px/1.2 system-ui,sans-serif;letter-spacing:.06em;opacity:.8}'+
   '#apP .r{display:flex;align-items:center;gap:5px;flex:none}#apP .r>span{width:62px;flex:none;opacity:.85}#apP .r>b{flex:1;text-align:center;font:800 13px system-ui,sans-serif}#apP .r input[type=number]{flex:1;min-width:0;height:36px;border:0;border-radius:10px;background:#ffffff1f;color:#fff;font:800 13px system-ui,sans-serif;text-align:center}'+
   '#apP .r input[type=color]{flex:1;height:36px;border:0;border-radius:10px;background:#ffffff1f;padding:3px}'+
   '#apP button{flex:none;height:36px;border:0;border-radius:10px;background:#ffffff1f;color:#fff;font:800 12px/1.1 system-ui,sans-serif;padding:0 10px;touch-action:manipulation}'+
   '#apP .r button{width:40px;padding:0;font-size:16px}#apP button:active{filter:brightness(1.4)}#apP button.on{background:#ffb020;color:#1a1204}#apP button.rd{background:#c2352e}';
  document.head.appendChild(css);
  const P=document.createElement('div');P.id='apP';
  P.innerHTML='<h3>🏢 GEDUNG APARTEMEN</h3>'+
   '<div class="r"><button type="button" id="apPv">◀</button><b id="apN"></b><button type="button" id="apNx">▶</button></div>'+
   '<button id="apS" type="button"></button>'+
   [['x','X'],['z','Z'],['yaw','PUTAR °']].map(a=>'<div class="r"><span>'+a[1]+'</span><button type="button" data-k="'+a[0]+'" data-d="-1">−</button><input type="number" inputmode="decimal" step="any" id="ap_'+a[0]+'"><button type="button" data-k="'+a[0]+'" data-d="1">+</button></div>').join('')+
   '<button id="apMe" type="button">🎯 TARUH DI POSISI SAYA</button><button id="apHd" type="button">🧭 HADAPKAN KE SPAWN</button>'+
   '<button id="apDp" type="button">➕ DUPLIKAT GEDUNG INI</button><button id="apDl" type="button" class="rd">🗑 HAPUS GEDUNG INI</button>'+
   '<h3>🎨 WARNA (gedung ini)</h3>'+
   [['dinding','DINDING'],['aksen','AKSEN'],['kaca','KACA']].map(a=>'<div class="r"><span>'+a[1]+'</span><input type="color" id="apc_'+a[0]+'"></div>').join('')+
   '<button id="apCo" type="button">↺ WARNA ASLI</button><button id="apCp" type="button">📋 SALIN SEMUA GEDUNG</button><button id="apRs" type="button">⟲ RESET KE DAFTAR AWAL</button>';
  document.body.appendChild(P);
  ['pointerdown','touchstart','touchmove'].forEach(n=>P.addEventListener(n,e=>e.stopPropagation()));
  const $=id=>document.getElementById(id);
  const STEPS=[{m:.5,d:1},{m:2,d:5},{m:10,d:15},{m:50,d:45}];let si=1,sel=0;
  const r2=v=>Math.round(v*100)/100,norm=y=>{y=((y%360)+360)%360;return y>180?y-360:y};
  const cur=()=>recs[sel]||null;
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({list:recs.map(r=>r.s)}))}catch(e){}};
  const hex=(r,k)=>r.s.w[k]||orig[k]||'#808080';
  const ui=()=>{const r=cur();
   $('apN').textContent=recs.length?('GEDUNG '+(sel+1)+' / '+recs.length):'BELUM ADA GEDUNG';
   $('apS').textContent='LANGKAH: '+STEPS[si].m+' m  /  '+STEPS[si].d+'° (ketuk ganti)';
   if(r){$('ap_x').value=r2(r.s.x);$('ap_z').value=r2(r.s.z);$('ap_yaw').value=r2(r.s.yaw);for(const k in GR)$('apc_'+k).value=hex(r,k)}
   $('apDp').textContent=r?'➕ DUPLIKAT GEDUNG INI':'➕ TAMBAH GEDUNG DI POSISI SAYA'};
  const upd=()=>{const r=cur();if(!r)return;r.s.yaw=norm(r.s.yaw);place(r);save();ui()};
  const me=()=>{try{const T=ow.foot?wk:ow;return{x:T.x,z:T.z}}catch(e){return null}};
  const go=d=>{if(!recs.length)return;sel=(sel+d+recs.length)%recs.length;ui();const r=cur();toast('Gedung '+(sel+1)+': X '+r2(r.s.x)+' / Z '+r2(r.s.z))};
  $('apPv').onclick=()=>go(-1);$('apNx').onclick=()=>go(1);
  $('apS').onclick=()=>{si=(si+1)%STEPS.length;ui()};
  P.querySelectorAll('.r button[data-k]').forEach(b=>b.onclick=()=>{const r=cur();if(!r)return;const k=b.dataset.k,d=+b.dataset.d;r.s[k]+=d*(k==='yaw'?STEPS[si].d:STEPS[si].m);upd()});
  ['x','z','yaw'].forEach(k=>$('ap_'+k).addEventListener('change',()=>{const r=cur(),v=parseFloat($('ap_'+k).value);if(r&&isFinite(v))r.s[k]=v;upd()}));
  $('apMe').onclick=()=>{const r=cur(),p=me();if(!r||!p)return toast('Tidak ada gedung / posisi');r.s.x=p.x;r.s.z=p.z;upd();toast('Gedung ditaruh di posisi kamu')};
  $('apHd').onclick=()=>{const r=cur();if(!r)return;r.s.yaw=faceYaw(r.s.x,r.s.z);upd();toast('Gedung menghadap spawn')};
  $('apDp').onclick=()=>{const r=cur();let n;
   if(r){const rot=r.s.yaw*D2R,off=sz.x+6;n=make({x:r.s.x+off*Math.cos(rot),z:r.s.z-off*Math.sin(rot),yaw:r.s.yaw,w:clone(r.s.w)})} // di sebelah gedung asli (searah lebar gedung)
   else{const p=me()||{x:0,z:0};n=make({x:p.x,z:p.z,yaw:null})}
   sel=recs.indexOf(n);save();ui();toast('Gedung ditambah ('+recs.length+' gedung) - sekarang yang dipilih gedung baru')};
  $('apDl').onclick=()=>{const r=cur();if(!r)return;drop(r);sel=Math.max(0,Math.min(sel,recs.length-1));save();ui();toast('Gedung dihapus ('+recs.length+' tersisa)')};
  for(const k in GR)$('apc_'+k).addEventListener('input',()=>{const r=cur();if(!r)return;r.s.w[k]=$('apc_'+k).value;setCol(r,k,r.s.w[k]);save()});
  $('apCo').onclick=()=>{const r=cur();if(!r)return;for(const k in GR){r.s.w[k]=null;setCol(r,k,null)}save();ui();toast('Warna dikembalikan ke asli')};
  $('apRs').onclick=()=>{while(recs.length)drop(recs[0]);A.daftar.forEach(sp=>make(clone(sp)));sel=0;save();ui();toast('Dikembalikan ke daftar awal')};
  $('apCp').onclick=()=>{const t='daftar:['+recs.map(r=>'{x:'+r2(r.s.x)+',z:'+r2(r.s.z)+',yaw:'+r2(r.s.yaw)+',w:{dinding:'+(r.s.w.dinding?"'"+r.s.w.dinding+"'":'null')+',aksen:'+(r.s.w.aksen?"'"+r.s.w.aksen+"'":'null')+',kaca:'+(r.s.w.kaca?"'"+r.s.w.kaca+"'":'null')+'}}').join(',')+']';
   try{navigator.clipboard.writeText(t).then(()=>toast('Disalin ('+recs.length+' gedung). Tempel ke chat.'),()=>toast(t))}catch(e){toast(t)}console.log(t)};
  const b=document.createElement('button');b.type='button';b.className='tb';b.id='aptb';b.textContent='🏢 GEDUNG';
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();P.classList.toggle('on');b.classList.toggle('on',P.classList.contains('on'));ui()});
  tr.insertBefore(b,tr.firstChild);ui();
 }).catch(e=>console.error('Apartemen baru',e));
}catch(e){console.error('Apartemen baru',e)}})();

/* ===== TROTOAR JALAN LEBAR KIRI (LKR, Z -51,1 s/d -75,1): dua sisi, model GLB trotoar.glb yang sama dengan trotoar jalan utama =====
   Utara (gambar 1 -> 2): X 18,9 (tepi timur trotoar jalan utama; dulu 16,9 -> bertumpuk 2 lapis & ada celah di sudut) s/d -272,3 di tepi jalan sisi Z -51,1, trotoar ke arah +Z.  Selatan (gambar 3): mulai X 19,0, panjang sama (289,2 m), tepi jalan sisi Z -75,1, trotoar ke arah -Z.
   Bagian selatan yang bertumpuk dengan trotoar jalan utama (NSW, X 14,85..18,9) tidak digambar ulang. Lebar & susunan sama dengan NSW (3 baris pelat + bibir trotoar di sisi aspal). Tinggi atas 22 cm (ikut naik-turun motor/karakter).
   LED WALL (dan billboard di sampingnya) digeser ke +Z sejauh ledGeser meter supaya tidak berdiri di atas trotoar. Isi ledGeser:0 untuk tidak menggeser. on:false untuk mematikan. */
window.TROTOAR_LKR={on:true,y:.12,utara:{x0:18.9,x1:-272.3},selatan:{x0:19.0,len:289.2},ledGeser:4.9};
(function(){try{
 const T=window.TROTOAR_LKR;if(!T.on)return;
 if(typeof LKR==='undefined'||typeof NSW==='undefined'||typeof owG==='undefined'||typeof THREE==='undefined'||typeof chB64ToBuf!=='function'){console.warn('Trotoar LKR: game belum siap');return}
 const EW=.118,NR=3,W=NSW.x1-NSW.x0,w=(W-EW)/NR,sz=w/1.2;
 const zN=LKR.z+LKR.w/2,zS=LKR.z-LKR.w/2;
 const sel0=Math.min(T.selatan.x0,NSW.x0); // di sebelah timur X 14,85 sudah ada trotoar jalan utama
 const sides=[{zr:zN,dir:1,rot:Math.PI,xa:T.utara.x0,xb:T.utara.x1},{zr:zS,dir:-1,rot:0,xa:sel0,xb:T.selatan.x0-T.selatan.len}];
 // tinggi lantai: motor & karakter naik ke trotoar
 const prev=window.gpcH0;
 window.gpcH0=function(x,z){for(const S of sides){if(x<=S.xa&&x>=S.xb){const d=(z-S.zr)*S.dir;if(d>=0&&d<=W)return T.y+.1}}return prev(x,z)};
 try{GRD.cache.clear()}catch(e){}
 chB64ToBuf(window.TRO_B64,'trotoar.glb').then(buf=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no))).then(gl=>{
  gl.scene.updateMatrixWorld(true);const ms=[];gl.scene.traverse(o=>{if(o.isMesh)ms.push(o)});
  const stone=ms.find(o=>/stone/i.test((o.material&&o.material.name)||''))||ms[0],edge=ms.find(o=>o!==stone);
  const prep=o=>{const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);const m=o.material;if(m.map){m.emissiveMap=m.map;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=.4}m.side=THREE.DoubleSide;m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-8;m.needsUpdate=true;return [g,m]};
  const tiles=[];sides.forEach(S=>{const len=S.xa-S.xb,n=Math.max(1,Math.round(len/2)),Lt=len/n;for(let i=0;i<n;i++)tiles.push({S,x:S.rot?S.xa-i*Lt+Lt/2:S.xa-(i+1)*Lt-Lt/2,h:Lt/2})});
  const d=new THREE.Object3D(),[g0,m0]=prep(stone),im0=new THREE.InstancedMesh(g0,m0,tiles.length*NR);let k=0;
  tiles.forEach(t=>{d.rotation.y=t.S.rot;for(let r=0;r<NR;r++){const q=-EW-r*w+.26*sz;d.position.set(t.x,T.y,t.S.zr-t.S.dir*q);d.scale.set(t.h,1,sz);d.updateMatrix();im0.setMatrixAt(k++,d.matrix)}});
  im0.frustumCulled=false;owG.add(im0);
  if(edge){const [g1,m1]=prep(edge),im1=new THREE.InstancedMesh(g1,m1,tiles.length);
   tiles.forEach((t,i)=>{d.rotation.y=t.S.rot;d.position.set(t.x,T.y,t.S.zr-t.S.dir*.142);d.scale.set(t.h,1,1);d.updateMatrix();im1.setMatrixAt(i,d.matrix)});
   im1.frustumCulled=false;owG.add(im1)}
  console.log('Trotoar LKR: '+tiles.length+' ubin (2 sisi), lebar '+W.toFixed(2)+' m');
 }).catch(e=>console.error('Trotoar LKR',e));
 // geser LED wall + billboard di sampingnya ke +Z (keluar dari trotoar)
 const gs=T.ledGeser;
 if(gs&&window.LEDW&&!LEDW._geser){LEDW._geser=1;LEDW.z+=gs;if(window.LED_OBJ)LED_OBJ.position.z=LEDW.z}
 if(gs&&window.BBD&&!BBD._geser){BBD._geser=1;const z0=BBD.z;BBD.z+=gs;if(window.BBD_OBJ){BBD_OBJ.position.z=BBD.z;const P=window.GP_POLES;if(P)P.forEach(q=>{if(q&&q[0]===BBD.x&&q[1]===z0)q[1]=BBD.z})}}
}catch(e){console.error('Trotoar LKR',e)}})();

/* ===== TROTOAR JALAN UTAMA SISI KIRI, DISAMBUNG KE UTARA (model GLB trotoar.glb, sama dengan NSW) =====
   Lurus searah sumbu Z dari Z -49,8 (gambar 1, X 17,8) sampai Z 80,8 (gambar 2, X 15,1), di jalur yang sama dengan NSW (X 14,85..18,9, lebar 4,05 m, bibir trotoar di sisi aspal jalan utama).
   Tinggi atas sama dengan NSW (12 cm). Motor & karakter naik ke atasnya lewat gpcH0 (sama seperti trotoar lain).
   MOBIL BMW dan CEWE yang diparkir di Z 52 ikut diangkat ke tinggi trotoar supaya berdiri DI ATAS trotoar (tidak tenggelam). Cewe dulu berdiri di sisi barat mobil (X 14,25) = di luar trotoar,
   sekarang dipindah ke sisi timur mobil (beside:-1,75 -> X 17,75) supaya ikut di atas trotoar. Ubah beside kalau mau posisi lain (0 = tepat di mobil; positif = barat).
   on:false untuk mematikan. */
window.TROTOAR_UTAMA_UTARA={on:true,z0:-47.05,z1:80.8,beside:-1.75}; // z0 dulu -49,8: bertumpuk dengan trotoar LKR (Z -51,1..-47,05). Sekarang mulai tepat di ujung utara trotoar LKR; sudut Z -51,1..-47,05 dikerjakan trotoar LKR (X 14,85..18,9) + bibir trotoar sudut di bawah
(function(){try{
 const T=window.TROTOAR_UTAMA_UTARA;if(!T.on)return;
 if(typeof NSW==='undefined'||typeof owG==='undefined'||typeof THREE==='undefined'||typeof chB64ToBuf!=='function'){console.warn('Trotoar utama utara: game belum siap');return}
 const L=NSW.x0,R=NSW.x1,EW=.118,NR=3,w=(R-EW-L)/NR,sz=w/1.2,Y=NSW.y,top=Y+.1,za=Math.min(T.z0,T.z1),zb=Math.max(T.z0,T.z1);
 const len=zb-za,n=Math.max(1,Math.round(len/2)),Lt=len/n;
 // tinggi lantai: motor & karakter naik ke trotoar (kalau tumpang tindih dengan trotoar lain, yang lebih tinggi dipakai)
 const prev=window.gpcH0;
 window.gpcH0=function(x,z){const h=prev(x,z);return(x>=L&&x<=R&&z>=za&&z<=zb)?Math.max(h,top):h};
 try{GRD.cache.clear()}catch(e){}
 chB64ToBuf(window.TRO_B64,'trotoar.glb').then(buf=>new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no))).then(gl=>{
  gl.scene.updateMatrixWorld(true);const ms=[];gl.scene.traverse(o=>{if(o.isMesh)ms.push(o)});
  const stone=ms.find(o=>/stone/i.test((o.material&&o.material.name)||''))||ms[0],edge=ms.find(o=>o!==stone);
  const prep=o=>{const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);const m=o.material;if(m.map){m.emissiveMap=m.map;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=.4}m.side=THREE.DoubleSide;m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-8;m.needsUpdate=true;return [g,m]};
  const d=new THREE.Object3D();d.rotation.y=Math.PI/2; // sama seperti NSW: sumbu panjang ubin searah Z, ubin ke-i menempati Z [za+i*Lt, za+(i+1)*Lt]
  const [g0,m0]=prep(stone),im0=new THREE.InstancedMesh(g0,m0,n*NR);let k=0;
  for(let i=0;i<n;i++){const zc=za+(i+1.5)*Lt;for(let r=0;r<NR;r++){d.position.set(R-EW-r*w+.26*sz,Y,zc);d.scale.set(Lt/2,1,sz);d.updateMatrix();im0.setMatrixAt(k++,d.matrix)}}
  im0.frustumCulled=false;owG.add(im0);
  if(edge){const [g1,m1]=prep(edge),im1=new THREE.InstancedMesh(g1,m1,n);
   for(let i=0;i<n;i++){d.position.set(R+.142,Y,za+(i+1.5)*Lt);d.scale.set(Lt/2,1,1);d.updateMatrix();im1.setMatrixAt(i,d.matrix)}
   im1.frustumCulled=false;owG.add(im1);
   /* BIBIR SUDUT: sisi timur (tepi aspal jalan utama) dari Z -51,1 (tepi utara jalan LKR) sampai z0, setinggi trotoar LKR, supaya bibir trotoar LKR (sisi selatan) & bibir jalan utama (sisi timur) bertemu rapi di sudut */
   const LK=window.TROTOAR_LKR;if(LK&&LK.on&&typeof LKR!=='undefined'){const zc=LKR.z+LKR.w/2;
    if(za>zc+.05){const nc=Math.max(1,Math.round((za-zc)/2)),Lc=(za-zc)/nc,im2=new THREE.InstancedMesh(g1,m1,nc);
     for(let i=0;i<nc;i++){d.position.set(R+.142,LK.y,zc+(i+1.5)*Lc);d.scale.set(Lc/2,1,1);d.updateMatrix();im2.setMatrixAt(i,d.matrix)}
     im2.frustumCulled=false;owG.add(im2)}}}
  console.log('Trotoar utama utara: '+n+' ubin, Z '+za+' s/d '+zb);
 }).catch(e=>console.error('Trotoar utama utara',e));
 // mobil BMW & cewe (mobil-bmw.js dimuat setelah file ini) -> angkat ke tinggi trotoar; cewe pindah ke sisi timur mobil
 let tries=0;const iv=setInterval(()=>{try{
  const B=window.BMW,C=window.CWE;if(++tries>200){clearInterval(iv);return}if(!B||!C)return;
  if(!C._tu){C._tu=1;C.beside=T.beside;const ch=B.hdeg*Math.PI/180,fw=[-Math.sin(ch),-Math.cos(ch)],lf=[-Math.cos(ch),Math.sin(ch)];
   C.x=B.x+lf[0]*C.beside+fw[0]*C.along;C.z=B.z+lf[1]*C.beside+fw[1]*C.along}
  B.y=top;C.y=top;if(B.obj)B.obj.position.y=top;if(C.obj)C.obj.position.set(C.x,top,C.z);
  if(B.obj&&C.obj)clearInterval(iv);
 }catch(e){clearInterval(iv);console.error('Trotoar utama utara (BMW/cewe)',e)}},300);
}catch(e){console.error('Trotoar utama utara',e)}})();

/* ===== PERBAIKI: JOYSTICK TIDAK MUNCUL & TOMBOL NAIK MOTOR HILANG SETELAH TURUN MOTOR =====
   Penyebab: core.js (baris pengganti tampilan jalan-kaki/naik motor) menyembunyikan tombol dengan id bl, br, brk, bn, rv, gas, wh, tapi elemen #rv (tombol mundur)
   tidak ada lagi di index.html -> $('rv') = null -> TypeError di tengah daftar, jadi gas & wheelie tetap tampil, joystick tidak pernah ditampilkan, dan error berulang tiap frame.
   Perbaikan: buat elemen #rv kosong (tak terlihat, tanpa ukuran, tidak mengganggu tata letak) supaya daftar itu selesai dijalankan. */
(function(){try{
 if(!document.getElementById('rv')){const d=document.createElement('div');d.id='rv';d.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none';document.body.appendChild(d)}
}catch(e){console.error('Perbaikan #rv',e)}})();
