import rainUrl from './rain.mp3?url';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {connect as connectBackend,DEV_STAGE} from './backend.js';
const $=i=>document.getElementById(i), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a), clamp=T.MathUtils.clamp, N=Math.PI;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
/* 안내 문구는 버튼 줄 바로 위에 둔다 */
const liftSay=()=>{const n=document.querySelector('nav');if($('gate'))return;$('say').style.bottom=$('stick').style.bottom=n.offsetHeight+26+'px'};
const say=(s,ms=4500)=>{const e=$('say');e.classList.remove('gray');e.textContent=s;e.style.opacity=1;liftSay();clearTimeout(say.t);say.t=setTimeout(()=>e.style.opacity=0,ms)};

/* ---------- 장면과 조명 ---------- */
const cv=$('view'), R=new T.WebGLRenderer({canvas:cv,antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.1;
const S=new T.Scene(), cam=new T.PerspectiveCamera(45,1,.1,90);
const FOG=new T.Fog('#f6dcc6',18,46),hemi=new T.HemisphereLight('#e6f4ff','#8aa06a',1.7);S.add(hemi);
const OUT=new T.Group(),IN=new T.Group();const ROOM=new T.Group(),HALL=new T.Group();ROOM.add(OUT,IN);const SKYG=new T.Group(),LAND=new T.Group(),FIELD=new T.Group();S.add(ROOM,HALL,SKYG,LAND,FIELD);
/* zone: hall(건물 복도), field(바깥 정원), room(빈소 안) */
let zone='hall';const outdoors=()=>zone==='field'||zone==='room'&&OUT.visible;let W=S; /* W: 지금 만들고 있는 물체가 들어갈 묶음 */
const sun=new T.DirectionalLight('#ffe2bd',2.6);sun.position.set(-6,9,7);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,far:30});S.add(sun,sun.target);

/* ---------- 도우미 ---------- */
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,...o});
const M={wood:mat('#7a5136'),dark:mat('#3a2a20'),cloth:mat('#f7f2e6'),black:mat('#1d1b1c'),skin:mat('#f3cfae'),brass:mat('#c79a3a',{metalness:.6,roughness:.35}),green:mat('#4d6b3c'),white:mat('#ffffff'),soup:mat('#b8361d'),mat:mat('#d9c79c')};
function mesh(g,m,x=0,y=0,z=0,p=W,sh=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;p.add(o);return o}
const box=(w,h,d,m,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
const cyl=(a,b,h,m,x,y,z,p,n=20)=>mesh(new T.CylinderGeometry(a,b,h,n),m,x,y,z,p);
function paint(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const serif='"Gowun Batang","Nanum Myeongjo",serif';

const lam=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.95,...o});
/* ---------- 야외 빈소 ---------- */
W=OUT;const SKY=paint(16,512,(g,w,h)=>{const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#8fc7de');b.addColorStop(.32,'#cfe6e4');b.addColorStop(.55,'#ffe3c8');b.addColorStop(1,'#f6d3b8');g.fillStyle=b;g.fillRect(0,0,w,h)});
const grassT=paint(512,512,(g,w,h)=>{g.fillStyle='#8fbb63';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=['#7fae56','#9cc770','#86b35d','#a8cf7c'][i%4];g.fillRect(rnd(0,w),rnd(0,h),rnd(1,3),rnd(3,9))}});
grassT.wrapS=grassT.wrapT=T.RepeatWrapping;grassT.repeat.set(16,16);
const ground=mesh(new T.CircleGeometry(48,48),lam('#fff',{map:grassT}),0,0,0,LAND,false);ground.rotation.x=-N/2;
for(const [x,z,r,c] of [[-17,-26,11,'#8db874'],[15,-28,13,'#9cc282'],[0,-36,16,'#b3cf9a'],[-28,-14,9,'#86b26b'],[28,-12,9,'#86b26b']]){const m=mesh(new T.SphereGeometry(r,32,16),lam(c),x,-r*.55,z,SKYG,false);m.scale.y=.8}
/* 돌길 */
for(let i=0;i<9;i++){const m=cyl(.44,.48,.06,lam(i%2?'#d9d2c3':'#cbc4b5'),Math.sin(i*1.9)*.22,.02,6.2-i*.98,W,9);m.rotation.y=i;m.scale.x=1.25}
/* 시냇물과 무지개다리 */
const water=mesh(new T.PlaneGeometry(60,2.6),new T.MeshStandardMaterial({color:'#7cc4d6',roughness:.15}),0,.015,-10,W,false);water.rotation.x=-N/2;
const RB=['#f28b82','#f9b16e','#fbe08a','#a5d6a0','#8cc4e8','#b9a3e3'];
const bows=[];RB.forEach((c,i)=>{const t=mesh(new T.TorusGeometry(10.4-i*.42,.215,8,90,N),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.62,fog:false}),0,-.6,-19,SKYG,false);t.renderOrder=1;bows.push(t)});
for(let i=0;i<13;i++){const a=(i-6)/6,x=4.6,y=.12+Math.cos(a*1.35)*.75;const p=box(1.7,.08,.36,M.wood,x,y,-10+a*2.1);p.rotation.x=a*.5;if(i%2===0)for(const s of[-1,1])box(.07,.62,.07,M.wood,x+s*.8,y+.32,-10+a*2.1);if(i<12)for(const s of[-1,1]){const r=box(.07,.07,.4,lam(RB[(i>>1)%6]),x+s*.8,y+.62,-9.83+a*2.1);r.rotation.x=a*.45}}
/* 나무 */
function tree(x,z,s,c){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);W.add(g);cyl(.12,.2,1.7,lam('#8a6248'),0,.85,0,g,8);for(const [a,b,d,r] of[[0,2.25,0,.95],[.65,1.9,.2,.65],[-.62,1.95,-.1,.7],[.1,1.85,.62,.6]])mesh(new T.IcosahedronGeometry(r,2),lam(c),a,b,d,g)}
tree(-6.9,-5.4,1.35,'#f7c3c5');tree(7.3,-5.8,1.45,'#f9d3cf');tree(-9,-12,1.8,'#f3b4bb');tree(10,-12.5,1.7,'#f7c3c5');tree(-8.8,1,1.3,'#a9cc7f');tree(8.9,1.5,1.35,'#9fc577');tree(-2.8,-14,1.3,'#a9cc7f');tree(-13,-6,1.6,'#a9cc7f');tree(13,-5,1.6,'#f3b4bb');

/* 꽃 */
const petal=(()=>{const v=[],c=[];const A=new T.Color('#ffffff'),B=new T.Color('#f3e3a0');for(let r=0;r<4;r++){const n=13-r*2,tilt=.12+r*.36,len=1-r*.16;for(let i=0;i<n;i++){const a=i/n*6.283+r*.4,q=.17,p=(d,s,y)=>[Math.cos(a+s)*d,y,Math.sin(a+s)*d];const o=[0,r*.05,0],e=p(Math.cos(tilt)*len,0,Math.sin(tilt)*len+r*.05),l=p(Math.cos(tilt)*len*.68,-q,Math.sin(tilt)*len*.62+r*.05+.05),m=p(Math.cos(tilt)*len*.68,q,Math.sin(tilt)*len*.62+r*.05+.05);v.push(...o,...m,...l,...l,...m,...e);for(const k of[B,A,A,A,A,A])c.push(k.r,k.g,k.b)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g})();
const petalM=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9,emissive:'#fff4d8',emissiveIntensity:.12});

const D=new T.Object3D(),C=s=>new T.Color(s);
function flowers(max){const m=new T.InstancedMesh(petal,petalM,max);m.count=0;m.frustumCulled=false;W.add(m);m.put=(x,y,z,s,rx,c)=>{if(m.count>=max)return;const i=m.count++;D.position.set(x,y,z);D.rotation.set(rx,(i*2.4)%6.28,0,'XZY');D.scale.setScalar(s);D.updateMatrix();m.setMatrixAt(i,D.matrix);m.setColorAt(i,c);m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true};return m}
const deco=flowers(900),FC=['#ffffff','#fff3e2','#ffd9c4','#ffc2b4','#ffe59a'].map(C);
/* 헌화하는 꽃의 줄기와 잎. 꽃송이 자리에서 시작해 +z 쪽으로 눕는다 */
const stemG=(()=>{const v=(x,y,z)=>new T.Vector3(x,y,z),P=[],Q=[],add=g=>{const n=g.toNonIndexed();P.push(...n.attributes.position.array);Q.push(...n.attributes.normal.array)};
 add(new T.TubeGeometry(new T.CatmullRomCurve3([v(0,.01,0),v(0,-.03,.05),v(.006,-.045,.18),v(-.004,-.045,.33),v(0,-.045,.47)]),14,.0095,6));add(new T.SphereGeometry(.026,10,8).scale(1,.8,1).translate(0,-.008,.006));
 for(const [z,a,l] of[[.15,.75,.085],[.23,-.7,.1],[.32,.65,.075]]){const g=new T.SphereGeometry(1,10,6);g.scale(.026,.006,l*.62);g.translate(0,.012,-l*.55);g.rotateX(.18);g.rotateY(a);g.translate(0,-.042,z);add(g)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));return g})(),stemM=lam('#6f9a4c');
function stems(max,to){const m=new T.InstancedMesh(stemG,stemM,max);m.count=0;m.frustumCulled=false;m.castShadow=true;to.add(m);m.put=(x,y,z,s,ry)=>{if(m.count>=max)return;D.position.set(x,y,z);D.rotation.set(0,ry,0);D.scale.setScalar(s);D.updateMatrix();m.setMatrixAt(m.count++,D.matrix);m.instanceMatrix.needsUpdate=true};return m}
/* 들꽃 */
for(let i=0;i<330;i++){const x=rnd(-11,11),z=rnd(-8.4,8);if(Math.abs(x)<1&&z>-3||Math.abs(x)<3&&z<-2.4&&z>-6)continue;deco.put(x,rnd(.1,.2),z,rnd(.05,.09),.2,FC[i%5])}
/* 풀 */
{const b=new T.ConeGeometry(.022,.24,3);b.translate(0,.12,0);const t=new T.InstancedMesh(b,lam('#79a850'),1700);for(let i=0;i<1700;i++){D.position.set(rnd(-13,13),0,rnd(-8.6,9));D.rotation.set(rnd(-.3,.3),rnd(0,6),rnd(-.3,.3));D.scale.setScalar(Math.abs(D.position.x)<.8&&D.position.z>-3?.01:rnd(.6,1.4));D.updateMatrix();t.setMatrixAt(i,D.matrix)}t.frustumCulled=false;W.add(t)}
/* 추모 자리: 꽃 아치와 액자 */
for(let i=0;i<150;i++){const a=i/149*N,r=1.95+Math.sin(i*2.7)*.13;deco.put(Math.cos(a)*r*.92,.5+Math.sin(a)*r*1.42,-4.55+Math.cos(i*1.7)*.12,.12+(i%4)*.02,1.25,FC[(i*3)%5])}
{const a=mesh(new T.TorusGeometry(1.9,.06,8,50,N),M.wood,0,.5,-4.65);a.scale.set(.94,1.4,1);for(const s of[-1,1])box(.1,.6,.1,M.wood,s*1.79,.25,-4.65)}
/* 발바닥 등불 */
const pawT=paint(512,256,g=>{g.fillStyle='#fff0c4';g.fillRect(0,0,512,256);g.fillStyle='#d9783f';for(const x of[128,384]){g.beginPath();g.ellipse(x,152,40,32,0,0,7);g.fill();for(const [a,b] of[[-46,104],[-17,80],[17,80],[46,104]]){g.beginPath();g.ellipse(x+a,b,14,18,a*.008,0,7);g.fill()}}});
for(const [x,z] of[[-3.6,-3.6],[3.6,-3.6],[-4.6,.2],[5.5,3]]){box(.08,1.5,.08,M.wood,x,.75,z);const l=cyl(.21,.21,.44,new T.MeshStandardMaterial({map:pawT,emissive:'#ffd98a',emissiveMap:pawT,emissiveIntensity:.5}),x,1.7,z,W,24);l.rotation.y=N/2;for(const y of[-.24,.24])cyl(.16,.19,.05,M.wood,0,y,0,l)}


/* ---------- 야외 날씨: 맑음 → 비 → 비가 그치며 무지개 ---------- */
/* 시각으로 정하므로 같은 빈소에 있는 사람은 모두 같은 날씨를 본다. 한 바퀴 4분 */
const ramp=(t,a,b)=>clamp((t-a)/(b-a),0,1),smooth=x=>x*x*(3-2*x);
/* 하루는 20분: 낮 10분, 밤 10분. 시계로 정하므로 모두 같은 시각을 본다.
   0~2분 동이 트는 시간(1분에 밤이 낮이 된다), ~11분 낮, 11분부터 밤, 17분부터 새벽.
   새벽은 17분부터 다음 날 2분까지 5분이고, 이때 영혼을 부를 수 있다 */
