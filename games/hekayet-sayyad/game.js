/* حكاية صياد | الإصدار v3 | تاريخ الإصدار 2026-11-29 */
(function(){
"use strict";
const $=id=>document.getElementById(id);

/* ---------- الحفظ (نفس المفتاح hekaya_v1؛ بنزود st للإحصائيات وبنقرأ الحفظ القديم عادي) ---------- */
const SAVE_KEY='hekaya_v1';
const MAXLV={rod:4,bait:5,bag:5,shoes:5};          // الصنارة: 5 مستويات = مستوى البداية + 4 تطويرات
let S={money:0,caught:0,u:{rod:0,bait:0,bag:0,shoes:0},inv:{tilapia:0,catfish:0,mullet:0,gold:0,legend:0},st:{sold:0,earned:0,best:0}};
let migrated=false;
try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(raw){const s=JSON.parse(raw);if(s){
    S.money=Math.max(0,+s.money||0);S.caught=Math.max(0,+s.caught||0);
    if(s.u)for(const k in S.u)if(k in s.u)S.u[k]=Math.max(0,Math.min(5,Math.floor(+s.u[k]||0)));
    if(S.u.rod>MAXLV.rod){S.u.rod=MAXLV.rod;S.money+=393;migrated=true}   // حفظ v1/v2 كان فيه 5 تطويرات للصنارة: نرجّع تمن الأخير
    if(s.inv)for(const k in S.inv)if(k in s.inv)S.inv[k]=Math.max(0,Math.floor(+s.inv[k]||0));
    if(s.st){S.st.sold=Math.max(0,Math.floor(+s.st.sold||0));S.st.earned=Math.max(0,Math.floor(+s.st.earned||0));S.st.best=Math.max(0,Math.min(100,Math.floor(+s.st.best||0)))}
  }}
}catch(e){}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S))}catch(e){}}
if(migrated)save();

/* ---------- السمك والتطويرات ---------- */
const FISH=[
  {k:'tilapia',n:'بلطي',w0:46,wr:-2,price:8,color:0x6fb6c9},
  {k:'catfish',n:'قرموط',w0:26,wr:-1,price:15,color:0x4a3626},
  {k:'mullet', n:'بوري',w0:16,wr:0, price:25,color:0x9aa7b0},
  {k:'gold',   n:'سمكة ذهبية',w0:8,wr:2, price:60,color:0xffd34d},
  {k:'legend', n:'سمكة أسطورية',w0:4,wr:1, price:150,color:0x8e5bff}
];
const LUCK_STEP=1.25;                                   // كل مستوى صنارة = 1.25 درجة حظ
function weightsAt(k){const l=k*LUCK_STEP;return FISH.map(f=>Math.max(1,f.w0+f.wr*l))}
function rareAt(k){const w=weightsAt(k),t=w.reduce((a,b)=>a+b,0);return (w[3]+w[4])/t}
function legendAt(k){const w=weightsAt(k),t=w.reduce((a,b)=>a+b,0);return w[4]/t}
const waitAt=l=>Math.max(1.6,5*Math.pow(0.88,l));
const capAt=l=>5+3*l;
const spdAt=l=>3.4*(1+0.15*l);
const ROD_NAMES=['صنارة الخشب','صنارة البكرة','الصنارة الزرقاء','الصنارة البنفسجية','الصنارة الذهبية'];
const UPG=[
  {k:'rod',  n:'الصنارة المتطورة',d:'بتزوّد حظ السمك النادر',base:60,max:4,thumb:'rod', fb:'🎣',lvl:u=>u+1,lvMax:5,lab:'حظ النادر',val:l=>Math.round(rareAt(l)*100)+'%'},
  {k:'bait', n:'سرعة الصيد',      d:'بتقلل وقت انتظار السمكة',  base:80,max:5,thumb:'clock',fb:'⏱️',lvl:u=>u,  lvMax:5,lab:'وقت الانتظار',val:l=>waitAt(l).toFixed(1)+' ثانية'},
  {k:'bag',  n:'حقيبة أكبر',      d:'بتزوّد سعة الشنطة',        base:50,max:5,thumb:'bag', fb:'🎒',lvl:u=>u,  lvMax:5,lab:'سعة الشنطة',val:l=>capAt(l)+' سمكة'},
  {k:'shoes',n:'حذاء أسرع',       d:'بيزوّد سرعة الحركة',       base:70,max:5,thumb:'boot',fb:'👟',lvl:u=>u,  lvMax:5,lab:'السرعة',val:l=>'×'+(1+0.15*l).toFixed(2)}
];
const cost=u=>Math.floor(u.base*Math.pow(1.6,S.u[u.k]));
const bagCap=()=>capAt(S.u.bag);
const waitTime=()=>waitAt(S.u.bait);
const moveSpeed=()=>spdAt(S.u.shoes);
const totalInv=()=>Object.values(S.inv).reduce((a,b)=>a+b,0);
function pickFish(){
  const w=weightsAt(S.u.rod),total=w.reduce((a,b)=>a+b,0);let r=Math.random()*total;
  for(let i=0;i<FISH.length;i++){if(r<w[i])return FISH[i];r-=w[i]}
  return FISH[0];
}
const sellValue=()=>FISH.reduce((a,f)=>a+S.inv[f.k]*f.price,0);

/* ---------- الصوت ---------- */
let AC=null,sndOn=true;
try{sndOn=localStorage.getItem('hekaya_snd')!=='0'}catch(e){}
function audioInit(){if(AC)return;try{const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}catch(e){}if(AC&&AC.state==='suspended'){try{AC.resume()}catch(e){}}}
function tone(f,d,type,vol,to,delay){
  if(!AC||!sndOn)return;
  try{
    const t0=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(to)o.frequency.exponentialRampToValueAtTime(to,t0+d);
    g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(vol||0.12,t0+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);
    o.connect(g);g.connect(AC.destination);o.start(t0);o.stop(t0+d+0.03);
  }catch(e){}
}
function noise(d,vol,delay){
  if(!AC||!sndOn)return;
  try{
    const n=Math.floor(AC.sampleRate*d),b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);
    for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
    const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter(),t0=AC.currentTime+(delay||0);
    f.type='lowpass';f.frequency.value=1400;g.gain.value=vol||0.12;s.buffer=b;s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t0);
  }catch(e){}
}
function sfx(k){
  if(k==='cast'){tone(260,0.28,'sawtooth',0.05,900)}
  else if(k==='splash'){noise(0.35,0.16)}
  else if(k==='bite'){tone(880,0.1,'square',0.09);tone(1180,0.14,'square',0.09,null,0.12)}
  else if(k==='pull'){tone(220,0.22,'triangle',0.1,480)}
  else if(k==='catch'){[523,659,784,1047].forEach((f,i)=>tone(f,0.16,'triangle',0.12,null,i*0.08))}
  else if(k==='miss'){tone(300,0.35,'sine',0.1,140)}
  else if(k==='buy'){tone(988,0.09,'square',0.08);tone(1319,0.22,'square',0.08,null,0.09)}
  else if(k==='sell'){tone(1200,0.08,'triangle',0.1);tone(1500,0.08,'triangle',0.1,null,0.08);tone(1800,0.16,'triangle',0.1,null,0.16)}
  else if(k==='talk'){tone(420,0.08,'sine',0.08);tone(520,0.1,'sine',0.08,null,0.09)}
  else if(k==='perfect'){[784,988,1319,1568].forEach((f,i)=>tone(f,0.14,'square',0.07,null,i*0.06))}
  else if(k==='tap'){tone(700,0.06,'square',0.07)}
}

/* ---------- أدوات بناء المشهد ---------- */
let renderer,scene,camera,player,vendor,water,waterBase,sun;
const CAM_OFF={x:0,y:11.0,z:12.4};
const GEO={},MAT={};
const geo=(w,h,d)=>{const k=w+'|'+h+'|'+d;return GEO[k]||(GEO[k]=new THREE.BoxGeometry(w,h,d))};
const mat=c=>MAT[c]||(MAT[c]=new THREE.MeshLambertMaterial({color:c}));
const glow=c=>{const k='g'+c;return MAT[k]||(MAT[k]=new THREE.MeshBasicMaterial({color:c}))};
function box(p,w,h,d,c,x,y,z,o){
  const m=new THREE.Mesh(geo(w,h,d),mat(c));m.position.set(x||0,y||0,z||0);
  if(o){if(o.cs)m.castShadow=true;if(o.rs)m.receiveShadow=true;if(o.ry)m.rotation.y=o.ry;if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz}
  p.add(m);return m;
}
function cyl(p,r,h,c,x,y,z,seg,o){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg||10),mat(c));m.position.set(x||0,y||0,z||0);
  if(o){if(o.cs)m.castShadow=true;if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz}
  p.add(m);return m;
}
function ball(p,r,c,x,y,z){const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),mat(c));m.position.set(x||0,y||0,z||0);p.add(m);return m}
function tor(p,r,t,c,x,y,z){const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,5,10),mat(c));m.position.set(x||0,y||0,z||0);p.add(m);return m}
function gemBox(p,s,c,x,y,z){const m=new THREE.Mesh(geo(s,s,s),glow(c));m.position.set(x||0,y||0,z||0);m.rotation.set(0.6,0.7,0);p.add(m);return m}
function grp(p,x,y,z){const g=new THREE.Group();g.position.set(x||0,y||0,z||0);if(p)p.add(g);return g}
function safe(f){try{f()}catch(e){console.error('build:',f.name,e)}}
function canvasTex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  return new THREE.CanvasTexture(c);
}
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),easeOut=t=>1-Math.pow(1-t,3);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};

/* عوائق (مستطيلات ودوائر) */
const RECTS=[],CIRCS=[];
const BOUND={x:9.4,zMin:-6.9,zMax:6.4},PR=0.3;
function blocked(x,z){
  if(x<-BOUND.x||x>BOUND.x||z<BOUND.zMin||z>BOUND.zMax)return true;
  if(z>3.1&&Math.abs(x)>0.7)return true;
  for(const r of RECTS)if(x>r[0]-PR&&x<r[1]+PR&&z>r[2]-PR&&z<r[3]+PR)return true;
  for(const c of CIRCS)if(Math.hypot(x-c[0],z-c[1])<c[2]+PR)return true;
  return false;
}

/* =========================================================
   الصنارات الخمسة (مجسمات 3D حقيقية، كل واحدة شكلها وتفاصيلها مختلفة)
   الصنارة متجهة على محور +z، والمقبض عند الأصل (مكان اليد)
   ========================================================= */