const DAY=1200,PRE=180,DAWN=PRE+120;let todFix=null;const tod={u:0,n:0,g:0,d:0};
function readTime(){const u=tod.u=todFix??clockSec()%DAY;tod.n=u<330?1-smooth(ramp(u,8,108)):u<1000?smooth(ramp(u,648,750)):1;tod.g=u<330?smooth(ramp(u,0,55))*(1-smooth(ramp(u,70,150))):smooth(ramp(u,545,625))*(1-smooth(ramp(u,680,750)));tod.d=u>330?tod.g:0}
/* 관리자가 시간을 바꾸면 shift(초)만큼 앞으로 간다. 모두가 같은 값을 받는다 */
let shift=0;const clockSec=()=>Date.now()/1000+shift;
const isDawn=()=>tod.u<DAWN-PRE||tod.u>=DAY-PRE,dawnT=()=>tod.u<DAWN-PRE?tod.u+PRE:tod.u-(DAY-PRE),dawnNo=()=>Math.floor((clockSec()+PRE)/DAY),mmss=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
let wxFix=null;const wx={cloud:0,rain:0,bow:0};
function readSky(){const t=wxFix??(clockSec()+116)%240;wx.cloud=smooth(ramp(t,78,92)*(1-ramp(t,160,178)));wx.rain=smooth(ramp(t,88,98)*(1-ramp(t,156,168)));wx.bow=smooth(ramp(t,166,184)*(1-ramp(t,224,239)))*(1-tod.n*.85);if(wxFix===null&&(tod.u>1090||tod.u<124))wx.cloud=wx.rain=wx.bow=0;if(wxFix===null&&tod.u>505&&tod.u<790){const k=1-ramp(tod.u,508,535)*(1-ramp(tod.u,755,785));wx.cloud*=k;wx.rain*=k;wx.bow*=k}} /* 새벽에는 비가 오지 않는다 */
const grayT=paint(16,512,(g,w,h)=>{const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#7d8f9c');b.addColorStop(.4,'#9fb0b8');b.addColorStop(.52,'#c3cdcf');b.addColorStop(1,'#b8c4c2');g.fillStyle=b;g.fillRect(0,0,w,h)});
const dome=mesh(new T.SphereGeometry(62,32,20),new T.MeshBasicMaterial({map:grayT,side:T.BackSide,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false}),0,0,0,SKYG,false);dome.receiveShadow=false;dome.renderOrder=-1;
const skyDome=(tex,o)=>{const m=mesh(new T.SphereGeometry(62.5,40,24),new T.MeshBasicMaterial({map:tex,side:T.BackSide,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false}),0,0,0,SKYG,false);m.receiveShadow=false;m.renderOrder=o;return m};
const nightD=skyDome(paint(2048,1024,(g,w,h)=>{const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#0d1430');b.addColorStop(.36,'#1c2850');b.addColorStop(.5,'#3a4676');b.addColorStop(1,'#2a3358');g.fillStyle=b;g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const y=Math.random()**1.3*h*.5,q=Math.random();g.fillStyle=`rgba(255,${240+i%15},${215+i%40},${.25+q*.75})`;g.beginPath();g.arc(Math.random()*w,y,.5+q*q*1.7,0,7);g.fill()}}),-3);
const dawnD=skyDome(paint(16,512,(g,w,h)=>{const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#5a6aa8');b.addColorStop(.26,'#a98bb8');b.addColorStop(.4,'#f2a18f');b.addColorStop(.49,'#ffd08a');b.addColorStop(1,'#f4b28c');g.fillStyle=b;g.fillRect(0,0,w,h)}),-2);
const duskD=skyDome(paint(16,1024,(g,w,h)=>{const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#33407c');b.addColorStop(.3,'#6b5796');b.addColorStop(.39,'#c0668a');b.addColorStop(.44,'#f07f62');b.addColorStop(.485,'#ffb057');b.addColorStop(.505,'#ffd27a');b.addColorStop(1,'#e79a78');g.fillStyle=b;g.fillRect(0,0,w,h)}),-2);
const orb=(c0,c1,s,o)=>{const m=new T.Sprite(new T.SpriteMaterial({map:paint(256,256,g=>{const a=g.createRadialGradient(128,128,0,128,128,128);a.addColorStop(0,c0);a.addColorStop(.24,c0);a.addColorStop(.27,c1);a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,256,256)}),transparent:true,depthWrite:false,fog:false,toneMapped:false}));m.scale.setScalar(s);m.renderOrder=o;SKYG.add(m);return m};
const moon=orb('#fffbe8','rgba(220,228,255,.28)',13,-1.5),rise=orb('#fff3cf','rgba(255,196,120,.42)',22,-1.5);moon.position.set(9,17,-46);
/* 지는 해와 그 둘레의 노을 */
const setSun=orb('#ffe9b0','rgba(255,140,70,.5)',26,-1.4),halo=orb('rgba(255,170,90,.62)','rgba(255,150,80,.5)',64,-1.6),SUNLOW=new T.Color('#ff7a45');
const duskSun=(P,f,fx,fz)=>{const k=tod.d*(1-tod.n);if(k>.01)sun.position.lerp(DS.set(fx+8,5.5,fz-13),k)},DS=new T.Vector3();
const ND=1700,dropG=new T.BufferGeometry(),dp=new Float32Array(ND*6),dd=Array.from({length:ND},()=>[rnd(-10,10),rnd(0,9),rnd(-10,8),rnd(11,15)]);dropG.setAttribute('position',new T.BufferAttribute(dp,3));
const drops=new T.LineSegments(dropG,new T.LineBasicMaterial({color:'#f2f8fb',transparent:true,opacity:0,depthWrite:false,fog:false}));drops.frustumCulled=false;SKYG.add(drops);
const splashM=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}),splash=new T.InstancedMesh(new T.RingGeometry(.06,.085,14).rotateX(-N/2),splashM,70),sl=Array.from({length:70},()=>[rnd(-6,6),rnd(-6,6),Math.random()]);splash.frustumCulled=false;SKYG.add(splash);
const fogA=new T.Color('#f6dcc6'),fogB=new T.Color('#aebcc0'),sunA=new T.Color('#ffe2bd'),sunB=new T.Color('#dfe8ee'),gA=new T.Color('#fff'),gB=new T.Color('#c3cdc2');
let wasBow=false,wasRain=false;const nFog=new T.Color('#232e55'),gFog=new T.Color('#f0b294'),nSun=new T.Color('#9db4ee'),gSun=new T.Color('#ffb27a'),nHemi=new T.Color('#7e92cc'),dHemi=new T.Color('#e6f4ff'),nGnd=new T.Color('#2c3a4c'),dGnd=new T.Color('#8aa06a'),nCloud=new T.Color('#3b465e'),WHT=new T.Color('#fff');
/* 밤에 켜지는 따뜻한 불빛. 야외 빈소에서는 등불에, 정원에서는 방문자 곁에 */
const lampA=new T.PointLight('#ffc27a',0,9),lampB=new T.PointLight('#ffc27a',0,9);SKYG.add(lampA,lampB);
function nightSky(){const {u,n,g}=tod,c=wx.cloud;nightD.material.opacity=n;nightD.visible=n>.01;const ri=u<330,D0=tod.d;dawnD.material.opacity=ri?g*.9:0;dawnD.visible=ri&&g>.01;duskD.material.opacity=D0*(1-c*.8);duskD.visible=D0>.01;dome.material.color.lerpColors(WHT,nCloud,n);{const k=u>330?ramp(u,735,775):1,q=u>330?smooth(ramp(u,735,880)):1;moon.material.opacity=n*k*(1-c*.9);moon.visible=n*k>.02;moon.position.set(19-q*10,5+q*12,-46)}rise.visible=ri&&g>.02;
 {const t=ramp(u,535,695),x=8.6+t*1.6,y=15.5-18*Math.pow(t,1.1),a=ri?0:ramp(u,535,560)*(1-ramp(u,690,702))*(1-c*.9);setSun.visible=a>.01;setSun.material.opacity=a;setSun.position.set(x,y,-47);setSun.scale.setScalar(20+t*7);setSun.material.color.copy(WHT).lerp(SUNLOW,smooth(ramp(t,.25,.75))*.75);halo.visible=D0>.01;halo.material.opacity=D0*.85*(1-c*.8)*(1-n*.7);halo.position.set(x,Math.max(y,1),-48)}
 rise.material.opacity=Math.min(1,g*1.3)*(1-c*.9);rise.position.set(8,-1+u/120*13,-47);
 FOG.color.lerp(gFog,g*.7*(1-c)).lerp(nFog,n);sun.color.lerp(gSun,g*.75).lerp(nSun,n);sun.intensity*=1-n*.72;hemi.color.copy(dHemi).lerp(nHemi,n);hemi.groundColor.copy(dGnd).lerp(nGnd,n);hemi.intensity*=1-n*.5;petalM.emissiveIntensity=.12+n*.2;
 const f=zone==='field';lampA.intensity=n*(f?15:13);lampB.intensity=n*(f?9:13);lampA.position.set(f?0:-2.4,f?2.6:2.2,f?-1.2:-2.9);lampB.position.set(f?0:2.4,f?2.4:2.2,f?-6:-2.9)}
/* 실내는 창밖과 방 안 밝기만 조금 바뀐다 */
const winN=new T.Color('#34426f'),winG=new T.Color('#ffc09a');
function indoorTime(){const {n,g}=tod;for(const m of[winM,exitM])m.color.copy(WHT).lerp(winG,g*.6).lerp(winN,n*.92);const hall=zone==='hall';petalM.emissiveIntensity=.12+n*.06;sun.intensity=(hall?1.25:1.5)*(1+tod.d*.25)*(1-n*.6);sun.color.set('#fff0d8').lerp(SUNLOW,tod.d*(1-n)*.6);hemi.intensity=(hall?1.7:1.55)*(1-tod.d*.12)*(1-n*.42);hemi.color.set('#fff6e6').lerp(gSun,tod.d*(1-n)*.38).lerp(nHemi,n*.34);const t=ramp(tod.u,535,672),a=tod.u>330?ramp(tod.u,535,560)*(1-ramp(tod.u,655,675)):0;for(const m of winSun){m.visible=a>.01;m.position.y=3.35-t*.95}winSunM.opacity=a;winSunM.color.set('#fff0bd').lerp(SUNLOW,smooth(t)*.7)}
function weather(dt,P){readTime();readSky();const {cloud:c,rain:q,bow:b}=wx;dome.material.opacity=c*.96;dome.visible=c>.01;FOG.color.lerpColors(fogA,fogB,c);sun.color.lerpColors(sunA,sunB,c);sun.intensity=2.9-c*2.1;hemi.intensity=1.7-c*.35;ground.material.color.lerpColors(gA,gB,Math.max(c*.6,q));ground.material.roughness=.95-q*.45;
 nightSky();
 bows.forEach((m,i)=>{m.visible=b>.01;m.material.opacity=.72*b*clamp(b*2-i*.12,0,1)});
 drops.visible=splash.visible=q>.01&&!calm;if(drops.visible){drops.material.opacity=.72*q;for(let i=0;i<ND;i++){const d=dd[i],k=i*6;d[1]-=d[3]*dt;if(d[1]<0){d[1]+=9;d[0]=rnd(-10,10);d[2]=rnd(-10,8)}const x=P.x*.5+d[0]-d[1]*.06,z=P.z*.5+d[2];dp[k]=x;dp[k+1]=d[1];dp[k+2]=z;dp[k+3]=x-.037;dp[k+4]=d[1]+.6;dp[k+5]=z}dropG.attributes.position.needsUpdate=true;
  splashM.opacity=.55*q;sl.forEach((l,i)=>{l[2]+=dt*2.6;if(l[2]>1){l[2]-=1;l[0]=rnd(-6,6);l[1]=rnd(-5,6)}D.position.set(l[0],.06,l[1]);D.rotation.set(0,0,0);D.scale.setScalar(.3+l[2]*1.5);D.updateMatrix();splash.setMatrixAt(i,D.matrix)});splash.instanceMatrix.needsUpdate=true}
 if(q>.4&&!wasRain)say('비가 내리기 시작합니다');if(b>.35&&!wasBow)say('비가 그치고 무지개가 떴습니다',6000);wasRain=q>.4;wasBow=b>.35}

/* ---------- 실내 빈소 ---------- */
W=IN;
const floorT=paint(512,512,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=['#cfa678','#c89d6e','#d6af82','#c29566'][i*3%4];g.fillRect(i*64,0,64,h);g.fillStyle='#a37a50';g.fillRect(i*64,0,2,h);g.fillRect(i*64,(i*197)%512,64,2)}});
floorT.wrapS=floorT.wrapT=T.RepeatWrapping;floorT.repeat.set(5,4);
{const f=mesh(new T.PlaneGeometry(14,13.4),lam('#fff',{map:floorT,roughness:.6}),0,0,.4,W,false);f.rotation.x=-N/2}
const wallM=lam('#f1e7d3');plane(14,5,wallM,0,2.5,-6.3,0);plane(13.4,5,wallM,-7,2.5,.4,N/2);plane(13.4,5,wallM,7,2.5,.4,-N/2);plane(14,5,wallM,0,2.5,7.1,N);
for(const [w,d,x,z] of[[14,.06,0,-6.27],[.06,13.4,-6.97,.4],[.06,13.4,6.97,.4]])box(w,.8,d,lam('#a9805a'),x,.4,z);
/* 흰 커튼 */
{const g=new T.PlaneGeometry(9,4.6,180,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*9)*.09+Math.sin(p.getX(i)*3.7)*.04);g.computeVertexNormals();mesh(g,lam('#fffaf0'),0,2.35,-6.08,W,false);const b=cyl(.04,.04,9.4,M.brass,0,4.66,-6);b.rotation.z=N/2}
/* 창문 */
const winT=paint(256,256,g=>{const b=g.createLinearGradient(0,0,0,256);b.addColorStop(0,'#bfe0ea');b.addColorStop(1,'#fdeedb');g.fillStyle=b;g.fillRect(0,0,256,256);g.fillStyle='#b9d19a';g.beginPath();g.ellipse(70,262,120,60,0,0,7);g.ellipse(210,266,110,50,0,0,7);g.fill();g.strokeStyle='#fffaf0';g.lineWidth=14;g.strokeRect(0,0,256,256);g.beginPath();g.moveTo(128,0);g.lineTo(128,256);g.moveTo(0,110);g.lineTo(256,110);g.stroke()});
const winM=new T.MeshBasicMaterial({map:winT}),exitM=new T.MeshBasicMaterial({color:'#fff',toneMapped:false});
for(const s of[-1,1])for(const z of[-3.4,.2,3.8])plane(1.9,2.2,winM,s*6.93,2.6,z,-s*N/2);
const winSunM=new T.MeshBasicMaterial({color:'#fff0bd',transparent:true,opacity:0,toneMapped:false,depthWrite:false}),winSun=[];for(const s of[-1,1])for(const z of[-3.4,.2,3.8]){const m=mesh(new T.CircleGeometry(.2,28),winSunM,s*6.915,3.2,z+.42,W,false);m.rotation.y=-s*N/2;m.visible=false;winSun.push(m)}
/* 꽃 제단 */
for(const [y,z] of[[.8,-5.05],[1.15,-5.45]])box(7,y,.45,lam('#fffaf0'),0,y/2,z);
const decoIn=flowers(620);
for(let r=0;r<5;r++)for(let i=0;i<34;i++){const x=(i-16.5)*.205+(r%2)*.1;if(Math.abs(x)<.72&&r>0)continue;decoIn.put(x,[.86,.98,1.22,1.36,1.52][r]+Math.abs(Math.sin(x*1.1))*.28*(r/4),[-4.86,-5.06,-5.3,-5.46,-5.6][r],.12+(i%3)*.015,.8,FC[(i*2+r)%5])}
/* 화분대 */
for(const s of[-1,1])for(const [x,z] of[[4.5,-4.6],[5.7,-3.2]]){cyl(.24,.17,.9,lam('#fffaf0'),s*x,.45,z,W,24);mesh(new T.SphereGeometry(.42,18,12),lam('#7fa861'),s*x,1.15,z);for(let i=0;i<26;i++){const a=i*2.4,e=i/26*1.5;decoIn.put(s*x+Math.cos(a)*Math.cos(e)*.42,1.15+Math.sin(e)*.42,z+Math.sin(a)*Math.cos(e)*.42,.12,.5,FC[i%5])}}
/* 깔개와 긴 의자 */
{const c=box(2.6,.02,7.4,lam('#e8dcc4'),0,.012,2.1);c.castShadow=false;for(const x of[-1.22,1.22])box(.05,.022,7.4,lam('#d7b98d'),x,.014,2.1)}
for(const s of[-1,1])for(const z of[1.1,3.5]){box(.62,.08,1.9,lam('#a9805a'),s*5.95,.46,z);box(.56,.07,1.8,lam('#fbeede'),s*5.95,.53,z);for(const d of[-.8,.8])box(.5,.44,.08,lam('#8a6248'),s*5.95,.22,z+d)}
/* 천장 등 */
for(const x of[-3.3,3.3]){const l=cyl(.3,.3,.52,new T.MeshStandardMaterial({map:pawT,emissive:'#ffe3a8',emissiveMap:pawT,emissiveIntensity:.5}),x,3.7,-3.4,W,28);l.rotation.y=N/2;for(const y of[-.28,.28])cyl(.24,.27,.05,M.wood,0,y,0,l);cyl(.01,.01,1.2,M.wood,0,.9,0,l,6)}
const lamp=new T.SpotLight('#fff1d6',34,14,.65,.7);lamp.position.set(0,4.7,-.6);lamp.target.position.set(0,1.4,-4.8);IN.add(lamp,lamp.target);

/* ---------- 액자: 물결 테두리와 둥근 모서리 ---------- */
const rrect=(w,h,r)=>{const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(r-x,-y);s.lineTo(x-r,-y);s.absarc(x-r,r-y,r,-N/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,N/2);s.lineTo(r-x,y);s.absarc(r-x,y-r,r,N/2,N);s.lineTo(-x,r-y);s.absarc(r-x,r-y,r,N,N*1.5);return s};
const slab=(s,d)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:10}).translate(0,0,-d-.012);
/* 둘레를 따라 동글동글한 물결. 앞면이 z=0에 온다 */
function scallop(w,h,r,step,amp,d){const base=rrect(w,h,r).getSpacedPoints(260).slice(0,-1),n=base.length,k=Math.round(2*(w+h-4*r+N*r)/step);return slab(new T.Shape(base.map((p,i)=>{const a=base[(i+n-1)%n],b=base[(i+1)%n],tx=b.x-a.x,ty=b.y-a.y,l=Math.hypot(tx,ty)||1,o=amp*Math.abs(Math.sin(N*k*i/n));return new T.Vector2(p.x+ty/l*o,p.y-tx/l*o)})),d)}
/* 모서리가 둥근 사진 판 */
function card(w,h,r){const g=new T.ShapeGeometry(rrect(w,h,r),10),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g}
const FRC=['#f7b9a6','#f8d583','#b5d9a4','#a9d3e8','#d3bfe8','#f9bfcd','#f7c492','#a6dcd0'].map(c=>mat(c,{roughness:.6})),CREAM=mat('#fffaf0',{roughness:.7});
/* 액자 위에 붙는 발바닥 단추 */
const pawB=paint(128,128,g=>{g.fillStyle='#fffaf0';g.fillRect(0,0,128,128);g.fillStyle='#e27f62';g.beginPath();g.ellipse(64,80,25,20,0,0,7);g.fill();for(const [x,y,a] of[[-30,57,-.3],[-11,38,-.1],[11,38,.1],[30,57,.3]]){g.beginPath();g.ellipse(64+x,y,9,12,a,0,7);g.fill()}});
const pawM=new T.MeshStandardMaterial({map:pawB,roughness:.7});
function pawPin(r,x,y,z,p){const a=cyl(r*1.16,r*1.16,.05,FRC[0],x,y,z,p,28);a.rotation.x=N/2;return mesh(new T.CircleGeometry(r,28),pawM,x,y,z+.027,p,false)}
/* 문패와 정원에 거는 큰 액자. 사진과 이름을 함께 담는다 */
const G74=scallop(.74,1.06,.09,.105,.026,.045),G74b=card(.68,1,.06),G86=scallop(.86,1.24,.1,.12,.03,.05),G86b=card(.79,1.17,.07);

/* ---------- 영정, 이름표, 상: 실내외 공통 ---------- */
W=ROOM;
box(2.6,.7,.7,M.wood,0,.35,-4.45);box(2.76,.07,.84,lam('#fff8ec'),0,.72,-4.45);
const front=flowers(60);for(let r=0;r<3;r++)for(let i=0;i<15;i++){const x=(i-7)*.185+(r%2)*.09;if(Math.abs(x)<.74&&r<2)continue;front.put(x,.8+r*.07,-4.16-r*.13,.105,.7,FC[(i+r*2)%5])}
mesh(scallop(1.44,1.78,.2,.17,.05,.07),FRC[0],0,2.05,-4.455);mesh(slab(rrect(1.3,1.64,.15),.03),CREAM,0,2.05,-4.43);
const face=new T.MeshBasicMaterial({color:'#fff',toneMapped:false});mesh(card(1.2,1.54,.12),face,0,2.05,-4.425,W,false);
/* 액자 꾸밈: 위에는 발바닥 단추, 아래 두 모서리에는 작은 꽃 */
pawPin(.13,0,3,-4.42,W);
{const f=flowers(10);for(const s of[-1,1])[[.68,1.22,.12],[.52,1.15,.085],[.77,1.4,.085],[.6,1.36,.06],[.8,1.13,.07]].forEach(([x,y,r],i)=>f.put(s*x,y,-4.39+(i%2)*.02,r,1.3,FC[(i*2+(s>0?1:0))%5]))}
const signM=lam('#fff');box(1.42,.42,.07,M.wood,0,.97,-4.06);plane(1.34,.35,signM,0,.97,-4.02,0);
function plane(w,h,m,x,y,z,ry){const o=mesh(new T.PlaneGeometry(w,h),m,x,y,z,W,false);o.rotation.y=ry;return o}
box(4.5,.07,1,M.wood,0,.4,-3.2);box(4.4,.012,.92,lam('#fffaf0'),0,.442,-3.2);for(const x of[-2.1,2.1])for(const z of[-3.6,-2.8])box(.09,.38,.09,M.wood,x,.19,z);

/* ---------- 복도 ---------- */
W=HALL;
const PER=12,FLOORS=10,HL=-19.4,HSTART=6.6,HZ=i=>i===PER?4.6:1-Math.floor(i/2)*3.5,HS=i=>i%2?1:-1; /* 한 층에 문 12개, 왼쪽과 오른쪽 번갈아. 13번째는 1층 입구의 예시 빈소 */
const darkT=paint(512,1024,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=['#4b2f20','#432a1c','#513424','#472c1e'][i*3%4];g.fillRect(i*64,0,64,h);g.globalAlpha=.16;g.fillStyle='#1f120b';for(let k=0;k<11;k++)g.fillRect(i*64+4+((k*41+i*13)%56),(k*173+i*97)%h,1.5,90+(k*37)%150);g.globalAlpha=1;g.fillStyle='#26170e';g.fillRect(i*64,0,2,h);g.fillRect(i*64,(i*397)%h,64,2)}});
darkT.wrapS=darkT.wrapT=T.RepeatWrapping;darkT.repeat.set(2.4,5.5);
{const f=mesh(new T.PlaneGeometry(5.2,28.8),new T.MeshStandardMaterial({map:darkT,roughness:.42}),0,0,-5.2,W,false);f.rotation.x=-N/2;const c=mesh(new T.PlaneGeometry(5.2,28.8),lam('#fbf6ec'),0,3.4,-5.2,W,false);c.rotation.x=N/2}
const hw=lam('#efe8da');const hp=(w,h,m,x,y,z,ry)=>{const o=mesh(new T.PlaneGeometry(w,h),m,x,y,z,W,false);o.rotation.y=ry;return o};
hp(28.8,3.4,hw,-2.6,1.7,-5.2,N/2);hp(28.8,3.4,hw,2.6,1.7,-5.2,-N/2);hp(5.2,3.4,hw,0,1.7,HL,0);hp(5.2,3.4,hw,0,1.7,9.2,N);
for(const s of[-1,1]){const a=hp(28.8,.16,lam('#3b2519'),s*2.585,.08,-5.2,-s*N/2);hp(28.8,.05,lam('#d9ccb4'),s*2.588,2.72,-5.2,-s*N/2)}hp(5.2,.16,lam('#3b2519'),0,.08,HL+.01,0);
for(let i=0;i<8;i++){const l=mesh(new T.PlaneGeometry(1.5,.5),new T.MeshBasicMaterial({color:'#fff8e6',toneMapped:false}),0,3.385,6.2-i*3.5,W,false);l.rotation.x=N/2}
/* 복도 끝: 1층은 바깥으로 나가는 유리문, 위층은 창과 꽃병. 오른쪽은 모든 층에 엘리베이터 */
const UPPER=new T.Group(),EXIT=new T.Group(),LIFT=new T.Group();HALL.add(UPPER,EXIT,LIFT);
const wall=(w,h,m,x,y,z)=>mesh(new T.PlaneGeometry(w,h),m,x,y,z,W,false);
W=UPPER;wall(1.8,1.6,winM,-.95,1.95,HL+.02);box(1.6,.07,.42,M.wood,-.95,.8,HL+.3);for(const x of[-1.65,-.25])box(.07,.78,.36,M.wood,x,.39,HL+.3);cyl(.13,.09,.34,lam('#fffaf0'),-.95,1,HL+.3,W,20);
{const v=flowers(26);for(let i=0;i<26;i++){const a=i*2.4,e=i/26*1.5;v.put(-.95+Math.cos(a)*Math.cos(e)*.3,1.3+Math.sin(e)*.26,HL+.3+Math.sin(a)*Math.cos(e)*.24,.12,.6,FC[i%5])}}
W=EXIT;{const t=paint(512,600,(g,w,h)=>{const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#9fd0e2');b.addColorStop(.5,'#fbe7d0');b.addColorStop(.52,'#a9cc7f');b.addColorStop(1,'#8fbb63');g.fillStyle=b;g.fillRect(0,0,w,h);g.fillStyle='#d9d2c3';g.beginPath();g.moveTo(236,h*.52);g.lineTo(276,h*.52);g.lineTo(350,h);g.lineTo(162,h);g.fill();for(let i=0;i<16;i++){const q=i>>2,k=1+q*.7,x=256+(i%2?1:-1)*(46+(i%4>1?62:0))*k,y=h*(.56+q*.1);g.fillStyle='#fff6ec';g.beginPath();g.arc(x,y,9*k,Math.PI,0);g.lineTo(x+9*k,y+17*k);g.lineTo(x-9*k,y+17*k);g.fill();g.fillStyle='#b98658';g.fillRect(x-4*k,y-2*k,8*k,11*k)}g.fillStyle='#f7c3c5';for(const [x,y,q] of[[40,250,60],[478,240,66],[10,300,50]]){g.beginPath();g.arc(x,y,q,0,7);g.fill()}});
 exitM.map=t;wall(1.9,2.3,exitM,-.95,1.15,HL+.015);for(const x of[-1.96,-.95,.06])box(.09,2.4,.1,lam('#4a2f20'),x,1.2,HL+.05);box(2.1,.1,.1,lam('#4a2f20'),-.95,2.36,HL+.05);for(const x of[-1.08,-.82])cyl(.02,.02,.6,M.brass,x,1.1,HL+.13,W,8);
 const sg=paint(512,112,(g,w,h)=>{g.fillStyle='#4d7a4f';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 56px "Gowun Batang",serif';g.textAlign='center';g.textBaseline='middle';g.fillText('바깥 정원',w/2,h/2+2)});wall(1.2,.262,new T.MeshBasicMaterial({map:sg,toneMapped:false}),-.95,2.62,HL+.06)}
W=LIFT;const liftM=new T.MeshBasicMaterial({color:'#fff',toneMapped:false});{const st=lam('#b9bcbf',{metalness:.55,roughness:.38});box(1.44,2.36,.06,lam('#6f6a66'),1.45,1.18,HL+.02);for(const s of[-1,1])box(.6,2.16,.05,st,1.45+s*.305,1.1,HL+.07);wall(.62,.3,liftM,1.45,2.56,HL+.06);box(.13,.3,.03,st,2.33,1.2,HL+.03);for(const y of[1.12,1.26])cyl(.028,.028,.03,new T.MeshBasicMaterial({color:'#ffd98a'}),2.33,y,HL+.05).rotation.x=N/2}
W=HALL;
const hLamp=new T.PointLight('#ffe9c6',16,9);HALL.add(hLamp);
/* 문 하나: 문틀, 여닫이문 두 짝, 안쪽 불빛, 돌출 문패, 사진 받침대 */
const slots=Array.from({length:PER+1},(_,i)=>{const s=HS(i),g=new T.Group();g.position.set(s*2.6,0,HZ(i));g.rotation.y=-s*N/2;HALL.add(g);W=g;const fr=lam('#4a2f20');
 const glow=mesh(new T.PlaneGeometry(1.6,2.2),new T.MeshBasicMaterial({color:'#fff0d2',toneMapped:false}),0,1.1,.012,g,false);
 for(const x of[-.86,.86])box(.12,2.32,.14,fr,x,1.16,.05);box(1.84,.12,.14,fr,0,2.3,.05);
 const dm=lam('#8f6446'),leaf=[-1,1].map(k=>{const p=new T.Group();p.position.set(k*.8,0,.05);g.add(p);box(.79,2.2,.05,dm,-k*.4,1.1,0,p);const q=mesh(new T.PlaneGeometry(.46,1.35),lam('#f7efdc',{emissive:'#ffe9bd',emissiveIntensity:.3}),-k*.4,1.3,.028,p,false);box(.02,1.35,.012,dm,-k*.4,1.3,.03,p);for(const y of[.96,1.64])box(.46,.02,.012,dm,-k*.4,y,.03,p);cyl(.018,.018,.24,M.brass,-k*.72,1.05,.06,p,8);return p});
 const bm=new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),blade=new T.Group();blade.position.set(0,2.62,.46);g.add(blade);box(.05,.36,.86,fr,0,0,0,blade);for(const k of[-1,1]){const p=mesh(new T.PlaneGeometry(.8,.3),bm,k*.027,0,0,blade,false);p.rotation.y=k*N/2}
 /* 받침대는 문보다 안쪽에, 입구를 바라보게 */
 const ez=new T.Group();ez.position.set(s*-1.3,0,.42);ez.rotation.y=s*.7;g.add(ez);for(const x of[-.27,.27])box(.045,1.72,.045,fr,x,.86,-.05,ez);const back=box(.045,1.5,.045,fr,0,.72,-.3,ez);back.rotation.x=.24;const em=new T.MeshBasicMaterial({color:'#fff',toneMapped:false});mesh(G74,FRC[i%8],0,1.24,.02,ez);mesh(G74b,em,0,1.24,.026,ez,false);pawPin(.055,0,1.79,.02,ez);const wall4=new T.Group();g.add(wall4);
 const fl=flowers(9),fs=stems(9,fl);g.add(fl);for(let k=0;k<9;k++){const q=[ez.position.x+Math.cos(k*2.4)*.05*Math.sqrt(k)*2.2,.1+((k*7)%5)*.02,.72+Math.sin(k*2.4)*.05*Math.sqrt(k)*1.6];fs.put(q[0],q[1]-.012,q[2],.8,((k*5)%9-4)*.16)}for(let k=0;k<9;k++)fl.put(ez.position.x+Math.cos(k*2.4)*.05*Math.sqrt(k)*2.2,.1+((k*7)%5)*.02,.72+Math.sin(k*2.4)*.05*Math.sqrt(k)*1.6,.1,.4,FC[(k*2+i)%5]);
 return{g,s,wall4,z:HZ(i),leaf,glow,bm,em,ez,fl,open:0,want:0,pet:null,no:0}});
W=S;

/* ---------- 바깥 정원: 야외 빈소가 한 줄에 10곳씩 끝없이 이어진다 ---------- */
W=FIELD;
const FROW=10,FGAP=8,FBASE=50,FX=[-1.0,1.0,-2,2,-3,3,-4,4,-5,5].map(v=>v*3.3-Math.sign(v)*.5),SHOWN=8; /* 가운데 길 쪽부터 채운다. 화면에는 가까운 8줄만 만든다 */
const siteX=n=>FX[(n-1)%FROW],siteZ=n=>-3-Math.floor((n-1)/FROW)*FGAP-Math.abs(FX[(n-1)%FROW])*.045;
{/* 건물 앞면 */W=new T.Group();W.position.z=8;FIELD.add(W);const fr=lam('#4a2f20'),wl=lam('#efe6d4');box(26,6.4,.4,wl,0,3.2,9.4);box(26.6,.35,1,fr,0,6.5,9.2);box(26,.5,.46,lam('#c9bba2'),0,.25,9.36);
 for(const x of[-9.6,-6.4,-3.4,3.4,6.4,9.6])for(const y of[1.9,4.7]){box(1.7,1.7,.08,fr,x,y,9.18);const p=mesh(new T.PlaneGeometry(1.5,1.5),new T.MeshBasicMaterial({color:'#ffeccb'}),x,y,9.13,W,false);p.rotation.y=N}
 const dr=mesh(new T.PlaneGeometry(2.2,2.7),new T.MeshBasicMaterial({color:'#ffe9c2'}),0,1.35,9.17,W,false);dr.rotation.y=N;for(const x of[-1.15,0,1.15])box(.1,2.8,.12,fr,x,1.4,9.14);box(2.4,.12,.12,fr,0,2.8,9.14);box(3.6,.14,1.7,fr,0,3.15,8.5);
 const sg=paint(1024,170,(g,w,h)=>{g.fillStyle='#fffaf0';g.fillRect(0,0,w,h);g.fillStyle='#3b2519';g.font='700 104px "Gowun Batang",serif';g.textAlign='center';g.textBaseline='middle';g.fillText('흰나비 사진관',w/2,h/2+4)}),q=mesh(new T.PlaneGeometry(4.6,.76),new T.MeshBasicMaterial({map:sg,toneMapped:false}),0,3.75,9.12,W,false);q.rotation.y=N}
/* 풀, 들꽃, 길, 나무는 16m마다 같은 무늬라서 걸음에 맞춰 통째로 옮겨도 이어져 보인다 */
W=FIELD;const TILE=FGAP*2,TN=5,TURF=new T.Group();FIELD.add(TURF);
const many=(g,m,n,f)=>{const t=new T.InstancedMesh(g,m,n);t.frustumCulled=false;t.receiveShadow=true;for(let i=0;i<n;i++){f(D,i,t);D.updateMatrix();t.setMatrixAt(i,D.matrix)}TURF.add(t);return t};
{const cell=(n,w)=>Array.from({length:n},()=>[rnd(-w,w),rnd(-TILE/2,TILE/2),rnd(0,6),rnd(.6,1.4)]);
 const b=new T.ConeGeometry(.024,.25,3);b.translate(0,.12,0);const gr=cell(760,21).filter(c=>Math.abs(c[0])>1.1);many(b,lam('#79a850'),gr.length*TN,(o,i)=>{const c=gr[i%gr.length];o.position.set(c[0],0,c[1]+(Math.floor(i/gr.length)-3)*TILE);o.rotation.set(Math.sin(c[2])*.3,c[2],Math.cos(c[2]*2)*.3);o.scale.setScalar(c[3])});
 const fl=cell(40,20).filter(c=>Math.abs(c[0])>1.2);many(petal,petalM,fl.length*TN,(o,i,t)=>{const c=fl[i%fl.length];o.position.set(c[0],.13,c[1]+(Math.floor(i/fl.length)-3)*TILE);o.rotation.set(.2,c[2],0);o.scale.setScalar(.06*c[3]);t.setColorAt(i,FC[(i%fl.length)%5])});
 many(new T.CylinderGeometry(.5,.54,.05,9),lam('#d6cfbf'),TN*13,(o,i)=>{o.position.set(Math.sin(i%13*1.9)*.2,.02,((i%13)+.5)*TILE/13-TILE/2+(Math.floor(i/13)-3)*TILE);o.rotation.set(0,i%13,0);o.scale.set(1.3,1,.95)});
 const tr=[[-20.5,1,1.5],[21,-2.5,1.7],[-24,-5.5,1.9],[24.5,4.5,1.6],[-21.5,6.5,1.4],[20.5,-7,1.4]],pf=[[0,2.25,0,.95],[.65,1.9,.2,.65],[-.62,1.95,-.1,.7],[.1,1.85,.62,.6]];
 many(new T.CylinderGeometry(.12,.2,1.7,8),lam('#8a6248'),TN*6,(o,i)=>{const t=tr[i%6];o.position.set(t[0],.85*t[2],t[1]+(Math.floor(i/6)-3)*TILE);o.rotation.set(0,0,0);o.scale.setScalar(t[2])});
 many(new T.IcosahedronGeometry(1,2),lam('#fff'),TN*24,(o,i,t)=>{const a=tr[(i>>2)%6],q=pf[i%4];o.position.set(a[0]+q[0]*a[2],q[1]*a[2],a[1]+q[2]*a[2]+(Math.floor(i/24)-3)*TILE);o.rotation.set(0,0,0);o.scale.setScalar(q[3]*a[2]);t.setColorAt(i,C(['#f7c3c5','#a9cc7f','#f3b4bb','#f9d3cf','#f7c3c5','#a9cc7f'][(i>>2)%6]))})}
/* 빈소 자리: 받침돌과 번호는 모두, 꽃 아치와 사진은 주인이 있는 자리에만 */
const NS=SHOWN*FROW,AF=20,padI=new T.InstancedMesh(new T.CylinderGeometry(1.05,1.12,.07,28),lam('#e3dccd'),NS),archF=new T.InstancedMesh(petal,petalM,NS*(AF+5)),postI=new T.InstancedMesh(new T.BoxGeometry(.07,1.75,.07),M.wood,NS*2);
for(const t of[padI,archF,postI]){t.frustumCulled=false;t.receiveShadow=true;FIELD.add(t)}postI.castShadow=true;for(let i=0;i<archF.instanceMatrix.count;i++)archF.setColorAt(i,FC[(i*3)%5]);
const sites=Array.from({length:NS},(_,i)=>{const g=new T.Group();FIELD.add(g);W=g;const em=new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),nm=new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),pic=new T.Group(),tag=new T.Group();g.add(pic,tag);
 mesh(G86,FRC[i%8],0,1.12,.03,pic);mesh(G86b,em,0,1.12,.036,pic,false);const wall4=new T.Group();pic.add(wall4);box(.08,.6,.06,M.wood,0,.3,-.02,pic);
 box(.05,.42,.05,M.wood,0,.21,0,tag);box(.52,.28,.04,M.wood,0,.5,0,tag);mesh(new T.PlaneGeometry(.47,.235),nm,0,.5,.023,tag,false);
 return{g,em,nm,pic,tag,wall4,no:0,pet:null,key:''}});
W=S;

/* ---------- 게시판 ---------- */
const NC={cream:['#fff6d6','크림색'],pink:['#ffdcd3','분홍색'],sky:['#d8ecf5','하늘색'],green:['#dfeecf','연두색'],white:['#ffffff','흰색']};
const board=new T.Group();board.position.set(4.3,0,-1.1);board.rotation.y=-.7;ROOM.add(board);board.updateMatrixWorld();
W=board;
for(const x of[-1.38,1.38]){box(.11,2.45,.11,M.wood,x,1.22,-.04);cyl(.09,.12,.1,M.wood,x,2.48,-.04)}
box(2.86,1.72,.07,M.wood,0,1.5,-.04);const corkM=new T.MeshBasicMaterial({color:'#f6f0e6',toneMapped:false});{const c=mesh(new T.PlaneGeometry(2.68,1.54),corkM,0,1.5,.003,W,false);c.receiveShadow=false}
box(3.05,.09,.2,M.wood,0,2.4,-.02);
const garland=flowers(46);for(let i=0;i<46;i++){const x=(i/45-.5)*2.9,v=board.localToWorld(new T.Vector3(x,2.4+Math.sin(i*1.9)*.05,.09));garland.put(v.x,v.y,v.z,.095+(i%3)*.018,1.1,FC[(i*3)%5])}
W=ROOM;board.add(garland);garland.matrixAutoUpdate=false;garland.matrix.copy(board.matrixWorld).invert();
const bx=(x,z)=>{const v=board.localToWorld(new T.Vector3(x,0,z));return[v.x,v.z]};
function wrap(g,t,w,max){const out=[];for(const para of t.split('\n')){let l='';for(const wd of para.split(' ')){const n=l?l+' '+wd:wd;if(g.measureText(n).width<=w){l=n;continue}if(l)out.push(l);l='';for(const c of wd){if(g.measureText(l+c).width>w){out.push(l);l=c}else l+=c}}out.push(l)}if(out.length>max){out.length=max;out[max-1]=out[max-1].slice(0,-1)+'…'}return out}
/* 손글씨 글꼴은 쓰인 글자만큼 나눠 내려오므로, 쪽지에 있는 글자를 먼저 받고 다시 그린다 */
let boardN=0;const HAND='"Nanum Pen Script","Gowun Batang",cursive';
function drawBoard(ls,name){const n=++boardN;paintBoard(ls,name);const t=ls.slice(0,15).map(l=>`${l.text||''}${l.nick||'익명'}`).join('');if(t)document.fonts.load(`40px ${HAND}`,t+'…').then(()=>{if(n===boardN)paintBoard(ls,name)}).catch(()=>{})}
/* 최근 쪽지 15장을 판 위에 그린다 */
function paintBoard(ls,name){corkM.map?.dispose();corkM.map=paint(1608,924,(g,w,h)=>{g.fillStyle='#d9b283';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=i%2?'#c99f6d':'#e4c298';g.fillRect((i*733)%w,(i*397)%h,3,2)}
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#5b3c28';g.font='700 50px "Gowun Batang",serif';g.fillText(`${name}에게 전하는 말`,w/2,46,w-80);
 if(!ls.length){g.font='34px "Gowun Dodum",sans-serif';g.fillText('첫 쪽지를 붙여 주세요',w/2,h/2)}
 ls.slice(0,15).forEach((n,i)=>{const c=i%5,q=Math.floor(i/5),x=164+c*320,y=218+q*280;g.save();g.translate(x+((i*37)%17)-8,y+((i*53)%13)-6);g.rotate((((i*29)%13)-6)*.009);g.shadowColor='#0004';g.shadowBlur=12;g.shadowOffsetY=5;g.fillStyle=(NC[n.color]||NC.cream)[0];g.fillRect(-140,-124,280,248);g.shadowColor='transparent';
  g.fillStyle='#22363a';g.font=`41px ${HAND}`;const t=wrap(g,String(n.text||''),250,5),top=-(t.length-1)*18.5-6;t.forEach((l,k)=>g.fillText(l,0,top+k*37));g.font=`29px ${HAND}`;g.fillStyle='#5a6c6e';g.fillText(String(n.nick||'익명'),0,100,240);
  g.fillStyle=['#e0644a','#79b4dc','#f4cf5f','#7fb069'][i%4];g.beginPath();g.arc(0,-108,10,0,7);g.fill();g.restore()})});corkM.needsUpdate=true}
/* 흰 나비 */
const wingG=(()=>{const a=new T.Shape();a.moveTo(0,0);a.bezierCurveTo(.02,.09,.1,.17,.17,.15);a.bezierCurveTo(.21,.12,.17,.03,.1,.005);a.bezierCurveTo(.16,-.01,.16,-.1,.1,-.12);a.bezierCurveTo(.05,-.13,.01,-.06,0,0);const g=new T.ShapeGeometry(a,8);g.rotateX(-N/2);return g})();
const wingM=new T.MeshStandardMaterial({color:'#fff',emissive:'#fff',emissiveIntensity:.45,side:T.DoubleSide,roughness:.8});
const flies=Array.from({length:8},(_,i)=>{const g=new T.Group(),w=[1,-1].map(s=>{const p=new T.Group(),m=mesh(wingG,wingM,.008,0,0,p);m.receiveShadow=false;p.scale.x=s;g.add(p);return p});const b=mesh(new T.CapsuleGeometry(.009,.09,3,6),lam('#8b8177'),0,0,-.01,g);b.rotation.x=N/2;g.scale.setScalar(.62+(i%3)*.14);board.add(g);return{g,w,o:i*2.37,rest:i>5}});
const fp=(f,t,v)=>OUT.visible&&wx.rain>.35?v.set((f.o/2.37-3.5)*.36,2.5,.12):f.rest&&Math.sin(t*.23+f.o)>.1?v.set(f.o%2>1?-.95:.8,2.5,.1):v.set(Math.sin(t*.43+f.o*1.7)*1.45+Math.sin(t*1.1+f.o)*.22,1.62+Math.sin(t*.61+f.o*2.3)*.68+Math.sin(t*2.3+f.o)*.1,.62+Math.sin(t*.37+f.o)*.36);
const va=new T.Vector3(),vb=new T.Vector3();
function flutter(t,dt){for(const f of flies){fp(f,calm?f.o:t,va);if(!f.p)f.p=va.clone();f.p.lerp(va,Math.min(1,dt*2.2));vb.copy(f.p).sub(f.g.position);f.g.position.copy(f.p);const sp=Math.hypot(vb.x,vb.z);if(sp>.0015){let d=Math.atan2(vb.x,vb.z)+N-f.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));f.g.rotation.y+=d*Math.min(1,dt*4)}
 f.g.rotation.x=.35;const idle=sp<.0025,a=calm?.5:idle?.75+Math.sin(t*2+f.o)*.45:.25+Math.sin(t*17+f.o*3)*.95;f.w[0].rotation.z=a;f.w[1].rotation.z=-a}}

/* ---------- 상에 올리는 물건과 음식 ---------- */
const SH={bowl:'그릇에 담긴 사료',bone:'뼈다귀',sweet:'고구마',carrot:'당근',apple:'동그란 과일',fish:'생선',ball:'공',doll:'곰 인형',blanket:'담요',leash:'목줄',can:'통조림',stick:'막대 간식',cookie:'과자',cushion:'방석',box:'선물 상자',emoji:'이모지로 직접 정하기'};
const IC={red:['#e0644a','빨간색'],orange:['#f2994a','주황색'],yellow:['#f4cf5f','노란색'],green:['#7fb069','초록색'],blue:['#79b4dc','파란색'],purple:['#9a6fa8','보라색'],brown:['#9b633d','갈색'],white:['#fff6e6','흰색']};
/* 기본으로 제공하는 10가지 예시 */
const BASE=[['bowl','사료','food','blue'],['bone','뼈다귀 간식','food','white'],['sweet','고구마','food','purple'],['carrot','당근','food','orange'],['apple','사과','food','red'],['fish','생선','food','blue'],['ball','공','thing','red'],['doll','곰 인형','thing','brown'],['blanket','담요','thing','yellow'],['leash','산책 목줄','thing','green']].map(([id,name,cat,color])=>({id,name,cat,color,shape:id}));
const hue=c=>IC[c]?.[0]||(/^#[0-9a-f]{6}$/i.test(c||'')?c:IC.brown[0]),emo=new Map();
/* 이모지를 오려 세운 팻말 */
function emojiTex(e){if(!emo.has(e))emo.set(e,paint(256,256,g=>{g.font='190px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#22363a';g.fillText(e,128,140,250)}));return emo.get(e)}
const imgs=new Map();
function itemModel(it){const g=new T.Group(),c=hue(it.color),A=lam(c),L=lam(C(c).lerp(C('#fffaf0'),.55)),K=lam(C(c).lerp(C('#3a2a20'),.35)),W0=lam('#fffaf0');
 const sp=(r,m,x,y,z,a=1,b=1,d=1)=>{const o=mesh(new T.SphereGeometry(r,20,14),m,x,y,z,g);o.scale.set(a,b,d);return o};
 if(it.photo||it.data){const m=new T.MeshBasicMaterial({color:'#fff',toneMapped:false});box(.42,.42,.03,M.wood,0,.22,0,g).rotation.x=-.15;const p=mesh(new T.PlaneGeometry(.36,.36),m,0,.223,.018,g,false);p.rotation.x=-.15;const u=photoUrl(it);if(imgs.has(u))m.map=imgs.get(u);else if(u){const i=new Image();if(!u.startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>{const t=paint(256,256,(q,w,h)=>{const s=Math.max(w/i.width,h/i.height);q.drawImage(i,(w-i.width*s)/2,(h-i.height*s)/2,i.width*s,i.height*s)});imgs.set(u,t);m.map=t;m.needsUpdate=true};i.src=u}return g}
 const dish=()=>cyl(.2,.13,.035,W0,0,.018,0,g,28);
 switch(it.shape){
 case'emoji':{cyl(.17,.19,.035,A,0,.018,0,g,28);const p=mesh(new T.PlaneGeometry(.36,.36),new T.MeshBasicMaterial({map:emojiTex(String(it.emoji||'🎁').slice(0,16)),transparent:true,alphaTest:.1,side:T.DoubleSide,toneMapped:false}),0,.22,0,g);p.receiveShadow=false;break}
 case'bone':for(const s of[-1,1])for(const z of[-1,1])sp(.055,A,s*.14,.055,z*.04);cyl(.035,.035,.27,A,0,.055,0,g).rotation.z=N/2;g.rotation.y=.4;break;
 case'sweet':dish();sp(.075,A,-.03,.09,-.03,1.9,.9,.9);sp(.07,A,.04,.09,.08,1.7,.9,.9).rotation.y=.3;sp(.05,lam('#f6cf72'),.145,.095,.05,.5,.95,1);break;
 case'carrot':for(const [x,z,q] of[[-.03,-.05,.25],[.02,.07,-.1]]){const h=new T.Group();h.position.set(x,.06,z);h.rotation.y=q;g.add(h);mesh(new T.ConeGeometry(.06,.32,14),A,0,0,0,h).rotation.z=N/2;for(const a of[-.4,0,.4]){const l=mesh(new T.ConeGeometry(.02,.13,6),lam('#6fa04f'),.21,.02,a*.06,h);l.rotation.set(a,0,-N/2)}}break;
 case'apple':dish();for(const [x,y,z] of[[-.08,.11,.02],[.08,.11,.03],[0,.11,-.09],[0,.22,-.01]]){sp(.085,A,x,y,z,1,.92,1);cyl(.006,.006,.05,M.wood,x,y+.09,z,g,6)}break;
 case'fish':{dish();sp(.09,A,-.01,.075,0,1.75,.55,.75);sp(.06,L,-.01,.06,.02,2,.5,.8);const t=mesh(new T.ConeGeometry(.075,.11,4),K,.19,.075,0,g);t.rotation.z=N/2;t.scale.z=.35;sp(.012,M.black,-.115,.1,.045);break}
 case'ball':{sp(.13,A,0,.13,0);const q=mesh(new T.TorusGeometry(.127,.014,8,32),W0,0,.13,0,g);q.rotation.x=.7;break}
 case'doll':sp(.11,A,0,.11,0,1,1.05,.9);sp(.07,L,0,.11,.05,1,1,.8);sp(.095,A,0,.275,.01);sp(.045,L,0,.255,.08);sp(.014,M.black,0,.27,.12);for(const s of[-1,1]){sp(.035,A,s*.07,.355,0);sp(.011,M.black,s*.035,.3,.095);sp(.045,A,s*.115,.15,.03);sp(.05,A,s*.075,.045,.09)}break;
 case'blanket':for(let i=0;i<3;i++)box(.4-i*.015,.05,.3-i*.01,i%2?L:A,0,.027+i*.052,0,g);for(const x of[-.1,0,.1])box(.025,.004,.28,W0,x,.158,0,g);break;
 case'leash':{for(let i=0;i<3;i++){const q=mesh(new T.TorusGeometry(.12-i*.012,.014,8,36),A,0,.02+i*.024,0,g);q.rotation.x=N/2}const q=mesh(new T.TorusGeometry(.075,.018,8,28),K,.12,.09,.05,g);q.rotation.y=.5;sp(.025,M.brass,.15,.02,.1);break}
 case'can':cyl(.12,.12,.13,A,0,.07,0,g,28);cyl(.121,.121,.05,W0,0,.07,0,g,28);cyl(.105,.105,.01,M.brass,0,.137,0,g,28);break;
 case'stick':for(let i=0;i<4;i++){const q=mesh(new T.CapsuleGeometry(.024,.24,4,10),i%2?A:K,(i-1.5)*.06,.04+(i%2)*.03,0,g);q.rotation.set(N/2,0,(i-1.5)*.12)}break;
 case'cookie':dish();for(const [x,y,z] of[[-.07,.05,.03],[.07,.05,.04],[0,.05,-.08],[0,.085,.01]]){cyl(.068,.068,.03,A,x,y,z,g,18);for(let k=0;k<3;k++)sp(.01,K,x+Math.cos(k*2.1)*.035,y+.016,z+Math.sin(k*2.1)*.035)}break;
 case'cushion':sp(.23,A,0,.07,0,1,.32,.85);sp(.025,L,0,.14,0,1,.5,1);break;
 case'box':box(.26,.18,.22,A,0,.09,0,g);box(.28,.04,.24,L,0,.195,0,g);box(.04,.225,.245,W0,0,.11,0,g);sp(.04,W0,-.04,.235,0,1.3,.7,.8);sp(.04,W0,.04,.235,0,1.3,.7,.8);break;
 default:cyl(.19,.14,.11,A,0,.055,0,g,28);cyl(.165,.165,.01,K,0,.106,0,g,28);for(let k=0;k<13;k++){const a=k*2.4,q=Math.sqrt(k)*.038;sp(.03,lam(k%3?'#a5673a':'#bd7d48'),Math.cos(a)*q,.13-q*.12,Math.sin(a)*q)}
 }return g}
/* 렌더 결과(선형 색)를 일반 캔버스로 */
function rgba(b,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),d=g.createImageData(w,h),lut=Uint8Array.from({length:256},(_,v)=>{v/=255;return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)});for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((h-1-y)*w+x)*4,j=(y*w+x)*4;for(let k=0;k<3;k++)d.data[j+k]=lut[b[i+k]];d.data[j+3]=b[i+3]}g.putImageData(d,0,0);return c}
/* 물품 그림: 같은 3D 모형을 작은 그림으로 찍는다 */
const icS=new T.Scene();icS.add(new T.HemisphereLight('#fff','#e8d5bd',2.6));{const l=new T.DirectionalLight('#fff1dc',2.4);l.position.set(-1,2,1.5);icS.add(l)}
const icC=new T.PerspectiveCamera(26,1,.1,5);icC.position.set(.25,.75,1.05);icC.lookAt(0,.12,0);const icR=new T.WebGLRenderTarget(144,144,{samples:4}),icons=new Map();
function icon(it){const u=photoUrl(it);if(u)return u;const key=it.shape+it.color+(it.emoji||'');if(icons.has(key))return icons.get(key);const m=itemModel(it);icS.add(m);const tm=R.toneMapping,b=new Uint8Array(144*144*4);R.toneMapping=T.NoToneMapping;R.setRenderTarget(icR);R.setClearColor(0,0);R.clear();R.render(icS,icC);R.readRenderTargetPixels(icR,0,0,144,144,b);R.setRenderTarget(null);R.toneMapping=tm;icS.remove(m);
 const c=rgba(b,144,144);const url=c.toDataURL();icons.set(key,url);return url}

/* ---------- 놓인 꽃, 촛불, 물품 ---------- */
const giftF=flowers(60),giftS=stems(60,ROOM),candles=[],shelf=new T.Group();ROOM.add(shelf);
const candleModel=i=>{const k=i%3,g=new T.Group();ROOM.add(g);cyl(.055,.06,.16+k*.05,lam('#fffaf0'),0,.1,0,g,12);const f=mesh(new T.SphereGeometry(.03,8,8),new T.MeshBasicMaterial({color:'#ffb347',toneMapped:false}),0,.25+k*.025,0,g,false);f.scale.y=1.9;g.f=f;return g};
for(let i=0;i<30;i++){const s=i%2?1:-1,k=i>>1,g=candleModel(k);g.position.set(s*(2.55+(k%5)*.25),0,-3.5+Math.floor(k/5)*.34);candles.push(g)}
/* 방문자가 놓은 자리에 서는 촛불. 최근 60개까지 */
const spotC=[];
const okSpot=v=>Array.isArray(v)&&Number.isFinite(v[0])&&Number.isFinite(v[1])&&Math.abs(v[0])<=5.6&&v[1]>=-2.75&&v[1]<=6.6;
function drawSpots(l){l=[...l].sort((a,b)=>(a[2]||0)-(b[2]||0)).slice(-60);while(spotC.length<l.length)spotC.push(candleModel(spotC.length));spotC.forEach((g,i)=>{g.visible=i<l.length;if(g.visible)g.position.set(l[i][0],0,l[i][1])})}
/* 서 있는 사람 바로 앞. 이미 촛불이 있으면 살짝 비켜 놓는다 */
function candleAt(a){const P=a.g.position,f=a.g.rotation.y,x0=clamp(P.x+Math.sin(f)*.5,-5.5,5.5),z0=clamp(P.z+Math.cos(f)*.5,-2.65,6.5),on=[...candles,...spotC].filter(g=>g.visible);for(let i=0;i<40;i++){const q=.075*Math.sqrt(i),w=i*2.4,x=clamp(x0+Math.cos(w)*q,-5.5,5.5),z=clamp(z0+Math.sin(w)*q,-2.65,6.5);if(on.every(g=>Math.hypot(g.position.x-x,g.position.z-z)>.15))return[+x.toFixed(2),+z.toFixed(2)]}return[+x0.toFixed(2),+z0.toFixed(2)]}
const LIMIT=8,SLOTS=[...[3,4,2,5,1,6,0,7].map(i=>[(i-3.5)*.54,i%2?-3.36:-3]),...[-1.9,-1.1,-.3,.5,1.3,2].map(x=>[x,-3.55])];
let counts={flower:0,candle:0,items:{},first:{},guard:{}},shelfKey='';
/* 관리자가 고친 기본 물품은 같은 id로 저장된 것이 대신하고, off면 내린 것이다 */
const isBase=id=>BASE.some(b=>b.id===id),allItems=()=>[...BASE.map(b=>given.find(g=>g.id===b.id)||b),...given.filter(g=>!isBase(g.id))].filter(i=>!i.off);
/* things: 이 빈소에 직접 입력한 것 */
let things=[];const sampleT=[],TCAT='직접 입력';
const catalog=()=>[...allItems().filter(i=>!i.pet||i.pet===cur?.id),...things.filter(i=>i.pet===cur?.id)];
const onTable=()=>catalog().filter(i=>counts.items[i.id]>0).sort((a,b)=>counts.first[a.id]-counts.first[b.id]);
function drawGifts(c){counts=c;giftF.count=giftS.count=0;{const g0=OUT.visible?.13:.065;for(let i=0;i<Math.min(60,c.flower);i++){const x=((i*.618+.5)%1-.5)*4.3,y=g0+(i%3)*.022,z=-2.52+((i*.37)%1)*.24;giftF.put(x,y+.012,z,.125,.12,FC[(i*2)%5]);giftS.put(x,y,z,1,((i*7)%11-5)*.075)}}
 {const sp=c.spots||[];drawSpots(sp);candles.forEach((g,i)=>g.visible=i<c.candle-sp.length)}
 const on=onTable(),key=JSON.stringify(on.slice(0,14).map(i=>i.id));
 if(key!==shelfKey){shelfKey=key;shelf.clear();on.slice(0,14).forEach((it,n)=>{const m=itemModel(it);m.position.set(SLOTS[n][0],.45,SLOTS[n][1]);m.scale.setScalar(1.15);m.userData.item=it;shelf.add(m)})}
 for(const k of['flower','candle'])document.querySelector(`[data-act=${k}] b`).textContent=c[k]||'';document.querySelector('#openItems b').textContent=on.length?`${on.length}/${LIMIT}`:'';drawItems()}

/* ---------- 반짝임 ---------- */
W=S;
const puffT=paint(64,64,g=>{const a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'rgba(255,255,255,.5)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,64,64)});

const motes=Array.from({length:22},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puffT,color:'#fff3b8',transparent:true,depthWrite:false}));s.userData={x:rnd(-6,6),z:rnd(-6,4),o:rnd(0,9)};s.scale.setScalar(rnd(.06,.13));OUT.add(s);return s});

/* ---------- 동작 실행기: 사람과 반려동물이 함께 쓴다 ---------- */
class Mover{
 constructor(x,z){this.g=new T.Group();this.g.position.set(x,0,z);S.add(this.g);this.q=[];this.pose={k:0,p:0,a:0};this.from=null;this.w=0;this.vel=0;this.sp=2.3}
 go(l,sit){this.stop();this.keepSit=!!sit;this.q=l}
 stop(){if(this.me)this.sp=pace;this.q=[];this.from=null;this.reset=true;this.keepSit=false;this.item?.clear()}
 turn(a,dt){let d=a-this.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));this.g.rotation.y+=d*Math.min(1,dt*10);return Math.abs(d)<.06}
 move(dx,dz,dt){const P=this.g.position;P.x+=dx*this.sp*dt;P.z+=dz*this.sp*dt;keepIn(P);this.turn(Math.atan2(dx,dz),dt);this.vel=1}
 run(dt){this.vel=0;const o=this.pose,j=this.q[0];
  if(this.reset){let m=0;for(const k in o){if(k==='s'&&this.keepSit)continue;o[k]-=o[k]*Math.min(1,dt*9);m=Math.max(m,Math.abs(o[k]))}if(m<.04){for(const k in o)if(k!=='s'||!this.keepSit)o[k]=0;this.reset=false}return}
  if(!j)return;let done=false;
  if(j.to){const P=this.g.position,t=typeof j.to==='function'?j.to():j.to,dx=t[0]-P.x,dz=t[1]-P.z,l=Math.hypot(dx,dz);j.time=(j.time||0)+dt;if(l<(j.near||.07)||j.time>9)done=true;else this.move(dx/l,dz/l,Math.min(dt,l/this.sp))}
  else if('face'in j)done=this.turn(typeof j.face==='function'?j.face():j.face,dt);
  else if(j.run){j.run(this);done=true}
  else if(j.until){j.time=(j.time||0)+dt;done=j.until(this)||j.time>j.max}
  else{if(!this.from){this.from={...o};this.time=0}this.time+=dt;const u=clamp(this.time/j.t,0,1),e=u*u*(3-2*u);for(const k in o)if(k in j)o[k]=this.from[k]+(j[k]-this.from[k])*e;if(u>=1){done=true;this.from=null}}
  if(done)this.q.shift()}
}
function keepIn(P){if(zone==='hall'){P.x=clamp(P.x,-1.45,1.45);P.z=clamp(P.z,HL+1.1,7.2);return}if(zone==='field'){P.x=clamp(P.x,-18.6,18.6);P.z=clamp(P.z,siteZ(fieldCap())-14,14);return}P.x=clamp(P.x,-5.6,5.6);P.z=clamp(P.z,-1.95,6.2);const v=board.worldToLocal(kv.set(P.x,0,P.z));if(Math.abs(v.x)<1.6&&Math.abs(v.z)<.42){v.z=v.z<-.1?-.42:.42;board.localToWorld(v);P.x=v.x;P.z=v.z}}
const kv=new T.Vector3();

/* ---------- 사람 ---------- */
const G={body:new T.CapsuleGeometry(.21,.24,6,16),head:new T.SphereGeometry(.27,24,18),arm:new T.CapsuleGeometry(.06,.24,4,10),leg:new T.CapsuleGeometry(.075,.24,4,10),hand:new T.SphereGeometry(.068,10,8),eye:new T.SphereGeometry(.026,8,8)};
/* 꾸미기: 머리 모양과 색, 옷 색. 다른 방문자에게서 온 값은 looks()로 걸러서 쓴다 */
const HAIR={short:'짧은 머리',buzz:'스포츠머리',bob:'단발',long:'긴 머리',bun:'올림머리',pony:'묶은 머리',twin:'양갈래',curly:'곱슬머리'};
const HAIRC=[['#2b211d','검은색'],['#4b3527','짙은 갈색'],['#8a5a36','갈색'],['#d0a05c','금색'],['#a5482f','붉은색'],['#8b8580','회색'],['#efe9de','흰색'],['#6c6fa8','보라색']];
const COATC=[['#39424a','먹색'],['#4a6572','청회색'],['#3f4b6b','남색'],['#5d7360','풀색'],['#7a5c74','자주색'],['#8a5a4a','벽돌색'],['#d9a441','겨자색'],['#e6b3a6','분홍색'],['#a9c8dc','하늘색'],['#f1eadc','흰색']];
const HEX=/^#[0-9a-f]{6}$/i,looks=(v,seed)=>{const h=hash(seed),k=Object.keys(HAIR);return{h:Object.hasOwn(HAIR,v?.h)?v.h:k[(h>>>6)%k.length],hc:HEX.test(v?.hc)?v.hc:HAIRC[(h>>>3)%6][0],c:HEX.test(v?.c)?v.c:COATC[1+h%5][0]}};
function hairModel(k,m){const g=new T.Group(),sp=(r,x,y,z,a=1,b=1,c=1)=>{const o=mesh(new T.SphereGeometry(r,18,14),m,x,y,z,g);o.scale.set(a,b,c);return o},cap=(r=.29)=>{const o=mesh(new T.SphereGeometry(r,24,14,0,6.283,0,1.5),m,0,.02,-.03,g);o.rotation.x=-.42},tie=lam('#e0644a');
 const side=()=>mesh(new T.SphereGeometry(.303,26,16,N/2+.78,N*2-1.56,0,2.12),m,0,.005,-.012,g).material.side=T.DoubleSide;
 if(k==='curly'){for(let i=0;i<46;i++){const y=1-i/45*1.45,q=Math.sqrt(Math.max(0,1-y*y)),a=i*2.4,x=Math.cos(a)*q,z=Math.sin(a)*q;if(z>.42&&y<.62)continue;sp(.085+(i%3)*.012,x*.265,.02+y*.265,z*.265-.02)}return g}
 cap(k==='buzz'?.284:.29);
 if(k==='bob'||k==='long')side();
 if(k==='long'){sp(.24,0,-.26,-.17,1.02,1.25,.5);for(const s of[-1,1])sp(.08,s*.235,-.22,.02,.75,2,.9)}
 if(k==='bun'){sp(.12,0,.3,-.13);const t=mesh(new T.TorusGeometry(.075,.018,8,20),tie,0,.225,-.1,g);t.rotation.x=N/2-.4}
 if(k==='pony'){mesh(new T.TorusGeometry(.05,.02,8,18),tie,0,.1,-.31,g);const t=mesh(new T.CapsuleGeometry(.068,.26,6,12),m,0,-.09,-.4,g);t.rotation.x=.28}
 if(k==='twin')for(const s of[-1,1]){const t=mesh(new T.TorusGeometry(.042,.018,8,18),tie,s*.27,-.04,-.05,g);t.rotation.set(N/2,0,0);for(let i=0;i<4;i++)sp(.066-i*.007,s*(.285+i*.008),-.1-i*.08,-.05)}
 return g}

const hash=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const QT=new T.Quaternion(),QO=new T.Quaternion(),RV=new T.Vector3(),RQ=new T.Quaternion(),DOWN=new T.Vector3(0,-1,0);
const PRAY=[1,-1].map(s=>new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3(s*.18,.035,.274).normalize()));
class Person extends Mover{
 constructor(name,x,z,me,seed){super(x,z);this.me=me;this.g.rotation.y=N;Object.assign(this.pose,{s:0,v:0,r:0,y:0});this.age=0;const h0=hash(seed),coat=this.coat=mat('#fff'),pants=mat('#39424a');this.seed=seed;
  this.hip=new T.Group();this.g.add(this.hip);
  this.legs=[-1,1].map(s=>{const p=new T.Group();p.position.x=s*.1;this.hip.add(p);mesh(G.leg,pants,0,-.2,0,p);return p});
  this.tor=new T.Group();this.hip.add(this.tor);mesh(G.body,coat,0,.24,0,this.tor);
  const h=this.head=new T.Group();h.position.y=.72;this.tor.add(h);mesh(G.head,M.skin,0,0,0,h);
  this.hairM=mat('#fff');this.dress(null);
  for(const s of[-1,1]){mesh(G.eye,M.black,s*.095,-.02,.25,h,false);mesh(G.eye,mat('#eba68b'),s*.16,-.085,.205,h,false)}
  this.reach=[];this.arms=[-1,1].map(s=>{const p=new T.Group();p.position.set(s*.23,.4,0);this.tor.add(p);p.sleeve=mesh(G.arm,coat,0,-.15,0,p);p.hand=mesh(G.hand,M.skin,0,-.33,0,p);return p});
  const um=this.um=new T.Group();um.position.set(-.3,.38,.12);um.visible=false;this.tor.add(um);cyl(.012,.012,1.05,lam('#6b5140'),0,.36,0,um,8);const uc=['#f2b8a6','#f6d98a','#a9cfe2','#bcd8a8','#cdbbe0'][(h0>>>9)%5],ct=mesh(new T.SphereGeometry(.68,16,6,0,6.283,0,1.12),lam(uc,{side:T.DoubleSide,flatShading:true}),.22,.45,-.08,um);ct.scale.y=.75;
  this.item=new T.Group();this.item.position.set(0,-.4,.08);this.arms[1].add(this.item);this.label(name)}
 /* 꾸민 모습 입히기. 바뀐 것이 있을 때만 다시 만든다 */
 dress(v){const l=looks(v,this.seed),key=l.h+l.hc+l.c;if(key===this.lookKey)return;this.lookKey=key;this.look=l;this.coat.color.set(l.c);this.hairM.color.set(l.hc);if(this.hair){this.head.remove(this.hair);this.hair.traverse(o=>o.geometry?.dispose())}this.hair=hairModel(l.h,this.hairM);this.head.add(this.hair)}
 label(name){if(this.name===name)return;this.name=name;if(this.tag)this.g.remove(this.tag);const me=this.me;
  const t=paint(512,96,(g,w)=>{g.font='500 46px "Gowun Dodum",sans-serif';g.textAlign='center';g.textBaseline='middle';const tw=Math.min(500,g.measureText(name).width+44);g.fillStyle=me?'#ffbd8f':'rgba(34,54,58,.8)';g.beginPath();g.roundRect(w/2-tw/2,10,tw,76,38);g.fill();g.fillStyle=me?'#22363a':'#fff';g.fillText(name,w/2,50,470)});
  this.tag=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true,fog:false}));this.tag.scale.set(1.5,.28,1);this.tag.renderOrder=5;this.tag.visible=!me;this.g.add(this.tag)}
 hold(k){this.item.clear();if(k==='flower'){const f=mesh(petal,petalM,0,.03,.3,this.item);f.scale.setScalar(.125);f.rotation.x=1.2;const s=mesh(stemG,stemM,0,.03,.3,this.item);s.rotation.y=N}
  if(k==='note'){const p=box(.2,.18,.006,lam('#fff6d6'),0,.02,.1,this.item);p.rotation.x=1.2}
  if(k==='candle')cyl(.05,.05,.18,lam('#fffaf0'),0,.05,.08,this.item);if(k?.id){const m=itemModel(k);m.position.set(-.18,0,.12);this.item.add(m)}}
 step(dt){this.run(dt);this.draw(dt)}
 draw(dt){const o=this.pose;this.um.visible=outdoors()&&wx.rain>.3;this.w+=dt*11*this.vel;const sw=this.vel?Math.sin(this.w)*.65:0,b=this.vel?Math.abs(Math.sin(this.w))*.03:0;
  this.age+=dt;const t=this.age;this.hip.position.y=.42-Math.max(o.k*.31,o.s*.315)+b;this.legs[0].rotation.x=sw+o.k*1.5-o.s*1.5;this.legs[1].rotation.x=-sw+o.k*1.5-o.s*1.5;this.legs[0].rotation.y=-o.s*.28;this.legs[1].rotation.y=o.s*.28;this.tor.rotation.x=o.p;this.head.rotation.x=o.p*.12;this.head.rotation.z=Math.sin(t*4.5)*.1*o.v;
  this.arms[0].rotation.y=this.arms[1].rotation.y=0;const lap=o.s*.62*(1-o.a*.6);this.arms[0].rotation.x=-sw*.7-o.a-lap;this.arms[1].rotation.x=sw*.7-o.a-lap*(1-o.v)-o.v*.25;this.arms[0].rotation.z=-.12+lap*.35;this.arms[1].rotation.z=.12-o.a*.12-lap*.35*(1-o.v)+o.v*(2.45+Math.sin(t*9.5)*.34);this.tag.position.y=1.72-Math.max(o.k,o.s)*.34;this.stretch(o.r);if(o.y>.001){const u=smooth(o.y);this.arms.forEach((p,i)=>p.quaternion.slerp(PRAY[i],u))}}
 /* reach[i]에 정한 곳에 손이 놓이도록 팔을 돌리고, 모자라면 조금 늘린다. w는 0~1 */
  /* reach[i]가 {h}면 안는 팔. 팔의 모양과 길이는 그대로 두고 어깨만 돌린다. 옆으로 벌렸다가 오므려서 몸을 지나지 않는다 */
 wrap(p,i,g,w){this.tor.updateWorldMatrix(true,false);const d=this.tor.worldToLocal(RV.copy(g.h)).sub(p.position).normalize();QT.setFromUnitVectors(DOWN,d);QO.setFromUnitVectors(DOWN,d.set(i?.9:-.9,-.12,.42).normalize());const u=smooth(clamp(w*2,0,1)),v=smooth(clamp(w*2-1,0,1));p.quaternion.slerp(QO,u).slerp(QT,v)}
 stretch(w){this.arms.forEach((p,i)=>{let q=1;const g=w>.001&&this.reach[i],v=g?.h?this.wrap(p,i,g,w):typeof g==='function'?g():g;if(v){this.tor.updateWorldMatrix(true,false);const l=this.tor.worldToLocal(RV.copy(v)).sub(p.position),d=l.length()||1;RQ.setFromUnitVectors(DOWN,l.multiplyScalar(1/d));p.quaternion.slerp(RQ,w);q=1+(clamp(d/.33,.6,1.75)-1)*w}p.sleeve.scale.y=q;p.sleeve.position.y=-.15*q;p.hand.position.y=-.33*q})}
}

/* ---------- 액자 속 반려동물 초상 (사진이 없을 때만 쓴다) ---------- */
const COL={white:'#fbf6ec',cream:'#eccb98',brown:'#a06a42',gray:'#9ba0a3',black:'#3a3536',gold:'#f2bf4a',green:'#86b56a',red:'#dd6a52',blue:'#6cb2dc'};
const KN={dog:'강아지',cat:'고양이',monkey:'원숭이',hamster:'햄스터',rabbit:'토끼',guinea:'기니피그',lizard:'도마뱀',snake:'뱀',turtle:'거북이',parrot:'앵무새',bird:'새',duck:'오리',fish:'물고기',spider:'거미',star:'소중한 친구'};
/* zoo: 관리자가 추가한 동물 {id,name,base,size,emoji} */
const CNAME={white:'흰색',cream:'크림색',brown:'갈색',gray:'회색',black:'검은색',gold:'노란색',green:'초록색',red:'붉은색',blue:'파란색'};
let zoo=[];const isKind=k=>Object.hasOwn(KN,k),kindOf=k=>{if(isKind(k))return{base:k,size:1};const z=zoo.find(a=>a.id===k);return z?{base:z.base==='emoji'||isKind(z.base)?z.base:'star',size:clamp(Number(z.size)||1,.4,2),emoji:String(z.emoji||'')}:{base:'star',size:1}},kindName=k=>isKind(k)?KN[k]:zoo.find(a=>a.id===k)?.name||KN.star;
function petModel(kind,color,emoji){
 const c=COL[color]||COL.cream,A=lam(c),L=lam(C(c).lerp(C('#fffaf0'),.6)),K=lam(C(c).lerp(C('#4a2f22'),.28)),dk=lam('#2b2422'),pk=lam('#ef9f93');
 const g=new T.Group(),b=new T.Group(),h=new T.Group(),t=new T.Group(),legs=[],m={};g.add(b);b.add(h,t);
 const sph=(r,m,x,y,z,p=b,sx=1,sy=1,sz=1)=>{const o=mesh(new T.SphereGeometry(r,22,16),m,x,y,z,p);o.scale.set(sx,sy,sz);return o};
 const eyes=(x,y,z,r=.024)=>{for(const s of[-1,1]){sph(r,dk,s*x,y,z,h).castShadow=false;sph(r*.35,M.white,s*x+r*.3,y+r*.4,z+r*.8,h).castShadow=false}};
 const leg=(x,z,l,r,m=A)=>{const p=new T.Group();p.position.set(x,l,z);b.add(p);mesh(new T.CapsuleGeometry(r,l-r,4,10),m,0,-l/2+r*.4,0,p);legs.push(p)};
 if(kind==='dog'||kind==='cat'){const D0=kind==='dog',r=D0?.17:.145;const bd=mesh(new T.CapsuleGeometry(r,.26,8,18),A,0,.36,0,b);bd.rotation.x=N/2;sph(r*.85,L,0,.33,.13,b,.9,.95,.9);
  for(const z of[.15,-.16])for(const s of[-1,1])leg(s*.09,z,.26,D0?.05:.04);
  h.position.set(0,.6,.27);sph(.185,A,0,0,0,h,1.04,.96,.95);sph(D0?.095:.075,L,0,-.055,.14,h,1.15,.8,1);sph(D0?.032:.02,D0?dk:pk,0,-.02,D0?.235:.21,h,1.2,.85,.8);eyes(.075,.03,.158);
  if(D0){for(const s of[-1,1]){const e=sph(.1,K,s*.175,.0,-.01,h,.42,1.25,.8);e.rotation.z=s*.22}sph(.03,pk,0,-.12,.185,h,1,.5,1);t.position.set(0,.45,-.28);const q=mesh(new T.CapsuleGeometry(.038,.17,4,10),A,0,.1,-.03,t);q.rotation.x=-.4}
  else{for(const s of[-1,1]){const e=mesh(new T.ConeGeometry(.075,.15,4),A,s*.105,.185,-.01,h);e.rotation.set(0,N/4,-s*.2);const i=mesh(new T.ConeGeometry(.04,.09,4),pk,s*.103,.175,.035,h);i.rotation.set(0,N/4,-s*.2);for(const y of[-.045,-.075]){const w=cyl(.003,.003,.14,dk,s*.13,y,.17,h,4);w.rotation.z=N/2+s*(y+.06)*8}}t.position.set(0,.42,-.26);const q=mesh(new T.TorusGeometry(.17,.03,8,20,2.6),A,0,.17,0,t);q.rotation.y=N/2;q.rotation.x=0;q.rotation.z=-1.5}
  const col=mesh(new T.TorusGeometry(.115,.02,8,24),lam('#e0644a'),0,.47,.2,b);col.rotation.x=1.05;sph(.028,M.brass,0,.415,.315)}
 else if(kind==='rabbit'){sph(.2,A,0,.24,-.04,b,.92,.95,1.15);sph(.13,L,0,.2,.12);h.position.set(0,.46,.16);sph(.155,A,0,0,0,h);sph(.06,L,0,-.04,.12,h,1.2,.8,.8);sph(.018,pk,0,-.015,.165,h);eyes(.075,.03,.125);for(const s of[-1,1]){const e=mesh(new T.CapsuleGeometry(.04,.24,4,10),A,s*.065,.26,-.03,h);e.rotation.z=-s*.13;const i=mesh(new T.CapsuleGeometry(.02,.18,4,8),pk,s*.066,.26,.008,h);i.rotation.z=-s*.13;leg(s*.09,.12,.12,.035);leg(s*.13,-.1,.1,.05)}t.position.set(0,.25,-.27);sph(.07,M.white,0,0,0,t)}
 else if(kind==='hamster'){sph(.2,A,0,.2,0,b,1,.92,1.12);sph(.16,L,0,.15,.08,b,1,.85,1);h.position.set(0,.27,.13);sph(.145,A,0,0,0,h);for(const s of[-1,1]){sph(.07,L,s*.07,-.045,.07,h);sph(.045,K,s*.1,.12,-.02,h,1,1,.5);leg(s*.09,.1,.07,.03,pk);leg(s*.1,-.1,.07,.035,pk)}sph(.018,pk,0,-.01,.145,h);eyes(.06,.035,.115,.022);t.position.set(0,.17,-.22);sph(.025,pk,0,0,0,t)}
 else if(kind==='bird'){const bd=sph(.15,A,0,.3,0,b,.95,1.1,1.25);bd.rotation.x=-.35;sph(.11,L,0,.27,.09);h.position.set(0,.5,.1);sph(.115,A,0,0,0,h);const k=mesh(new T.ConeGeometry(.035,.09,10),lam('#f2994a'),0,-.01,.14,h);k.rotation.x=N/2;eyes(.06,.03,.09,.02);for(const s of[-1,1]){sph(.025,pk,s*.085,-.02,.07,h);const w=sph(.11,K,s*.14,.31,-.02,b,.35,.85,1.35);w.rotation.x=-.4;leg(s*.05,0,.17,.013,lam('#f2994a'))}t.position.set(0,.27,-.17);const q=box(.09,.02,.2,K,0,0,-.08,t);q.rotation.x=.35;for(let i=0;i<3;i++){const f=mesh(new T.ConeGeometry(.018,.09,6),K,0,.14-i*.01,-.02-i*.04,h);f.rotation.x=-.5-i*.3}}
 else if(kind==='turtle'){const s=mesh(new T.SphereGeometry(.26,8,6,0,6.283,0,N/2),lam('#9a7146',{flatShading:true}),0,.12,0,b);s.scale.set(1,.85,1.15);cyl(.27,.25,.06,lam('#d8bd84'),0,.11,0,b).scale.z=1.14;h.position.set(0,.2,.36);sph(.1,A,0,.03,0,h,1,.95,1.1);eyes(.05,.06,.08,.018);for(const z of[.17,-.17])for(const x of[-1,1])leg(x*.2,z,.11,.055);t.position.set(0,.1,-.31);const q=mesh(new T.ConeGeometry(.03,.1,8),A,0,0,-.03,t);q.rotation.x=-N/2}
 else if(kind==='monkey'){sph(.17,A,0,.36,0,b,1,1.2,.92);sph(.12,L,0,.35,.075,b,1,1.2,.8);h.position.set(0,.68,.06);sph(.165,A,0,0,0,h);sph(.082,L,-.055,.025,.095,h);sph(.082,L,.055,.025,.095,h);sph(.1,L,0,-.055,.105,h,1.15,.8,.9);for(const s of[-1,1]){sph(.066,A,s*.17,.01,0,h,.6,1,1);sph(.043,L,s*.185,.01,.022,h,.6,1,1);sph(.011,dk,s*.022,-.03,.2,h)}eyes(.052,.035,.168,.021);const sm=mesh(new T.TorusGeometry(.036,.007,6,14,N),dk,0,-.075,.197,h);sm.rotation.z=N;
  for(const s of[-1,1]){leg(s*.18,.02,.2,.045);legs[legs.length-1].position.set(s*.16,.46,.02);legs[legs.length-1].rotation.z=s*.35;legs[legs.length-1].scale.y=1.35}for(const s of[-1,1])leg(s*.085,.02,.22,.052);t.position.set(0,.26,-.14);const q=mesh(new T.TorusGeometry(.18,.026,8,26,4.2),A,0,.12,-.13,t);q.rotation.set(0,N/2,2.3)}
 else if(kind==='guinea'){sph(.2,A,0,.2,-.04,b,.95,.88,1.35);sph(.13,L,0,.21,-.1,b,1.42,.95,.7);h.position.set(0,.25,.2);sph(.15,A,0,0,0,h,1,.95,1.05);sph(.085,L,0,-.03,.09,h,1,.95,.9);for(const s of[-1,1]){const e=sph(.058,K,s*.115,.085,-.02,h,.45,1,.85);e.rotation.z=s*.7;leg(s*.1,.12,.07,.032,pk);leg(s*.11,-.18,.07,.036,pk)}sph(.017,pk,0,-.005,.165,h);eyes(.078,.035,.115,.022);t.position.set(0,.2,-.3)}
 else if(kind==='lizard'){sph(.12,A,0,.13,0,b,.95,.62,1.75);sph(.1,L,0,.1,.02,b,.9,.5,1.75);h.position.set(0,.18,.28);sph(.095,A,0,0,0,h,1,.72,1.2);sph(.05,A,0,-.008,.09,h,1.15,.6,1);eyes(.06,.045,.04,.024);for(let i=0;i<7;i++){const q=mesh(new T.ConeGeometry(.018,.05,5),K,0,.205-Math.abs(i-3)*.007,.13-i*.055,b);q.rotation.x=-.3}
  for(const z of[.13,-.13])for(const s of[-1,1]){leg(s*.1,z,.12,.026);legs[legs.length-1].rotation.z=s*.75}t.position.set(0,.13,-.19);m.tail=[];for(let i=0;i<8;i++)m.tail.push(sph(.062-i*.0068,i%3===2?K:A,0,-i*.007,-i*.062,t))}
 else if(kind==='snake'){m.tail=[];for(let i=13;i>=0;i--){const q=sph(.066-Math.max(0,i-7)*.0072,i%3===1?K:A,0,.07,-.02-i*.066,b,1,.9,1.1);m.tail.unshift(q)}h.position.set(0,.17,.09);sph(.085,A,0,0,.03,h,1,.72,1.2);sph(.066,A,0,-.055,-.035,h,1,1.2,1);eyes(.055,.03,.075,.02);const q=box(.012,.004,.075,lam('#e0523f'),0,-.018,.15,h);for(const s of[-1,1]){const f=box(.009,.004,.03,q.material,s*.009,0,.045,q);f.rotation.y=s*.5}}
 else if(kind==='parrot'){const wd=lam(C(c).lerp(C('#2f7fc0'),.55)),bd=sph(.14,A,0,.31,0,b,.95,1.3,1);bd.rotation.x=-.2;sph(.1,lam('#f4cf5f'),0,.3,.06,b,.95,1.25,.85);h.position.set(0,.55,.05);sph(.125,A,0,0,0,h);for(const s of[-1,1]){sph(.056,M.white,s*.07,-.005,.07,h,.8,1,.8);const w=sph(.12,wd,s*.13,.31,-.03,b,.35,1.35,.95);w.rotation.x=-.25;leg(s*.05,.02,.13,.014,lam('#8b8580'))}eyes(.075,.012,.108,.02);const k=mesh(new T.SphereGeometry(.05,14,10),dk,0,-.015,.125,h);k.scale.set(.75,1,1);const k2=mesh(new T.ConeGeometry(.03,.07,10),dk,0,-.06,.145,h);k2.rotation.x=N-.35;for(let i=0;i<3;i++){const f=mesh(new T.ConeGeometry(.02,.1,6),i%2?wd:A,0,.13-i*.012,-.02-i*.035,h);f.rotation.x=-.5-i*.3}t.position.set(0,.2,-.1);for(let i=-1;i<2;i++){const q=box(.045,.018,.32,i?wd:A,i*.035,-.06,-.14,t);q.rotation.x=-.45}}
 else if(kind==='duck'){sph(.19,A,0,.27,-.03,b,.95,.85,1.3);sph(.13,L,0,.22,.06,b);const nk=cyl(.06,.085,.2,A,0,.45,.14,b,14);nk.rotation.x=.15;h.position.set(0,.6,.18);sph(.12,A,0,0,0,h);sph(.065,lam('#f2994a'),0,-.025,.13,h,1.15,.36,1.25);eyes(.068,.03,.088,.02);for(const s of[-1,1]){const w=sph(.13,K,s*.165,.3,-.05,b,.32,.7,1.25);w.rotation.x=-.12;leg(s*.075,0,.13,.018,lam('#f2994a'));sph(.05,lam('#f2994a'),0,-.105,.025,legs[legs.length-1],1,.25,1.3)}t.position.set(0,.34,-.27);const q=mesh(new T.ConeGeometry(.07,.15,8),A,0,.02,-.02,t);q.rotation.x=-1.1}
 else if(kind==='fish'){h.position.set(0,.4,.08);sph(.17,A,0,.4,-.02,b,.62,.92,1.35);sph(.12,L,0,.355,.05,b,.72,.85,1.3);for(let i=0;i<3;i++){const q=mesh(new T.TorusGeometry(.105-i*.022,.009,6,20),L,0,.4,-.02-i*.075,b);q.scale.set(.75,1.35,1)}for(const s of[-1,1]){sph(.038,M.white,s*.082,.03,.075,h,.6,1,1);sph(.022,dk,s*.1,.03,.082,h,.6,1,1);const w=mesh(new T.SphereGeometry(.09,12,8),K,s*.12,.36,.01,b);w.scale.set(.16,.6,1);w.rotation.set(.4,s*.6,0);legs.push(w)}const mo=mesh(new T.TorusGeometry(.02,.008,6,12),pk,0,-.02,.145,h);const df=sph(.11,K,0,.56,-.05,b,.12,.62,1.15);df.rotation.x=-.25;t.position.set(0,.4,-.22);for(const s of[-1,1]){const q=sph(.11,K,0,s*.07,-.09,t,.12,.55,1.1);q.rotation.x=s*.6}}
 else if(kind==='spider'){sph(.17,A,0,.27,-.14,b,1,.92,1.1);for(const [x,z] of[[0,-.1],[.06,-.19],[-.06,-.19]])sph(.03,L,x,.42-(z<-.15?.015:0),z,b,1,.35,1);h.position.set(0,.25,.1);sph(.115,A,0,0,0,h);eyes(.045,.035,.095,.026);for(const s of[-1,1]){sph(.014,dk,s*.088,.062,.055,h);sph(.02,pk,s*.07,-.02,.095,h)}for(const s of[-1,1])for(let i=0;i<4;i++){const p=new T.Group(),a=(i-1.5)*.5;p.position.set(s*.07,.25,.06-i*.045);p.rotation.y=s>0?a:-a;b.add(p);const u=mesh(new T.CapsuleGeometry(.017,.2,3,7),K,s*.12,.055,0,p);u.rotation.z=-s*1.05;const v=mesh(new T.CapsuleGeometry(.014,.25,3,7),K,s*.262,-.055,0,p);v.rotation.z=s*.28;legs.push(p)}t.position.set(0,.27,-.3)}
 else if(kind==='emoji'){h.position.set(0,.4,0);const q=mesh(new T.PlaneGeometry(.62,.62),new T.MeshBasicMaterial({map:emojiTex(emoji||'🐾'),transparent:true,alphaTest:.08,side:T.DoubleSide,toneMapped:false}),0,0,0,h);q.receiveShadow=false}
 else{const wm=new T.MeshStandardMaterial({color:'#ffffff',emissive:'#fffaf2',emissiveIntensity:.42,roughness:.8});h.position.set(0,.3,0);sph(.22,wm,0,0,0,h,1.04,.95,1);
  for(const s of[-1,1]){sph(.024,dk,s*.075,.02,.202,h,1,1.25,.7);sph(.009,M.white,s*.075+.008,.034,.219,h);sph(.031,pk,s*.13,-.035,.168,h,1,.62,.45)}
  const mo=mesh(new T.TorusGeometry(.024,.006,6,14,N),dk,0,-.025,.217,h);mo.rotation.z=N;mo.castShadow=false}
 const small={hamster:.85,bird:.95,parrot:1,duck:1,rabbit:1.1,guinea:1,lizard:1.15,snake:1.15,fish:1,spider:.95,emoji:1}[kind]||1.2;g.scale.setScalar(small);
 return Object.assign(g,{b,h,t,legs,kind,tail:m.tail})}