function rodChain(g,z0,segs,bend){
  const nodes=[];let p=g,z=z0;
  for(const s of segs){const n=grp(p,0,0,z);n.rotation.x=bend;box(n,s[1],s[1],s[0],s[2],0,0,s[0]/2,{cs:1});nodes.push([n,s[0]]);p=n;z=s[0]}
  return {tip:grp(p,0,0,z),nodes};
}
function reelUnit(g,x,y,z,r,bodyC,flangeC,handleC,knobC,spoolC){
  const R=grp(g,x,y,z);
  cyl(R,r,0.1,bodyC,0,0,0,12,{rz:Math.PI/2,cs:1});
  [-1,1].forEach(s=>cyl(R,r*1.14,0.025,flangeC,s*0.066,0,0,12,{rz:Math.PI/2}));
  if(spoolC)cyl(R,r*0.9,0.105,spoolC,0,0,0,12,{rz:Math.PI/2});
  box(R,0.06,0.14,0.12,0x333333,0,r*0.9,0,{});                   // قدم البكرة
  const cr=grp(R,0.11,0,0);box(cr,0.035,r*1.8,0.035,handleC,0.02,-r*0.05,0,{});ball(cr,0.05,knobC,0.045,r*0.85,0);
  return {R,cr};
}
function buildRodModel(lv){
  const g=new THREE.Group(),fx=[];let crank=null,tip=null;
  const B=(w,h,d,c,x,y,z)=>box(g,w,h,d,c,x,y,z,{cs:1});
  if(lv===1){
    // خشب بسيط: عصاية رفيعة بمقبض عادي ومسمار للخيط، من غير بكرة
    B(0.13,0.13,0.72,0x8a5a2b,0,0,0.04);B(0.1,0.1,0.05,0x5b3a1a,0,0,-0.35);
    B(0.05,0.15,0.05,0x5b3a1a,0,0.1,0.5);
    const c=rodChain(g,0.4,[[1.0,0.085,0x9c6c3a],[1.0,0.064,0x8a5a2b],[0.9,0.046,0x7a4b25]],0);
    c.nodes.forEach(n=>box(n[0],0.1,0.1,0.05,0xd8c79a,0,0,n[1]-0.03,{}));
    tor(c.nodes[2][0],0.04,0.012,0x4a3018,0,0.05,0.85);tip=c.tip;
  }else if(lv===2){
    // بكرة صغيرة ومقبض فلين واضح
    B(0.15,0.15,0.66,0xd2a86a,0,0,0.04);
    [-0.2,0.04,0.28].forEach(z=>B(0.165,0.165,0.04,0x4a2f18,0,0,z));
    B(0.13,0.13,0.06,0x222222,0,0,-0.35);
    const c=rodChain(g,0.4,[[1.0,0.075,0x6b3a20],[1.0,0.058,0x5b3a1f],[0.9,0.042,0x4a2f18]],0.02);
    c.nodes.forEach(n=>box(n[0],0.09,0.09,0.05,0xc62828,0,0,n[1]-0.03,{}));
    [[0,0.55],[1,0.5],[2,0.55]].forEach(q=>tor(c.nodes[q[0]][0],0.045,0.012,0xbdbdbd,0,0.07,c.nodes[q[0]][1]*q[1]));
    const r=reelUnit(g,0,-0.17,0.12,0.11,0x2b2b2b,0xbdbdbd,0xbdbdbd,0xe53935,null);crank=r.cr;tip=c.tip;
  }else if(lv===3){
    // زرقاء متطورة: بكرة معدنية كبيرة، مقبض مطاط بخطوط فضي، دلائل خيط كتير، ميلان خفيف
    B(0.16,0.16,0.74,0x0d3b73,0,0,0.04);
    [-0.2,0,0.2].forEach(z=>B(0.17,0.05,0.07,0xcfd8dc,0,0.06,z));
    B(0.14,0.14,0.07,0xcfd8dc,0,0,-0.37);B(0.15,0.15,0.05,0xcfd8dc,0,0,0.43);
    const c=rodChain(g,0.45,[[0.8,0.08,0x1e88e5],[0.8,0.066,0x1976d2],[0.75,0.052,0x1e88e5],[0.6,0.04,0x64b5f6]],0.04);
    c.nodes.forEach(n=>box(n[0],0.095,0.095,0.04,0xffffff,0,0,n[1]-0.02,{}));
    [[0,0.4],[0,0.8],[1,0.5],[2,0.4],[2,0.85],[3,0.6]].forEach(q=>tor(c.nodes[q[0]][0],0.048-q[0]*0.004,0.011,0xcfd8dc,0,0.07,c.nodes[q[0]][1]*q[1]));
    const r=reelUnit(g,0,-0.19,0.14,0.14,0xcfd8dc,0x90a4ae,0x455a64,0x263238,0x546e7a);crank=r.cr;
    box(g,0.07,0.07,0.12,0x90a4ae,0,0.09,0.55,{});tip=c.tip;
  }else if(lv===4){
    // بنفسجية: كربون بخطوط وردي، بكرة كروم كبيرة بخيط ملفوف وذراع دهبي، دلائل بتلمع، خيط ممدود على الصنارة
    B(0.17,0.17,0.78,0x1b1027,0,0,0.04);
    [-0.25,-0.05,0.15,0.33].forEach(z=>B(0.19,0.19,0.045,0x7b1fa2,0,0,z));
    B(0.15,0.15,0.1,0x7b1fa2,0,0,-0.4);gemBox(g,0.09,0xff80ff,0,0.11,0.45);
    const c=rodChain(g,0.5,[[0.7,0.088,0x8e24aa],[0.7,0.072,0x4a148c],[0.65,0.06,0x8e24aa],[0.55,0.048,0x4a148c],[0.45,0.036,0x8e24aa]],0.055);
    c.nodes.forEach((n,i)=>box(n[0],0.1,0.1,0.045,i%2?0xff80ab:0xffffff,0,0,n[1]-0.02,{}));
    const gl=[];[[0,0.45],[0,0.85],[1,0.5],[2,0.4],[2,0.85],[3,0.6],[4,0.7]].forEach(q=>{tor(c.nodes[q[0]][0],0.05-q[0]*0.004,0.012,0xe0e0e0,0,0.075,c.nodes[q[0]][1]*q[1]);});
    for(let i=1;i<=3;i++){const b=gemBox(c.nodes[i][0],0.05,0xea80fc,0,0.11,c.nodes[i][1]*0.5);gl.push(b)}
    const r=reelUnit(g,0,-0.2,0.16,0.16,0x4a148c,0xe0e0e0,0xffd54f,0xffd54f,0xeaffff);crank=r.cr;
    cyl(r.R,0.04,0.02,0x00e5ff,0.075,0.06,0.0,6,{rz:Math.PI/2});
    box(g,0.1,0.07,0.07,0xe0e0e0,0,0.1,0.58,{});
    fx.push(...gl);tip=c.tip;
  }else{
    // ذهبية: أطول وأتخن، لمسات لؤلؤ وجواهر، بكرة مزخرفة بجناحين، قمة بتنوّر
    B(0.19,0.19,0.82,0x3e2723,0,0,0.04);
    [-0.3,-0.08,0.14,0.34].forEach(z=>B(0.215,0.215,0.05,0xffc107,0,0,z));
    [-0.19,0.03,0.24].forEach(z=>B(0.2,0.2,0.04,0xfff8e1,0,0,z));
    const pom=grp(g,0,0,-0.46);box(pom,0.2,0.2,0.1,0xffc107,0,0,0,{cs:1});const pg=gemBox(pom,0.17,0xff1744,0,0,-0.1);fx.push(pg);
    gemBox(g,0.1,0x40c4ff,0,0.125,0.47);
    const c=rodChain(g,0.5,[[0.75,0.1,0xffc107],[0.75,0.086,0xffa000],[0.7,0.07,0xffc107],[0.6,0.056,0xffa000],[0.5,0.042,0xffd54f]],0.07);
    c.nodes.forEach((n,i)=>{box(n[0],0.115,0.115,0.05,0xfff8e1,0,0,n[1]-0.02,{});if(i<4)box(n[0],0.12,0.12,0.03,0xd50000,0,0,n[1]*0.5,{})});
    const gl=[];[[0,0.4],[0,0.8],[1,0.45],[1,0.85],[2,0.5],[3,0.5],[4,0.7]].forEach(q=>{tor(c.nodes[q[0]][0],0.055-q[0]*0.004,0.014,0xffd54f,0,0.085,c.nodes[q[0]][1]*q[1])});
    for(let i=0;i<4;i++){gl.push(gemBox(c.nodes[i][0],0.05,i%2?0x40c4ff:0xff5252,0,0.12,c.nodes[i][1]*0.6))}
    const r=reelUnit(g,0,-0.23,0.18,0.18,0xffc107,0xffd54f,0xffc107,0xfff8e1,0xb3e5fc);crank=r.cr;
    [-1,1].forEach(s=>{box(r.R,0.02,0.24,0.34,0xffd54f,s*0.11,0.0,0,{rz:s*0.25})});     // جناحين
    box(g,0.14,0.07,0.1,0xffd54f,0,0.1,0.6,{});
    const tipg=c.tip;const star=gemBox(tipg,0.14,0xfff176,0,0,0.04);const orb=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,6),glow(0xffffff));orb.position.set(0,0,0.12);tipg.add(orb);
    box(tipg,0.34,0.03,0.03,0xfff176,0,0,0.04,{});box(tipg,0.03,0.34,0.03,0xfff176,0,0,0.04,{});
    fx.push(...gl,star,orb);tip=tipg;
  }
  return {g,tip,crank,fx};
}

/* مجسمات الأيقونات التانية للوحة التطويرات (ساعة، شنطة، حذاء) */
function buildClock(){
  const g=new THREE.Group();
  cyl(g,0.85,0.3,0x1e88e5,0,0,0,16,{rx:Math.PI/2});cyl(g,0.72,0.34,0xffffff,0,0,0.02,16,{rx:Math.PI/2});
  box(g,0.2,0.3,0.2,0x90a4ae,0,0.98,0,{});box(g,0.14,0.14,0.14,0x90a4ae,0.7,0.7,0,{ry:0.7});
  for(let i=0;i<12;i++){const a=i*Math.PI/6;box(g,0.05,i%3?0.1:0.16,0.05,0x263238,Math.sin(a)*0.58,Math.cos(a)*0.58,0.2,{rz:-a})}
  box(g,0.06,0.46,0.05,0x263238,0,0.2,0.22,{});box(g,0.05,0.34,0.05,0xe53935,0.17,-0.1,0.24,{rz:-1.1});
  return g;
}
function buildBag(){
  const g=new THREE.Group();
  box(g,1.2,1.4,0.7,0xc9893f,0,0,0,{});box(g,1.26,0.5,0.76,0xa8692a,0,0.62,0,{});
  box(g,1.0,0.6,0.26,0xd9a05a,0,-0.3,0.46,{});box(g,0.3,0.3,0.04,0xffd54f,0,0.45,0.4,{});
  box(g,0.12,1.2,0.05,0x5b3a1a,-0.35,0.0,0.38,{});box(g,0.12,1.2,0.05,0x5b3a1a,0.35,0.0,0.38,{});
  box(g,0.5,0.14,0.14,0x5b3a1a,0,1.0,0,{});box(g,0.2,0.4,0.2,0x8a5a2b,-0.7,-0.2,0,{});box(g,0.2,0.4,0.2,0x8a5a2b,0.7,-0.2,0,{});
  return g;
}
function buildBoot(){
  const g=new THREE.Group();
  box(g,1.6,0.22,0.7,0xffffff,0,-0.5,0,{});box(g,1.0,0.8,0.62,0xe53935,-0.25,-0.0,0,{});
  box(g,0.75,0.5,0.62,0xe53935,0.42,-0.15,0,{});box(g,0.5,0.3,0.6,0xffffff,0.68,-0.28,0,{});
  box(g,0.9,0.26,0.66,0x263238,-0.3,0.45,0,{});
  for(let i=0;i<3;i++)box(g,0.34,0.07,0.66,0xffffff,0.05+i*0.2,0.05+(i==2?-0.1:0)+0.05*(2-i),0.0,{ry:0});
  box(g,0.25,0.45,0.66,0xffffff,-0.7,0.0,0,{});
  return g;
}