/* 사진이 없을 때 액자에 넣을 초상 */
const shotS=new T.Scene();shotS.background=C('#cfe5e6');shotS.add(new T.HemisphereLight('#fff','#e8c9a8',2.6));{const l=new T.DirectionalLight('#fff1dc',2.2);l.position.set(-1,2,3);shotS.add(l)}
const shotC=new T.PerspectiveCamera(28,1.2/1.54,.1,10),shotRT=new T.WebGLRenderTarget(480,616,{samples:4});
function portrait(kind,color,emoji){const m=petModel(kind,color,emoji);m.scale.setScalar(1);m.rotation.y=.28;shotS.add(m);m.updateMatrixWorld(true);const y=m.h.position.y;const d=/hamster|bird|turtle|lizard|snake|guinea|fish|spider|emoji/.test(kind)?1.35:1.75;shotC.position.set(.1,y+.12,d+.25);shotC.lookAt(0,y-.03,.1);const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;R.setRenderTarget(shotRT);R.render(shotS,shotC);R.setRenderTarget(null);R.toneMapping=tm;shotS.remove(m);return shotRT.texture}
const pics=new Map();
/* ---------- 작은 액자: 보호자가 빈소 옆에 거는 사진 ---------- */
const FMAX=8,FASP=[.78,1,1.28],fgeo=new Map(),ftex=new Map();
const framesOf=p=>(Array.isArray(p?.frames)?p.frames:[]).filter(f=>typeof f==='string').slice(0,FMAX),frameSrc=f=>f.startsWith('data:')?{data:f}:{photo:f};
/* 모양 세 가지: 물결, 귀 달린 것, 둥근 것. 가로세로는 사진에 맞춘다 */
function frameGeo(kind,a){const k=kind+'|'+a;if(!fgeo.has(k)){const q=Math.sqrt(FASP[a]),w=.56*q,h=.56/q,W0=w+.1,H0=h+.1;let o=kind===0?scallop(W0,H0,.09,.1,.026,.03):slab(rrect(W0,H0,.1),.03);
  if(kind===1){const ear=s=>{const e=new T.Shape();e.moveTo(s*W0*.47,H0*.3);e.quadraticCurveTo(s*W0*.52,H0/2+.15,s*W0*.4,H0/2+.13);e.quadraticCurveTo(s*W0*.26,H0/2+.08,s*W0*.12,H0*.4);return slab(e,.022)};o=mergeGeometries([o,ear(-1),ear(1)])}
  fgeo.set(k,{o,b:slab(rrect(w+.045,h+.045,.075),.008),c:card(w,h,.055),h:H0,w:W0})}return fgeo.get(k)}
const plusM=new T.MeshBasicMaterial({map:paint(256,256,(g,w)=>{g.fillStyle='#fff6e6';g.fillRect(0,0,w,w);g.strokeStyle='#d98a6c';g.lineWidth=20;g.lineCap='round';g.beginPath();g.moveTo(128,84);g.lineTo(128,172);g.moveTo(84,128);g.lineTo(172,128);g.stroke()}),toneMapped:false}),blankM=new T.MeshBasicMaterial({color:'#efe6d6',toneMapped:false});
function frameMat(f,done){let e=ftex.get(f);if(e){e.i?done(e):e.w.push(done);return}e={w:[done]};ftex.set(f,e);photoOf(frameSrc(f),i=>{const r=i.width/i.height,a=r<.88?0:r>1.13?2:1,W1=384*Math.sqrt(FASP[a]),H1=384/Math.sqrt(FASP[a]);e.i=i;e.a=a;e.m=new T.MeshBasicMaterial({toneMapped:false,map:paint(Math.round(W1),Math.round(H1),(g,w,h)=>{const s=Math.max(w/i.width,h/i.height);g.drawImage(i,(w-i.width*s)/2,(h-i.height*s)/2,i.width*s,i.height*s)})});for(const w of e.w)w(e);e.w=[]})}
/* 액자 하나. f가 없으면 더하기 표시가 있는 빈 액자 */
function smallFrame(f,i,pin){const g=new T.Group(),kind=i%3,put=(a,m)=>{g.clear();const q=frameGeo(kind,a);mesh(q.o,FRC[(i*3)%8],0,0,0,g).castShadow=!!pin;mesh(q.b,CREAM,0,0,.012,g,false);mesh(q.c,m,0,0,.028,g,false);if(kind===2)for(const [x,y,r] of[[-.5,-.5,.07],[-.33,-.53,.05]]){const p=mesh(petal,petalM,x*q.w*.96,y*q.h*.96,.04,g,false);p.scale.setScalar(r);p.rotation.x=1.3}if(pin)box(.035,.1,.035,M.wood,0,q.h/2+.055,.01,g)};
 put(1,f?blankM:plusM);if(f)frameMat(f,e=>put(e.a,e.m));return g}
/* 문 옆과 정원에서는 앞의 몇 장만 작게 보여 준다 */
function hangSmall(to,p,spots,k){to.clear();framesOf(p).slice(0,spots.length).forEach((f,i)=>{const g=smallFrame(f,i,false);g.position.set(spots[i][0],spots[i][1],.045);g.scale.setScalar(k);to.add(g)})}
/* 빈소 안: 사진 양쪽에 줄을 걸고 집게로 매단다. 가운데와 가까운 자리부터 채운다 */
const wallF=new T.Group();ROOM.add(wallF);let wallKey='';
function drawFrames(){if(zone!=='room'||!cur)return;const l=framesOf(cur),own=mayManage(cur),inn=placeOf(cur)==='in',n=own?Math.min(FMAX,Math.max(2,l.length+1)):l.length,key=[inn,own,...l].join('|');if(key===wallKey)return;wallKey=key;wallF.clear();
 for(const s of[-1,1]){const mine=Array.from({length:n},(_,i)=>i).filter(i=>(i%2?1:-1)===s);if(!mine.length)continue;const g=new T.Group(),two=mine.length>1,put=(f,i,to=g)=>{f.rotation.z=((i*37)%7-3)*.012;f.userData.frame=i;to.add(f)};wallF.add(g);
  if(inn){/* 커튼 앞에 줄 두 개, 줄마다 두 장 */const Y=[3.45,2.58],w=2.14;g.position.set(s*2.08,0,-5.84);
   for(const r of two?[0,1]:[0]){const c=cyl(.012,.012,w,M.brass,0,Y[r]+.02,-.012,g,8);c.rotation.z=N/2;for(const x of[-1,1])mesh(new T.SphereGeometry(.035,12,8),M.brass,x*w/2,Y[r]+.02,-.012,g)}
   mine.forEach((i,k)=>{const f=smallFrame(l[i],i,true);f.position.set(s*(k>>1?.54:-.54),Y[k%2]-.47,.03);f.scale.setScalar(1.12);put(f,i)})}
  else{/* 꽃 아치 안쪽 양옆에 두 장씩, 넘치면 아치 밖의 나무 걸이에 */const Y=[2.24,1.48];if(mine.length>2){const h=new T.Group();h.position.set(s*2.52,0,-4.5);h.rotation.y=-s*.2;g.add(h);for(const x of[-.44,.44]){box(.07,2.62,.07,M.wood,x,1.31,-.04,h);mesh(new T.SphereGeometry(.07,14,10),FRC[x*s<0?0:1],x,2.66,-.04,h)}
    mine.slice(2).forEach((i,k)=>{const y=[2.42,1.52][k],c=cyl(.01,.01,.88,M.cloth,0,y,-.012,h,8),f=smallFrame(l[i],i,true);c.rotation.z=N/2;f.position.set(0,y-.42,.03);put(f,i,h)})}
   mine.slice(0,2).forEach((i,k)=>{const c=cyl(.009,.009,k?.95:.72,M.cloth,s*(k?1.24:1.14),Y[k],-4.47,g,8),f=smallFrame(l[i],i,true);c.rotation.z=N/2;f.position.set(s*1.19,Y[k]-.35,-4.43);f.scale.setScalar(.8);put(f,i)})}}}
function picture(p){const {base:k,emoji}=kindOf(p.kind),key=k+p.color+(emoji||'');if(!pics.has(key)){portrait(k,p.color,emoji);const b=new Uint8Array(480*616*4);R.readRenderTargetPixels(shotRT,0,0,480,616,b);pics.set(key,rgba(b,480,616))}return pics.get(key)}
const loaded=new Map();
function photoOf(p,done){const u=photoUrl(p);if(!u)return;const h=loaded.get(u);if(h){if(h.ok)done(h.i);else h.w.push(done);return}const i=new Image(),e={i,ok:false,w:[done]};loaded.set(u,e);if(!u.startsWith('data:'))i.crossOrigin='anonymous';i.onload=()=>{e.ok=true;for(const f of e.w)f(i);e.w=[]};i.onerror=()=>loaded.delete(u);i.src=u}
function photoTex(img){return paint(600,770,(g,w,h)=>{const s=Math.max(w/img.width,h/img.height);g.drawImage(img,(w-img.width*s)/2,(h-img.height*s)/2,img.width*s,img.height*s)})}

/* ---------- 새벽에 찾아오는 영혼 ---------- */
const heartT=paint(64,64,g=>{g.fillStyle='#f0705c';g.beginPath();g.moveTo(32,54);g.bezierCurveTo(-8,28,12,2,32,20);g.bezierCurveTo(52,2,72,28,32,54);g.fill()});
const hearts=[];function heart(p,n=1){for(let i=0;i<n;i++){const s=new T.Sprite(new T.SpriteMaterial({map:heartT,transparent:true,depthWrite:false}));s.position.set(p.x+rnd(-.25,.25),p.y+rnd(.45,.8),p.z+rnd(-.12,.12));s.scale.setScalar(rnd(.14,.22));s.userData.t=-rnd(0,.25);S.add(s);hearts.push(s)}}
function drawHearts(dt){for(let i=hearts.length;i--;){const s=hearts[i],u=s.userData;u.t+=dt;s.position.y+=dt*.5;s.material.opacity=u.t<0?0:1-u.t/1.7;if(u.t>1.7||zone!=='room'){S.remove(s);s.material.dispose();hearts.splice(i,1)}}}
const FLY={fish:.42,star:.1,emoji:.06,parrot:.5,bird:.42};
const CR=new T.Raycaster(),CV=new T.Vector3();
class Spirit{
 constructor(p){const k=kindOf(p.kind);this.pet=p;this.key=p.id+p.kind+p.color+JSON.stringify(k);this.seed=hash(p.id);this.fly=FLY[k.base]||0;this.g=new T.Group();this.m=petModel(k.base,p.color,k.emoji);this.m.scale.multiplyScalar(k.size);this.size=this.m.scale.x;this.head=this.m.h.position.y*this.size;this.g.add(this.m);S.add(this.g);
  /* 살짝 비치고 스스로 빛나는 몸 */
  this.mats=new Map();this.m.traverse(o=>{if(!o.material)return;let q=this.mats.get(o.material);if(!q){q=o.material.clone();q.transparent=true;if(q.emissive){q.emissive.copy(q.color).lerp(C('#fff3cf'),.14);q.emissiveIntensity=k.base==='star'?.85:.24}this.mats.set(o.material,q)}o.material=q;o.castShadow=false});
  const glow=this.glow=new T.Sprite(new T.SpriteMaterial({map:puffT,color:'#ffeeb0',transparent:true,depthWrite:false}));glow.scale.setScalar(2.1);glow.position.y=.4;glow.renderOrder=-.5;this.g.add(glow);this.light=new T.PointLight('#ffe6a8',0,4);this.light.position.y=.9;this.g.add(this.light);
  this.dust=Array.from({length:12},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puffT,color:'#fff6cf',transparent:true,depthWrite:false}));s.scale.setScalar(.07);s.userData.o=i/12;this.g.add(s);return s});
  this.g.position.set(0,0,-1.5);this.c=0;this.w=0;this.v=0;this.gait=0;this.nod=0;this.petted=0;this.walk=true;this.side=0;this.still=false;this.look=null;this.hold=null;this.hw=0;this.am=1;this.p={x:0,z:-1.5,ry:0};
  const s=this.size,o=this.m.position;this.m.updateMatrixWorld(true);this.box=new T.Box3().setFromObject(this.m)}
 /* 보호자 옆으로 걸어가 멈춘다. 보호자가 멀어지면 그때만 다시 따라간다 */
 step(dt,T0){this.c+=dt;const P=this.p,m=this.m,k=m.kind,fade=clamp(this.c/3,0,1)*clamp((DAWN-T0)/7,0,1),host=me,H=host.g.position,far=Math.hypot(H.x-P.x,H.z-P.z);
  if(!this.walk&&!this.still&&far>1.45){this.walk=true;this.side=0}
  let want=0,face=this.still?this.look??P.ry:Math.atan2(H.x-P.x,H.z-P.z);
  if(this.walk){const f=host.g.rotation.y,at=s=>{const v={x:H.x+Math.cos(f)*.78*s+Math.sin(f)*.12,z:H.z-Math.sin(f)*.78*s+Math.cos(f)*.12};keepIn(v);return v},d=v=>Math.hypot(v.x-P.x,v.z-P.z);
   if(!this.side)this.side=d(at(1))<d(at(-1))?1:-1;const g=at(this.side),l=d(g);if(l<.05)this.walk=false;else{want=Math.min(1.9,.12+l*1.7);this.v+=(want-this.v)*Math.min(1,dt*(want<this.v?16:4));const q=Math.min(l,this.v*dt);P.x+=(g.x-P.x)/l*q;P.z+=(g.z-P.z)/l*q;if(l>.18)face=Math.atan2(g.x-P.x,g.z-P.z)}}
  if(!this.walk)this.v*=Math.max(0,1-dt*8);
  let turn=face-P.ry;turn=Math.atan2(Math.sin(turn),Math.cos(turn));P.ry+=turn*Math.min(1,dt*3.5);
  /* 걷는 정도(0~1)를 천천히 바꿔서 다리가 갑자기 멈추거나 떨리지 않게 한다 */
  this.gait+=((this.walk?clamp(this.v/1.1,0,1):0)-this.gait)*Math.min(1,dt*5);const w=this.gait<.01?0:this.gait,calmT=this.c*.9;
  const out=smooth(clamp((T0-DAWN+7)/7,0,1));this.hw+=((this.hold?1:0)-this.hw)*Math.min(1,dt*3.2);if(!this.hold&&this.hw<.004)this.hw=0;if(this.hold)this.last=this.hold;const e=smooth(this.hw),L=this.last,y0=.03+this.fly*(1+(calm||this.still?0:Math.sin(calmT)*.07))+out*1.5,G0=this.g;if(e&&L){let q=L.ry-P.ry;q=Math.atan2(Math.sin(q),Math.cos(q));G0.position.set(P.x+(L.x-P.x)*e,y0+(L.y-y0)*e,P.z+(L.z-P.z)*e);G0.rotation.y=P.ry+q*e}else{G0.position.set(P.x,y0,P.z);G0.rotation.y=P.ry}
  const hop=/rabbit|bird|parrot|duck/.test(k)&&!this.fly;this.w+=dt*(k==='spider'?13:hop?7:8.5)*w;const s=Math.sin(this.w);
  m.b.position.y=(hop?Math.abs(s)*.09:Math.abs(s)*.014)*w;
  this.am+=((this.still?0:1)-this.am)*Math.min(1,dt*6);if(this.still&&this.am<.01)this.am=0;const am=this.am;
  if(k==='fish'){m.b.rotation.y=Math.sin(this.c*(1.4+w*2))*.05*am;m.t.rotation.y=Math.sin(this.c*2.2)*.3*am;m.legs.forEach((q,i)=>q.rotation.z=Math.sin(this.c*2)*.2*(i?1:-1)*am)}
  else if(k==='spider')m.legs.forEach((q,i)=>q.rotation.z=Math.sin(this.w+i*1.9)*.14*w);
  else if(k==='snake')m.tail.forEach((q,i)=>q.position.x=Math.sin(calmT*.6+this.w*.5-i*.62)*.075*Math.min(1,i/3)*am);
  else if(k!=='emoji')m.legs.forEach((q,i)=>q.rotation.x=(i===0||i===3?s:-s)*.5*w);
  if(k==='lizard')m.tail.forEach((q,i)=>q.position.x=Math.sin(calmT+this.w*.4-i*.5)*.01*i*am);
  if(/dog|cat|monkey|duck|parrot|bird/.test(k))m.t.rotation.z=Math.sin(this.c*(k==='dog'?3.6:1.5))*(k==='dog'?.38:.16)*am;
  m.h.rotation.x=this.still?0:Math.sin(calmT)*.02;m.h.rotation.z=0;if(k==='emoji')m.rotation.y=(this.still?this.az:Math.atan2(cam.position.x-G0.position.x,cam.position.z-G0.position.z))-this.g.rotation.y;
  for(const q of this.mats.values())q.opacity=fade*.9;this.glow.material.opacity=fade*(.62+Math.sin(calmT)*.05);this.light.intensity=fade*5;
  this.dust.forEach((q,i)=>{const t=(this.c*.16+q.userData.o)%1,a=q.userData.o*25+this.c*.3;q.position.set(Math.cos(a)*.42,.08+t*1.15,Math.sin(a)*.42);q.material.opacity=Math.sin(t*N)*.8*fade})}
 /* 몸의 실제 표면: 바깥의 한 점에서 안쪽으로 쏘아 처음 만나는 곳 */
 hit(from,to){CR.set(from,CV.copy(to).sub(from).normalize());CR.far=4;return CR.intersectObject(this.m,true)[0]?.point.clone()||null}
 top(x,z){return this.hit(new T.Vector3(x,3,z),new T.Vector3(x,0,z))}
 /* 지금 자세에서 점까지의 거리를 재는 함수를 만든다. 몸 안이면 음수 */
 /* 가만히 있는 자세. 손 놓을 자리는 이 자세에서 정한다 */
 rest(){const m=this.m,k=m.kind;m.h.rotation.x=m.h.rotation.z=0;if(k==='fish'){m.b.rotation.y=m.t.rotation.y=0;m.legs.forEach(q=>q.rotation.z=0)}m.tail?.forEach(q=>q.position.x=0);if(/dog|cat|monkey|duck|parrot|bird/.test(k))m.t.rotation.z=0;if(!/fish|spider|emoji/.test(k))m.legs.forEach(q=>q.rotation.x=0)}
 skin(){this.g.updateMatrixWorld(true);const L=[],v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();this.m.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,q=o.geometry.attributes.normal,A=new Float32Array(p.count*6),c=new T.Vector3();nm.getNormalMatrix(o.matrixWorld);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(q,i).applyMatrix3(nm).normalize();A.set([v.x,v.y,v.z,n.x,n.y,n.z],i*6);c.add(v)}c.multiplyScalar(1/p.count);let R=0;for(let i=0;i<A.length;i+=6)R=Math.max(R,Math.hypot(A[i]-c.x,A[i+1]-c.y,A[i+2]-c.z));L.push({A,c,R})});
  return x=>{let m=.3;for(const{A,c,R}of L){if(x.distanceTo(c)-R>m)continue;let b=1e9,k=0;for(let i=0;i<A.length;i+=6){const a=x.x-A[i],e=x.y-A[i+1],f=x.z-A[i+2],d=a*a+e*e+f*f;if(d<b){b=d;k=i}}m=Math.min(m,(x.x-A[k])*A[k+3]+(x.y-A[k+1])*A[k+4]+(x.z-A[k+2])*A[k+5])}return m}}
 /* 머리에서 등 쪽으로 쓰다듬는 길. u는 0(이마)~1(목덜미) */
 crown(u){this.g.updateMatrixWorld(true);const c=this.m.h.getWorldPosition(new T.Vector3()),f=this.g.rotation.y,l=.05-u*.17;for(const q of[1,.6,.25,0]){const p=this.top(c.x+Math.sin(f)*l*q,c.z+Math.cos(f)*l*q);if(p&&p.y>c.y-.05){p.y+=.058;return p}}return new T.Vector3(c.x,c.y+.25*this.size,c.z)}
 end(){S.remove(this.g);for(const q of this.mats.values())q.dispose()}
}
/* 영혼은 보호자가 혼자 있을 때만 부를 수 있고, 보호자에게만 보인다. 예시 빈소는 누구나 해 볼 수 있다 */
const guardian=()=>!!cur&&(!!cur.sample||isMine(cur)),alone=()=>[...peers.values()].every(a=>a.mine); /* 내가 다른 탭이나 기기로 연 화면은 조문객으로 세지 않는다 */
let spirit=null,clockS='',wasDawn=false,callS='';
/* 부른 빈소와 새벽 번호 */
let called='';const callKey=()=>cur.id+'@'+dawnNo();
const summon=()=>{if(isDawn()&&zone==='room'&&guardian()&&alone())called=callKey()};
/* 매 프레임: 부르면 나타나고, 해가 다 뜨면 돌아간다 */
function dawn(dt){readTime();const T0=dawnT(),now=isDawn(),on=now&&zone==='room'&&!!cur&&called===callKey();
 if(on){const k=kindOf(cur.kind),key=cur.id+cur.kind+cur.color+JSON.stringify(k);if(!spirit||spirit.key!==key){spirit?.end();spirit=new Spirit(cur);say(`${cur.name}${josa(cur.name,'이','가')} 찾아왔습니다`,6000);[523,659,784,1047].forEach((f,i)=>setTimeout(()=>bell(f),i*260))}if(spirit.still&&!me.q.length){spirit.still=false;spirit.hold=null}spirit.step(dt,T0)}
 else if(spirit){spirit.end();spirit=null;if(zone==='room'&&!now)say('해가 떴습니다. 다음 새벽에 다시 만나요',7000)}
 const can=now&&zone==='room'&&!on&&T0<DAWN-10&&guardian();if(can!==document.body.classList.contains('dawn')){document.body.classList.toggle('dawn',can);liftSay()}
 const may=zone==='room'&&!on&&guardian();if(may!==document.body.classList.contains('maycall')){document.body.classList.toggle('maycall',may);liftSay()}
 if(may){const w=can?'영혼 부르기':now?'영혼 부르기 · 곧 해가 뜹니다':`영혼 부르기 · 새벽까지 ${mmss(DAY-PRE-tod.u)}`;if(w!==callS)$('call').textContent=callS=w}
 const show0=!!spirit&&T0<DAWN-6;if(show0!==document.body.classList.contains('spirit')){document.body.classList.toggle('spirit',show0);liftSay()}
 if(now&&!wasDawn&&me&&(zone==='room'?guardian():pets.some(isMine)))say(zone==='room'?alone()?'새벽이 되었습니다. 영혼을 부를 수 있습니다':'새벽이 되었습니다. 혼자 있을 때 영혼을 부를 수 있습니다':'새벽이 되었습니다. 우리 아이의 빈소에서 영혼을 부를 수 있습니다',7000);wasDawn=now;
 const t=now?`새벽 · 해 뜰 때까지 ${mmss(DAWN-T0)}`:`${phase()} · 다음 새벽까지 ${mmss(DAY-PRE-tod.u)}`;if(t!==clockS){clockS=t;$('clock').textContent=t}
 drawHearts(dt)}


/* ---------- 추모 동작 ---------- */
let me,cur=null;const peers=new Map();
const place=(k,x,msg)=>a=>[{run:a=>a.hold(k)},{to:[x+rnd(-.3,.3),-1.95]},{face:N},{t:.6,k:.8,p:.45,a:1.1},{run:a=>{a.item.clear();if(a.me)gave(k,msg)}},{t:.7},{t:.6,k:0,p:0,a:0}];
/* 안거나 쓰다듬는 동안 옆에서 가까이 보는 카메라. 더 트인 쪽, 지금 보던 쪽을 고른다. 고른 쪽 팔 번호를 돌려준다 */
let shot=null,lastShot=null,shotF=0;const SL=new T.Vector3(),FB=new T.Vector3();
/* 게시판 속이나 바로 뒤로는 들어가지 않는다. w: 살펴볼 각도(음수면 비스듬히 뒤), 거리, 바라볼 높이 */
function frame(P,Q,f,w={b:[.35,0,.8],d:2.7,t:4.7,y:.5}){const tall=innerHeight>innerWidth,d=tall?w.t:w.d,mx=(P.x+Q.x)/2,mz=(P.z+Q.z)/2;let best=null;board.getWorldPosition(FB);
 for(const i of[-1,1])for(const b of w.b){const a=Math.atan2(Math.cos(f)*i+Math.sin(f)*b,-Math.sin(f)*i+Math.cos(f)*b),x=mx+Math.sin(a)*d,z=mz+Math.cos(a)*d,o=zone==='room'&&!OUT.visible?Math.max(0,Math.abs(x)-4.2)+Math.max(0,-1.2-z)*1.5+Math.max(0,z-5.2):Math.max(0,-1.2-z)*1.5,L=(x-mx)**2+(z-mz)**2,u=clamp(((FB.x-mx)*(x-mx)+(FB.z-mz)*(z-mz))/L,0,1),v=-o*4-Math.max(0,1.7-Math.hypot(mx+(x-mx)*u-FB.x,mz+(z-mz)*u-FB.z))*5+Math.cos(a-yaw)*(w.k??1)-Math.abs(b-w.b[0])*.3;if(!best||v>best.v)best={v,i,a,x,z}}
 shot={p:new T.Vector3(best.x,1.5,best.z),l:new T.Vector3(mx,w.y,mz)};if(spirit)spirit.az=best.a;return best.i}
/* 어깨 높이 y에 맞는 무릎(k)과 허리(p) */
const crouch=(y,p)=>{if(y>.42-.31+.4*Math.cos(p))return{k:clamp((.42+.4*Math.cos(p)-y)/.31,0,1),p};return{k:1,p:Math.acos(clamp((y-.11)/.4,.68,1))}};
const shoulderY=q=>.42-.31*q.k+.4*Math.cos(q.p);
/* 손이 머리에 닿는 자리와 자세를 구한다 */
function planPat(a){const P=a.g.position,S0=spirit.g.position,f=Math.atan2(S0.x-P.x,S0.z-P.z),i=frame(P,S0,f),G0=spirit.g,r0=G0.rotation.y;
 /* 몸을 화면 쪽으로 조금 돌려서 주둥이가 사람에게 묻히지 않고 얼굴이 보이게 한다 */
 const w=spirit.az-(f+N);spirit.look=f+N+Math.atan2(Math.sin(w),Math.cos(w))*.62;G0.rotation.y=spirit.look;if(spirit.m.kind==='emoji')spirit.m.rotation.y=spirit.az-spirit.look;
 const C0=spirit.crown(.3),q=crouch(clamp(C0.y+.2,.4,.82),.1),y=shoulderY(q),h=Math.sqrt(Math.max(.05,.3025-(y-C0.y)**2))+.4*Math.sin(q.p),t0=a.age,up=()=>spirit?spirit.crown(.5-.5*Math.cos((a.age-t0)*2.1)):null;
 G0.rotation.y=r0;G0.updateMatrixWorld(true);a.reach=i<0?[up,null]:[null,up];return{x:C0.x-Math.sin(f)*h-Math.cos(f)*.23*i,z:C0.z-Math.cos(f)*h+Math.sin(f)*.23*i,f,...q}}
/* 영혼을 품 안으로 안는 자리와, 두 손이 등에 닿는 곳을 구한다 */
function planHug(a){spirit.rest();const P=a.g.position,s=spirit,b=s.box,g=s.g,f=Math.atan2(s.p.x-P.x,s.p.z-P.z),F0=new T.Vector3(Math.sin(f),0,Math.cos(f)),R0=new T.Vector3(Math.cos(f),0,-Math.sin(f)),w=b.max.x-b.min.x,d=b.max.z-b.min.z,flat=s.m.kind==='emoji',side=!flat&&d>w*1.2,cam0=frame(P,{x:P.x+F0.x*.6,z:P.z+F0.z*.6},f),cy=(b.min.y+b.max.y)/2,round=s.m.kind==='star',ry=side?f+N/2:round?s.az+Math.atan2(Math.sin(f+N-s.az),Math.cos(f+N-s.az))*-.12:f+N,lat=side||flat||round?0:-.15;
 const q=crouch(clamp(cy+.24,.46,.8),.12),y=shoulderY(q),lift=Math.max(.03,y-.17-cy),keepP=g.position.clone(),keepR=g.rotation.y,cz=(b.min.z+b.max.z)/2,off=new T.Vector3(Math.sin(ry)*cz,0,Math.cos(ry)*cz);
 const put=(x,z)=>{g.position.set(x-off.x,lift,z-off.z);g.rotation.y=ry;if(flat)s.m.rotation.y=s.az-ry;g.updateMatrixWorld(true)};put(0,0);const mid=new T.Vector3(0,lift+cy,0),H0=b.max.y-b.min.y;let tn=.02;for(const u of[-.3,-.15,0,.2])for(const v of[-.12,0,.12]){const Q=mid.clone().addScaledVector(R0,v);Q.y+=u*H0;const h=s.hit(Q.clone().addScaledVector(F0,-1.6),Q);if(h)tn=Math.max(tn,-h.dot(F0))}
 const D0=.21+clamp(tn,.02,.44)+Math.max(0,.4*Math.sin(q.p)-.05)*.6,cx=P.x+F0.x*D0+R0.x*lat,cz2=P.z+F0.z*D0+R0.z*lat;put(cx,cz2);const M0=new T.Vector3(cx,lift+cy,cz2),hold={x:g.position.x,y:lift,z:g.position.z,ry};
 /* 곧은 팔을 여러 방향으로 대 보고, 팔이 몸을 뚫지 않으면서 손이 몸에 닿는 방향과 영혼의 자리를 고른다 */
 const sd=s.skin(),X=new T.Vector3(),mv=new T.Vector3(),S0=[-1,1].map(i=>new T.Vector3(P.x,y,P.z).addScaledVector(R0,i*.23).addScaledVector(F0,.4*Math.sin(q.p)));let top=null;
 for(const dd of[-.09,-.05,0,.05,.1])for(const dy of[0,.07,-.07,.14,-.14]){if(lift+dy<.03)continue;mv.copy(F0).multiplyScalar(dd);mv.y=dy;let v=dd*2+Math.abs(dy)*.8;const l=[-1,1].map((i,n)=>{let b=null;
  for(const tw of[-.75,-.5,-.25,-.1,.05,.2,.35,.5])for(const up of[-1,-.7,-.4,-.15,.1,.35]){const d=F0.clone().multiplyScalar(Math.cos(tw)*Math.cos(up)).addScaledVector(R0,i*Math.sin(tw)*Math.cos(up));d.y=Math.sin(up);let c=1,h=0;for(let k=0;k<=5;k++){h=sd(X.copy(S0[n]).addScaledVector(d,.05+.056*k).sub(mv));c=Math.min(c,h-(k===5?.004:0))}
   const w=Math.max(0,.056-c)*60+Math.max(0,h-.066)*7+Math.abs(up+.2)*.25+Math.max(0,tw)*.2-clamp(X.sub(M0).dot(F0),-.4,.12)*3.2;if(!b||w<b.w)b={w,h:S0[n].clone().addScaledVector(d,.33),c}}v+=b.w;return b});if(!top||v<top.v)top={v,l,dd,dy}}
 a.reach=top.l;hold.x+=F0.x*top.dd;hold.z+=F0.z*top.dd;hold.y+=top.dy;
 g.position.copy(keepP);g.rotation.y=keepR;g.updateMatrixWorld(true);return{x:P.x,z:P.z,f,...q,hold}}
/* 영혼이 옆에 멈추면 자리를 잡고 손을 뻗는다 */
const care=(a,plan,msg,body)=>{if(!a.me)return[{t:.6,k:.8,p:.35,a:1.1},{t:5.5},{t:.6,k:0,p:0,a:0}];if(!spirit){say('새벽에 영혼을 부르면 만날 수 있습니다');return[]}let q=null;const P=a.g.position;
 return[{until:()=>!spirit||!spirit.walk,max:6},{face:()=>spirit?Math.atan2(spirit.p.x-P.x,spirit.p.z-P.z):a.g.rotation.y},{run:()=>{if(!spirit)return;spirit.still=true;spirit.look=null;q=plan(a)}},{to:()=>q?[q.x,q.z]:[P.x,P.z],near:.02},{face:()=>q?q.f:a.g.rotation.y},{run:()=>{if(!q)return;a.g.rotation.y=q.f;if(q.hold)spirit.hold=q.hold;say(`${cur.name}${josa(cur.name,'을','를')} ${msg}`,6000);a.q.splice(1,0,{t:.8,k:q.k,p:q.p},{t:.95,r:1})}},...body,{t:.5,r:0},{run:()=>{shot=null;if(spirit)spirit.hold=null}},{t:.6,k:0,p:0},{run:()=>{if(spirit)spirit.still=false}}]};
/* 영정을 바라보는 방향 */
const toAltar=a=>()=>Math.atan2(-a.g.position.x,-4.5-a.g.position.z);
const act={
 summon:a=>a.me&&!document.body.classList.contains('dawn')?(say(isDawn()?'곧 해가 떠서 지금은 부를 수 없습니다. 다음 새벽에 불러 주세요':`영혼은 새벽에만 부를 수 있습니다. 새벽까지 ${mmss(DAY-PRE-tod.u)} 남았습니다`,6000),[]):a.me&&!alone()?(say('다른 조문객이 있어 부를 수 없습니다. 혼자 있을 때 다시 불러 주세요',6000),[]):[{face:toAltar(a)},{run:a=>a.me&&say(`${cur.name}${josa(cur.name,'아','야')}, 하고 불러 봅니다`,3000)},{t:.7,a:2.3},{t:.5},{run:a=>a.me&&summon()},{t:1.2},{t:.6,a:0}],
 pat:a=>care(a,planPat,'쓰다듬습니다',[...Array.from({length:4},()=>[{t:1.7},{run:()=>spirit&&heart(spirit.g.position,1)}]).flat()]),
 hug:a=>care(a,planHug,'안아 줍니다',[{t:1.4},...Array.from({length:4},()=>[{run:()=>spirit&&heart(spirit.g.position,2)},{t:1.3}]).flat()]),
 sit:a=>[{face:toAltar(a)},{t:.8,s:1},{run:a=>a.me&&say('곁에 앉아 있습니다. 움직이면 일어납니다',6000)}],
 wave:a=>[{face:toAltar(a)},{run:a=>a.me&&say(`${cur.name}${josa(cur.name,'아','야')}, 잘 가`,5000)},{t:.4,v:1},{t:3.6},{t:.4,v:0},{run:a=>a.me&&bell(660)}],
 /* 꽃은 다음 꽃이 놓일 자리로 가서 놓는다 */
 flower:a=>[{run:a=>a.hold('flower')},{to:[a.me&&counts.flower<60?((counts.flower*.618+.5)%1-.5)*4.3:rnd(-.3,.3),-1.95]},{face:N},{t:.6,k:.8,p:.45,a:1.1},{run:a=>{a.item.clear();if(a.me)gave('flower','꽃 한 송이를 놓았습니다')}},{t:.7},{t:.6,k:0,p:0,a:0}],
 /* 촛불은 지금 서 있는 자리에서 바로 앞에 놓는다 */
 candle:()=>[{run:a=>a.hold('candle')},{t:.7,k:.8,p:.45,a:1.1},{run:a=>{a.item.clear();if(a.me)giveCandle(candleAt(a))}},{t:.7},{t:.6,k:0,p:0,a:0}],
 bow:()=>[{to:[rnd(-.5,.5),-1.2]},{face:N},{run:a=>{if(!a.me)return;say('두 손을 모으고 기도합니다',5500);const P=a.g.position,f=a.g.rotation.y;frame(P,{x:P.x+Math.sin(f)*1.5,z:P.z+Math.cos(f)*1.5},f,{b:[-.75,-1.1,-.5,-1.6],d:3.3,t:4.6,y:1,k:.3})}},{t:1.1,y:1,p:.2},{t:4.4},{run:a=>{if(a.me){shot=null;bell(494)}}},{t:1,y:0,p:0}],
 item:(a,it)=>it?[{run:a=>a.hold(it)},{to:[rnd(-1.3,1.3),-1.95]},{face:N},{t:.6,p:.42,a:1.35},{run:a=>{a.item.clear();if(a.me)putItem(it)}},{t:.6},{t:.6,p:0,a:0}]:[]
};
const FACEB=board.rotation.y+N;
act.board=()=>[{to:bx(-1.95,.85)},{face:FACEB-.5}];
act.note=()=>[{run:a=>a.hold('note')},{to:bx(rnd(-.5,.5),.6)},{face:FACEB},{t:.6,a:2.3},{t:.5},{run:a=>{a.item.clear();if(a.me)bell(784)}},{t:.6,a:0},{t:.5},{to:bx(-1.95,.85)},{face:FACEB-.5}];
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xAC00;return c>=0&&c<11172&&c%28?a:b};
const WAIT='아직 연결 중입니다. 잠시 뒤에 다시 해 주세요';
const seated=(a,k)=>k==='wave'&&a.pose.s>.5;
function gave(k,msg){if(cloud()){const p=cur;api.tribute(p.id,k).then(s=>{applyState(s,p);room?.tell();say(msg);bell(k==='flower'?660:494)}).catch(e=>say(why(e)));return}if(!store.gift(g=>g[k]=(g[k]||0)+1)){say(WAIT);return}say(msg);bell(k==='flower'?660:494)}
function giveCandle([x,z]){const ok=()=>{say('촛불을 밝혔습니다');bell(494)};if(cloud()){const p=cur;api.candle(p.id,x,z).then(s=>{applyState(s,p);room?.tell();ok()}).catch(e=>say(why(e)));return}if(!store.gift(g=>{g.candle=(g.candle||0)+1;g.spots=[...(g.spots||[]),[x,z,Date.now()]].slice(-12)})){say(WAIT);return}ok()}
function putItem(it){const out=swapOut?.add===it.id?swapOut.out:null;swapOut=null;if(cloud()){const p=cur;api.place(p.id,it.id,out).then(s=>{applyState(s,p);room?.tell();say(`${it.name}${josa(it.name,'을','를')} 상에 올렸습니다`);bell(587)}).catch(async e=>{if(e.code==='table_full'||e.code==='guarded'){applyState(await api.state(p.id),p);if(cur===p)askSwap(it)}if(e.code!=='table_full')say(why(e))});return}if(!counts.items[it.id]&&onTable().length>=LIMIT){askSwap(it);return}if(!store.gift(g=>{g.items={...g.items,[it.id]:Math.max(Date.now(),(down[it.id]||0)+1)}})){say(WAIT);return}say(`${it.name}${josa(it.name,'을','를')} 상에 올렸습니다`);bell(587)}

/* ---------- 소리 ---------- */
/* 이 페이지를 위해 만든 곡: 밝은 장조 화음을 멀리서 부르는 합창처럼 깔고, 하프가 오르내리고, 유리종이 가락을 친다. 16마디가 한 바퀴 */
let ac,out,on=false,timer=0,nextBar=0,bar=0;
const hz=m=>440*2**((m-69)/12), BAR=8;
/* [낮은음, 합창 네 음] */
const CH=[[38,57,62,66,69],[38,59,62,67,71],[42,57,62,66,69],[43,59,62,66,69],[49,57,61,64,69],[42,57,62,66,74],[43,59,62,66,71],[45,57,62,64,69],[43,62,66,69,73],[43,61,64,69,73],[42,62,66,69,74],[45,62,66,69,74],[43,59,62,67,74],[42,57,62,66,69],[45,57,62,64,69],[45,57,61,64,69]];
/* 유리종 가락 [박, 음]. 한 마디는 8박 */
const ME=[[[0,78],[2,81],[4,86]],[[0,83],[3,81],[5,79]],[[0,81],[2,78],[4,74]],[[0,78],[3,76],[5,78]],[[0,76],[2,81],[4,85]],[[0,86],[3,81]],[[0,83],[2,81],[4,78],[6,76]],[[0,76],[4,81]],[[0,85],[2,86],[4,90]],[[0,88],[3,85],[5,81]],[[0,86],[2,81],[4,78]],[[0,81],[4,86]],[[0,83],[2,86],[4,91]],[[0,90],[3,86],[5,81]],[[0,88],[2,86],[4,81]],[[0,85],[4,88]]];
/* 하프가 화음을 타고 오르내리는 순서. -1은 쉼 */
const HARP=[0,1,2,3,4,5,6,7,6,5,-1,4,3,-1,2,-1];
function chain0(c){const m=c.createGain();m.gain.value=0;const lim=c.createDynamicsCompressor();lim.threshold.value=-14;m.connect(lim).connect(c.destination);
 /* 높은 천장에 퍼지는 듯한 6초 울림 */
 const len=c.sampleRate*6|0,ir=c.createBuffer(2,len,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let l=0;for(let i=0;i<len;i++){const t=i/len,f=.72-.5*t;l+=((Math.random()*2-1)-l)*f;d[i]=l*(1-t)**2.4*Math.min(1,i/2600)}}
 const rev=c.createConvolver();rev.buffer=ir;const low=c.createBiquadFilter(),wet=c.createGain();low.type='highpass';low.frequency.value=170;wet.gain.value=1;rev.connect(low).connect(wet).connect(m);
 const dl=c.createDelay(2),fb=c.createGain(),df=c.createBiquadFilter();dl.delayTime.value=BAR/16*1.5;fb.gain.value=.34;df.frequency.value=2600;dl.connect(df).connect(fb).connect(dl);df.connect(rev);
 return{m,rev,dl}}
/* 줄이나 종을 한 번 울린다. parts: [배음, 세기, 길이] */
function pluck(c,o,t,m,v,parts,at,pan){const g=c.createGain(),p=c.createStereoPanner();g.gain.value=v;p.pan.value=pan;g.connect(p);p.connect(o.m);p.connect(o.rev);p.connect(o.dl);
 for(const [k,a,d] of parts){const s=c.createOscillator(),e=c.createGain();s.frequency.value=hz(m)*k;s.detune.value=rnd(-3,3);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(a,t+at);e.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(e).connect(g);s.start(t);s.stop(t+d+.05)}}
const harp0=(c,o,t,m,v)=>pluck(c,o,t,m,v,[[1,1,2.6],[2,.42,1.5],[3,.16,.8],[4,.07,.45]],.006,clamp((m-66)/40,-.5,.5));
const bell0=(c,o,t,m,v)=>pluck(c,o,t,m,v,[[1,1,4.2],[2,.18,2.6],[2.76,.1,1.4],[5.4,.03,.5]],.02,Math.sin(m)*.35);
/* 합창: 톱니파를 "아" 소리의 울림대 세 곳만 통과시키고, 숨 쉬듯 천천히 커졌다 작아진다 */
function choir0(c,o,t,ch,v){const g=c.createGain(),end=t+BAR*1.5,mix=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+BAR*.42);g.gain.setValueAtTime(v,t+BAR*.8);g.gain.linearRampToValueAtTime(0,end);
 const vib=c.createOscillator(),va=c.createGain();vib.frequency.value=4.6;va.gain.setValueAtTime(0,t);va.gain.linearRampToValueAtTime(7,t+BAR*.5);vib.connect(va);vib.start(t);vib.stop(end);
 for(const [f,q,a] of[[640,2.2,1],[1080,3.5,.5],[2750,5,.16]]){const b=c.createBiquadFilter(),h=c.createGain();b.type='bandpass';b.frequency.value=f;b.Q.value=q;h.gain.value=a;mix.connect(b).connect(h).connect(g)}
 const lo=c.createBiquadFilter(),lg=c.createGain();lo.frequency.value=480;lg.gain.value=.32;mix.connect(lo).connect(lg).connect(g);
 ch.slice(1).forEach((m,i)=>{for(const d of[-9,8]){const s=c.createOscillator(),p=c.createStereoPanner();s.type='sawtooth';s.frequency.value=hz(m);s.detune.value=d+rnd(-3,3);va.connect(s.detune);p.pan.value=(i-1.5)*.22+Math.sign(d)*.25;s.connect(p).connect(mix);s.start(t);s.stop(end)}});
 const dry=c.createGain();dry.gain.value=.45;g.connect(dry).connect(o.m);g.connect(o.rev);
 /* 낮은음과, 아주 높은 곳에서 반짝이는 음 */
 for(const [m,a] of[[ch[0],.055],[ch[0]+12,.03],[ch[3]+24,.0045],[ch[4]+24,.0035]]){const s=c.createOscillator(),e=c.createGain();s.frequency.value=hz(m);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(a,t+BAR*.4);e.gain.setValueAtTime(a,t+BAR*.8);e.gain.linearRampToValueAtTime(0,t+BAR*1.35);s.connect(e);e.connect(o.m);e.connect(o.rev);s.start(t);s.stop(t+BAR*1.4)}}
function playBar(c,o,n,t){const k=n%16,ch=CH[k],soft=Math.floor(n/16)%3===2,H=[ch[0]+12,...ch.slice(1),...ch.slice(1,4).map(m=>m+12)].sort((a,b)=>a-b);
 choir0(c,o,t,ch,.072);
 HARP.forEach((q,i)=>{if(q>=0&&!(soft&&i%2))harp0(c,o,t+i*BAR/16+rnd(0,.025),H[q],.052*(i%4?.8:1)+rnd(-.005,.005))});
 if(!soft||k%2===0)ME[k].forEach(([b,m])=>bell0(c,o,t+b*BAR/8+rnd(0,.03),m,.064+rnd(-.006,.006)))}
/* 빗소리: 실제로 녹음한 빗방울 소리(CC0)를 18초씩 이어 돌린다. 파일 앞뒤 0.1초는 이음매가 어긋나지 않게 둔 여유다. 음악과 따로 나가서 음악에 묻히지 않는다 */
let rainG=null;
const rainFile=()=>fetch(rainUrl).then(r=>r.arrayBuffer());
function rainBus(c){const f=c.createBiquadFilter(),g=c.createGain();f.frequency.value=7500;f.Q.value=.3;g.gain.value=0;f.connect(g).connect(c.destination);g.ready=rainFile().then(d=>c.decodeAudioData(d)).then(b=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.1;s.loopEnd=18.1;s.connect(f);s.start(0,.1+Math.random()*17)}).catch(()=>{});return g}
function rainSound(){if(!ac)return;const v=on&&outdoors()?wx.rain*.7:0;if(!rainG){if(!v)return;rainG=rainBus(ac)}rainG.gain.setTargetAtTime(v,ac.currentTime,v?.7:on?.35:.06)}
function plan(){rainSound();while(nextBar<ac.currentTime+1.5){playBar(ac,out,bar++,nextBar);nextBar+=BAR}}
function music(v){on=v;
 if(v){if(!ac){ac=new AudioContext();out=chain0(ac);nextBar=ac.currentTime+.15}ac.resume();if(nextBar<ac.currentTime)nextBar=ac.currentTime+.1;clearInterval(timer);timer=setInterval(plan,400);plan()}
 if(!ac)return;const g=out.m.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v?.9:0,t+(v?2.5:.25));rainSound();if(!v){clearInterval(timer);setTimeout(()=>{if(!on)ac.suspend()},400)}}
function bell(f){if(on)bell0(ac,out,ac.currentTime+.01,Math.round(69+12*Math.log2(f/440)),.1)}
/* 소리는 켜진 상태가 기본이고, 끄면 다음에 들어올 때도 꺼져 있다. 단추 그림은 언제나 고른 상태(mute)를 보여 준다.
   브라우저는 화면을 누르기 전에는 소리를 막으므로, 실제로 소리가 날 때까지 누를 때마다 다시 시작해 본다 */
let mute=!!load('petfun.mute',false);const START=['pointerup','click','keydown'],begun=()=>{for(const t of START)removeEventListener(t,start0,true)};
const drawSound=()=>{const t=mute?'소리 켜기':'소리 끄기';$('sound').classList.toggle('off',mute);$('sound').title=t;$('sound').setAttribute('aria-label',t)};
function start0(e){if(mute||e?.target?.closest?.('#sound'))return;if(!on)music(true);else ac.resume();if(ac.state==='running')begun();else ac.resume().then(begun,()=>{})}
for(const t of START)addEventListener(t,start0,true);drawSound();
$('sound').onclick=()=>{mute=!mute;save('petfun.mute',mute);drawSound();music(!mute)};
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden||!on?ac.suspend():ac.resume()});

/* ---------- 저장: 공유 저장소가 있으면 함께, 없으면 이 기기에만 ---------- */
const ZERO={flower:0,candle:0,items:{}};
/* 물품은 올린 시각을 저장한다. 상에서 내린 시각(down)보다 뒤에 올린 것만 상에 보인다 */
let down={},raw=[];const sampleDown={};
const recount=()=>drawGifts(total(raw));
const total=(list)=>{raw=list;const c={flower:0,candle:0,items:{},first:{},guard:{},spots:[]};for(const v of list){for(const k of['flower','candle'])c[k]+=clamp(Number(v[k])||0,0,999);if(Array.isArray(v.spots))c.spots.push(...v.spots.filter(okSpot).slice(-12));for(const i in v.items||{}){const t=Number(v.items[i])||0;if(t>(down[i]||0)){c.items[i]=(c.items[i]||0)+1;c.first[i]=Math.min(c.first[i]??1e15,t);if(v.who&&v.who===cur.by)c.guard[i]=true}}}return c};
/* 견본은 서버 없이 여는 연습 모드에서만 보인다. 서버에서는 보리도 등록된 빈소다 */
const demo=()=>settled&&!api;
const SAMPLE={id:'sample',name:'보리',kind:'dog',color:'cream',from:'2012-04-05',to:'2026-11-20',line:'산책이라는 말을 제일 잘 알아듣던 아이',place:'in',sample:true};
const sampleL=[['보리야, 거기서는 목줄 없이 실컷 뛰어.','cream'],['네가 좋아하던 공원 벤치에 오늘도 앉았다 왔어.','sky'],['현관문 소리만 나면 네가 뛰어올 것 같아.','pink'],['고구마 삶을 때마다 네 생각이 나.','green'],['우리 가족이 되어 줘서 고마워.','white']].map(([text,color],i)=>({id:'s'+i,nick:['산책 친구','옆집 이모','누나','동네 형','엄마'][i],text,color,at:0}));
/* 서버에 연결되어 있고 예시 빈소가 아닐 때 */
const cloud=()=>!!api&&!cur.sample;
function applyState(s,p=cur){if(cur!==p||zone!=='room')return;const c={flower:s.flower,candle:s.candle,items:{},first:{},guard:{},mine:{},spots:(s.spots||[]).filter(okSpot)};for(const i of s.items){c.items[i.item]=i.count;c.first[i.item]=i.first;if(i.guarded)c.guard[i.item]=true;if(i.mine)c.mine[i.item]=true}drawGifts(c)}
const newId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sess=load('petfun.sess',null)||newId();save('petfun.sess',sess);
let api=null,room=null,uid=null,editor=false,settled=false,pets=[],given=[],reqs=[],sampleMine={flower:0,candle:0,items:{}},swapOut=null;
const sampleBase=[{flower:18,candle:8,items:{bowl:1,sweet:2,ball:3,leash:4,bone:5}},{items:{sweet:7,ball:8,doll:6}}],myItems=()=>{if(cloud())return counts.mine||{};const m=(cur.sample?sampleMine:loc.gifts[cur.id])?.items||{};return Object.fromEntries(Object.entries(m).filter(([i,t])=>t>(down[i]||0)))};
const loc={pets:[],letters:[],gifts:{},items:[],reqs:[],tables:{},zoo:[],things:[],...load('petfun.local',{})};
const keep=()=>save('petfun.local',loc);
/* 보호자가 올린 물품은 보호자와 관리자만 내릴 수 있다 */
const locked=id=>!!counts.guard[id]&&!mayManage(cur);
const store={
 async savePet(id,p,photo){if(api)return api.addPet(id,p,photo);if(photo)p.data=photo.toDataURL('image/jpeg',.8);loc.pets.unshift({id,...p});if(!keep()){loc.pets.shift();throw{code:'full'}}pets=[...loc.pets];drawPets();return{pet:{id,...p},lost:false}},
 async delPet(p){if(api)return api.removePet(p);loc.pets=loc.pets.filter(x=>x.id!==p.id);keep();pets=[...loc.pets];drawPets()},
 gift(f){if(cur.sample){f(sampleMine);drawGifts(total([...sampleBase,sampleMine]));return true}
  if(!settled)return false;const g=loc.gifts[cur.id]={...ZERO,...loc.gifts[cur.id]};f(g);keep();drawGifts(total([g]));return true},
 async takeBack(id){if(cloud()){const p=cur;applyState(await api.unplace(p.id,id),p);room?.tell()}else if(!this.gift(g=>{g.items={...g.items};delete g.items[id]}))throw{code:'wait'}},
 async takeDown(id){if(locked(id))throw{code:'guard'};if(cloud()){swapOut={add:swapFor?.id,out:id};return}const p=cur,t=Math.max(Date.now(),...raw.map(v=>Number(v.items?.[id])||0));if(p.sample)sampleDown[id]=t;else{(loc.tables[p.id]??={})[id]=t;keep()}down={...down,[id]:t};recount()},
 async put(col,id,v){if(api){if(col==='items')await api.saveItem(id,v);else if(col==='animals')await api.saveAnimal(id,v);else if(v.status==='wait')await api.request(v);else await api.answer(id,v.status);return}const k=col==='items'?'items':col==='animals'?'zoo':'reqs';loc[k]=[{id,...v},...loc[k].filter(x=>x.id!==id)];if(!keep()){loc[k].shift();throw{code:'full'}}given=loc.items;reqs=loc.reqs;zoo=loc.zoo;drawAll();if(k==='zoo')zooChanged()},
 async drop(col,id){if(api)return col==='animals'?api.removeAnimal(id):api.removeItem(id);if(col==='animals'){zoo=loc.zoo=loc.zoo.filter(x=>x.id!==id);keep();zooChanged();return}loc.items=loc.items.filter(x=>x.id!==id);keep();given=loc.items;drawAll()},
 async setTime(v){if(api)await api.setTime(v);else save('petfun.shift',v)},
 async setGuards(p,guards){if(p.sample)return;if(api)return api.setGuards(p.id,guards);const q=loc.pets.find(x=>x.id===p.id);if(q){q.guards=guards;keep()}},
 async setKind(p,kind,color){if(p.sample)return;if(api)return api.setKind(p.id,kind,color);const q=loc.pets.find(x=>x.id===p.id);if(q){q.kind=kind;q.color=color;keep()}},
 /* no가 없으면 서버가 가장 앞의 빈자리를 준다 */
 async move(p,pl,no){if(api)no=await api.move(p.id,pl,no);else{no??=freeNo(pl);const q=loc.pets.find(x=>x.id===p.id);q.place=pl;q.no=no;keep()}const q=pets.find(x=>x.id===p.id);if(q){q.place=pl;q.no=no}},
 async letter(l){if(cloud()){const p=cur;await api.addLetter(p.id,l);room?.tell();await readLetters(p);return}const id=newId();if(cur.sample){sampleL.unshift({id,...l});drawLetters(sampleL);return}loc.letters.unshift({id,pet:cur.id,...l});keep();drawLetters(loc.letters.filter(x=>x.pet===cur.id))},
 async addThing(p,v,c){if(cloud()){const it=await api.addThing(newId(),p.id,v.name,c);room?.tell();return it}const it={id:newId(),...v};it.data=c.toDataURL('image/jpeg',.7);if(p.sample)sampleT.unshift(it);else{loc.things.unshift(it);if(!keep()){loc.things.shift();throw{code:'full'}}}return it},
 async dropThing(i){if(cloud()){await api.removeThing(i);room?.tell()}else{if(sampleT.includes(i))sampleT.splice(sampleT.indexOf(i),1);else{loc.things=loc.things.filter(x=>x.id!==i.id);keep()}}},
 async unletter(n){if(cloud()){const p=cur;await api.removeLetter(n.id);room?.tell();await readLetters(p)}else if(cur.sample){sampleL.splice(sampleL.indexOf(n),1);drawLetters(sampleL)}else{loc.letters=loc.letters.filter(x=>x!==n);keep();drawLetters(loc.letters.filter(x=>x.pet===cur.id))}},
 async addFrame(p,c){if(api&&!p.sample)return api.addFrame(p,c);const l=[...framesOf(p),c.toDataURL('image/jpeg',.7)];if(p.sample)return l;const q=loc.pets.find(x=>x.id===p.id),was=q.frames;q.frames=l;if(!keep()){q.frames=was;throw{code:'full'}}return l},
 async dropFrame(p,f){if(api&&!p.sample)return api.dropFrame(p,f);const l=framesOf(p).filter(x=>x!==f);if(!p.sample){loc.pets.find(x=>x.id===p.id).frames=l;keep()}return l},
 async setPhoto(p,c){if(p.sample){p.data=c.toDataURL('image/jpeg',.8);return}if(api){p.photo=await api.setPhoto(p,c);return}const q=loc.pets.find(x=>x.id===p.id),was=q.data;q.data=c.toDataURL('image/jpeg',.8);if(!keep()){q.data=was;throw{code:'full'}}p.data=q.data}
};
const readThings=async p=>{const l=await api.things(p.id);if(cur===p&&zone==='room')things=l};
const readLetters=async p=>{const l=await api.letters(p.id);if(cur===p&&zone==='room')drawLetters(l)};
const WHY={guard:'보호자가 올린 물품은 보호자와 관리자만 내릴 수 있습니다',guarded:'보호자가 올린 물품은 보호자와 관리자만 내릴 수 있습니다',too_many:'너무 자주 보냈습니다. 잠시 뒤에 다시 해 주세요',login_required:'접속이 끊겼습니다. 새로고침해 주세요',bad_item:'지금은 제공하지 않는 물품입니다',not_found:'지워진 빈소입니다',bad_key:'맞는 보호자 번호가 없습니다. 다시 확인해 주세요',denied:'권한이 없습니다',floor_full:'실내 빈소가 10층까지 모두 찼습니다. 야외 빈소를 골라 주세요',taken:'그 사이 다른 아이가 들어온 자리입니다',full:'저장 공간이 가득 찼습니다',frames_full:'작은 액자는 8개까지 걸 수 있습니다',wait:WAIT,photo:'사진을 올리지 못했습니다'};
const why=e=>WHY[e?.code]||'저장하지 못했습니다. 잠시 뒤에 다시 해 주세요';
function watch(){swapFor=swapOut=null;const p=cur;things=p.sample?sampleT.slice():api?[]:loc.things.filter(x=>x.pet===p.id);down=p.sample?sampleDown:loc.tables[p.id]||{};
 if(p.sample){drawGifts(total([...sampleBase,sampleMine]));drawLetters(sampleL);return}
 if(!api){drawGifts(total([loc.gifts[p.id]||{}]));drawLetters(loc.letters.filter(x=>x.pet===p.id));return}
 drawGifts(total([]));drawLetters([]);reload(p)}
const reload=async p=>{try{const [s]=await Promise.all([api.state(p.id),readLetters(p),readThings(p)]);applyState(s,p);if(cur===p)drawThings()}catch(e){if(cur===p)say('빈소를 불러오지 못했습니다. 연결을 확인해 주세요')}};