/* صور الأيقونات: بنرسم نفس المجسمات 3D بكاميرا صغيرة ونحفظها كصورة للبطاقات (مش صور جاهزة) */
const THUMB={};
function makeThumbs(){
  try{
    const cv=document.createElement('canvas');cv.width=cv.height=160;
    const r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});
    r.setSize(160,160,false);r.setClearColor(0x000000,0);
    const sc=new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff,0x8a7a5a,1.0));
    const dl=new THREE.DirectionalLight(0xffffff,0.75);dl.position.set(3,6,5);sc.add(dl);
    const cam=new THREE.PerspectiveCamera(30,1,0.1,60);
    function shot(key,obj,rotY,rotX,dist,off,scl){
      const outer=new THREE.Group(),inner=new THREE.Group();
      inner.rotation.x=rotX;outer.rotation.y=rotY;obj.position.set(off[0],off[1],off[2]);
      if(scl)inner.scale.set(scl[0],scl[1],scl[2]);
      inner.add(obj);outer.add(inner);sc.add(outer);
      cam.position.set(0,0.4,dist);cam.lookAt(0,0,0);r.render(sc,cam);
      THUMB[key]=cv.toDataURL('image/png');sc.remove(outer);
    }
    for(let lv=1;lv<=5;lv++)shot('rod'+lv,buildRodModel(lv).g,1.15,-0.5,8.8,[0,0,-1.55],[2.3,2.3,1]);
    shot('clock',buildClock(),0.35,0.1,5.2,[0,0,0]);
    shot('bag',buildBag(),0.55,0.1,5.6,[0,0,0]);
    shot('boot',buildBoot(),0.5,0.15,5.6,[0,0,0]);
    r.dispose();
  }catch(e){console.warn('thumbs',e)}
}

/* ---------- الأرض والشاطئ ---------- */
const SANDC=0xe9cb86;
function buildGround(){
  const g=grp(scene);
  box(g,60,0.5,13.2,SANDC,0,-0.25,-3.0,{rs:1});
  box(g,60,0.5,10,0x6dbb4a,0,-0.22,-14.6,{rs:1});
  box(g,60,0.5,0.9,0xd9bb77,0,-0.31,3.85,{rs:1});
  box(g,60,0.5,0.7,0xc4a463,0,-0.4,4.6,{rs:1});
  [[-9,-13,7,1.4,4,0x5da63f],[9.5,-12.5,8,1.8,4,0x56a03a],[0,-15,10,1.1,3,0x62ad43],[-17,-11,6,1.2,5,0x5da63f],[17,-11,6,1.5,5,0x56a03a],[-24,-12,8,1.6,5,0x56a03a],[24,-12,8,1.2,5,0x5da63f]].forEach(h=>box(g,h[2],h[3],h[4],h[5],h[0],h[3]/2-0.2,h[1],{rs:1}));
  [[-7.6,-1.5,2.6,3.2],[7.8,-3.0,3,4],[-1.8,-6.5,3.6,2.2],[5.4,-6.4,3,2.4],[-9.5,-6.5,3,4],[10,0.5,3,3],[-10.5,0.5,3,3],[0.5,-3.8,2.6,1.6]].forEach(p=>box(g,p[2],0.06,p[3],0x7fc752,p[0],0.03,p[1],{rs:1}));
  [[-4.2,-1.0],[-3.3,-0.35],[-2.4,0.15],[-1.5,0.7],[-0.8,1.15]].forEach((p,i)=>box(g,0.85,0.05,0.7,0xcaa86a,p[0],0.035,p[1],{rs:1,ry:i%2?0.3:-0.25}));
  [[1.4,0.9],[2.6,0.3],[3.8,-0.2],[5.0,-0.2]].forEach((p,i)=>box(g,0.8,0.05,0.65,0xcaa86a,p[0],0.035,p[1],{rs:1,ry:i%2?0.2:-0.2}));
  box(g,2.4,0.05,2.8,0xcaa86a,-4.6,0.035,-1.8,{rs:1});
  for(let i=0;i<18;i++){const x=-22+i*2.5+rnd()*0.8;box(g,1.2+rnd()*0.8,0.04,0.22,0xf2ffff,x,-0.075,4.55+rnd()*0.35,{})}
}
function buildWater(){
  const geom=new THREE.PlaneGeometry(110,52,36,22);geom.rotateX(-Math.PI/2);
  water=new THREE.Mesh(geom,new THREE.MeshPhongMaterial({color:0x2b9bd8,flatShading:true,transparent:true,opacity:0.92,shininess:70,specular:0x88ccee}));
  water.position.set(0,-0.12,29);scene.add(water);
  const p=geom.attributes.position,n=p.count;waterBase=new Float32Array(n*2);
  for(let i=0;i<n;i++){waterBase[i*2]=p.getX(i);waterBase[i*2+1]=p.getZ(i)}
}
function animWater(t){
  if(!water)return;const p=water.geometry.attributes.position,n=p.count;
  for(let i=0;i<n;i++){
    const x=waterBase[i*2],z=waterBase[i*2+1];
    p.setY(i,Math.sin(x*0.45+t*1.3)*0.035+Math.cos(z*0.55+t*1.0)*0.03+Math.sin((x+z)*0.9+t*1.8)*0.015);
  }
  p.needsUpdate=true;
}

/* ---------- الرصيف ---------- */
function buildDock(){
  const g=grp(scene);
  for(let i=0;i<6;i++)box(g,1.9,0.14,0.94,i%2?0x8a5a34:0x7a4e2c,0,0.09,1.7+i*1.0,{rs:1,cs:1});
  box(g,0.16,0.1,6.0,0x5b3920,-0.62,0.04,4.2,{});box(g,0.16,0.1,6.0,0x5b3920,0.62,0.04,4.2,{});
  const zs=[1.8,3.6,5.4,6.9];
  zs.forEach(z=>[-1,1].forEach(s=>{box(g,0.22,1.5,0.22,0x6b4423,s*1.0,0.4,z,{cs:1});box(g,0.28,0.08,0.28,0x4a2f18,s*1.0,1.17,z,{})}));
  [-1,1].forEach(s=>{for(let i=0;i<zs.length-1;i++){const a=zs[i],b=zs[i+1];box(g,0.05,0.05,b-a,0xd8c79a,s*1.0,0.95,(a+b)/2,{})}});
  [-1,1].forEach(s=>{const m=new THREE.Mesh(geo(0.26,0.26,0.26),glow(0xfff0b0));m.position.set(s*1.0,1.36,6.9);g.add(m)});
  crate(g,-0.55,0.16,2.3,0.55,0.2);                                     // صندوق صغير على الرصيف
  RECTS.push([-1.05,-0.95,1.3,6.2]);RECTS.push([0.95,1.05,1.3,6.2]);
}

/* ---------- محل عم صابر: كشك بمظلة عالية ولافتة فوق، والبياع ظاهر كله ورا الكاونتر ---------- */
const HX=-4.6;
const SHOP_ZONE={x0:HX-1.9,x1:HX+1.9,z0:-2.4,z1:0.9};
let shopFlag=null,shopArrow=null,awningMat=null;
function buildShop(){
  const g=grp(scene);const W=0xb98a55,WD=0x6b4423;
  box(g,4.4,0.14,3.9,0x9b6b3f,HX,0.07,-5.05,{rs:1});
  box(g,4.8,0.08,1.9,0x8a5a34,HX,0.04,-2.3,{rs:1});
  box(g,4.7,3.0,0.26,W,HX,1.5,-7.0,{cs:1,rs:1});
  box(g,0.26,3.0,3.9,W,HX-2.2,1.5,-5.05,{cs:1,rs:1});
  box(g,0.26,3.0,3.9,W,HX+2.2,1.5,-5.05,{cs:1,rs:1});
  for(let i=0;i<5;i++)box(g,4.5,0.06,0.04,0x9a6f3f,HX,0.5+i*0.55,-6.86,{});
  box(g,4.8,0.2,0.34,WD,HX,3.05,-7.0,{cs:1});box(g,0.34,0.2,4.1,WD,HX-2.2,3.05,-5.05,{});box(g,0.34,0.2,4.1,WD,HX+2.2,3.05,-5.05,{});
  // الكاونتر
  box(g,3.5,0.95,0.8,0x7a4b25,HX,0.62,-4.0,{cs:1,rs:1});
  box(g,3.7,0.1,1.05,0xc99a5b,HX,1.14,-4.0,{cs:1,rs:1});
  for(let i=0;i<3;i++)box(g,0.95,0.7,0.04,0x946032,HX-1.1+i*1.1,0.64,-3.59,{});
  // أعمدة عالية للمظلة + مظلة مخططة مرفوعة وشفافة شوية (عشان متحجبش البياع)
  [-2.1,2.1].forEach(s=>{box(g,0.18,4.2,0.18,WD,HX+s,2.1,-2.25,{cs:1});box(g,0.3,0.12,0.3,0x4a2f18,HX+s,4.25,-2.25,{});CIRCS.push([HX+s,-2.25,0.18])});
  box(g,4.6,0.1,0.12,WD,HX,4.2,-2.25,{});
  awningMat=[new THREE.MeshLambertMaterial({color:0xd9453a,transparent:true,opacity:0.72}),new THREE.MeshLambertMaterial({color:0xf5f0e6,transparent:true,opacity:0.72})];
  for(let i=0;i<6;i++){const m=new THREE.Mesh(geo(0.76,0.07,1.25),awningMat[i%2]);m.position.set(HX-1.9+i*0.76,4.45-0.0,-2.75);m.rotation.x=0.2;g.add(m)}
  for(let i=0;i<6;i++)box(g,0.76,0.2,0.05,i%2?0xf5f0e6:0xd9453a,HX-1.9+i*0.76,4.13,-2.15,{});     // حافة المظلة
  // فوانيس معلقة على الأعمدة (دفا للمحل)
  [-2.1,2.1].forEach(s=>{box(g,0.05,0.3,0.05,0x333333,HX+s*0.9,3.85,-2.45,{});const m=new THREE.Mesh(geo(0.24,0.28,0.24),glow(0xffd77a));m.position.set(HX+s*0.9,3.55,-2.45);g.add(m);box(g,0.3,0.06,0.3,0x3a2a1a,HX+s*0.9,3.74,-2.45,{})});
  // رفوف خلفية + بضاعة
  box(g,4.0,0.1,0.5,WD,HX,1.55,-6.7,{});box(g,4.0,0.1,0.5,WD,HX,2.35,-6.7,{});
  const tc=[0xe53935,0x1e88e5,0xfbc02d,0x43a047,0x8e24aa];
  for(let i=0;i<5;i++){box(g,0.5,0.3,0.36,tc[i],HX-1.5+i*0.75,1.75,-6.7,{});ball(g,0.16,i%2?0xffffff:0xff5a3c,HX-1.55+i*0.78,2.55,-6.7)}
  for(let i=0;i<3;i++)box(g,0.12,0.12,0.4,0xffd34d,HX-1.1+i*1.1,2.46,-6.45,{});
  cyl(g,0.3,0.8,0x8a5a2b,HX-1.75,0.54,-6.3,10,{cs:1});cyl(g,0.31,0.08,0x3a3a3a,HX-1.75,0.7,-6.3,10);
  // معرض الصنارات الخمسة على الحيطة اليمين (نفس المجسمات 3D اللي في اللعبة)
  for(let lv=1;lv<=5;lv++){
    const m=buildRodModel(lv).g,h=grp(g,HX+0.5+lv*0.33,0.35,-6.78);h.scale.set(0.5,0.5,0.5);m.rotation.x=-1.5;h.add(m);
  }
  box(g,1.9,0.08,0.16,WD,HX+1.15,0.3,-6.78,{});
  // شبكة معلقة على الحيطة الشمال
  const net=canvasTex(128,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='rgba(235,225,190,.95)';c.lineWidth=3;for(let i=0;i<=8;i++){c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16,h);c.stroke();c.beginPath();c.moveTo(0,i*16);c.lineTo(w,i*16);c.stroke()}});
  const nm=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.5),new THREE.MeshBasicMaterial({map:net,transparent:true,side:THREE.DoubleSide}));nm.position.set(HX-2.05,1.6,-5.4);nm.rotation.y=Math.PI/2;g.add(nm);
  // حاجات على الكاونتر وحواليه
  box(g,0.5,0.34,0.4,0x6d4c2c,HX-1.2,1.36,-4.1,{});box(g,0.4,0.06,0.3,0xffd34d,HX+1.0,1.22,-4.0,{});box(g,0.4,0.06,0.3,0xffd34d,HX+1.0,1.28,-4.0,{});
  box(g,0.2,0.3,0.2,0xffe08a,HX+1.4,1.34,-3.9,{});
  box(g,0.6,0.35,0.3,0x8a5a2b,HX-2.65,0.2,-2.4,{});[0xff6f91,0xffd34d,0xe8a0ff].forEach((c,i)=>box(g,0.14,0.2,0.14,c,HX-2.85+i*0.2,0.5,-2.4,{}));   // صندوق زهور
  crate(g,HX+2.75,0.04,-2.0,0.6,0.3);barrel(g,HX+3.0,-3.0);
  // لافتة كبيرة فوق الكشك (أعلى من راس البياع بكتير)
  box(g,3.9,1.0,0.14,0x5b3920,HX,3.7,-6.82,{cs:1});
  const sign=canvasTex(512,128,(c,w,h)=>{c.fillStyle='#f4d58d';c.fillRect(0,0,w,h);c.strokeStyle='#8a5a2b';c.lineWidth=8;c.strokeRect(5,5,w-10,h-10);c.fillStyle='#4a2a10';c.font='bold 62px Tahoma,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('محل التطويرات',w/2,h/2+4)});
  const sm=new THREE.Mesh(new THREE.PlaneGeometry(3.7,0.92),new THREE.MeshBasicMaterial({map:sign}));sm.position.set(HX,3.7,-6.74);g.add(sm);
  box(g,0.08,1.2,0.08,0xd8d8d8,HX+2.0,4.3,-6.85,{});
  const flag=grp(g,HX+2.0,4.6,-6.85);box(flag,0.8,0.4,0.04,0xe53935,0.4,0,0,{});box(flag,0.24,0.14,0.05,0xffffff,0.4,0,0,{});shopFlag=flag;
  shopArrow=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.5,4),new THREE.MeshBasicMaterial({color:0xffd34d}));shopArrow.rotation.x=Math.PI;shopArrow.position.set(HX,5.4,-3.0);scene.add(shopArrow);
  RECTS.push([HX-2.35,HX+2.35,-7.2,-6.8]);RECTS.push([HX-2.35,HX-2.05,-7.2,-3.1]);RECTS.push([HX+2.05,HX+2.35,-7.2,-3.1]);RECTS.push([HX-1.85,HX+1.85,-4.55,-3.45]);
  // عم صابر: واقف ورا الكاونتر ومكشوف بالكامل
  vendor=buildFisher({skin:0xc68642,shirt:0xf1ede4,vest:0x8d5a2b,pants:0x4a4a5a,hat:'straw',flower:true,stache:0xdddddd,hair:0xcccccc,stripe:false});
  box(g,3.0,0.3,1.6,0x8a5a34,HX,0.29,-5.2,{rs:1});                      // دكّة خشب مخفية ورا الكاونتر عشان عم صابر يبان أعلى
  vendor.scale.set(0.9,0.9,0.9);vendor.position.set(HX,0.44,-5.2);vendor.userData.base=0.44;scene.add(vendor);
}