/* ---------- 화면 ---------- */
const el=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o);e.append(...k);return e};
const day=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?s.replaceAll('-','. '):'';
const span=p=>[day(p.from),day(p.to)].some(Boolean)?`${day(p.from)} ~ ${day(p.to)}`:'';
const photoUrl=p=>p.data||(api&&p.photo?api.photoUrl(p.photo):null);
const isMine=p=>!p.sample&&(!api||!!p.by&&p.by===uid||api.mine.has(p.id));
/* 자리 번호: 실내는 1~120(한 층에 12곳, 10층), 야외는 1번부터 끝없이. 겹치거나 없으면 가장 앞의 빈자리를 준다. 예시 빈소는 0번 */
const INMAX=PER*FLOORS,placeOf=p=>p.place==='in'?'in':'out';
let rooms={in:new Map(),out:new Map()},hidden=null;
const freeNo=pl=>{let n=1;while(rooms[pl].has(n))n++;return pl==='in'&&n>INMAX?0:n};
/* 야외는 기본 50곳. 다 차면 10곳씩 더 펼쳐진다 */
const fieldCap=()=>Math.max(FBASE,Math.ceil((Math.max(0,...rooms.out.keys())+1)/FROW)*FROW);
function number(){pets.sort((a,b)=>(a.at||0)-(b.at||0)||(a.id<b.id?-1:1));rooms={in:new Map(),out:new Map()};SAMPLE.room=0;const rest=[];for(const p of pets){const m=rooms[placeOf(p)];if(Number.isInteger(p.no)&&p.no>0&&p.no<=(placeOf(p)==='in'?INMAX:9999)&&!m.has(p.no)){m.set(p.no,p);p.room=p.no}else rest.push(p)}for(const p of rest){const n=freeNo(placeOf(p));p.room=n;if(n)rooms[placeOf(p)].set(n,p)}}
const inName=n=>`${Math.ceil(n/PER)}${String((n-1)%PER+1).padStart(2,'0')}호`;
const spotName=(pl,n)=>!n?'자리 배정 전':pl==='in'?inName(n):`야외 ${n}번`;
const roomName=p=>p.sample?'':spotName(placeOf(p),p.room);
const faceOf=p=>{const f=el('span',{className:'face'}),u=photoUrl(p);f.style.backgroundImage=`url("${u||(p.thumb??=picture(p).toDataURL('image/jpeg',.8))}")`;return f};
function drawPets(){number();drawRoster();const my=pets.filter(isMine),others=pets.filter(p=>!isMine(p));$('allNote').textContent=api?`빈소 ${pets.length}곳이 있습니다. 고르면 바로 들어갑니다.`:settled?'지금은 이 기기에만 저장됩니다.':'등록된 아이들을 불러오는 중입니다.';
 const row=p=>{const b=el('button',{},faceOf(p),el('span',{},el('strong',{textContent:p.name}),el('small',{textContent:[roomName(p),kindName(p.kind)].filter(Boolean).join(' · ')}),el('small',{textContent:span(p)})));b.setAttribute('aria-current',zone==='room'&&cur?.id===p.id);b.onclick=()=>{show();tryVisit(p)};return el('li',{},b)};
 $('pets').replaceChildren(...(my.length?[el('li',{},el('h3',{textContent:'내 반려동물'})),...my.map(row)]:[]),...(others.length||demo()?[el('li',{},el('h3',{textContent:'다른 반려동물'}))]:[]),...others.map(row),...(demo()?[row(SAMPLE)]:[]));drawHall()}
/* 문패와 사진. 복도와 바깥 정원이 같은 그림을 쓴다 */
let hallNo=0,fieldRow=-1;
const plate=(q,k=1)=>img=>paint(528*k,784*k,(g)=>{g.scale(k,k);const w=528,h=784;g.fillStyle='#fffaf0';g.fillRect(0,0,w,h);const W0=w-48,H0=540,s=Math.max(W0/img.width,H0/img.height);g.save();g.beginPath();g.rect(24,24,W0,H0);g.clip();g.drawImage(img,24+(W0-img.width*s)/2,24+(H0-img.height*s)/2,img.width*s,img.height*s);g.restore();g.textAlign='center';g.textBaseline='middle';g.fillStyle='#3b2519';g.font='700 76px "Gowun Batang",serif';g.fillText(q.name,w/2,634,490);g.font='28px "Gowun Dodum",sans-serif';g.fillText(span(q)||kindName(q.kind),w/2,guardsOf(q).length?694:706,490);if(guardsOf(q).length){g.font='26px "Gowun Dodum",sans-serif';g.fillText('보호자 '+guardsOf(q).join(', '),w/2,740,490);g.font='28px "Gowun Dodum",sans-serif'}if(isMine(q)){g.fillStyle='#ffbd8f';g.fillRect(24,24,170,58);g.fillStyle='#3b2519';g.fillText('우리 아이',109,54)}});
const setPlate=(d,key,q,k)=>{const f=plate(q,k),put=img=>{if(d.key!==key)return;d.em.map?.dispose();d.em.map=f(img);d.em.needsUpdate=true};put(picture(q));photoOf(q,put)};
/* 보호자 이름은 6명까지. 보이는 이름일 뿐이고 권한은 등록한 계정에 있다 */
const guardsOf=p=>(Array.isArray(p?.guards)?p.guards:[]).map(x=>String(x).trim().slice(0,12)).filter(Boolean).slice(0,6);
const drawGuards=()=>{const g=guardsOf(cur);$('guards').textContent=g.length?'보호자 '+g.join(', '):''};
function guardBox(id){const box=$(id),list=el('div',{className:'names'}),more=el('button',{type:'button',className:'quiet',textContent:'보호자 더하기'}),fit=()=>{more.hidden=list.children.length>=6};
 const add=(v='',f)=>{const i=el('input',{maxLength:12,value:v,autocomplete:'off',placeholder:'예: 엄마'});i.setAttribute('aria-label','보호자 이름');const x=el('button',{type:'button',className:'quiet',textContent:'빼기'}),d=el('div',{},i,x);x.onclick=()=>{d.remove();if(!list.children.length)add();fit()};list.append(d);fit();if(f)i.focus()};
 more.onclick=()=>add('',true);box.replaceChildren(list,el('div',{},more));const set=l=>{list.replaceChildren();(l.length?l:['']).forEach(v=>add(v))};set([]);return{set,get:()=>guardsOf({guards:[...list.querySelectorAll('input')].map(i=>i.value)})}}