/* ---------- بيوت وفرش ---------- */
function buildHouses(){
  const g=grp(scene);
  const house=(x,z,w,d,wall,roof,ry)=>{
    const h=grp(g,x,0,z);h.rotation.y=ry||0;
    box(h,w,2.3,d,wall,0,1.15,0,{cs:1,rs:1});
    [-1,1].forEach(s=>box(h,w*0.62,0.16,d+0.5,roof,s*w*0.27,2.75,0,{rz:-s*0.55,cs:1}));
    box(h,0.18,0.18,d+0.5,0x6b2f20,0,3.12,0,{});
    box(h,0.7,1.5,0.1,0x6b4423,0,0.75,d/2+0.02,{});box(h,0.12,0.12,0.04,0xffd34d,0.22,0.78,d/2+0.09,{});
    box(h,0.7,0.6,0.1,0x9ad7f5,w*0.28,1.45,d/2+0.02,{});box(h,0.86,0.08,0.12,0x6b4423,w*0.28,1.78,d/2+0.04,{});box(h,0.86,0.08,0.12,0x6b4423,w*0.28,1.12,d/2+0.04,{});
    box(h,0.5,0.9,0.5,0x8a8a8a,w*0.28,3.0,-d*0.2,{});
    return h;
  };
  house(3.9,-9.0,3.6,3.2,0xf0dfb8,0xc0583a,0);
  house(-0.9,-9.4,2.8,2.6,0xc9e3ee,0x3d6fa5,0.05);
  house(-9.5,-8.6,3.0,2.8,0xf4e3c3,0xb04a32,-0.1);
  // طاحونة هوا
  const wm=grp(g,9.2,0,-9.2);box(wm,2.0,2.2,2.0,0xe8d9b5,0,1.1,0,{cs:1});box(wm,1.6,2.2,1.6,0xe0cfa6,0,3.3,0,{cs:1});box(wm,1.9,0.5,1.9,0x8a3b2a,0,4.6,0,{});box(wm,0.5,0.8,0.1,0x6b4423,0,0.4,1.02,{});
  const bl=grp(wm,0,3.7,1.0);for(let i=0;i<4;i++){const a=grp(bl,0,0,0);a.rotation.z=i*Math.PI/2;box(a,0.14,2.3,0.06,0x6b4423,0,1.2,0,{});box(a,0.5,1.7,0.04,0xf5f0e6,0.3,1.4,0.04,{})}windBlades=bl;
  // رف تجفيف
  const rk=grp(g,0,0,0);
  box(rk,0.16,2.2,0.16,0x6b4423,3.8,1.1,-4.6,{cs:1});box(rk,0.16,2.2,0.16,0x6b4423,5.6,1.1,-4.6,{cs:1});box(rk,2.1,0.12,0.12,0x6b4423,4.7,2.15,-4.6,{cs:1});
  CIRCS.push([3.8,-4.6,0.15]);CIRCS.push([5.6,-4.6,0.15]);
  const net=canvasTex(128,96,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='rgba(60,120,90,.95)';c.lineWidth=3;for(let i=0;i<=8;i++){c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16,h);c.stroke()}for(let i=0;i<=6;i++){c.beginPath();c.moveTo(0,i*16);c.lineTo(w,i*16);c.stroke()}});
  const nm=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.2),new THREE.MeshBasicMaterial({map:net,transparent:true,side:THREE.DoubleSide}));nm.position.set(4.7,1.5,-4.6);rk.add(nm);
  for(let i=0;i<4;i++){box(rk,0.1,0.34,0.05,0xc3d0d8,4.05+i*0.45,1.7+(i%2)*0.08,-4.52,{});box(rk,0.06,0.1,0.05,0xc3d0d8,4.05+i*0.45,1.9,-4.52,{})}
  // منارة على جزيرة صغيرة في البحر
  const lh=grp(g,12.5,0,10.5);box(lh,3.4,0.7,3.0,0x8e9399,0,0.1,0,{});box(lh,2.4,0.7,2.2,0xa4a9ae,0.2,0.7,0,{});
  for(let i=0;i<4;i++)box(lh,1.2-i*0.12,1.0,1.2-i*0.12,i%2?0xd9453a:0xf5f0e6,0,1.5+i*1.0,0,{cs:1});
  box(lh,1.0,0.6,1.0,0xffe08a,0,5.8,0,{});box(lh,1.3,0.2,1.3,0x333333,0,6.2,0,{});box(lh,0.5,0.4,0.5,0xd9453a,0,6.5,0,{});
}
let windBlades=null;
function fence(g,x0,z0,x1,z1){
  const n=Math.max(1,Math.round(Math.hypot(x1-x0,z1-z0)/0.9)),dx=(x1-x0)/n,dz=(z1-z0)/n,ry=Math.atan2(dx,dz);
  for(let i=0;i<=n;i++)box(g,0.14,0.8,0.14,0x6b4423,x0+dx*i,0.4,z0+dz*i,{cs:1});
  for(let i=0;i<n;i++){const mx=x0+dx*(i+0.5),mz=z0+dz*(i+0.5),l=Math.hypot(dx,dz);box(g,0.07,0.09,l,0x8a5a34,mx,0.62,mz,{ry});box(g,0.07,0.09,l,0x8a5a34,mx,0.32,mz,{ry})}
  RECTS.push([Math.min(x0,x1)-0.08,Math.max(x0,x1)+0.08,Math.min(z0,z1)-0.08,Math.max(z0,z1)+0.08]);
}
function crate(g,x,y,z,s,ry){
  const c=grp(g,x,y,z);c.rotation.y=ry||0;
  box(c,s,s,s,0xb98a55,0,s/2,0,{cs:1,rs:1});
  [-1,1].forEach(k=>{box(c,s+0.04,0.07,s+0.04,0x7a4e2c,0,s/2+k*s*0.38,0,{});box(c,0.07,s+0.04,s+0.04,0x7a4e2c,k*s*0.4,s/2,0,{})});
  return c;
}
function barrel(g,x,z,col){
  cyl(g,0.34,0.85,col||0x8a5a2b,x,0.43,z,10,{cs:1});
  cyl(g,0.355,0.07,0x3a3a3a,x,0.2,z,10);cyl(g,0.355,0.07,0x3a3a3a,x,0.66,z,10);
  CIRCS.push([x,z,0.34]);
}
function lamp(g,x,z){
  box(g,0.1,1.9,0.1,0x4a2f18,x,0.95,z,{cs:1});box(g,0.34,0.34,0.34,0x3a2a1a,x,2.0,z,{});
  const m=new THREE.Mesh(geo(0.24,0.24,0.24),glow(0xffe6a0));m.position.set(x,2.0,z);g.add(m);box(g,0.42,0.08,0.42,0x3a2a1a,x,2.22,z,{});
}
function boatBody(b,col){
  box(b,1.1,0.16,2.7,0x6b4423,0,0,0,{cs:1});
  [-1,1].forEach(s=>box(b,0.13,0.46,2.4,col,s*0.5,0.28,0,{cs:1}));
  box(b,1.0,0.46,0.13,col,0,0.28,-1.28,{});
  [-1,1].forEach(s=>box(b,0.13,0.46,0.8,col,s*0.27,0.28,1.35,{ry:s*0.55}));
  box(b,1.0,0.06,0.3,0xa8793f,0,0.2,0.1,{});
  box(b,0.06,0.06,1.9,0x8a5a34,0.35,0.45,-0.3,{rz:0.4});
  ball(b,0.12,0xffd34d,0,0.14,0.8);
}
function buildProps(){
  const g=grp(scene);
  crate(g,3.0,0,-2.2,0.9,0.15);crate(g,3.95,0,-2.1,0.75,-0.2);crate(g,3.05,0.9,-2.2,0.6,0.5);
  RECTS.push([2.55,3.45,-2.65,-1.75]);RECTS.push([3.55,4.35,-2.5,-1.7]);
  barrel(g,5.0,-1.3);barrel(g,5.7,-0.9,0x5b6f8a);barrel(g,5.6,-1.9);
  crate(g,-1.9,0,-3.3,0.7,0.3);RECTS.push([-2.25,-1.55,-3.65,-2.95]);
  box(g,1.1,0.2,0.8,0x3f8a63,2.0,0.1,-3.6,{rs:1,ry:0.3});box(g,0.8,0.18,0.6,0x4a9a72,2.1,0.28,-3.55,{ry:-0.4});
  ball(g,0.17,0xe53935,1.5,0.17,-3.2);ball(g,0.17,0xffffff,1.75,0.17,-2.95);ball(g,0.17,0xff9800,2.7,0.17,-3.1);
  lamp(g,-1.35,0.35);lamp(g,1.4,1.5);lamp(g,-2.55,-0.9);lamp(g,7.4,-0.4);
  const b=grp(g,5.0,0.05,1.3);b.rotation.y=1.15;boatBody(b,0x2f7fb8);RECTS.push([4.3,5.7,0.4,2.2]);
  cyl(g,0.05,0.9,0x555555,2.4,0.5,2.0,6,{});box(g,0.5,0.07,0.07,0x555555,2.4,0.9,2.0,{});
  cyl(g,0.22,0.35,0xe5e5e5,-1.2,0.2,-2.1,10,{cs:1});
  // أسوار وحديقة صغيرة على اليمين
  fence(g,6.6,-0.4,9.2,-0.4);fence(g,9.2,-0.4,9.2,-3.4);fence(g,-8.8,-0.6,-7.0,-0.6);fence(g,-8.8,-0.6,-8.8,-3.0);
  [[7.2,-1.2,0xff9800],[7.9,-1.7,0xff9800],[8.5,-1.0,0xff9800],[8.2,-2.5,0xffd34d],[7.4,-2.7,0xffd34d]].forEach(c=>{box(g,0.44,0.34,0.44,c[2],c[0],0.17,c[1],{cs:1});box(g,0.1,0.14,0.1,0x2e7d32,c[0],0.4,c[1],{})});
  [[-8.0,-1.6,0xff6f91],[-7.5,-2.2,0xffd34d],[-8.3,-2.4,0xffffff],[-7.2,-1.2,0xe8a0ff]].forEach(c=>{box(g,0.07,0.24,0.07,0x3a8a3a,c[0],0.12,c[1],{});box(g,0.22,0.1,0.22,c[2],c[0],0.28,c[1],{})});
  box(g,1.6,0.14,0.6,0x7a4e2c,-6.9,0.45,2.2,{cs:1});[-0.6,0.6].forEach(s=>box(g,0.12,0.4,0.5,0x5b3920,-6.9+s,0.2,2.2,{}));   // مقعد
}
let boats=[];
function buildBoats(){
  [[-3.4,6.3,0.35,0x2f7fb8],[3.7,8.8,-0.5,0xd9453a],[-6.8,12.5,1.2,0x43a047],[7.4,14.5,-1.0,0xf9a825]].forEach((c,i)=>{
    const b=grp(scene,c[0],-0.16,c[1]);b.rotation.y=c[2];boatBody(b,c[3]);b.userData={ph:i*2.1,by:-0.16,ry:c[2]};boats.push(b);
  });
  [[-1.9,5.0],[2.3,5.6],[1.8,11.5],[-2.6,10.4],[6.0,6.5]].forEach((p,i)=>{const m=grp(scene,p[0],-0.1,p[1]);ball(m,0.2,i%2?0xe53935:0xffa000,0,0.05,0);box(m,0.04,0.4,0.04,0xffffff,0,0.35,0,{});m.userData={ph:i*1.3,by:-0.1};boats.push(m)});
}

/* ---------- طبيعة ---------- */
let palms=[];
function buildPalm(x,z,s,p){
  const g=grp(scene,x,0,z);g.scale.set(s,s,s);
  let ox=0;
  for(let i=0;i<5;i++){box(g,0.38-i*0.04,0.5,0.38-i*0.04,i%2?0x7a4a28:0x8a5830,ox,0.25+i*0.5,0,{cs:1});ox+=0.07}
  const top=grp(g,ox,2.55,0);
  for(let i=0;i<6;i++){
    const f=grp(top,0,0,0);f.rotation.y=i*Math.PI/3;
    const t=grp(f,0,0,0);t.rotation.x=0.3;
    box(t,0.34,0.07,1.9,i%2?0x2e8b3d:0x3a9d4a,0,0,0.95,{});
    box(t,0.5,0.06,0.9,0x2e8b3d,0,-0.05,1.6,{});
  }
  ball(top,0.16,0x5a3a1a,0.2,-0.2,0.1);ball(top,0.16,0x5a3a1a,-0.18,-0.18,-0.12);
  top.userData.ph=p||0;palms.push(top);
  if(Math.abs(x)<BOUND.x&&z>BOUND.zMin&&z<4)CIRCS.push([x,z,0.28*s]);
}
function buildTree(x,z,s){
  const g=grp(scene,x,0,z);g.scale.set(s,s,s);
  box(g,0.55,1.7,0.55,0x6b4423,0,0.85,0,{cs:1});
  box(g,2.2,1.0,2.2,0x3f9d3f,0,2.1,0,{cs:1});box(g,1.7,0.9,1.7,0x4aae46,0,2.9,0,{});box(g,1.1,0.8,1.1,0x58c050,0,3.6,0,{});
}
function rock(g,x,z,s,c){
  const r=grp(g,x,0,z);const col=c||0x8e9399;
  box(r,s,s*0.7,s*0.85,col,0,s*0.33,0,{cs:1,rs:1,ry:rnd()*1.5});box(r,s*0.6,s*0.5,s*0.55,0xa4a9ae,s*0.5,s*0.22,s*0.2,{ry:rnd()});box(r,s*0.45,s*0.35,s*0.4,0x7a7f84,-s*0.45,s*0.16,-s*0.1,{ry:rnd()});
  return r;
}
function tuft(g,x,z){
  const t=grp(g,x,0,z);
  for(let i=0;i<3;i++)box(t,0.07,0.34+rnd()*0.2,0.07,0x4caf50,(i-1)*0.1,0.2,(rnd()-0.5)*0.1,{rz:(i-1)*0.35});
}
function flower(g,x,z,c){box(g,0.07,0.22,0.07,0x3a8a3a,x,0.11,z,{});box(g,0.2,0.1,0.2,c,x,0.26,z,{})}
function buildNature(){
  [[5.9,-0.1,1.05],[-8.6,-4.8,1.2],[8.2,-5.6,1.1],[7.6,-6.4,1.15],[-8.4,1.6,1.0],[1.4,-6.3,1.0],[9.2,1.3,1.1],[-3.2,-8.2,1.1],[-11.5,-3,1.2],[12,-3.5,1.2],[-11,3.0,1.0],[11.5,3.2,1.0]].forEach((p,i)=>buildPalm(p[0],p[1],p[2],i*0.9));
  [[-7.5,-10,1.3],[1.2,-11.5,1.4],[8.4,-10.5,1.2],[-12,-9,1.4],[13,-8.5,1.3],[-3.8,-11.2,1.0],[6.8,-8.2,0.9],[-16,-8,1.5],[17,-9,1.5],[-5.5,-12.5,1.3],[12,-12,1.3]].forEach(t=>buildTree(t[0],t[1],t[2]));
  const g=grp(scene);
  [[-2.8,2.5,0.9],[3.0,2.7,0.75],[-6.4,2.3,1.2],[6.2,2.9,1.0],[8.8,2.4,1.0],[-9.4,2.6,1.1]].forEach(r=>{rock(g,r[0],r[1],r[2]);if(Math.abs(r[0])<BOUND.x&&r[1]<3.1)CIRCS.push([r[0],r[1],r[2]*0.55])});
  rock(g,-13,-1.5,1.6,0x7f8489);rock(g,13.5,-0.5,1.4,0x7f8489);rock(g,-3.8,4.0,0.8);rock(g,4.8,4.1,0.7);
  [[-5.8,-0.2],[-6.2,0.9],[1.2,-4.6],[2.4,-5.4],[-0.2,-5.2],[6.0,-3.4],[6.3,-5.8],[-1.8,-5.0],[-7.0,-2.2],[3.4,0.2],[-3.4,-2.9],[0.8,-1.3],[8.0,-5.0],[-8.0,-4.0],[9.0,0.6],[-9.0,1.0],[7.0,-6.2],[-6.5,-6.0],[4.6,1.8],[-1.4,2.2]].forEach(p=>tuft(g,p[0],p[1]));
  [[2.4,-1.5,0xff6f91],[2.7,-1.7,0xffd34d],[-0.4,-2.4,0xffffff],[-0.1,-2.2,0xff6f91],[6.0,-2.6,0xffd34d],[0.3,-4.4,0xe8a0ff],[-6.0,-1.2,0xffffff],[8.6,-6.0,0xff6f91],[-8.4,-5.5,0xffd34d],[5.2,-6.2,0xe8a0ff],[-0.8,-6.0,0xffffff]].forEach(f=>flower(g,f[0],f[1],f[2]));
}

/* ---------- نوارس بعيدة عن الكاميرا (بتختفي لو قربت من خط الكاميرا للاعب) ---------- */
let gulls=[];
function buildGulls(){
  for(let i=0;i<3;i++){
    const g=grp(scene);box(g,0.28,0.16,0.5,0xffffff,0,0,0,{});box(g,0.16,0.14,0.16,0xffffff,0,0.08,0.3,{});box(g,0.06,0.05,0.12,0xffa000,0,0.07,0.42,{});box(g,0.2,0.08,0.18,0xb0b8c0,0,0,-0.3,{});
    const wl=grp(g,-0.14,0.05,0),wr=grp(g,0.14,0.05,0);box(wl,0.7,0.04,0.3,0xf2f2f2,-0.35,0,0,{});box(wr,0.7,0.04,0.3,0xf2f2f2,0.35,0,0,{});
    g.userData={cx:(i-1)*8,cz:14+i*3,r:3.2+i*1.0,sp:0.4+i*0.1,ph:i*2.0,h:3.8+i*0.6,wl,wr};gulls.push(g);
  }
}
function segDist(px,py,pz,ax,ay,az,bx,by,bz){
  const dx=bx-ax,dy=by-ay,dz=bz-az,l2=dx*dx+dy*dy+dz*dz||1;
  let t=((px-ax)*dx+(py-ay)*dy+(pz-az)*dz)/l2;t=clamp(t,0,1);
  return Math.hypot(px-(ax+dx*t),py-(ay+dy*t),pz-(az+dz*t));
}