const guardF=guardBox('f-guards'),guardC=guardBox('c-guards');
$('c-ggo').onclick=async()=>{const p=mp,g=guardC.get(),b=$('c-ggo');b.disabled=true;try{await store.setGuards(p,g);for(const o of copies(p))o.guards=g;if(mp===p)guardC.set(g);drawGuards();drawPets();say(g.length?'보호자 이름을 저장했습니다':'보호자 이름을 비웠습니다')}catch(x){say(why(x),6000)}b.disabled=false};
const petKey=q=>[guardsOf(q),q.id,q.name,q.kind,q.color,q.photo,q.data?.length,q.from,q.to,isMine(q),framesOf(q)].join('|');
const floorCount=f=>[...rooms.in.keys()].filter(n=>Math.ceil(n/PER)===f+1).length;
function drawHall(){hallNo=clamp(hallNo,0,FLOORS-1);UPPER.visible=hallNo>0;EXIT.visible=hallNo===0;
 if(liftM.f!==hallNo){liftM.f=hallNo;liftM.map?.dispose();liftM.map=paint(256,124,(g,w,h)=>{g.fillStyle='#22201f';g.fillRect(0,0,w,h);g.fillStyle='#ffc46b';g.font='700 78px "Gowun Dodum",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(`${hallNo+1}층`,w/2,h/2+4)});liftM.needsUpdate=true}
 slots.forEach((d,i)=>{const ex=i===PER;d.no=ex?0:hallNo*PER+i+1;d.g.visible=!ex||hallNo===0&&demo();const p=ex?demo()?SAMPLE:null:rooms.in.get(d.no),q=p&&p.id!==hidden?p:null;d.pet=q;const key=(q?petKey(q):'x')+d.no;if(d.key===key)return;d.key=key;
  d.bm.map?.dispose();d.bm.map=paint(512,192,(g,w,h)=>{g.fillStyle=q?'#fff6e2':'#d8cfbf';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.fillStyle=q?'#3b2519':'#7d7263';g.font='34px "Gowun Dodum",sans-serif';if(d.no)g.fillText(inName(d.no),w/2,42);g.font='700 74px "Gowun Batang",serif';g.fillText(q?q.name:'비어 있음',w/2,d.no?120:98,470)});d.bm.needsUpdate=true;
  d.ez.visible=d.fl.visible=!!q;d.leaf.forEach(l=>l.children[1].material.emissiveIntensity=q?.45:0);hangSmall(d.wall4,q,[1.12,1.5].flatMap(x=>[1.98,1.52].map(y=>[d.s*x,y])).sort((a,b)=>Math.abs(a[0])-Math.abs(b[0])),.62);if(q)setPlate(d,key,q,1)});
 $('floorList').replaceChildren(...Array.from({length:FLOORS},(_,k)=>{const f=FLOORS-1-k,b=el('button',{type:'button',onclick:()=>{show();fade(()=>{hallNo=f;toHall()})}},el('span',{textContent:`${f+1}층`}),el('span',{textContent:floorCount(f)>=PER?'꽉 참':`${floorCount(f)} / ${PER}`}));b.setAttribute('aria-current',zone==='hall'&&f===hallNo);return b}),el('button',{type:'button',onclick:()=>{show();fade(()=>toField())}},el('span',{textContent:'바깥 정원 (야외 빈소)'}),el('span',{textContent:`${rooms.out.size} / ${fieldCap()}`})));
 liftSay();if(zone==='hall')$('line').textContent=`${hallNo+1}층 · 빈소 ${floorCount(hallNo)}곳`;
 if(zone==='field'){$('line').textContent=`바깥 정원 · 빈소 ${rooms.out.size}곳`;drawField(true)}}
/* 자리 하나의 기둥과 꽃 */
function dress3(k){const d=sites[k],q=d.pet&&!d.veil,{x,z}=d;D.rotation.set(0,0,0);d.pic.visible=!!q;d.tag.visible=!d.veil;
  for(const s of[0,1]){D.position.set(x+(s?.9:-.9),.88,z-.12);D.scale.setScalar(q?1:0);D.updateMatrix();postI.setMatrixAt(k*2+s,D.matrix)}
  for(let i=0;i<AF+5;i++){const a=i/(AF-1)*N;if(i<AF){D.position.set(x+Math.cos(a)*.92,1.3+Math.sin(a)*.98+(i%3)*.03,z-.1+Math.cos(i*1.7)*.05);D.rotation.set(1.25,i*2.4,0,'XZY');D.scale.setScalar(q?.15+(i%4)*.02:0)}else{D.position.set(x+(i-AF-2)*.24,.13,z+.3+(i%2)*.1);D.rotation.set(.4,i*2.4,0,'XZY');D.scale.setScalar(q?.13:0)}D.updateMatrix();archF.setMatrixAt(k*(AF+5)+i,D.matrix)}}
/* 방문자와 카메라 사이를 가리는 자리는 잠깐 숨긴다 */
function veil(P){let ch=false;const ax=P.x,az=P.z,bx1=cam.position.x-ax,bz=cam.position.z-az,L=bx1*bx1+bz*bz;sites.forEach((d,k)=>{if(!d.no)return;const t=clamp(((d.x-ax)*bx1+(d.z-az)*bz)/L,0,1.12),on=t>.1&&Math.hypot(d.x-ax-bx1*t,d.z-az-bz*t)<1.55;if(on!==d.veil){d.veil=on;dress3(k);ch=true}});if(ch)postI.instanceMatrix.needsUpdate=archF.instanceMatrix.needsUpdate=true}
/* 지금 서 있는 곳에서 가까운 8줄만 그린다 */
function drawField(force){const row=clamp(Math.round((-3-me.g.position.z)/FGAP)+1,0,1e4);if(!force&&row===fieldRow)return;fieldRow=row;const cap=fieldCap(),from=Math.max(0,row-2);
 for(let k=0;k<NS;k++){const rw=Math.floor(k/FROW),r0=from+((rw-from%SHOWN)+SHOWN)%SHOWN,no=r0*FROW+k%FROW+1,d=sites[k],live=no<=cap,p=live?rooms.out.get(no):null,q=p&&p.id!==hidden?p:null,x=siteX(no),z=siteZ(no);d.no=live?no:0;d.pet=q;d.x=x;d.z=z;d.g.visible=live;d.g.position.set(x,.03,z);d.tag.position.set(q?.78:0,0,q?.42:0);
  d.veil=false;dress3(k);D.rotation.set(0,0,0);D.position.set(x,.02,z);D.scale.setScalar(live?1:0);D.updateMatrix();padI.setMatrixAt(k,D.matrix);
  if(!live)continue;const nk='n'+no;if(d.nk!==nk){d.nk=nk;d.nm.map?.dispose();d.nm.map=paint(192,96,(g,w,h)=>{g.fillStyle='#fffaf0';g.fillRect(0,0,w,h);g.fillStyle='#3b2519';g.font='700 56px "Gowun Dodum",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(`${no}번`,w/2,h/2+3)});d.nm.needsUpdate=true}
  const key=q?petKey(q)+no:'';if(d.key===key)continue;d.key=key;hangSmall(d.wall4,q,[[-.66,1.32],[.66,1.32]],.5);if(q)setPlate(d,key,q,.6)}
 for(const t of[padI,postI,archF])t.instanceMatrix.needsUpdate=true}
/* ---------- 관리자: 시간 바꾸기 ---------- */
const TIMES={'새벽':DAY-PRE+3,'낮':135,'해 질 녘':625,'밤':735};
const phase=()=>isDawn()?'새벽':tod.u<560?'낮':tod.u<735?'해 질 녘':'밤';
function setShift(v){shift=Number.isFinite(v)?clamp(v,0,1e8):0;drawTime()}
function drawTime(){$('openTime').hidden=$('openRoster').hidden=!editor;$('openStats').hidden=!editor||!api;readTime();$('tmCells').replaceChildren(...Object.entries(TIMES).map(([n,u])=>{const b=el('button',{type:'button',textContent:n});b.setAttribute('aria-pressed',phase()===n);b.onclick=()=>jump(shift+(u-tod.u+DAY)%DAY,n);return b}));$('tmReset').hidden=!shift}
async function jump(v,n){if(!editor)return;readTime();for(const b of $('tmCells').children)b.disabled=true;try{await store.setTime(Math.round(v));setShift(Math.round(v));say(n?`시간을 ${n}${n==='낮'||n==='새벽'||n==='밤'||n==='해 질 녘'?'으로':'로'} 바꾸었습니다`:'원래 시간으로 되돌렸습니다')}catch(x){say(why(x));drawTime()}}
$('openTime').onclick=()=>{drawTime();show('time')};$('tmReset').onclick=()=>jump(0);
/* ---------- 캐릭터 꾸미기 ---------- */
const mirS=new T.Scene();mirS.add(new T.HemisphereLight('#fff','#d9c3ac',2.4));{const l=new T.DirectionalLight('#fff1dc',2.2);l.position.set(-1,2,3);mirS.add(l)}
const mirC=new T.PerspectiveCamera(24,260/340,.1,10),mirR=new T.WebGLRenderTarget(260,340,{samples:4});mirC.position.set(0,1.05,4);mirC.lookAt(0,.74,0);
function mirror(back){const p=me.g.parent,g=me.g,at=g.position.clone(),ry=g.rotation.y,um=me.um.visible,tm=R.toneMapping,b=new Uint8Array(260*340*4);me.um.visible=false;me.item.visible=false;mirS.add(g);g.position.set(0,0,0);g.rotation.y=back?N+.5:-.35;R.toneMapping=T.NoToneMapping;R.setRenderTarget(mirR);R.setClearColor(0,0);R.clear();R.render(mirS,mirC);R.readRenderTargetPixels(mirR,0,0,260,340,b);R.setRenderTarget(null);R.toneMapping=tm;p.add(g);g.position.copy(at);g.rotation.y=ry;me.um.visible=um;me.item.visible=true;return rgba(b,260,340).toDataURL()}
function setLook(v){me.dress({...me.look,...v});save('petfun.look',me.look);drawLook();sendMe(true)}
function drawLook(){const l=me.look;$('lkFront').src=mirror(false);$('lkBack').src=mirror(true);$('lkHair').replaceChildren(...Object.entries(HAIR).map(([k,n])=>{const b=el('button',{type:'button',textContent:n,onclick:()=>setLook({h:k})});b.setAttribute('aria-pressed',l.h===k);return b}));
 for(const [id,k,list] of[['lkHc','hc',HAIRC],['lkC','c',COATC]])$(id).replaceChildren(...list.map(([c,n])=>{const b=el('button',{type:'button',title:n,onclick:()=>setLook({[k]:c})});b.style.background=c;b.setAttribute('aria-label',n);b.setAttribute('aria-pressed',l[k].toLowerCase()===c);return b}));$('lk-hc').value=l.hc;$('lk-c').value=l.c}
$('openLook').onclick=()=>{drawLook();show('look')};$('lk-hc').oninput=e=>setLook({hc:e.target.value});$('lk-c').oninput=e=>setLook({c:e.target.value});
/* ---------- 관리자: 접속자 통계 ---------- */
const VIA={instagram:'인스타그램',kakao:'카카오톡',search:'검색',link:'다른 사이트',direct:'주소로 바로'};
/* 막대 하나마다 누를 수 있다. 값은 가장 큰 것과 고른 것만 적고, 나머지는 표에서 본다 */
function columns(box,l,tip){const top=Math.max(1,...l.map(x=>x.n)),peak=l.findIndex(x=>x.n===top);box.replaceChildren(...l.map((x,i)=>{const b=el('button',{type:'button',title:x.say},el('b',{textContent:i===peak&&x.n?x.n:''}),el('i'),el('small',{textContent:x.tick}));b.setAttribute('aria-label',x.say);b.children[1].style.height=x.n?Math.max(3,x.n/top*108)+'px':'0';b.onclick=b.onmouseenter=b.onfocus=()=>{for(const o of box.children)o.classList.toggle('on',o===b);tip.textContent=x.say};return b}))}
async function drawStats(){const n=+$('st-n').value,b=$('stGo');b.disabled=true;$('stTip').textContent='읽는 중입니다';try{const s=await api.stats(n),D=s.days,t=D.at(-1),md=d=>`${+d.slice(5,7)}/${+d.slice(8)}`,step=Math.ceil(n/7);
 $('stTiles').replaceChildren(...[[t.people,'오늘 들어온 기기'],[t.fresh,'그중 처음 온 기기'],[s.total,'지금까지 들어온 기기'],[s.mourners,'헌화, 촛불을 남긴 기기'],[s.pets,'빈소'],[s.letters,'쪽지']].map(([v,k])=>el('div',{},el('b',{textContent:v.toLocaleString('ko-KR')}),el('span',{textContent:k}))));
 columns($('stDays'),D.map((d,i)=>({n:d.people,tick:(D.length-1-i)%step?'':md(d.day),say:`${md(d.day)} ${d.people}대 (처음 ${d.fresh}대, 새 빈소 ${d.pets}곳)`})),$('stTip'));$('stTip').textContent=`오늘 ${t.people}대. 막대를 누르면 그날 숫자가 나옵니다`;
 columns($('stHours'),s.hours.map((c,h)=>({n:c,tick:h%6?'':h+'시',say:`${h}시부터 ${h+1}시 사이 ${c}대`})),$('stTip'));
 const v=Object.entries(s.via).sort((a,b)=>b[1]-a[1]),m=Math.max(1,...v.map(x=>x[1]));$('stVia').replaceChildren(...v.map(([k,c])=>{const i=el('i');i.style.width=c/m*100+'%';return el('li',{},el('span',{textContent:VIA[k]||k}),el('span',{},i),el('b',{textContent:c}))}));
 $('stTable').replaceChildren(el('tr',{},...['날짜','기기','처음','새 빈소'].map(x=>el('th',{textContent:x}))),...D.toReversed().map(d=>el('tr',{},...[md(d.day),d.people,d.fresh,d.pets].map(x=>el('td',{textContent:x})))))}catch(x){$('stTip').textContent=why(x)}b.disabled=false}
$('openStats').onclick=()=>{show('stats');$('stats').scrollTop=0;drawStats()};$('st-n').onchange=$('stGo').onclick=drawStats;
/* ---------- 관리자: 어디서든 전체 빈소 보기와 관리 ---------- */
let rsMax=40;
function drawRoster(){if($('roster').hidden)return;const q=$('rs-q').value.trim().toLowerCase(),pl=$('rs-pl').value,by=$('rs-by').value,all=pets.filter(p=>(!pl||placeOf(p)===pl)&&(!q||[p.name,roomName(p),kindName(p.kind),...guardsOf(p)].join(' ').toLowerCase().includes(q)));
 all.sort(by==='name'?(a,b)=>a.name.localeCompare(b.name,'ko'):by==='no'?(a,b)=>placeOf(a).localeCompare(placeOf(b))||(a.room||1e9)-(b.room||1e9):(a,b)=>(b.at||0)-(a.at||0));
 const n=pets.filter(p=>placeOf(p)==='in').length;$('rsNote').textContent=!pets.length?'아직 등록된 빈소가 없습니다.':q||pl?`${all.length}곳을 찾았습니다.`:`빈소 ${pets.length}곳 (실내 ${n}곳, 야외 ${pets.length-n}곳)`;
 $('rsList').replaceChildren(...all.slice(0,rsMax).map(p=>{const g=guardsOf(p),bt=(t,f,c='')=>el('button',{type:'button',className:c,textContent:t,onclick:f}),dl=bt('삭제',()=>erase(p,dl));return el('li',{},faceOf(p),el('span',{},el('strong',{textContent:p.name+(isMine(p)?' (내 반려동물)':'')}),el('small',{textContent:[roomName(p),kindName(p.kind)].join(' · ')}),el('small',{textContent:g.length?'보호자 '+g.join(', '):'보호자 이름 없음'}),el('small',{textContent:p.at?`등록 ${new Date(p.at).toLocaleDateString('ko-KR')}`:''})),el('div',{className:'acts'},bt('들어가기',()=>{show();tryVisit(p)},'go'),bt('관리',()=>manage(p,true)),bt('옮기기',()=>openMove(p)),dl))}));$('rsMore').hidden=all.length<=rsMax}
async function erase(p,b){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 삭제됩니다';setTimeout(()=>{if(b.isConnected&&!b.disabled){delete b.dataset.sure;b.textContent='삭제'}},4000);return}b.disabled=true;try{const here=zone==='room'&&cur.id===p.id;await store.delPet(p);pets=pets.filter(x=>x.id!==p.id);if(here){show();fade(()=>leaveTo(p))}else drawPets();say(`${p.name}의 빈소를 삭제했습니다`)}catch(x){say(why(x));b.disabled=false}}
const openRoster=()=>{show('roster');drawRoster()};
$('openRoster').onclick=()=>{rsMax=40;$('rs-q').value=$('rs-pl').value='';openRoster();$('roster').scrollTop=0};
$('rs-q').oninput=$('rs-pl').onchange=$('rs-by').onchange=()=>{rsMax=40;drawRoster()};$('rsMore').onclick=()=>{rsMax+=40;drawRoster()};
/* 빈소 하나 고치기. mp가 고치는 빈소이고, 그 안에 서 있지 않아도 된다 */
let mp=null,mpList=false;
const mpHere=p=>zone==='room'&&cur?.id===p.id,copies=p=>new Set([p,mpHere(p)?cur:p,pets.find(x=>x.id===p.id)||p]);
const mpDone=()=>mpList?openRoster():show();
const swapText=p=>$('swap').textContent=placeOf(p)==='in'?'야외로 바꾸기':'실내로 바꾸기';
function manage(p,list=false){mp=p;mpList=list;$('mpTitle').textContent=`${p.name}의 빈소 관리`;$('delBox').hidden=!!p.sample;$('mpNote').hidden=!p.sample;$('mpClose').textContent=list?'목록으로':'닫기';swapText(p);$('del').textContent='이 아이의 등록 지우기';$('del').disabled=false;delete $('del').dataset.sure;$('c-want').value='';$('keyBox').hidden=!api||!!p.sample;$('keyNew').textContent='새 번호로 바꾸기';delete $('keyNew').dataset.sure;drawKind();guardC.set(guardsOf(p));cropC.clear();show('manage');$('manage').scrollTop=0}
/* ---------- 부고 전하기: 빈소마다 있는 링크를 카카오톡으로 보내거나 복사한다 ---------- */
/* 앱 안의 브라우저처럼 클립보드가 막힌 곳에서는 예전 방식으로 복사한다 */
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch{}const a=el('textarea',{value:t,readOnly:true});a.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(a);a.select();a.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}
const KKEY=import.meta.env.VITE_KAKAO_JS_KEY||'',linkOf=p=>`${location.origin}/p/${p.id}`,ymd=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?`${+m[1]}년 ${+m[2]}월 ${+m[3]}일`:''};
$('pvKakao').hidden=!KKEY;let shPet=null,kk=null;
function obituary(p){const mine=isMine(p),g=guardsOf(p),d=ymd(p.to);return['부고','',`${mine?'우리 ':''}${p.name}${josa(p.name,'이','가')} ${d?d+' ':''}무지개다리를 건넜습니다.`,...(span(p)?[`(${span(p)})`]:[]),'',`흰나비 사진관 ${placeOf(p)==='in'?'실내 ':''}${roomName(p)}에 빈소를 차렸습니다.`,'꽃 한 송이, 촛불 하나로 함께해 주시면 고맙겠습니다.',...(g.length?['',`보호자 ${g.join(', ')}`]:[])].join('\n')}
/* 카카오 SDK는 이 화면을 열 때만 부른다. 키가 없으면 휴대폰의 공유 창을 쓴다 */
const kakao=()=>kk??=new Promise((ok,no)=>{const s=el('script',{src:'https://t1.kakaocdn.net/kakao_js_sdk/2.8.2/kakao.min.js',integrity:'sha384-zt/G7/KfaRQ9dT/QIkS0ujMtzouJqzuSJcXVQu50x0rl/+mD1dc70AeOejVbMD9E',crossOrigin:'anonymous'});s.onload=()=>{try{if(!Kakao.isInitialized())Kakao.init(KKEY);ok(Kakao)}catch(e){no(e)}};s.onerror=no;document.head.append(s)}).catch(()=>{kk=null;return null});
let kReady=null;
function openShare(p){shPet=p;const real=pets.find(x=>x.id===p.id)||p;$('shTitle').textContent=isMine(real)?`${p.name}의 부고 전하기`:`${p.name}의 빈소 알리기`;$('sh-text').value=obituary(real);const phone=!!navigator.share;$('shKakao').hidden=!KKEY&&!phone;$('shKakao').querySelector('span').textContent=KKEY?'카카오톡으로 보내기':'카카오톡 등 앱으로 보내기';$('shNote').textContent=KKEY||phone?'':'복사한 뒤 카카오톡 대화창에 붙여 넣으면 사진과 이름이 함께 보입니다.';$('shCopy').textContent='글과 링크 복사하기';$('shLink').textContent='링크만 복사하기';if(KKEY)kakao().then(k=>kReady=k);show('share');$('share').scrollTop=0}
$('openShare').onclick=()=>openShare(cur);$('keyShare').onclick=()=>keyPet&&openShare(keyPet);
const shText=()=>$('sh-text').value.trim(),shAll=()=>[shText(),linkOf(shPet)].filter(Boolean).join('\n\n');
$('shKakao').onclick=async()=>{const p=pets.find(x=>x.id===shPet.id)||shPet,u=linkOf(p),lk={mobileWebUrl:u,webUrl:u};
 if(kReady)try{kReady.Share.sendDefault({objectType:'feed',content:{title:`[부고] ${p.name}`,description:shText().replace(/^부고\s*/,'').replace(/\n{2,}/g,'\n'),imageUrl:photoUrl(p)||location.origin+'/og.jpg',link:lk},buttons:[{title:'조문하러 가기',link:lk}]});return}catch{}
 if(navigator.share)try{await navigator.share({title:`[부고] ${p.name}`,text:shText(),url:u});return}catch(e){if(e?.name==='AbortError')return}
 say(await copy(shAll())?'카카오톡을 열지 못해 대신 복사했습니다. 대화창에 붙여 넣어 주세요':'보내지 못했습니다. 아래에서 링크를 복사해 주세요',7000)};
for(const[id,f]of[['shCopy',shAll],['shLink',()=>linkOf(shPet)]])$(id).onclick=async()=>{if(await copy(f())){$(id).textContent='복사했습니다. 대화창에 붙여 넣으세요'}else say('복사하지 못했습니다. 글을 길게 눌러 복사해 주세요',6000)};
/* ---------- 보호자 번호: 계정 없이 다른 기기에서도 보호자가 된다 ---------- */
let keyTxt='',keyPet=null;
async function showKey(p,renew){keyPet=p;const c=await api.petCode(p.id,renew);keyTxt=c.slice(0,5)+'-'+c.slice(5);$('keyFor').textContent=`${p.name}의 보호자 번호입니다.`;$('keyNo').textContent=keyTxt;$('keyCopy').textContent='번호 복사하기';show('key')}
$('keyCopy').onclick=async()=>{if(await copy(keyTxt))$('keyCopy').textContent='복사했습니다';else{getSelection().selectAllChildren($('keyNo'));say('번호를 길게 눌러 복사해 주세요')}};
$('keyShow').onclick=()=>showKey(mp).catch(x=>say(why(x),6000));
$('keyNew').onclick=async()=>{const b=$('keyNew');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 바뀝니다';say('번호를 바꾸면 예전 번호는 쓸 수 없고, 번호로 이어 둔 다른 기기는 모두 끊어집니다',7000);return}delete b.dataset.sure;b.textContent='새 번호로 바꾸기';try{await showKey(mp,true);say('새 번호로 바꾸었습니다')}catch(x){say(why(x),6000)}};
$('claimForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{const id=await api.claim($('k-code').value);$('claimForm').reset();$('claim').open=false;const p=pets.find(x=>x.id===id);drawPets();if(zone==='room'&&cur.id===id)venue(cur);say(p?`${p.name}의 보호자로 이어졌습니다`:'보호자로 이어졌습니다',6000)}catch(x){say(x?.code==='too_many'?'너무 여러 번 틀렸습니다. 한 시간 뒤에 다시 해 주세요':why(x),6000)}if(b)b.disabled=false};
/* ---------- 관리자: 빈소 옮기기 ---------- */
let mvPet=null,mvTo=null;
/* ---------- 동물 고르기와 신청 ---------- */
function fillKinds(){for(const id of['f-kind','c-kind']){const s=$(id),v=s.value;s.replaceChildren(...Object.entries(KN).filter(([k])=>k!=='star').map(([k,n])=>el('option',{value:k,textContent:n})),...zoo.map(z=>el('option',{value:z.id,textContent:z.name})),el('option',{value:'star',textContent:'하얗고 동그란 영혼'}),el('option',{value:'other',textContent:'그 밖의 동물 (관리자에게 신청)'}));if([...s.options].some(o=>o.value===v))s.value=v}}
$('f-kind').onchange=()=>{const o=$('f-kind').value==='other';$('f-wl').hidden=$('f-wn').hidden=!o;$('f-want').required=o};
$('c-kind').onchange=()=>{const o=$('c-kind').value==='other';$('c-wl').hidden=!o;$('c-kgo').textContent=o?'관리자에게 신청하기':'이 모습으로 바꾸기'};
const askAnimal=(name,p)=>store.put('requests',newId(),{name,cat:'animal',note:'',pet:p.id,petName:p.name,by:api?uid:sess,status:'wait',at:Date.now()});
let cColor='cream';
function drawKind(){if(!mp)return;fillKinds();if(mp.sample)$('c-kind').querySelector('[value=other]').remove();$('c-kind').value=isKind(mp.kind)||zoo.some(z=>z.id===mp.kind)?mp.kind:'star';$('c-kind').onchange();cColor=mp.color;drawCC();drawAnReq()}
function drawCC(){$('c-colors').replaceChildren(...Object.entries(COL).map(([k,c])=>{const b=el('button',{type:'button',title:CNAME[k],onclick:()=>{cColor=k;drawCC()}});b.style.background=c;b.setAttribute('aria-label',CNAME[k]);b.setAttribute('aria-pressed',k===cColor);return b}))}
function drawAnReq(){if(!mp)return;$('anReq').replaceChildren(...reqs.filter(q=>q.cat==='animal'&&q.pet===mp.id).slice(0,5).map(q=>el('li',{},String(q.name),el('small',{textContent:q.status==='done'?'준비되었습니다. 새벽에 만날 수 있습니다':ST[q.status]||ST.wait}))))}
$('c-kgo').onclick=async()=>{const p=mp,k=$('c-kind').value,b=$('c-kgo');b.disabled=true;try{if(k==='other'){const w=$('c-want').value.trim();if(!w){say('어떤 동물인지 적어 주세요');$('c-want').focus();b.disabled=false;return}await askAnimal(w,p);$('c-want').value='';say(`${w}${josa(w,'을','를')} 신청했습니다`)}else{await store.setKind(p,k,cColor);const c=cColor;for(const o of copies(p)){o.kind=k;o.color=c;delete o.thumb}if(mpHere(p)){setFace(cur);$('dates').textContent=[roomName(cur),kindName(cur.kind),span(cur)].filter(Boolean).join(' · ')}drawPets();say(`${p.name}의 모습을 바꾸었습니다`)}}catch(x){say(why(x),6000)}b.disabled=false};
/* 관리자: 동물 추가 */
let anReqNow=null;const aMk=()=>({base:$('a-base').value,size:+$('a-size').value,emoji:$('a-base').value==='emoji'?glyph($('a-emoji').value):''});
$('a-base').replaceChildren(...Object.entries(KN).map(([k,n])=>el('option',{value:k,textContent:k==='star'?'하얗고 동그란 영혼':n})),el('option',{value:'emoji',textContent:'이모지로 직접 정하기'}));
function aPrev(){const v=aMk();$('a-el').hidden=v.base!=='emoji';const c=picture({kind:v.base==='emoji'?'':v.base,color:'cream'});if(v.base==='emoji'){const q=document.createElement('canvas');q.width=q.height=200;const g=q.getContext('2d');g.font='150px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(v.emoji||'🐾',100,110);$('a-prev').src=q.toDataURL()}else $('a-prev').src=c.toDataURL()}
$('a-base').onchange=$('a-emoji').oninput=aPrev;
function animalFor(q){anReqNow=q||null;$('anForm').reset();$('a-name').value=q?.name||'';$('anTitle').textContent=q?`신청받은 ${q.name} 추가하기`:'새 동물 추가하기';$('a-cancel').hidden=!q;aPrev();if(q)$('anTitle').scrollIntoView({block:'start'})}
$('a-cancel').onclick=()=>animalFor();
$('anForm').onsubmit=async e=>{e.preventDefault();const name=$('a-name').value.trim(),v=aMk();if(!name)return;if(v.base==='emoji'&&!v.emoji){say('이모지를 하나 넣어 주세요');$('a-emoji').focus();return}const b=e.submitter;if(b)b.disabled=true;try{const id=newId(),q=anReqNow;await store.put('animals',id,{name,...v,at:Date.now()});if(q){const p=pets.find(x=>x.id===q.pet);if(p)await store.setKind(p,id,p.color);const {id:rid,...w}=q;await store.put('requests',rid,{...w,status:'done'})}animalFor();say(`${name}${josa(name,'을','를')} 추가했습니다`)}catch(x){say(why(x),6000)}if(b)b.disabled=false};
function drawZoo(){fillKinds();$('zooList').replaceChildren(...(zoo.length?zoo.map(z=>{const b=el('button',{type:'button',textContent:'지우기'});b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 지워집니다';return}b.disabled=true;try{await store.drop('animals',z.id)}catch(x){say(why(x));b.disabled=false}};return el('li',{},String(z.name),el('small',{textContent:z.base==='emoji'?String(z.emoji):`${KN[z.base]||KN.star} 모습`}),el('div',{className:'row'},b))}):[el('li',{textContent:'아직 없습니다.'})]))}
function zooChanged(){pics.clear();for(const p of pets)delete p.thumb;for(const d of[...slots,...sites])d.key='';drawZoo();drawPets();if(zone==='room'&&cur&&!isKind(cur.kind)){setFace(cur);$('dates').textContent=[roomName(cur),kindName(cur.kind),span(cur)].filter(Boolean).join(' · ')}}
function openMove(p){mvPet=p;mvTo=null;$('mvTitle').textContent=`${p.name}의 빈소 옮기기`;$('mvNow').textContent=`지금 자리: ${roomName(p)}. 비어 있는 자리로 옮길 수 있습니다.`;$('mv-place').replaceChildren(...Array.from({length:FLOORS},(_,f)=>el('option',{value:f,textContent:`실내 ${f+1}층 (${floorCount(f)} / ${PER})`})),el('option',{value:'out',textContent:`바깥 정원 (${rooms.out.size} / ${fieldCap()})`}));$('mv-place').value=placeOf(p)==='out'?'out':Math.max(0,Math.ceil(p.room/PER)-1);drawMove();show('move')}
function drawMove(){const v=$('mv-place').value,out=v==='out',pl=out?'out':'in',n=out?fieldCap():PER;$('mvCells').replaceChildren(...Array.from({length:n},(_,i)=>{const no=out?i+1:+v*PER+i+1,q=rooms[pl].get(no),b=el('button',{type:'button',textContent:q?q.name:out?`${no}번`:inName(no)});b.disabled=!!q;b.title=q?`${spotName(pl,no)} ${q.name}`:'';b.setAttribute('aria-pressed',mvTo?.pl===pl&&mvTo.no===no);b.onclick=()=>{mvTo={pl,no};drawMove()};return b}));$('mvGo').disabled=!mvTo;$('mvGo').textContent=mvTo?`${spotName(mvTo.pl,mvTo.no)}로 옮기기`:'옮길 자리를 고르세요'}
$('mv-place').onchange=()=>{mvTo=null;drawMove()};
$('mvGo').onclick=async()=>{const p=pets.find(x=>x.id===mvPet?.id),t=mvTo;if(!p||!t)return;if(rooms[t.pl].has(t.no)){say('그 사이 다른 아이가 들어온 자리입니다. 다른 곳을 골라 주세요');mvTo=null;drawMove();return}$('mvGo').disabled=true;try{await store.move(p,t.pl,t.no);number();if(zone==='room'&&cur.id===p.id){cur.place=t.pl;cur.no=cur.room=t.no;venue(cur)}drawPets();openRoster();say(`${p.name}의 빈소를 ${spotName(t.pl,t.no)}로 옮겼습니다`)}catch(x){say(why(x));drawMove()}};
function drawLetters(ls){const who=api?uid:sess;$('list').replaceChildren(...ls.map(n=>{const l=document.createElement('li'),t=document.createElement('small');l.style.background=(NC[n.color]||NC.cream)[0];t.textContent=String(n.nick||'익명')+(n.at?' · '+new Date(n.at).toLocaleDateString('ko-KR'):'');l.append(String(n.text||''),t);
  if(n.by===who||!cur.sample&&mayManage(cur)){const b=document.createElement('button');b.textContent='쪽지 떼기';b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 떼어집니다';return}b.disabled=true;try{await store.unletter(n);say('쪽지를 떼었습니다')}catch(x){say(why(x));b.disabled=false}};l.append(b)}return l}));
 drawBoard(ls,cur.name)}
let atBoard=false;
const show=id=>{for(const p of['reg','all','book','items','admin','manage','floors','move','look','time','roster','login','key','privacy','share','stats','frames'])$(p).hidden=p!==id;atBoard=id==='book';document.body.classList.toggle('board',atBoard);if(id&&id!=='book'&&innerWidth>700)$(id).querySelector('input:not([type=file]),textarea,li button:not(.del)')?.focus({preventScroll:true})};
let turn=0;
function setFace(p){const n=++turn,put=i=>{if(n!==turn)return;face.map?.dispose();face.map=photoTex(i);face.needsUpdate=true};put(picture(p));photoOf(p,put)}
let busy=false,near=null;
let pace=2.3;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function fade(f){if(busy==='fade')return;busy='fade';$('fade').classList.add('on');await wait(calm?20:470);try{f()}finally{busy=false;$('fade').classList.remove('on')}}
function setZone(z){zone=z;document.body.classList.toggle('hall',z!=='room');document.body.classList.toggle('field',z==='field');ROOM.visible=z==='room';HALL.visible=z==='hall';FIELD.visible=z==='field';SKYG.visible=LAND.visible=z==='field';SKYG.position.set(0,0,0);LAND.position.set(0,0,0);pace={hall:3.4,field:4.6,room:2.3}[z];if(me)me.sp=pace;if(ring)ring.visible=false;keys.clear();yaw=0;pitch=z==='hall'?.2:.27;for(const d of slots)d.open=d.want=0}
/* 복도로 나가기: 호실 번호를 주면 그 문 앞에 선다 */
/* 번호(실내 1~120, 예시는 0)를 주면 그 문 앞에, 없으면 그 층 입구에 선다 */
/* 로그인하고 돌아온 주소(#access_token=…)는 supabase-js가 읽을 때까지 지우지 않는다 */
const AUTH=/[#&](access_token|error|error_code)=/;
const badLink=()=>{if(/[#&]error/.test(location.hash)){try{history.replaceState(null,'',location.pathname+location.search)}catch{}say('이 링크는 이미 썼거나 시간이 지났습니다. 메일을 다시 받아 주세요',9000)}};
function toHall(no){setZone('hall');if(no!=null)hallNo=no?Math.ceil(no/PER)-1:0;const i=no==null?-1:no?(no-1)%PER:PER;me.stop();me.g.position.set(i<0?0:HS(i)*.35,0,i<0?HSTART:Math.min(7,HZ(i)+1.9));me.g.rotation.y=N;look.set(me.g.position.x*.5,1.3,me.g.position.z-1.1);
 S.background=C('#e4dac8');S.fog=null;sun.intensity=1.25;sun.color.set('#fff0d8');hemi.color.set('#fffaf0');hemi.groundColor.set('#9a7c62');hemi.intensity=1.7;
 $('title').textContent='흰나비 사진관';$('dates').textContent='떠난 동물을 함께 추모하는 곳';$('here').textContent='';if(location.hash&&!AUTH.test(location.hash))try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 near=null;$('enter').hidden=true;drawPets();drawReqs();sendMe(true);syncPeers()}
/* 건물 밖으로 나간다. 번호를 주면 그 자리 앞에 선다 */
function toField(no){setZone('field');me.stop();me.g.position.set(no?siteX(no):0,0,no?siteZ(no)+2.3:3.6);me.g.rotation.y=N;look.set(me.g.position.x*.8,1.45,me.g.position.z-1.1);skyLight();near=null;fieldRow=-1;
 $('title').textContent='흰나비 사진관';$('dates').textContent='떠난 동물을 함께 추모하는 곳';$('here').textContent='';if(location.hash&&!AUTH.test(location.hash))try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 $('enter').hidden=true;drawPets();drawReqs();sendMe(true);syncPeers()}
const leaveTo=p=>p.sample||placeOf(p)==='in'?toHall(p.room||0):toField(p.room);
function skyLight(){readSky();wasRain=wx.rain>.4;wasBow=wx.bow>.35;S.background=SKY;S.fog=FOG;sun.color.set('#ffe2bd');hemi.color.set('#e6f4ff');hemi.groundColor.set('#8aa06a')}
const run6=(to,f)=>{if(busy)return;busy='walk';me.go([{to},{run:()=>{busy=false;fade(f)}}]);me.sp=6};
const goOut=()=>run6([-.95,HL+1.2],()=>toField()),lift=()=>run6([1.45,HL+1.2],()=>{toHall();show('floors')});
$('goOut').onclick=()=>{if(hallNo)fade(()=>toField());else goOut()};$('openFloors').onclick=()=>{drawHall();show('floors')};$('goIn').onclick=()=>fade(()=>{hallNo=0;toHall()});
/* 문 앞으로 걸어가 문을 열고 들어간다 */
/* 한 빈소에는 50명까지. 들어가기 전에 세고, 동시에 몰리면 늦게 들어온 사람이 문 앞으로 돌아간다 */
const ROOMMAX=50;let inAt=0,inT=0;
const narrateFull=()=>{say('빈소가 꽉 찼습니다.\n누군가 조문을 마치고 나올 때까지 잠시만 기다려주세요.',9000);$('say').classList.add('gray')};
const isFull=p=>!!room&&room.peers().filter(q=>!q.sameTab&&!q.isMe&&q.kind==='viewer'&&q.presence.pet===p.id).length>=ROOMMAX;
const tryVisit=p=>{if(isFull(p)&&!(zone==='room'&&cur?.id===p.id)){narrateFull();return}fade(()=>visit(p))};
/* 이미 자리 잡은 사람(st)과 나보다 먼저 들어온 사람이 50명이면 나온다. 들어온 지 8초가 지나면 내보내지 않는다 */
function crowd(){if(zone!=='room'||!inAt||performance.now()-inT>8000||busy)return;const id=room.peers().filter(q=>{const s=q.presence;return!q.sameTab&&!q.isMe&&q.kind==='viewer'&&s.pet===cur.id&&(s.st===true||Number(s.at)<inAt)}).length;if(id<ROOMMAX)return;const p=cur;inAt=0;show();fade(()=>{leaveTo(p);narrateFull()})}
function enter(d){if(d.pet&&!busy&&zone!=='room'&&isFull(d.pet)){narrateFull();return}if(busy||zone==='room')return;if(!d.pet){say('비어 있는 빈소입니다. 아이를 등록하면 배정됩니다');return}const p=d.pet;busy='walk';if(zone==='field'){me.go([{to:[d.x,d.z+1.75]},{face:N},{t:.5},{run:()=>{busy=false;bell(587);tryVisit(p)}}]);return}me.go([{to:[d.s*1.4,d.z]},{face:d.s*N/2},{run:()=>{d.want=1;bell(587)}},{t:calm?.2:.95},{run:()=>{busy=false;if(isFull(p))d.want=0;tryVisit(p)}}])}
$('enter').onclick=()=>near&&enter(near);$('leave').onclick=()=>{const p=cur;show();fade(()=>leaveTo(p))};

function visit(p){if($('say').classList.contains('gray'))$('say').style.opacity=0;cur=p;inAt=Date.now();inT=performance.now();setZone('room');if(location.hash.slice(1)!==p.id)try{history.replaceState(null,'','#'+p.id)}catch{location.hash=p.id}
 $('title').textContent=p.name;$('dates').textContent=[roomName(p),kindName(p.kind),span(p)].filter(Boolean).join(' · ');$('line').textContent=p.line||'';drawGuards();$('bookTitle').textContent=`${p.name}에게 전하는 말`;
 signM.map?.dispose();signM.map=paint(640,168,(g,w,h)=>{g.fillStyle='#fff8ec';g.fillRect(0,0,w,h);g.fillStyle='#22363a';g.textAlign='center';g.textBaseline='middle';g.font='700 78px "Gowun Batang",serif';g.fillText(p.name,w/2,span(p)?64:88,600);g.font='30px "Gowun Dodum",sans-serif';g.fillText(span(p),w/2,136,600)});signM.needsUpdate=true;
 if(me){me.stop();me.g.position.set(0,0,1.7);me.g.rotation.y=N}venue(p);shelfKey='';wallKey='';drawFrames();
 setFace(p);
 watch();drawPets();drawReqs();sendMe(true);syncPeers()}
const mayManage=p=>!!p&&(!!p.sample||editor||isMine(p));
/* 실내와 야외 전환 */
function venue(p){if(zone!=='room')return;readSky();wasRain=wx.rain>.4;wasBow=wx.bow>.35;const inn=p.place==='in';IN.visible=inn;OUT.visible=!inn;drawGifts(counts);S.background=inn?C('#e9dcc4'):SKY;S.fog=inn?null:FOG;SKYG.visible=LAND.visible=!inn;SKYG.position.set(0,0,0);LAND.position.set(0,0,0);sun.intensity=inn?1.5:2.6;sun.color.set(inn?'#fff0d8':'#ffe2bd');hemi.color.set(inn?'#fff6e6':'#e6f4ff');hemi.groundColor.set(inn?'#c9a987':'#8aa06a');hemi.intensity=inn?1.55:1.7;
 $('openManage').hidden=!mayManage(p);$('openShare').hidden=!api||!!p.sample;$('openShare').textContent=isMine(p)?'부고 전하기':'빈소 알리기';if(mp?.id===p.id)swapText(p)}
$('swap').onclick=async()=>{const p=mp,v=placeOf(p)==='in'?'out':'in';if(!p.sample&&!freeNo(v)){say('실내 빈소가 10층까지 모두 찼습니다');return}try{if(p.sample)p.place=v;else await store.move(p,v,null);p.place=v;swapText(p);if(!mpHere(p)){number();drawPets()}else{const q=pets.find(x=>x.id===p.id);cur.place=v;number();if(q)cur.room=q.room;venue(cur);$('dates').textContent=[roomName(cur),kindName(cur.kind),span(cur)].filter(Boolean).join(' · ');drawPets()}say(v==='in'?'실내 빈소로 옮겼습니다':'야외 빈소로 옮겼습니다')}catch(x){say(why(x))}};
/* 물품 고르기 */
let itemsKey='';
let swapFor=null;/* 내리기로 고른 것은 swapOut에 두었다가 새것을 올릴 때 서버가 한 번에 바꾼다 */
function askSwap(it){swapFor=it;drawItems();show('items');$('items').scrollTop=0;say(`상이 꽉 찼습니다. ${LIMIT}개까지 올릴 수 있습니다`)}
function drawSwap(){const on=onTable(),it=swapFor;$('tableNote').textContent=`상에는 ${LIMIT}개까지 올릴 수 있고, 지금 ${on.length}개가 있습니다. 올려 둔 것을 다시 고르면 거둡니다.`;$('swapBox').hidden=!it;$('groups').hidden=!!it;if(!it)return;const free=on.some(o=>!locked(o.id));$('swapTitle').textContent=free?`상이 꽉 찼습니다. ${it.name}${josa(it.name,'을','를')} 올리려면 하나를 내려 주세요`:'보호자가 올린 물품으로 상이 가득 찼습니다';$('swapTip').textContent=free?'내릴 것을 하나 고르면 그 자리에 새로 올립니다. 보호자가 올린 물품은 내릴 수 없습니다.':'지금은 새로 올릴 수 없습니다. 헌화나 촛불, 쪽지로 마음을 전해 주세요.';if(mayManage(cur))$('swapTip').textContent='내릴 것을 하나 고르면 그 자리에 새로 올립니다.';
 $('swapGrid').replaceChildren(...on.map(o=>{const b=el('button',{type:'button'},el('img',{src:icon(o),alt:''}),String(o.name),el('small',{textContent:locked(o.id)?'보호자가 올림':counts.guard[o.id]?'내리기 (보호자가 올림)':'내리기'}));b.disabled=locked(o.id);b.onclick=async()=>{for(const x of $('swapGrid').children)x.disabled=true;try{await store.takeDown(o.id);swapFor=null;drawSwap();if(!cloud()&&onTable().length>=LIMIT){askSwap(it);return}if(!cloud())say(`${o.name}${josa(o.name,'을','를')} 내렸습니다`);place1(it)}catch(x){say(why(x),6000);drawSwap()}};return b}))}
$('swapNo').onclick=()=>{swapFor=null;drawSwap()};
const place1=i=>{show();actK='item';actIt=i.id;actN++;me.go(act.item(me,i));sendMe(true)};
function drawItems(){if(!cur)return;drawSwap();thingList();const my=myItems(),list=catalog(),key=JSON.stringify([cur.id,list.map(i=>[i.id,i.name,i.cat,i.at,!!my[i.id],counts.items[i.id]||0,!!counts.guard[i.id]])]);if(key===itemsKey)return;itemsKey=key;
 $('groups').replaceChildren(...cats(list).flatMap(cat=>[el('h3',{textContent:catName(cat)}),el('div',{className:'grid'},...list.filter(i=>(i.cat||'기타')===cat).map(i=>{const n=counts.items[i.id]||0,b=el('button',{type:'button'},el('img',{src:icon(i),alt:''}),String(i.name),el('small',{textContent:my[i.id]?'올려 두었습니다':counts.guard[i.id]?'보호자가 올림':n?`${n}명이 올림`:''}));b.setAttribute('aria-pressed',!!my[i.id]);b.onclick=()=>{if(myItems()[i.id]){store.takeBack(i.id).then(()=>say(`${i.name}${josa(i.name,'을','를')} 거두었습니다`)).catch(x=>say(why(x)));return}
  if(!counts.items[i.id]&&onTable().length>=LIMIT)askSwap(i);else place1(i)};return b}))]));}
function drawCats(){const now=$('m-cat').value.trim();$('m-cats').replaceChildren(...cats(allItems()).map(c=>{const b=el('button',{type:'button',textContent:catName(c)});b.setAttribute('aria-pressed',catName(c)===now);b.onclick=()=>{$('m-cat').value=catName(c);drawCats()};return b}))}
$('m-cat').oninput=drawCats;
$('openItems').onclick=()=>{swapFor=null;drawItems();drawReqs();show('items')};
/* 신청 */
const ST={wait:'관리자가 확인하고 있습니다',done:'준비되었습니다. 위에서 골라 올릴 수 있습니다',no:'이번에는 준비하지 못했습니다'},CN={food:'음식',thing:'물건'};
/* 음식, 물건은 기본 종류이고 나머지는 관리자가 적은 이름을 그대로 종류로 쓴다 */
const catName=c=>CN[c]||String(c||'기타'),catKey=n=>n==='음식'?'food':n==='물건'?'thing':n;
const cats=l=>[...new Set(['food','thing',...l.map(i=>i.cat||'기타')])];
let tPhoto=null;const tPrev=()=>{$('t-prev').hidden=!tPhoto;if(tPhoto)$('t-prev').src=tPhoto.toDataURL('image/jpeg',.7)};
$('t-photo').onchange=e=>readPhoto(e.target.files[0],400,c=>{tPhoto=c;tPrev()});
$('thForm').onsubmit=async e=>{e.preventDefault();const name=$('t-name').value.trim(),p=cur,c=tPhoto;if(!name)return;if(!c){say('사진을 골라 주세요');$('t-photo').focus();return}
 if(api&&!p.sample&&!uid){say(why({code:'login_required'}),6000);return}
 const b=e.submitter||$('thForm').querySelector('.go');b.disabled=true;b.textContent='올리는 중';try{await ready.p;const it=await store.addThing(p,{name,cat:TCAT,shape:'bowl',color:'cream',pet:p.id,by:uid||sess,at:Date.now()},c);$('thForm').reset();if(tPhoto===c)tPhoto=null;tPrev();if(cur===p&&zone==='room'){things=[it,...things.filter(x=>x.id!==it.id)];drawThings();if(onTable().length>=LIMIT)askSwap(it);else place1(it)}}catch(x){say(x?.code==='photo'?'사진을 올리지 못했습니다. 잠시 뒤에 다시 해 주세요':why(x),6000)}b.disabled=false;b.textContent='상에 올리기'};
/* 직접 입력한 것은 넣은 사람과 보호자, 관리자가 지울 수 있다 */
function drawThings(){itemsKey='';shelfKey='';drawGifts(counts)}
function thingList(){if(!cur)return;const l=things.filter(i=>i.pet===cur.id&&(mayManage(cur)||i.by===(uid||sess))),key=l.map(i=>i.id+i.name).join();if($('myThings').dataset.key===key)return;$('myThings').dataset.key=key;
 $('myThings').replaceChildren(...l.map(i=>{const b=el('button',{type:'button',textContent:'지우기'});b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 지워집니다';setTimeout(()=>{if(b.isConnected&&!b.disabled){delete b.dataset.sure;b.textContent='지우기'}},4000);return}b.disabled=true;try{await store.dropThing(i);things=things.filter(x=>x.id!==i.id);if(swapFor?.id===i.id)swapFor=null;drawThings();say(`${i.name}${josa(i.name,'을','를')} 지웠습니다`)}catch(x){say(why(x),6000);b.disabled=false}};return el('li',{},String(i.name),el('div',{className:'row'},b))}))}
let making=null,editing=null;
function formFor(o){making=o.req||null;editing=o.item||null;mPhoto=null;$('mkForm').reset();const v=o.item||o.req;fillScope(o.item?(o.item.pet?{pet:o.item.pet,petName:o.item.petName}:null):o.req);if(v){$('m-name').value=v.name;$('m-cat').value=catName(v.cat).slice(0,12)}if(o.item){$('m-pet').value=v.pet||'';$('m-shape').value=SH[v.shape]?v.shape:'bowl';$('m-emoji').value=v.emoji||'';const c=[...document.querySelectorAll('[name=ic]')].find(x=>x.value===v.color);for(const x of document.querySelectorAll('[name=ic]'))x.checked=x===c;if(!c)$('m-hex').value=hue(v.color)}$('mkTitle').textContent=o.item?`${v.name} 고치기`:v?`신청받은 ${v.name} 제공하기`:'새 물품 제공하기';$('m-go').textContent=o.item?'고친 내용 저장하기':'제공하기';$('m-cancel').hidden=!v;drawCats();preview();if(v)$('mkTitle').scrollIntoView({block:'start'})}
$('m-cancel').onclick=()=>formFor({});
function drawReqs(){if(!cur)return;drawAnReq();drawCats();
 const wait=reqs.filter(q=>q.status==='wait');$('openAdmin').hidden=!editor;document.querySelector('#openAdmin b').textContent=wait.length||'';
 $('pend').replaceChildren(...(wait.length?wait.map(q=>{const go=el('button',{textContent:'준비하기'}),no=el('button',{textContent:'거절'});go.onclick=()=>q.cat==='animal'?animalFor(q):formFor({req:q});
  no.onclick=async()=>{no.disabled=true;const {id,...v}=q;try{await store.put('requests',id,{...v,status:'no'})}catch(x){say(why(x));no.disabled=false}};
  return el('li',{},String(q.name),el('small',{textContent:[q.cat==='animal'?'동물 추가':catName(q.cat),q.petName&&`${q.petName}의 빈소에서`].filter(Boolean).join(' · ')}),q.note?el('small',{textContent:String(q.note)}):'',el('div',{className:'row'},go,no))}):[el('li',{textContent:'기다리는 신청이 없습니다.'})]));
 const btn=(t,f)=>{const b=el('button',{type:'button',textContent:t});b.onclick=async()=>{b.disabled=true;try{await f()}catch(x){say(why(x));b.disabled=false}};return b};
 $('given').replaceChildren(...allItems().map(i=>{const base=isBase(i.id),changed=base&&given.some(g=>g.id===i.id),e=el('button',{type:'button',textContent:'고치기'});e.onclick=()=>formFor({item:i});
  return el('li',{},String(i.name),el('small',{textContent:[catName(i.cat),i.pet?`${i.petName||'한 아이'}의 빈소에만`:'모든 빈소',base&&(changed?'기본 물품 (고침)':'기본 물품')].filter(Boolean).join(' · ')}),el('div',{className:'row'},e,btn('내리기',()=>{const {id,...v}=i;return base?store.put('items',id,{...v,at:v.at||Date.now(),off:true}):store.drop('items',id)}),changed?btn('처음으로 되돌리기',()=>store.drop('items',i.id)):''))}));
 const offs=given.filter(g=>g.off&&isBase(g.id));$('offBox').hidden=!offs.length;$('offs').replaceChildren(...offs.map(i=>el('li',{},String(i.name),el('div',{className:'row'},btn('다시 제공하기',()=>{const {id,off,...v}=i;return store.put('items',id,v)})))))}
function drawAll(){itemsKey='';shelfKey='';drawGifts(counts);drawReqs()}
function fillScope(q){const s=$('m-pet');s.replaceChildren(el('option',{value:'',textContent:'모든 빈소'}));const p=q?.pet?{id:q.pet,name:q.petName}:cur.sample||zone!=='room'?null:cur;if(p)s.append(el('option',{value:p.id,textContent:`${p.name}의 빈소에만`}))}
$('openAdmin').onclick=()=>{animalFor();drawZoo();drawReqs();formFor({});show('admin')};
$('m-shape').replaceChildren(...Object.entries(SH).map(([k,n])=>el('option',{value:k,textContent:n})));
$('m-colors').style.flexWrap='wrap';$('m-colors').innerHTML=Object.entries(IC).map(([k,[c,n]],i)=>`<label style="background:${c}" title="${n}"><input type="radio" name="ic" value="${k}" aria-label="${n}" ${i?'':'checked'}></label>`).join('');
let mPhoto=null;const mk=()=>({shape:$('m-shape').value,color:document.querySelector('[name=ic]:checked')?.value||$('m-hex').value,...($('m-shape').value==='emoji'?{emoji:glyph($('m-emoji').value)}:{})});
const glyph=t=>{t=t.trim();return t?(window.Intl?.Segmenter?[...new Intl.Segmenter('ko',{granularity:'grapheme'}).segment(t)][0].segment:[...t][0]):''};
function preview(){$('m-el').hidden=$('m-shape').value!=='emoji';$('m-prev').src=mPhoto?mPhoto.toDataURL('image/jpeg',.7):editing&&photoUrl(editing)?photoUrl(editing):icon(mk())}
const unphoto=()=>{if(editing)editing={...editing,photo:null,data:null};mPhoto=null;$('m-photo').value='';preview()};
$('m-shape').onchange=unphoto;$('m-colors').onchange=preview;$('m-emoji').oninput=preview;$('m-hex').oninput=()=>{for(const x of document.querySelectorAll('[name=ic]'))x.checked=false;preview()};
$('mkForm').onsubmit=async e=>{e.preventDefault();const name=$('m-name').value.trim();if(!name)return;const b=e.submitter;if(b)b.disabled=true;try{const o=$('m-pet').selectedOptions[0],it={name,cat:catKey($('m-cat').value.trim())||'기타',...mk(),pet:o.value,at:editing?.at||Date.now()};if(it.shape==='emoji'&&!it.emoji&&!mPhoto&&!(editing&&photoUrl(editing))){say('이모지를 하나 넣어 주세요');$('m-emoji').focus();if(b)b.disabled=false;return}if(o.value)it.petName=(making||editing)?.petName||cur.name;if(editing?.photo)it.photo=editing.photo;if(editing?.data)it.data=editing.data;
  if(mPhoto){if(api)try{it.photo=await api.upload(mPhoto)}catch{throw{code:'photo'}}else it.data=mPhoto.toDataURL('image/jpeg',.7)}
  const fixed=!!editing;await store.put('items',editing?.id||newId(),it);if(making){const {id,...v}=making;await store.put('requests',id,{...v,status:'done'})}formFor({});say(fixed?`${name}${josa(name,'을','를')} 고쳤습니다`:`${name}${josa(name,'을','를')} 제공합니다`)}catch(x){say(x?.code==='photo'?'사진을 올릴 수 없습니다. 모양을 골라 주세요':why(x),6000)}if(b)b.disabled=false};
const drawLogin=()=>{const need=!!api&&!api.member;$('loginBox').hidden=!need;$('claim').hidden=!api;$('openLogin').hidden=need||!api;$('kakao').hidden=!api?.kakao;$('whoami').hidden=!api?.member;if(api?.member)$('whoami').replaceChildren(`${api.email||'카카오 계정'}로 로그인했습니다. `,el('button',{type:'button',className:'quiet',textContent:'로그아웃',onclick:()=>api.logout()}))};
/* 로그인: 메일로 코드를 받아 이 화면에 넣는다. 메일을 다른 기기에서 열어도 된다. 메일 앱에 다녀오는 사이 페이지가 새로 열려도 이어지게 주소를 잠깐 기억한다 */
const LOGIN={get(){try{const v=JSON.parse(sessionStorage.getItem('petfun.login'));return v&&Date.now()-v.at<36e5?v:null}catch{return null}},set(v){try{v?sessionStorage.setItem('petfun.login',JSON.stringify(v)):sessionStorage.removeItem('petfun.login')}catch{}}};
let mailTo='';
const drawCode=()=>{$('loginForm').hidden=!!mailTo;$('codeForm').hidden=!mailTo;$('l-sent').textContent=mailTo?`${mailTo}로 메일을 보냈습니다. 메일에 적힌 숫자 코드를 넣어 주세요. 메일은 다른 기기에서 열어도 됩니다.`:''};
const loginErr=e=>say(e?.code==='mail_limit'?'지금은 메일을 더 보낼 수 없습니다. 한 시간쯤 뒤에 다시 해 주세요':e?.code==='wait'?`${e.wait||60}초 뒤에 다시 받을 수 있습니다`:'메일을 보내지 못했습니다. 주소를 확인하고 잠시 뒤에 다시 해 주세요',7000);
async function sendCode(to,b){if(b)b.disabled=true;try{await api.loginEmail(to);mailTo=to;LOGIN.set({to,at:Date.now()});$('l-code').value='';drawCode();$('l-code').focus();say('메일을 보냈습니다')}catch(e){loginErr(e)}if(b)b.disabled=false}
$('loginForm').onsubmit=e=>{e.preventDefault();sendCode($('l-mail').value.trim(),e.submitter)};
$('codeForm').onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{await api.loginCode(mailTo,$('l-code').value);LOGIN.set(null);say('로그인했습니다')}catch(x){say(x?.code==='bad_code'?'메일에 적힌 숫자만 넣어 주세요':x?.code==='wait'||x?.code==='mail_limit'?'너무 여러 번 시도했습니다. 잠시 뒤에 다시 해 주세요':'코드가 맞지 않거나 시간이 지났습니다. 가장 최근 메일의 코드인지 확인해 주세요',7000);$('l-code').select()}if(b)b.disabled=false};
$('l-again').onclick=e=>sendCode(mailTo,e.currentTarget);
$('l-other').onclick=()=>{mailTo='';LOGIN.set(null);drawCode();$('l-mail').focus()};
mailTo=LOGIN.get()?.to||'';drawCode();
/* 로그인 화면은 정해 둔 주소로만 연다. 여기에는 해시만 있다. 숨기는 것일 뿐이고, 권한은 서버가 계정으로 확인한다 */
const DOOR=import.meta.env.VITE_ADMIN_DOOR||'';let knock=location.hash.slice(1);
async function door(){const k=knock;knock='';if(!api||api.member)return;if(mailTo){drawLogin();show('login');return}if(!DOOR||k.length<8||k.length>80)return;const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k)))].map(b=>b.toString(16).padStart(2,'0')).join('');if(h!==DOOR)return;try{history.replaceState(null,'',location.pathname+location.search)}catch{}drawLogin();show('login')}
addEventListener('hashchange',()=>{knock=location.hash.slice(1);door()});
{const c=import.meta.env.VITE_CONTACT||'';$('pvAsk').hidden=!c;$('pvMail').textContent=c;for(const p of document.querySelectorAll('[data-ask]')){p.hidden=!c;const a=p.querySelector('a');a.textContent=c;a.href='mailto:'+c+'?subject='+encodeURIComponent('흰나비 사진관 문의')}}
let pvFrom=null;document.querySelectorAll('[data-privacy]').forEach(b=>b.onclick=()=>{pvFrom=b.closest('aside')?.id;show('privacy');$('privacy').scrollTop=0});
$('kakao').onclick=()=>api.loginKakao().catch(()=>say('카카오 로그인을 열지 못했습니다'));
fillKinds();
$('openReg').onclick=()=>show('reg');$('openLogin').onclick=()=>{drawLogin();show('login')};$('openList').onclick=()=>{drawPets();show('all')};$('openManage').onclick=()=>manage(cur);$('mpClose').onclick=mpDone;
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>show());$('privacy').querySelector('[data-close]').onclick=()=>show(pvFrom||undefined);
$('f-colors').style.flexWrap='wrap';$('f-colors').innerHTML=Object.entries(CNAME).map(([k,n],i)=>`<label style="background:${COL[k]}" title="${n}"><input type="radio" name="color" value="${k}" aria-label="${n}" ${i===1?'checked':''}></label>`).join('');
/* 액자 비율에 맞춰 사진 위치와 크기를 고르는 칸 */
function cropper(p,changed){const c=$(p+'-crop'),g=c.getContext('2d'),z=$(p+'-zoom'),f=$(p+'-photo'),tip=$(p+'-tip').textContent;let img=null,ox=0,oy=0,last=null;
 const put=(q,w,h)=>{const s=Math.max(w/img.width,h/img.height)*z.value,iw=img.width*s,ih=img.height*s,mx=(iw-w)/2,my=(ih-h)/2;ox=clamp(ox,-mx/w,mx/w);oy=clamp(oy,-my/h,my/h);q.drawImage(img,w/2-iw/2+ox*w,h/2-ih/2+oy*h,iw,ih)};
 const draw=()=>{g.clearRect(0,0,480,616);if(img)put(g,480,616);else{g.fillStyle='#4d6b5c';g.textAlign='center';g.font='56px "Gowun Dodum",sans-serif';g.fillText('여기를 눌러',240,290);g.fillText('사진 올리기',240,366)}$(p+'-zl').hidden=!img;$(p+'-tip').textContent=img?'사진을 끌어서 위치를 맞추세요.':tip;changed?.(!!img)};
 const take=file=>readPhoto(file,2000,i=>{img=i;z.value=1;ox=oy=0;draw()});
 f.onchange=()=>take(f.files[0]);z.oninput=()=>{if(img)draw()};c.onclick=()=>{if(!img)f.click()};
 c.onpointerdown=e=>{if(img){last=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)}};c.onpointermove=e=>{if(!last)return;ox+=(e.clientX-last[0])/c.clientWidth;oy+=(e.clientY-last[1])/c.clientHeight;last=[e.clientX,e.clientY];draw()};c.onpointerup=c.onpointercancel=()=>last=null;
 c.ondragover=e=>e.preventDefault();c.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])take(e.dataTransfer.files[0])};draw();
 return{clear(){img=null;f.value='';draw()},result(){if(!img)return null;const o=document.createElement('canvas');o.width=840;o.height=1078;put(o.getContext('2d'),840,1078);return o}}}
function readPhoto(f,max,done){if(!f){done(null);return}const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);done(c)};i.onerror=()=>{done(null);say('이 사진 형식은 열 수 없습니다. JPG나 PNG로 올려 주세요')};i.src=u}
/* ---------- 작은 액자 보기, 걸기, 빼기 ---------- */
let abPet=null,abFrom=false;
const setFrames=(p,l)=>{for(const o of copies(p))o.frames=l;drawFrames();drawPets();if(abPet===p)drawAlbum()};
function drawAlbum(){const p=pets.find(x=>x.id===abPet?.id)||abPet;if(!p)return;const l=framesOf(p),own=mayManage(p);$('abTitle').textContent=`${p.name}의 작은 액자`;$('abAdd').hidden=!own;$('abNote').textContent=l.length?own?`${l.length}장을 걸었습니다. ${FMAX}장까지 걸 수 있습니다.`:'':'아직 건 사진이 없습니다.';$('ab-btn').classList.toggle('full',l.length>=FMAX);$('ab-photo').disabled=l.length>=FMAX;
 const key=[p.id,own,...l].join('|');if($('abList').dataset.k===key)return;$('abList').dataset.k=key;$('abList').replaceChildren(...l.map((f,i)=>{const im=el('img',{src:photoUrl(frameSrc(f))||'',alt:`${p.name}의 사진 ${i+1}`,loading:'lazy'}),li=el('li',{},im);if(own){const b=el('button',{type:'button',className:'quiet del',textContent:'이 사진 빼기'});b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 지워집니다';setTimeout(()=>{if(b.isConnected&&!b.disabled){delete b.dataset.sure;b.textContent='이 사진 빼기'}},4000);return}b.disabled=true;try{setFrames(abPet,await store.dropFrame(p,f));say('작은 액자에서 사진을 뺐습니다')}catch(x){say(why(x),6000);b.disabled=false}};li.append(b)}return li}))}
function openAlbum(p,i=0,from=false){abPet=p;abFrom=from;drawAlbum();show('frames');$('frames').scrollTop=0;if(i>0)$('abList').children[i]?.scrollIntoView({block:'start'})}
$('abClose').onclick=()=>abFrom?manage(abPet,mpList):show();$('openAlbum').onclick=()=>openAlbum(mp,0,true);
/* 여러 장을 한 번에 고를 수 있다. 사진은 줄여서 올리고, 촬영 위치 같은 정보는 이때 사라진다 */
$('ab-photo').onchange=async()=>{const f=$('ab-photo'),p=abPet,room0=FMAX-framesOf(p).length,all=[...f.files],l=all.slice(0,room0);let ok=0,err=null;f.disabled=true;for(const [i,x] of l.entries()){$('ab-say').textContent=l.length>1?`거는 중 (${i+1}/${l.length})`:'거는 중';const c=await new Promise(r=>readPhoto(x,1000,r));if(!c)continue;try{setFrames(p,await store.addFrame(pets.find(q=>q.id===p.id)||p,c));ok++}catch(e){err=e;break}}
 f.value='';f.disabled=false;$('ab-say').textContent='사진 걸기';drawAlbum();if(err)say(why(err),6000);else if(ok)say(all.length>room0?`${ok}장을 걸었습니다. ${FMAX}장까지만 걸 수 있습니다`:`사진 ${ok}장을 걸었습니다`)};
const cropF=cropper('f'),cropC=cropper('c',v=>$('c-save').disabled=!v);
$('c-save').onclick=async()=>{const b=$('c-save'),p=mp,c=cropC.result();if(!c)return;b.disabled=true;b.textContent='바꾸는 중';try{await store.setPhoto(p,c);for(const o of copies(p)){o.photo=p.photo;o.data=p.data}if(mpHere(p))setFace(cur);drawPets();cropC.clear();mpDone();say('액자 사진을 바꾸었습니다')}catch(x){say(x?.code==='photo'?'사진을 올릴 권한이 없습니다':why(x),6000);b.disabled=false}b.textContent='이 사진으로 바꾸기'};
$('m-photo').onchange=e=>readPhoto(e.target.files[0],400,c=>{mPhoto=c;preview()});
const ready={};ready.p=new Promise(r=>ready.ok=r);
$('regForm').onsubmit=async e=>{e.preventDefault();const b=$('regGo'),v=i=>$('f-'+i).value.trim();if(!v('name'))return;if(v('from')&&v('to')&&v('from')>v('to')){say('떠난 날이 만난 날보다 빠릅니다');return}
 b.disabled=true;b.textContent='빈소를 차리는 중';try{await ready.p;const id=api?crypto.randomUUID():newId(),p={name:v('name'),kind:v('kind')==='other'?'star':v('kind'),color:document.querySelector('[name=color]:checked').value,from:v('from'),to:v('to'),line:v('line'),guards:guardF.get(),place:document.querySelector('[name=place]:checked').value,at:Date.now(),by:sess,no:freeNo(document.querySelector('[name=place]:checked').value)};if(!p.no){say('실내 빈소가 10층까지 모두 찼습니다. 야외 빈소를 골라 주세요',6000);b.disabled=false;b.textContent='빈소 차리기';return}const photo=cropF.result();
  hidden=id;const {pet:made,lost}=await store.savePet(id,p,photo);let q=pets.find(x=>x.id===id);if(!q){q=made;pets.push(q)}{const w=$('f-want').value.trim();if($('f-kind').value==='other'&&w)askAnimal(w,q).then(()=>say(`${w}${josa(w,'을','를')} 관리자에게 신청했습니다`,5000)).catch(x=>say(why(x)))}$('regForm').reset();guardF.set([]);$('f-kind').onchange();cropF.clear();show();number();const no=q.room;
  const out=placeOf(q)==='out',spot=spotName(placeOf(q),no);await fade(()=>out?toField(no):toHall(no));say(`비어 있는 ${spot} 자리를 준비하고 있습니다`);await wait(1500);hidden=null;drawHall();bell(784);say(lost?`${q.name}의 빈소로 ${spot} 자리를 배정했습니다. 사진은 올리지 못했습니다`:`${q.name}의 빈소로 ${spot} 자리를 배정했습니다`,5000);await wait(1900);const d=(out?sites:slots).find(x=>x.pet?.id===id);if(zone===(out?'field':'hall')&&d&&!busy&&!me.q.length)enter(d);if(api)setTimeout(()=>showKey(q).catch(()=>{}),2600)}catch(x){hidden=null;say(why(x),6000)}
 b.disabled=false;b.textContent='빈소 차리기'};
$('n-colors').innerHTML=Object.entries(NC).map(([k,[c,n]],i)=>`<label style="background:${c}" title="${n}"><input type="radio" name="nc" value="${k}" aria-label="${n}" ${i?'':'checked'}></label>`).join('');
const nicks=['조용한 구름','늦은 오후','작은 등불','따뜻한 담요','느린 산책'];
$('nick').value=load('petfun.nick',nicks[hash(sess)%5]);$('nick').onchange=()=>{const v=$('nick').value.trim();if(v){save('petfun.nick',v);sendMe(true)}};
$('bookForm').onsubmit=async e=>{e.preventDefault();const text=$('msg').value.trim(),nick=$('nick').value.trim();if(!text||!nick)return;const b=e.submitter;if(b)b.disabled=true;try{await ready.p;await store.letter({nick,text,color:document.querySelector('[name=nc]:checked').value,by:sess,at:Date.now()});$('msg').value='';go('note');say('게시판에 쪽지를 붙였습니다')}catch(x){say(why(x),6000)}if(b)b.disabled=false};
$('del').onclick=async()=>{const b=$('del');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='한 번 더 누르면 지워집니다';return}b.disabled=true;try{const p=mp,here=mpHere(p);await store.delPet(p);pets=pets.filter(x=>x.id!==p.id);if(here){show();fade(()=>leaveTo(p))}else{mpDone();drawPets()}say('등록을 지웠습니다')}catch(x){say(why(x));b.disabled=false}};

/* ---------- 조작 ---------- */
let yaw=0,pitch=.27,zoom=1,actN=0,actK='',actIt='';const keys=new Set(),look=new T.Vector3(0,1.2,1);
let toldBoard=false,skyUp=0;
const BP=new T.Vector3(),boardFar=()=>{board.localToWorld(BP.set(0,0,.9));return Math.hypot(me.g.position.x-BP.x,me.g.position.z-BP.z)};let bookGo=false,byBoard=false;
const toBoard=()=>{bookGo=boardFar()>2.4;if(!bookGo)show('book');else show();go('board')};
/* 매 프레임: 걸어서 게시판에 닿으면 열고, 가까이 가면 한 번 알려 준다 */
function boardStep(){if(shot&&!me?.q.length)shot=null;if(zone!=='room'||!me){bookGo=byBoard=false;return}const d=boardFar();if(bookGo){if(actK!=='board'||!me.q.length&&d>2.4)bookGo=false;else if(d<2.1){bookGo=false;show('book')}}const n=d<2.4;if(!toldBoard&&!busy){toldBoard=true;say('오른쪽에 있는 게시판을 누르면 쪽지를 읽고 쓸 수 있습니다',7000)}if(n!==byBoard){byBoard=n;if(n&&!atBoard&&!bookGo&&!me.q.length)say('게시판을 누르면 쪽지를 읽고 쓸 수 있습니다')}}
const go=k=>{if(!me)return;actK=k;actN++;me.go(act[k](me),seated(me,k));sendMe(true)};
document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{if(atBoard)show();go(b.dataset.act);b.blur();feel(false)});
const feel=v=>{document.querySelector('nav').classList.toggle('open',v);$('feel').setAttribute('aria-expanded',v);liftSay()};
$('feel').onclick=()=>feel($('feel').getAttribute('aria-expanded')!=='true');
const dir={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
addEventListener('keydown',e=>{if(e.key==='Escape')show();if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(zone!=='room'&&e.code==='KeyE'&&near)enter(near);if(zone==='room'&&e.code==='KeyE'&&byBoard&&!atBoard)toBoard();if(dir[e.code]){keys.add(e.code);e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const ring=mesh(new T.RingGeometry(.2,.27,32),new T.MeshBasicMaterial({color:'#fff',transparent:true}),0,.08,0,S,false);ring.rotation.x=-N/2;ring.visible=false;
/* 손가락으로 걷는 동그라미. 멀리 밀수록 빨라지고, 옆으로 밀면 시점도 천천히 따라 돌아서 엄지 하나로 다닐 수 있다 */
const JOY={x:0,z:0,m:0,id:null};
{const st=$('stick'),kn=st.firstElementChild,R0=44,touchy=()=>{if(document.body.classList.contains('touch'))return;document.body.classList.add('touch');liftSay();if($('say').textContent.includes('WASD'))$('say').textContent='왼쪽 동그라미를 밀면 걷고, 화면을 밀면 둘러봅니다. 문을 누르면 들어갑니다'},
 mv=e=>{const b=st.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,l=Math.hypot(dx,dy),k=Math.min(1,R0/(l||1));kn.style.transform=`translate(${dx*k}px,${dy*k}px)`;const m=Math.min(1,l/R0);if(m<.16){JOY.x=JOY.z=JOY.m=0;return}JOY.x=dx/l;JOY.z=dy/l;JOY.m=m},
 up=e=>{if(e&&e.pointerId!==JOY.id)return;JOY.id=null;JOY.x=JOY.z=JOY.m=0;kn.style.transform=''};
 st.onpointerdown=e=>{e.preventDefault();if(JOY.id!==null)return;JOY.id=e.pointerId;st.setPointerCapture(e.pointerId);if(document.activeElement!==document.body)document.activeElement?.blur();mv(e)};st.onpointermove=e=>{if(e.pointerId===JOY.id)mv(e)};st.onpointerup=st.onpointercancel=st.onlostpointercapture=up;st.oncontextmenu=e=>e.preventDefault();addEventListener('blur',()=>up());
 if(matchMedia('(pointer:coarse)').matches)touchy();addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchy()},true)}
const ptr=new Map();let drag=0,pinch=0;const ray=new T.Raycaster(),gp=new T.Plane(new T.Vector3(0,1,0),0);
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);drag=ptr.size===1?0:99;pinch=0};
cv.onpointermove=e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);drag+=Math.abs(dx)+Math.abs(dy);if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom=clamp(zoom*pinch/d,.5,1.5);pinch=d}else if(drag>7){yaw-=dx*.006;pitch=clamp(pitch+dy*.004,.06,1.1)}};
cv.onpointerup=e=>{const n=ptr.size;ptr.delete(e.pointerId);if(n!==1||drag>7||!me)return;const r=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
 if(busy)return;
 if(zone!=='room'){const far=o=>ray.intersectObject(o,true).find(h=>h.object.visible)?.distance??1e9;if(zone==='hall'){const a=EXIT.visible?far(EXIT):1e9,b=far(LIFT),c=Math.min(...slots.map(d=>d.g.visible?far(d.g):1e9));if(Math.min(a,b)<c&&Math.min(a,b)<1e8){a<b?goOut():lift();return}}
  const d=(zone==='hall'?slots:sites).map(d=>[d,d.g.visible?ray.intersectObject(d.g,true).find(h=>h.object!==d.fl)?.distance??1e9:1e9]).sort((a,b)=>a[1]-b[1])[0];if(d[1]<1e8){enter(d[0]);return}}else{
 if(!atBoard&&ray.intersectObject(board,true).some(h=>h.object!==garland)){toBoard();return}
 const fh=ray.intersectObject(wallF,true).find(h=>{let o=h.object;while(o&&o.userData.frame===undefined)o=o.parent;return h.f=o})?.f;
 const hit=ray.intersectObject(shelf,true)[0];if(fh&&!hit){openAlbum(cur,fh.userData.frame);return}if(hit){let o=hit.object;while(o&&!o.userData.item)o=o.parent;if(o){const it=o.userData.item;say(`${it.name} · ${counts.items[it.id]||0}명이 올렸습니다`);return}}}
 const h=ray.ray.intersectPlane(gp,new T.Vector3());if(h){keepIn(h);me.go([{to:[h.x,h.z]}]);ring.position.set(h.x,.08,h.z);ring.visible=true;ring.material.opacity=1}};
cv.onpointercancel=e=>ptr.delete(e.pointerId);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*(1+e.deltaY*.001),.5,1.5)},{passive:false});
const ro=new ResizeObserver(()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()});ro.observe(document.body);new ResizeObserver(liftSay).observe(document.querySelector('nav'));

/* ---------- 함께 있는 사람 ---------- */
const spotKey=()=>zone==='hall'?'hall'+hallNo:zone==='field'?'field':cur.id;
let lastSend=0,lastKey='';
function sendMe(force){if(!room||!me||!cur)return;const t=performance.now();if(!force&&t-lastSend<160)return;const P=me.g.position,o={pet:spotKey(),x:+P.x.toFixed(2),z:+P.z.toFixed(2),n:actN,k:actK,it:actIt,nick:$('nick').value.trim().slice(0,10)||'방문자',lk:me.look,u:uid||'',sit:me.pose.s>.5,at:zone==='room'?inAt:0,st:zone==='room'&&performance.now()-inT>8000},key=JSON.stringify(o);if(key===lastKey)return;lastKey=key;lastSend=t;room.presence(o).catch(()=>{})}
function syncPeers(){if(!room||!me||!cur)return;const seen=new Set();for(const p of room.peers()){const s=p.presence;if(p.sameTab||p.kind!=='viewer'||s.pet!==spotKey()||!Number.isFinite(s.x)||!Number.isFinite(s.z))continue;seen.add(p.peer);let a=peers.get(p.peer);const at={x:clamp(s.x,-20,20),z:clamp(s.z,-6000,8)};keepIn(at);const nm=String(s.nick||'방문자').slice(0,10);
   if(!a){a=new Person(nm,at.x,at.z,false,p.peer);a.n=s.n;a.sp=pace;peers.set(p.peer,a);if(peers.size>12)a.g.traverse(o=>{o.castShadow=false})}a.mine=!!uid&&s.u===uid;a.label(nm);a.dress(s.lk);
   if(s.n!==a.n){a.n=s.n;a.busy=Object.hasOwn(act,s.k)?performance.now()+({bow:8500,sit:1800,pat:7500,hug:7500}[s.k]||5500):0;if(a.busy)a.go(act[s.k](a,catalog().find(i=>i.id===s.it)),seated(a,s.k))}
   else if(performance.now()>(a.busy||0)&&Math.hypot(a.g.position.x-at.x,a.g.position.z-at.z)>.12){const l=[{to:[at.x,at.z]}];a.sp=pace*(Math.hypot(a.g.position.x-at.x,a.g.position.z-at.z)>1.2?1.7:1);if(a.pose.s>0||a.pose.k>0)a.go(l);else if(!a.reset)a.q=l}
   else if(performance.now()>(a.busy||0)&&!a.q.length&&zone==='room'){if(s.sit===true&&a.pose.s<.5)a.q=[{face:toAltar(a)},{t:.8,s:1}];else if(!s.sit&&a.pose.s>.5)a.go([])}}
 for(const[k,a]of peers)if(!seen.has(k)){S.remove(a.g);peers.delete(k)}
 crowd();
 $('here').textContent=seen.size?`지금 ${seen.size+1}명이 함께 있습니다`:''}

/* ---------- 매 프레임 ---------- */
let fb=0;const bp=new T.Vector3(),bl=new T.Vector3();
const ZERO3=new T.Vector3(),setNear=b=>{if(hidden)b=null;if(b!==near||b&&$('enter').dataset.k!==b.pet.id){near=b;$('enter').hidden=!b;$('enter').textContent=b?`${b.pet.name}의 빈소 들어가기`:'';$('enter').dataset.k=b?.pet.id||''}};
let t0=0,clock=0;const want=new T.Vector3();
function tick(dt){clock+=dt;let x=0,z=0;for(const k of keys){x+=dir[k][0];z+=dir[k][1]}const joy=JOY.m;if(joy){x+=JOY.x;z+=JOY.z}
 if(busy)x=z=0;if((x||z)&&atBoard)show();if((x||z)&&(me.q.length||Object.values(me.pose).some(v=>v>0))&&!me.reset){me.stop();ring.visible=false}
 me.run(dt);if((x||z)&&!me.reset){const l=Math.hypot(x,z),c=Math.cos(yaw),s=Math.sin(yaw);x/=l;z/=l;const sp=me.sp;if(joy){me.sp=pace*(joy>.92?1.5:.4+.65*joy);yaw-=x*joy*(zone==='hall'?.7:1)*dt}me.move(x*c+z*s,z*c-x*s,dt);me.sp=sp}me.draw(dt);sendMe();
 for(const a of peers.values())a.step(dt);
 /* 붐비면 가까운 사람의 이름만 보이고, 카메라와 나 사이를 막는 사람은 잠시 숨긴다 */
 {const many=peers.size>8,A=me.g.position,B=cam.position,vx=B.x-A.x,vz=B.z-A.z,L=vx*vx+vz*vz||1;for(const a of peers.values()){const Q=a.g.position,x=Q.x-A.x,z=Q.z-A.z,t=(x*vx+z*vz)/L;a.g.visible=!many||t<.12||Math.hypot(x-vx*t,z-vz*t)>.55+t*1.1;a.tag.visible=!many||Math.hypot(x,z)<1.7}}dawn(dt);
 if(ring.visible){ring.material.opacity-=dt*.9;if(ring.material.opacity<=0)ring.visible=false}
 if(!calm)[...candles,...spotC].forEach((g,i)=>{if(g.visible)g.f.scale.y=1.9+Math.sin(clock*9+i*2)*.3});
 motes.forEach(s=>{const u=s.userData,a=calm?u.o:clock*.35+u.o;s.position.set(u.x+Math.sin(a)*.7,1.1+Math.sin(a*1.7)*.7,u.z+Math.cos(a*.8)*.6);s.material.opacity=(.5+Math.sin(a*4)*.35)*(1-wx.cloud)});
 const P=me.g.position,tall=innerHeight>innerWidth,d=(zone==='hall'?(tall?6.6:5.3):tall?8.4:zone==='field'?7:6.4)*zoom;{const tn=Math.min(1,(1-Math.cos(yaw))*1.5);want.set(P.x*(.8+.2*tn)-Math.sin(yaw)*.8*tn,zone!=='room'?1.45:tall?1.55:1.3,P.z-1.1*Math.cos(yaw))}look.lerp(want,Math.min(1,dt*(JOY.m?9:4)));
 if(pitch<.45&&(zone==='field'||zone==='room'&&OUT.visible)){skyUp+=(tod.d-skyUp)*Math.min(1,dt*1.5)}else skyUp+=(0-skyUp)*Math.min(1,dt*3);const pt=pitch-(pitch-.06)*skyUp*.8,lift=skyUp*.5;
 cam.position.set(look.x+Math.sin(yaw)*Math.cos(pt)*d,look.y+Math.sin(pt)*d,look.z+Math.cos(yaw)*Math.cos(pt)*d);if(zone==='room'){if(OUT.visible)weather(dt,P);flutter(clock,dt);if(!OUT.visible)indoorTime()}else if(zone==='field'){SKYG.position.set(P.x,0,P.z);LAND.position.set(Math.round(P.x/6)*6,0,Math.round(P.z/6)*6);TURF.position.z=Math.round(P.z/TILE)*TILE;weather(dt,ZERO3);cam.position.z=Math.min(cam.position.z,16.3);drawField();veil(P);let b=null,bd=2.6;for(const d of sites){const l=d.pet&&d.g.visible?Math.hypot(d.x-P.x,d.z+1-P.z):9;if(l<bd){bd=l;b=d}}setNear(b)}else{indoorTime();let b=null,bd=2.7;for(const d of slots){if(!d.g.visible)continue;d.open+=(d.want-d.open)*Math.min(1,dt*4);d.leaf[0].rotation.y=-d.open*1.75;d.leaf[1].rotation.y=d.open*1.75;const l=Math.hypot(d.s*2.2-P.x,d.z-P.z);if(d.pet&&l<bd){bd=l;b=d}}setNear(b);hLamp.position.set(0,2.9,P.z-1.6);cam.position.x=clamp(cam.position.x,-2.35,2.35)}
 {const f=zone==='field',fx=f?Math.round(P.x):0,fz=f?Math.round(P.z)-4:0;sun.target.position.set(fx,0,zone==='hall'?P.z-2:fz);sun.position.set(zone==='hall'?-2.5:fx-6,9,zone==='hall'?P.z+3:fz+7);if(zone==='field'||zone==='room'&&OUT.visible)duskSun(P,f,fx,fz)}
 /* 게시판을 열면 카메라가 판 앞으로 가고, 옆이나 아래 창에 가리지 않게 화면을 민다 */
 boardStep();fb+=((atBoard?1:0)-fb)*Math.min(1,dt*3.2);if(fb<.002)fb=0;const w=innerWidth,h=innerHeight,sheet=w<=600,fw=sheet?w:w-380,fh=sheet?h*.44:h;
 if(fb){const n=Math.max(3.5/(.828*fw/h),2.7/(.828*fh/h));board.localToWorld(bp.set(-.12,1.75,n));board.localToWorld(bl.set(-.12,1.55,0));cam.position.lerp(bp,fb);bl.lerpVectors(look,bl,fb);cam.lookAt(bl);cam.setViewOffset(w,h,(w-fw)/2*fb,(h-fh)/2*fb,w,h)}else{shotF+=((shot?1:0)-shotF)*Math.min(1,dt*2.6);if(shot||shotF>.002){const q=shot||lastShot,e=smooth(shotF);if(q){lastShot=q;cam.position.lerp(q.p,e);cam.lookAt(SL.lerpVectors(look,q.l,e))}else cam.lookAt(look)}else{lastShot=null;cam.lookAt(lift>.001?SL.set(look.x,look.y+lift,look.z):look)}if(cam.view?.enabled)cam.clearViewOffset()}
 R.render(S,cam)}
let wanted=null;
let wantIn=false;
const arrive=()=>{const p=wanted&&pets.find(x=>x.id===wanted);if(!p){if(wantIn){wantIn=false;say('지워졌거나 주소가 맞지 않는 빈소입니다',7000)}return}wanted=null;number();if(wantIn){wantIn=false;drawPets();tryVisit(p);return}leaveTo(p);say(`${p.name}의 빈소 앞입니다`)};
const pick=()=>pets.find(p=>p.id===location.hash.slice(1).replace(/^v-/,''));
addEventListener('hashchange',()=>{const p=pick();if(p&&!(zone==='room'&&p.id===cur?.id))tryVisit(p)});
const fields=['f-name','f-kind','f-from','f-to','f-line','msg','t-name','m-name','m-cat','m-emoji','f-want','a-name'];
function begin(d){for(const i of fields)if(d?.[i])$(i).value=d[i];if(d?.open)show(d.open);if(d?.color){const c=document.querySelector(`[name=color][value=${d.color}]`);if(c)c.checked=true}
 cur=SAMPLE;const at=AUTH.test(location.hash)?'':location.hash.slice(1);me=new Person('나',0,HSTART,true,sess);me.dress(load('petfun.look',null));toHall();if(/^v-/.test(at)){wanted=at.slice(2);wantIn=true}else if(at&&at!=='sample')wanted=at;else if(at&&!api)toHall(0);
 if(import.meta.env.DEV)window.game={T,cam,wallF,tick,act,R,visit,get me(){return me},get cur(){return cur},get zone(){return zone},slots,sites,toHall,toField,get rooms(){return rooms},setWx(t){wxFix=t},setTod(t){todFix=t},get spirit(){return spirit},get shift(){return shift},get lit(){return[...candles,...spotC].filter(g=>g.visible).map(g=>[g.position.x,g.position.z])},callKey,petModel,KN,picture,get busy(){return busy},drawAll,rainBus,testMusic:async n=>{const c=new OfflineAudioContext(2,44100*n,44100),o=chain0(c);o.m.gain.value=.9;for(let i=0;i*BAR<n;i++)playBar(c,o,i,i*BAR+.1);return c.startRendering()},get peers(){return peers},stop:()=>R.setAnimationLoop(null)};
 R.setAnimationLoop(t=>{const dt=Math.min(.05,(t-t0)/1000||.016);t0=t;tick(dt)});connect()}
/* 개발 서버는 관리자만 들어온다. 여기서 화면을 가리지만, 실제로 막는 것은 supabase/dev-lock.sql이다 */
function devGate(){R.setAnimationLoop(null);$('say').style.opacity=0;music(false);for(const q of document.querySelectorAll('body>:not(#say)'))q.hidden=true;for(const q of ['header','nav','#view'])document.querySelector(q).style.display='none';
 const m=api.member,box=el('main',{id:'gate'},el('h1',{textContent:'개발 서버'}),el('p',{textContent:m?`${api.email||'이 계정'}은 관리자가 아닙니다.`:'관리자만 들어올 수 있습니다. 관리자 이메일로 로그인해 주세요.'}));
 if(m)box.append(el('button',{type:'button',className:'go',textContent:'로그아웃',onclick:()=>api.logout()}));else{const l=$('loginBox');l.hidden=false;l.querySelector('.note').remove();$('kakao').hidden=!api.kakao;box.append(l);}document.body.append(box);$('say').style.opacity=0;$('say').style.zIndex=9;$('say').style.bottom='32px';badLink()}
async function connect(){let b=null,down0=false;try{b=await connectBackend()}catch{down0=true}
 if(down0){say('서버에 연결하지 못했습니다. 잠시 뒤에 새로고침해 주세요',20000);return}
 if(!b){settled=true;editor=true;pets=[...loc.pets];given=loc.items;reqs=loc.reqs;zoo=loc.zoo;zooChanged();drawAll();setShift(load('petfun.shift',0));$('regNote').textContent='서버가 설정되지 않아 이 기기에만 저장됩니다.';drawPets();arrive();ready.ok();return}
 if(DEV_STAGE){document.title='[개발] '+document.title;if(!b.editor){api=b;devGate();return}document.body.append(el('p',{id:'stage',textContent:'개발 서버'}))}
 api=b;uid=b.uid;editor=b.editor;room=b.room;room.onPeers(syncPeers);room.onChanged(()=>{if(zone==='room'&&cloud())reload(cur)});sendMe(true);drawLogin();
 try{await Promise.all([b.watch('animals',l=>{zoo=l;zooChanged()}),b.watch('settings',setShift),b.watch('items',l=>{given=l.map(i=>({...i,petName:pets.find(p=>p.id===i.pet)?.name}));drawAll()}),b.watch('requests',l=>{reqs=l;drawReqs()}),
  b.watch('pets',l=>{pets=l;number();const now=zone==='room'&&pets.find(p=>p.id===cur?.id);if(now){const mv=now.place!==cur.place;cur.place=now.place;cur.no=now.no;cur.room=now.room;cur.guards=now.guards;cur.frames=now.frames;drawGuards();if(mv)venue(cur);drawFrames()}if(!$('frames').hidden)drawAlbum();if(now&&(now.kind!==cur.kind||now.color!==cur.color)){cur.kind=now.kind;cur.color=now.color;setFace(cur);$('dates').textContent=[roomName(cur),kindName(cur.kind),span(cur)].filter(Boolean).join(' · ')}if(now&&now.photo!==cur.photo){cur.photo=now.photo;setFace(cur)}drawPets()})])}catch{say('등록된 아이들을 불러오지 못했습니다. 새로고침해 주세요',9000)}
 settled=true;arrive();badLink();ready.ok();door()}
await Promise.race([Promise.all([document.fonts.load('700 40px "Gowun Batang"','보리이름에게전하는말예시빈소호실비어있음바깥정원흰나비추모사진관 0123456789~.'),document.fonts.load('46px "Gowun Dodum"','나0123456789 ~.')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
begin();