/* ---------- الصياد والبياع (Blocky) ---------- */
function buildFisher(o){
  const g=new THREE.Group(),SK=o.skin;
  const limb=(x,y,len,w,c1,c2,l2)=>{const p=grp(g,x,y,0);box(p,w,len*(1-l2),w,c1,0,-len*(1-l2)/2,0,{cs:1});box(p,w*0.94,len*l2,w*0.94,c2,0,-len*(1-l2)-len*l2/2,0,{cs:1});return p};
  const legL=grp(g,-0.2,0.95,0),legR=grp(g,0.2,0.95,0);
  [legL,legR].forEach(l=>{box(l,0.36,0.7,0.4,o.pants,0,-0.35,0,{cs:1});box(l,0.4,0.22,0.52,0x5a3b1e,0,-0.84,0.05,{cs:1})});
  box(g,0.98,0.7,0.56,o.shirt,0,1.45,0,{cs:1});
  if(o.plaid){
    [-0.3,0,0.3].forEach(x=>box(g,0.08,0.72,0.58,0x7b1111,x,1.45,0,{}));
    [1.22,1.45,1.68].forEach(y=>box(g,1.0,0.08,0.58,0x7b1111,0,y,0,{}));
    [-0.15,0.15].forEach(x=>box(g,0.05,0.72,0.585,0xffffff,x,1.45,0,{}));
  }else if(o.stripe!==false)for(let i=0;i<3;i++)box(g,1.0,0.07,0.58,0xffffff,0,1.2+i*0.25,0,{});
  if(o.vest){box(g,1.02,0.78,0.62,o.vest,0,1.38,0,{cs:1});box(g,0.1,0.78,0.64,o.shirt,0,1.38,0.01,{});box(g,0.3,0.26,0.1,0xe0b34a,-0.27,1.55,0.32,{})}
  box(g,1.04,0.12,0.64,0x2d2d2d,0,1.0,0,{});box(g,0.16,0.1,0.04,0xffd34d,0,1.0,0.33,{});
  if(o.pack){                                                     // شنطة ضهر
    box(g,0.8,0.9,0.3,0xc9a45c,0,1.4,-0.43,{cs:1});box(g,0.7,0.3,0.34,0xa8803a,0,1.7,-0.43,{});
    [-0.3,0.3].forEach(x=>box(g,0.1,0.8,0.06,0x5b3a1a,x,1.45,0.3,{}));[-0.3,0.3].forEach(x=>box(g,0.1,0.06,0.62,0x5b3a1a,x,1.8,0,{}));
  }
  const armL=limb(-0.66,1.75,0.78,0.3,o.shirt,SK,0.4),armR=limb(0.66,1.75,0.78,0.3,o.shirt,SK,0.4);
  const head=grp(g,0,2.2,0);
  box(head,0.72,0.72,0.72,SK,0,0,0,{cs:1});
  [-0.17,0.17].forEach(x=>{box(head,0.13,0.15,0.04,0xffffff,x,0.06,0.37,{});box(head,0.07,0.1,0.05,0x1a1a1a,x,0.05,0.395,{});box(head,0.2,0.05,0.04,o.hair||0x3a2615,x,0.2,0.375,{})});
  box(head,0.11,0.14,0.1,SK-0x111111,0,-0.04,0.4,{});
  box(head,0.24,0.045,0.04,0x8a2b2b,0,-0.2,0.375,{});
  box(head,0.38,0.09,0.06,o.stache||0x3a2615,0,-0.11,0.385,{});
  [-0.325,0.325].forEach(x=>box(head,0.1,0.3,0.1,o.hair||0x3a2615,x,0.0,-0.02,{}));
  box(head,0.74,0.3,0.1,o.hair||0x3a2615,0,0.18,-0.33,{});
  [-0.22,0.22].forEach(x=>box(head,0.14,0.07,0.04,0xe88a7a,x,-0.08,0.375,{}));
  box(head,1.12,0.07,1.12,0xe8c46a,0,0.4,0,{cs:1});box(head,0.62,0.3,0.62,0xe8c46a,0,0.57,0,{cs:1});box(head,0.64,0.09,0.64,o.band||0x6b3a1a,0,0.45,0,{});
  if(o.flower){box(head,0.12,0.12,0.06,0xffffff,0.38,0.5,0.32,{});box(head,0.06,0.06,0.07,0xffd34d,0.38,0.5,0.34,{})}
  g.userData={legL,legR,armL,armR,head,walkT:0};
  return g;
}
let rodG,rodTip,reelCrank,rodFX=[],rodLv=0;
function buildRod(){
  rodG=grp(player,0.66,1.18,0.55);rodG.rotation.y=0.5;
  setRodModel(S.u.rod+1);
}
function setRodModel(lv){
  if(!rodG||rodLv===lv)return;
  while(rodG.children.length)rodG.remove(rodG.children[0]);
  const m=buildRodModel(lv);m.g.scale.set(1.25,1.25,0.92);rodG.add(m.g);
  rodTip=m.tip;reelCrank=m.crank;rodFX=m.fx;rodLv=lv;
}

/* ---------- أدوات الصيد: عوامة، خيط، تموجات، رشّات، علامة العضة، سمكة بتطلع ---------- */
let bobberG,excl,segs=[],ripples=[],drops=[],fishProp,fishBodyMat,spotArrow;
const LINE_N=12;
function buildFishingFX(){
  bobberG=grp(scene,0,-1,0);bobberG.visible=false;
  const top=new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshLambertMaterial({color:0xe53935}));bobberG.add(top);
  const bot=new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.MeshLambertMaterial({color:0xffffff}));bobberG.add(bot);
  box(bobberG,0.04,0.3,0.04,0xffd34d,0,0.3,0,{});
  const lm=new THREE.MeshBasicMaterial({color:0xf3f3f3});
  for(let i=0;i<LINE_N;i++){const s=new THREE.Mesh(geo(0.035,0.035,1),lm);s.visible=false;scene.add(s);segs.push(s)}
  const rm=()=>new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
  for(let i=0;i<8;i++){const rg=new THREE.RingGeometry(0.2,0.3,22);rg.rotateX(-Math.PI/2);const m=new THREE.Mesh(rg,rm());m.visible=false;scene.add(m);ripples.push({m,age:1,life:1,max:1})}
  for(let i=0;i<14;i++){const m=new THREE.Mesh(geo(0.09,0.09,0.09),glow(0xeaffff));m.visible=false;scene.add(m);drops.push({m,vx:0,vy:0,vz:0,life:0})}
  excl=grp(scene);excl.visible=false;box(excl,0.2,0.7,0.2,0xff3b30,0,0.5,0,{});box(excl,0.2,0.2,0.2,0xff3b30,0,0,0,{});box(excl,0.3,0.8,0.1,0xffffff,0,0.5,-0.08,{});
  fishProp=grp(scene);fishProp.visible=false;fishBodyMat=new THREE.MeshLambertMaterial({color:0x6fb6c9});
  const fb=new THREE.Mesh(geo(0.5,0.26,0.2),fishBodyMat);fishProp.add(fb);const ft=new THREE.Mesh(geo(0.18,0.3,0.06),fishBodyMat);ft.position.set(-0.32,0,0);fishProp.add(ft);box(fishProp,0.06,0.06,0.22,0x111111,0.15,0.04,0,{});
  spotArrow=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.5,4),new THREE.MeshBasicMaterial({color:0xffd34d}));spotArrow.rotation.x=Math.PI;spotArrow.position.set(0,2.0,6.0);scene.add(spotArrow);
}
function drawLine(ax,ay,az,bx,by,bz,slack){
  let px=ax,py=ay,pz=az;
  for(let i=0;i<LINE_N;i++){
    const t=(i+1)/LINE_N,x=lerp(ax,bx,t),z=lerp(az,bz,t),y=lerp(ay,by,t)-slack*4*t*(1-t);
    const s=segs[i],dx=x-px,dy=y-py,dz=z-pz,len=Math.sqrt(dx*dx+dy*dy+dz*dz)||0.01;
    s.visible=true;s.position.set((px+x)/2,(py+y)/2,(pz+z)/2);s.scale.set(1,1,len);s.lookAt(x,y,z);
    px=x;py=y;pz=z;
  }
}
function hideLine(){for(const s of segs)s.visible=false}
function spawnRipple(x,z,max,life){
  let r=ripples.find(q=>q.age>=q.life);if(!r)r=ripples[0];
  r.age=0;r.life=life||1.1;r.max=max||2.2;r.m.visible=true;r.m.position.set(x,-0.015,z);
}
function spawnSplash(x,z,n){
  for(let i=0;i<n;i++){const d=drops.find(q=>q.life<=0);if(!d)break;d.life=0.7;d.m.visible=true;d.m.position.set(x,0,z);d.vx=(Math.random()-0.5)*1.6;d.vz=(Math.random()-0.5)*1.6;d.vy=2.6+Math.random()*1.8}
}
function updateFX(dt){
  for(const r of ripples){
    if(r.age>=r.life){if(r.m.visible)r.m.visible=false;continue}
    r.age+=dt;const u=Math.min(1,r.age/r.life);const s=0.4+u*r.max;r.m.scale.set(s,1,s);r.m.material.opacity=0.75*(1-u);
  }
  for(const d of drops){
    if(d.life<=0)continue;d.life-=dt;d.vy-=9*dt;const p=d.m.position;p.x+=d.vx*dt;p.y+=d.vy*dt;p.z+=d.vz*dt;
    if(d.life<=0||p.y<-0.1){d.life=0;d.m.visible=false}
  }
}

/* ---------- كاميرا ---------- */
let camShift=0;
function onResize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function updateCamera(){
  const px=player.position.x+camShift;
  camera.position.set(px+CAM_OFF.x,player.position.y+CAM_OFF.y,player.position.z+CAM_OFF.z);
  camera.lookAt(px,player.position.y+0.8,player.position.z);
  if(sun){sun.position.set(player.position.x+7,14,player.position.z+5);sun.target.position.set(player.position.x,0,player.position.z)}
}
function initScene(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x9bdcf0);
  scene.fog=new THREE.Fog(0x9bdcf0,40,80);
  camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,0.1,140);
  renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.setSize(innerWidth,innerHeight);
  try{renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap}catch(e){}
  scene.add(new THREE.HemisphereLight(0xdff4ff,0xe4c27a,0.82));
  sun=new THREE.DirectionalLight(0xfff1d6,0.72);sun.position.set(7,14,5);
  try{sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=-12;sc.right=12;sc.top=12;sc.bottom=-12;sc.near=1;sc.far=44;sc.updateProjectionMatrix();sun.shadow.bias=-0.0006}catch(e){}
  scene.add(sun);scene.add(sun.target);
  safe(buildGround);safe(buildWater);safe(buildDock);safe(buildShop);safe(buildHouses);safe(buildProps);safe(buildNature);safe(buildBoats);safe(buildGulls);
  player=buildFisher({skin:0xe0a878,shirt:0xc62828,plaid:true,pack:true,pants:0x3f6fb5,hair:0x4a2c12,stache:0x4a2c12,band:0x4a2c12});
  player.scale.set(0.8,0.8,0.8);player.position.set(0,0,-1);scene.add(player);
  safe(buildRod);safe(buildFishingFX);
  updateCamera();
}

/* ---------- عصا التحكم ---------- */
const joy={active:false,id:null,cx:0,cy:0,dx:0,dy:0};
function joyReset(){joy.active=false;joy.id=null;joy.dx=0;joy.dy=0;$('joyKnob').style.transform='translate(0,0)'}
function initJoy(){
  const base=$('joyBase'),knob=$('joyKnob');
  function move(e){
    let dx=e.clientX-joy.cx,dy=e.clientY-joy.cy;const max=Math.max(24,base.getBoundingClientRect().width*0.33),len=Math.hypot(dx,dy);
    if(len>max){dx=dx/len*max;dy=dy/len*max}
    joy.dx=dx/max;joy.dy=dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`;
  }
  base.addEventListener('pointerdown',e=>{
    audioInit();joy.active=true;joy.id=e.pointerId;
    const r=base.getBoundingClientRect();joy.cx=r.left+r.width/2;joy.cy=r.top+r.height/2;
    try{base.setPointerCapture(e.pointerId)}catch(err){}
    move(e);
  });
  base.addEventListener('pointermove',e=>{if(joy.active&&e.pointerId===joy.id)move(e)});
  function end(e){if(joy.id===e.pointerId)joyReset()}
  base.addEventListener('pointerup',end);base.addEventListener('pointercancel',end);
}

/* ---------- حركة اللاعب ---------- */
const SPOT={x:0,z:5.6};
function nearSpot(){return Math.hypot(player.position.x-SPOT.x,player.position.z-SPOT.z)<3.1}
function inZone(z,m){m=m||0;return player.position.x>z.x0-m&&player.position.x<z.x1+m&&player.position.z>z.z0-m&&player.position.z<z.z1+m}
function setRod(rx){
  if(!rodG)return;rodG.rotation.x=rx;
  player.userData.armR.rotation.x=-0.55+(rx+0.9)*0.8;
}
function updateMovement(dt){
  const mx=joy.dx,my=joy.dy,mag=Math.hypot(mx,my),u=player.userData;
  let moving=false;
  if(FS==='idle'&&mag>0.12){
    const spd=moveSpeed(),p=player.position;
    const nx=p.x+mx*spd*dt,nz=p.z+my*spd*dt;
    if(!blocked(nx,p.z))p.x=nx;
    if(!blocked(p.x,nz))p.z=nz;
    player.rotation.y=Math.atan2(mx,my);
    moving=true;
  }
  const p=player.position;p.y=(p.z>1.2&&Math.abs(p.x)<0.95)?0.16:(inZone(SHOP_ZONE,0.4)&&p.z<-1.4?0.08:0);
  u.walkT+=dt*(moving?9:0);
  const sw=moving?Math.sin(u.walkT)*0.55:0;
  u.legL.rotation.x=sw;u.legR.rotation.x=-sw;u.armL.rotation.x=-sw*0.8;
  u.head.rotation.z=moving?Math.sin(u.walkT*2)*0.03:0;
  if(FS==='idle')setRod(-0.9+(moving?Math.sin(u.walkT*2)*0.07:Math.sin(performance.now()*0.002)*0.02)+(moving?0:0));
  updateCamera();
}

/* ---------- الصيد: رمي ← انتظار ← عضة (شريط المهارة) ← نتيجة ← سحب ---------- */
let FS='idle',FT=0,FE=0,landed=false,pendingFish=null,castFrom={x:0,y:0,z:0};
let skT=0.7,skScore=0,skillOverride=null,resultOK=false,resultScore=0;
const TARGET={x:0.4,y:-0.04,z:9.6};
const SK_SPEED=0.8,SK_WINDOW=2.6,SK_PERFECT=0.03;
let _tv=null;
function tipPos(){
  player.updateMatrixWorld(true);
  if(!_tv)_tv=new THREE.Vector3();
  rodTip.getWorldPosition(_tv);return _tv;
}
function setHint(text,cls){const h=$('hint');if(h.textContent!==text)h.textContent=text;h.className=cls||''}
function skillOf(p){
  const d=Math.abs(p-skT);
  if(d<=SK_PERFECT)return 100;
  return Math.min(99,Math.round(Math.pow(Math.max(0,1-(d-SK_PERFECT)/0.42),1.3)*100));
}
function setCastBtn(txt,enabled,cls){
  const b=$('btnCast');
  if(b.dataset.t!==txt+cls){b.dataset.t=txt+cls;b.textContent=txt;b.className='cast '+(cls||'')}
  b.disabled=!enabled;
}
function updateSkillUI(p,active,final){
  const ind=$('skInd'),pc=$('skPct');
  ind.style.bottom=(clamp(p,0,1)*100)+'%';
  $('skTarget').style.bottom=((skT-0.06)*100)+'%';$('skBar').style.setProperty('--t',(skT*100).toFixed(1)+'%');
  pc.textContent=(active||final)?(skScore+'%'):'--';
  pc.className=(final?'final ':'')+(skScore>=100?'perfect':skScore>=70?'good':skScore>=40?'mid':'low');
  $('skill').classList.toggle('live',!!active);
}
function startCast(){
  audioInit();
  if(FS!=='idle'||!nearSpot())return;
  FS='casting';FE=0;landed=false;castFrom=null;
  faceTo(TARGET.x,TARGET.z);closePanels();joyReset();
  bobberG.visible=true;
  setHint('يلا نرمي الصنارة...');
  updateSkillUI(0,false,false);skScore=0;
  sfx('cast');
}
function faceTo(x,z){player.rotation.y=Math.atan2(x-player.position.x,z-player.position.z)}
function pressSkill(){
  audioInit();
  if(FS==='waiting'||FS==='casting'){toast('استنى العضة الأول...');return}
  if(FS!=='bite')return;
  const p=skillOverride!==null?skillOverride:(FE*SK_SPEED)%1;
  skScore=skillOf(p);
  resultScore=skScore;
  if(skScore>S.st.best)S.st.best=skScore;
  resultOK=Math.random()<skScore/100;           // 100% = مضمون
  FS='result';FE=0;save();refreshHUD();
  updateSkillUI(p,false,true);
  sfx(skScore>=100?'perfect':'tap');
  setHint(skScore>=100?'ممتاز! 100%':'مهارتك '+skScore+'%');
}
function updateFishing(dt,t){
  const fishing=FS!=='idle';
  if(document.body.classList.contains('fishing')!==fishing)document.body.classList.toggle('fishing',fishing);
  if(FS==='idle'){
    const tl=nearSpot();
    spotArrow.visible=!tl;spotArrow.position.y=2.0+Math.sin(t*3)*0.15;spotArrow.rotation.y=t*2;
    if(inZone(SHOP_ZONE,0)){setHint('عم صابر مستنيك')}
    else setHint(tl?'يلا نرمي الصنارة':'امشي لحد الرصيف عشان تصطاد');
    setCastBtn('ارمي الصنارة',tl,'');
    return;
  }
  spotArrow.visible=false;
  FE+=dt;
  const tp=tipPos();
  if(FS==='casting'){
    setCastBtn('...',false,'');
    let rx;
    if(FE<0.28)rx=lerp(-0.9,-2.1,easeOut(FE/0.28));
    else if(FE<0.45)rx=lerp(-2.1,-0.5,(FE-0.28)/0.17);
    else rx=lerp(-0.5,-0.8,Math.min(1,(FE-0.45)/0.35));
    setRod(rx);
    if(FE<0.4){bobberG.position.set(tp.x,tp.y-0.5,tp.z);drawLine(tp.x,tp.y,tp.z,tp.x,tp.y-0.5,tp.z,0.0)}
    else{
      if(!castFrom)castFrom={x:tp.x,y:tp.y,z:tp.z};
      const u=Math.min(1,(FE-0.4)/0.4);
      const bx=lerp(castFrom.x,TARGET.x,u),bz=lerp(castFrom.z,TARGET.z,u),by=lerp(castFrom.y,TARGET.y,u)+Math.sin(Math.PI*u)*2.4;
      bobberG.position.set(bx,by,bz);drawLine(tp.x,tp.y,tp.z,bx,by,bz,0.1);
      if(u>=1&&!landed){landed=true;spawnSplash(TARGET.x,TARGET.z,8);spawnRipple(TARGET.x,TARGET.z,2.4,1.2);sfx('splash')}
    }
    if(FE>=0.8){FS='waiting';FE=0;FT=waitTime()*(0.75+Math.random()*0.6);setHint('استنى العضة...')}
  }else if(FS==='waiting'){
    FT-=dt;setCastBtn('استنى...',false,'');
    bobberG.position.set(TARGET.x,TARGET.y+Math.sin(t*2.2)*0.03,TARGET.z);bobberG.rotation.z=Math.sin(t*1.7)*0.08;
    setRod(-0.8+Math.sin(t*1.3)*0.025);
    drawLine(tp.x,tp.y,tp.z,TARGET.x,TARGET.y+0.05,TARGET.z,0.55);
    updateSkillUI(0,false,false);
    if(Math.floor(t*0.8)!==Math.floor((t-dt)*0.8))spawnRipple(TARGET.x,TARGET.z,1.2,1.5);
    if(FT<=0){
      FS='bite';FE=0;FT=SK_WINDOW;skT=0.5+Math.random()*0.35;excl.visible=true;
      setHint('اضغط والمؤشر عند المربع الأبيض!','bite');
      spawnSplash(TARGET.x,TARGET.z,10);spawnRipple(TARGET.x,TARGET.z,2.4,0.9);sfx('bite');
      try{navigator.vibrate&&navigator.vibrate(70)}catch(e){}
    }
  }else if(FS==='bite'){
    FT-=dt;setCastBtn('اسحب!',true,'pull');
    const p=skillOverride!==null?skillOverride:(FE*SK_SPEED)%1;skScore=skillOf(p);updateSkillUI(p,true,false);
    bobberG.position.set(TARGET.x+Math.sin(FE*37)*0.06,TARGET.y-0.18+Math.sin(FE*28)*0.07,TARGET.z+Math.cos(FE*31)*0.05);
    setRod(-0.68+Math.sin(FE*32)*0.06);
    drawLine(tp.x,tp.y,tp.z,bobberG.position.x,bobberG.position.y+0.1,bobberG.position.z,0.04);
    if(Math.floor(FE*5)!==Math.floor((FE-dt)*5))spawnRipple(TARGET.x,TARGET.z,1.8,0.7);
    excl.position.set(player.position.x,player.position.y+3.2+Math.abs(Math.sin(t*9))*0.25,player.position.z);
    if(FT<=0){skScore=0;updateSkillUI(0,false,false);missFish('اتأخرت! السمكة فلتت');}
  }else if(FS==='result'){
    setCastBtn('...',false,'');
    bobberG.position.set(TARGET.x,TARGET.y-0.15,TARGET.z);setRod(-0.75);
    drawLine(tp.x,tp.y,tp.z,bobberG.position.x,bobberG.position.y+0.1,bobberG.position.z,0.04);
    excl.visible=false;
    if(FE>=0.85){
      if(resultOK){FS='reeling';FE=0;pendingFish=pickFish();fishBodyMat.color.setHex(pendingFish.color);setHint('بنسحب السمكة...');sfx('pull')}
      else missFish('السمكة فلتت! مهارتك '+resultScore+'%');
    }
  }else if(FS==='reeling'){
    setCastBtn('...',false,'');
    const D=0.75,u=Math.min(1,FE/D);
    setRod(FE<0.25?lerp(-0.8,-1.5,easeOut(FE/0.25)):lerp(-1.5,-0.9,(FE-0.25)/(D-0.25)));
    const hx=player.position.x+0.5,hy=player.position.y+2.0,hz=player.position.z+0.9;
    const fx=lerp(TARGET.x,hx,u),fz=lerp(TARGET.z,hz,u),fy=lerp(TARGET.y,hy,u)+Math.sin(Math.PI*u)*1.6;
    fishProp.visible=true;fishProp.position.set(fx,fy,fz);fishProp.rotation.y=Math.PI*0.5+u*0.4;fishProp.rotation.z=Math.sin(FE*22)*0.5;
    bobberG.visible=false;drawLine(tp.x,tp.y,tp.z,fx,fy,fz,0.0);
    if(FE<0.08){spawnSplash(TARGET.x,TARGET.z,12);spawnRipple(TARGET.x,TARGET.z,2.6,0.9)}
    if(u>=1)catchFish();
  }
}
function endBobber(){bobberG.visible=false;hideLine();excl.visible=false;fishProp.visible=false;$('skill').classList.remove('live')}
function catchFish(){
  FS='idle';endBobber();setRod(-0.9);
  const f=pendingFish||pickFish();pendingFish=null;
  if(totalInv()>=bagCap()){toast('الشنطة مليانة! بيع السمك الأول 🧺');sfx('miss');save();refreshHUD();return}
  S.inv[f.k]++;S.caught++;save();
  toast('مبروك، اصطدت '+f.n+' 🎣');sfx('catch');
  refreshHUD();
}
function missFish(msg){
  FS='idle';endBobber();setRod(-0.9);
  toast(msg||'السمكة فلتت!');sfx('miss');
}

/* ---------- البيع ---------- */
function sellAll(){
  audioInit();
  if(FS!=='idle')return;
  let sum=0,n=0;FISH.forEach(f=>{sum+=S.inv[f.k]*f.price;n+=S.inv[f.k];S.inv[f.k]=0});
  if(sum<=0){toast('مفيش سمك تبيعه دلوقتي');return}
  S.money+=sum;S.st.sold+=n;S.st.earned+=sum;save();
  toast('بعت '+n+' سمكة: +'+sum+'ج');sfx('sell');refreshHUD();renderBag();renderStats();
}

/* ---------- لوحة التطويرات (بتتفتح بس لما تكلم عم صابر) ---------- */
function thumbHTML(key,fb){return THUMB[key]?'<img alt="" src="'+THUMB[key]+'">':'<span class="fb">'+fb+'</span>'}
function buyUpg(k){
  audioInit();
  const u=UPG.find(x=>x.k===k);if(!u)return;
  if(S.u[u.k]>=u.max)return;
  const c=cost(u);if(S.money<c)return;
  S.money-=c;S.u[u.k]++;save();sfx('buy');
  if(k==='rod'){setRodModel(S.u.rod+1);toast('اتطورت: '+ROD_NAMES[S.u.rod])}
  else toast('اتطورت: '+u.n);
  refreshHUD();renderShop();renderStats();
}
function renderShop(){
  const box=$('shop');box.innerHTML='';
  UPG.forEach(u=>{
    const lv=S.u[u.k],mx=lv>=u.max,c=cost(u);
    const card=document.createElement('div');card.className='card';
    let pips='';for(let i=0;i<u.max;i++)pips+='<i'+(i<lv?' class="on"':'')+'></i>';
    const key=u.thumb==='rod'?'rod'+Math.min(5,(mx?lv:lv+1)+1):u.thumb;
    const eff=u.lab+': '+(mx?u.val(lv):u.val(lv)+' ← '+u.val(lv+1));
    card.innerHTML='<div class="top"><div class="th">'+thumbHTML(key,u.fb)+'</div><div class="inf"><b>'+u.n+'</b><span class="lv">Lv.'+u.lvl(lv)+'/'+u.lvMax+(mx?' • أقصى':'')+'</span><span class="ef">'+eff+'</span></div></div><div class="bt"><div class="pips">'+pips+'</div></div>';
    const b=document.createElement('button');
    if(mx){b.className='buy max';b.textContent='أقصى مستوى';b.disabled=true}
    else{b.className='buy';b.innerHTML='🪙 '+c+(S.money<c?'<small>مش كفاية</small>':'<small>اشتري</small>');b.disabled=S.money<c;b.onclick=()=>buyUpg(u.k)}
    card.querySelector('.bt').appendChild(b);box.appendChild(card);
  });
}
function renderStats(){
  const st=S.st,k=S.u.rod;
  const rows=[['🐟','عدد السمك المباع',st.sold],['🪙','الفلوس اللي جمعتها',st.earned],['🎣','صيد ناجح',S.caught],['⭐','أعلى نسبة مهارة',st.best+'%']];
  let h='';rows.forEach(r=>h+='<div class="srow"><span class="si">'+r[0]+'</span><span class="sl">'+r[1]+'</span><b>'+r[2]+'</b></div>');
  h+='<div class="sdiv">عدّتك</div>';
  h+='<div class="rodrow"><div class="th">'+thumbHTML('rod'+(k+1),'🎣')+'</div><div class="inf"><b>'+ROD_NAMES[k]+'</b><span class="lv">Lv.'+(k+1)+'/5</span><span class="ef">حظ النادر '+Math.round(rareAt(k)*100)+'% (أسطورية '+(legendAt(k)*100).toFixed(1)+'%)</span></div></div>';
  h+='<div class="srow"><span class="si">⏱️</span><span class="sl">انتظار السمكة</span><b>~'+waitAt(S.u.bait).toFixed(1)+'ث</b></div>';
  h+='<div class="srow"><span class="si">👟</span><span class="sl">سرعة الحركة</span><b>×'+(1+0.15*S.u.shoes).toFixed(2)+'</b></div>';
  $('statsBody').innerHTML=h;
}
function renderBag(){
  const box=$('bagList');box.innerHTML='';
  $('bagSub').textContent=totalInv()+' / '+bagCap()+' • قيمتها '+sellValue()+'ج';
  FISH.forEach(f=>{
    const row=document.createElement('div');row.className='fishrow';
    row.innerHTML='<span>'+f.n+'</span><b>×'+S.inv[f.k]+' <small>('+f.price+'ج)</small></b>';
    box.appendChild(row);
  });
}
const PANELS=['shopPanel','statsPanel','bagPanel'];
function openPanel(id){
  PANELS.forEach(p=>$(p).classList.toggle('show',p===id));
  if(id==='statsPanel')renderStats();if(id==='bagPanel')renderBag();if(id==='shopPanel')renderShop();
}
function closePanels(){PANELS.forEach(p=>$(p).classList.remove('show'))}
function togglePanel(id){if($(id).classList.contains('show'))closePanels();else openPanel(id)}
function openShop(){if(FS!=='idle')return;openPanel('shopPanel');$('btnTalk').style.display='none';sfx('talk')}

/* ---------- الواجهة ---------- */
function toast(msg){
  const t=document.createElement('div');t.className='tmsg';t.textContent=msg;
  const b=$('toast');b.appendChild(t);while(b.children.length>2)b.removeChild(b.firstChild);
  setTimeout(()=>t.remove(),2500);
}
function refreshHUD(){
  $('hMoney').textContent=S.money;
  $('hBag').textContent=totalInv()+'/'+bagCap();
  $('hCaught').textContent=S.caught;
  const v=sellValue();$('sellVal').textContent=v>0?('+'+v):'';
  $('btnSell').classList.toggle('empty',v<=0);
  const f=$('hBag').parentNode;f.classList.toggle('full',totalInv()>=bagCap());
  if($('shopPanel').classList.contains('show'))renderShop();
  if($('statsPanel').classList.contains('show'))renderStats();
  if($('bagPanel').classList.contains('show'))renderBag();
}
let wasNearShop=false,lastGreet=-99;
function updateShopUI(){
  const near=FS==='idle'&&inZone(SHOP_ZONE,0);
  const open=$('shopPanel').classList.contains('show');
  $('btnTalk').style.display=(near&&!open)?'':'none';
  if(near&&!wasNearShop&&performance.now()-lastGreet>20000){lastGreet=performance.now();toast('عم صابر: أهلاً بك يا صياد! 👋')}
  wasNearShop=near;
  if(open&&!inZone(SHOP_ZONE,1.6))$('shopPanel').classList.remove('show');
}
function initUI(){
  initJoy();
  $('btnCast').onclick=()=>{if(FS==='bite')pressSkill();else startCast()};
  $('skill').addEventListener('pointerdown',e=>{e.preventDefault();pressSkill()});
  $('btnSell').onclick=sellAll;
  $('btnTalk').onclick=openShop;
  $('upgClose').onclick=closePanels;$('statsClose').onclick=closePanels;$('bagClose').onclick=closePanels;
  $('btnStats').onclick=()=>{audioInit();togglePanel('statsPanel')};
  $('btnBag').onclick=()=>{audioInit();togglePanel('bagPanel')};
  const sb=$('btnSnd');const paintSnd=()=>{sb.classList.toggle('off',!sndOn);sb.textContent=sndOn?'🔊':'🔇'};paintSnd();
  sb.onclick=()=>{sndOn=!sndOn;try{localStorage.setItem('hekaya_snd',sndOn?'1':'0')}catch(e){}paintSnd();audioInit()};
  window.addEventListener('blur',joyReset);
  refreshHUD();
}

/* ---------- حركات العالم الحي ---------- */
function animWorld(t,dt){
  animWater(t);
  for(const p of palms)p.rotation.z=Math.sin(t*0.9+p.userData.ph)*0.04;
  for(const b of boats){const u=b.userData;b.position.y=u.by+Math.sin(t*1.2+u.ph)*0.04;b.rotation.z=Math.sin(t*0.9+u.ph)*0.03;b.rotation.x=Math.cos(t*0.8+u.ph)*0.02}
  const cp=camera.position,pp=player.position;
  for(const g of gulls){
    const u=g.userData,a=t*u.sp+u.ph;
    g.position.set(u.cx+Math.cos(a)*u.r,u.h+Math.sin(t*1.3+u.ph)*0.25,u.cz+Math.sin(a)*u.r);g.rotation.y=-a;
    const f=Math.sin(t*7+u.ph)*0.5;u.wl.rotation.z=f;u.wr.rotation.z=-f;
    const gp=g.position;                                      // منع النوارس من خط الكاميرا والقرب منها
    g.visible=segDist(gp.x,gp.y,gp.z,cp.x,cp.y,cp.z,pp.x,pp.y+0.8,pp.z)>6&&Math.hypot(gp.x-cp.x,gp.y-cp.y,gp.z-cp.z)>12;
  }
  if(shopFlag)shopFlag.rotation.y=Math.sin(t*3)*0.35;
  if(shopArrow){shopArrow.position.y=5.4+Math.sin(t*3)*0.15;shopArrow.rotation.y=t*2}
  if(windBlades)windBlades.rotation.z=t*0.6;
  if(reelCrank)reelCrank.rotation.x=(FS==='reeling'?t*20:(FS==='waiting'?0:reelCrank.rotation.x));
  for(let i=0;i<rodFX.length;i++){const s=1+Math.sin(t*4+i*1.7)*0.25;rodFX[i].scale.set(s,s,s)}
  if(vendor){
    const u=vendor.userData,near=inZone(SHOP_ZONE,0.6);
    vendor.position.y=u.base+Math.sin(t*2)*0.015;
    const tx=player.position.x-vendor.position.x,tz=player.position.z-vendor.position.z;
    const ty=near?Math.atan2(tx,tz):0;let d=ty-vendor.rotation.y;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;vendor.rotation.y+=d*Math.min(1,dt*6);
    u.armR.rotation.x=near?-2.6+Math.sin(t*6)*0.25:Math.sin(t*1.5)*0.05;
    u.armR.rotation.z=near?-0.25:0;u.armL.rotation.x=Math.sin(t*1.5+1)*0.04;
    u.head.rotation.x=Math.sin(t*1.1)*0.03;
  }
}

/* ---------- حلقة اللعبة ---------- */
let last=performance.now();
function loop(){
  const now=performance.now(),dt=Math.min(0.05,(now-last)/1000);last=now;
  const t=now*0.001;
  try{
    const shopOpen=$('shopPanel').classList.contains('show');
    camShift+=((shopOpen?1.5:0)-camShift)*Math.min(1,dt*5);
    updateMovement(dt);
    updateFishing(dt,t);
    updateFX(dt);
    updateShopUI();
    animWorld(t,dt);
    renderer.render(scene,camera);
  }catch(e){console.error('loop',e)}
  requestAnimationFrame(loop);
}

/* ---------- البدء ---------- */
function boot(){
  if(typeof THREE==='undefined'){
    document.body.innerHTML='<p style="color:#fff;text-align:center;margin-top:40vh;font-family:Tahoma">تعذّر تحميل مكتبة الرسم ثلاثي الأبعاد. تأكد من اتصالك بالإنترنت وجرّب تاني.</p>';
    return;
  }
  makeThumbs();
  initScene();
  initUI();
  window.addEventListener('resize',onResize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
  const ld=$('loading');if(ld){ld.classList.add('off');setTimeout(()=>ld.remove(),500)}
  if(location.hash==='#test')window.__hk={S,buildClock,buildBag,buildBoot,get vendor(){return vendor},get gulls(){return gulls},get FS(){return FS},get pos(){return player.position},player,RECTS,CIRCS,scene,camera,SHOP_ZONE,startCast,pressSkill,openShop,nearSpot,pickFish,weightsAt,rareAt,FISH,buildRodModel,THUMB,setSkill:(p,t)=>{skillOverride=p;if(t!==undefined)skT=t},get skT(){return skT},get skScore(){return skScore},get resultOK(){return resultOK},forceOK:v=>{Math.random=()=>v},get rodLv(){return rodLv}};
  requestAnimationFrame(loop);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
