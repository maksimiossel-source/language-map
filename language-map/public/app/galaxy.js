/* 3D "constellations" overview. three.js is loaded only when the view is opened. */
{
const M=window.Mde,$=M.$,esc=M.esc;
const PAL=(window.LANG&&window.LANG.pal)||['#5EE6FF','#A78BFA','#7CF2B0','#FFB86B','#FF7AB6','#60A5FA','#FDE68A','#F472B6','#34D399','#C084FC','#FB923C','#93C5FD'];
const wrap=$('g3'),cv=$('g3c'),LB=$('g3l'),card=$('g3card'),msg=$('g3msg');
let loading=null,R,scene,cam,ng,eg,em,pos,sz,ep,nodes=[],edges=[],cur=[],lab=[],raf=0,hov=null;
let th=.6,ph=1.25,rad=620,drag=null,idle=0,mouse={x:-1e4,y:-1e4},flyT=0,tgt=null,tgtFly=null;
const pts=new Map();
function loadThree(){if(window.THREE)return Promise.resolve();
  return loading||(loading=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onload=res;s.onerror=()=>{loading=null;rej()};document.head.append(s)}))}
function setup(){
  tgt=new THREE.Vector3();
  R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio));R.setClearColor((window.LANG&&window.LANG.g3bg)||0x070B1A,1);
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(55,1,1,5000);
  const tc=document.createElement('canvas');tc.width=tc.height=64;const g=tc.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.85)');gr.addColorStop(.5,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  setup.tex=new THREE.CanvasTexture(tc);
  const S=1600,sp=new Float32Array(S*3);for(let i=0;i<S;i++){const v=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(1600+Math.random()*400);sp.set([v.x,v.y,v.z],i*3)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0x8D97B8,size:1.4,sizeAttenuation:false,transparent:true,opacity:.55})));
  addEventListener('resize',resize);
}
function resize(){if(!R)return;R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
const baseSz=n=>(n.d===0?46:n.d===1?24:n.c?13:8);
function build(){
  if(ng){scene.remove(ng.obj);scene.remove(eg.obj);ng.dispose();eg.dispose()}
  LB.innerHTML='';nodes=[];
  const T=M.tree();
  (function w(n,p,d,b,j,m){if(n.ok===false)return;n.g3={p,d,b,j,m,i:nodes.length};nodes.push(n);const K=(n.c||[]).filter(c=>c.ok!==false);K.forEach((c,k)=>w(c,n,d+1,d===0?k:b,k,K.length))})(T,null,0,-1,0,1);
  const N=nodes.length,nb=(T.c||[]).filter(c=>c.ok!==false).length,pp={};
  function P(n){const g=n.g3;if(pp[g.i])return pp[g.i];let v;
    if(g.d===0)v=new THREE.Vector3();
    else if(g.d===1){const y=1-(g.j+.5)/nb*2,r=Math.sqrt(1-y*y),a=g.j*2.399963;v=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(170)}
    else{const Pp=P(g.p),u=Pp.clone().normalize(),t=Math.abs(u.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0);
      const a1=new THREE.Vector3().crossVectors(u,t).normalize(),a2=new THREE.Vector3().crossVectors(u,a1),an=g.j/g.m*Math.PI*2+g.d;
      const dir=u.clone().multiplyScalar(.75).add(a1.multiplyScalar(Math.cos(an))).add(a2.multiplyScalar(Math.sin(an))).normalize();v=Pp.clone().add(dir.multiplyScalar(72/(g.d-.4)))}
    return pp[g.i]=v}
  pos=new Float32Array(N*3);const col=new Float32Array(N*3);sz=new Float32Array(N);cur=nodes.map(n=>P(n));
  nodes.forEach(n=>{const g=n.g3,m=M.mastery?M.mastery(n):0,base=new THREE.Color(g.d===0?((window.LANG&&window.LANG.palRoot)||'#E6FBFF'):PAL[g.b%PAL.length]);
    const c=g.d===0?base:base.clone().multiplyScalar(.45+.55*Math.max(m,.15));col.set([c.r,c.g,c.b],g.i*3);sz[g.i]=baseSz({d:g.d,c:n.c})*(1+.35*m);
    const v=cur[g.i];pos.set([v.x,v.y,v.z],g.i*3)});
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('size',new THREE.BufferAttribute(sz,1));
  const mat=new THREE.ShaderMaterial({uniforms:{tex:{value:setup.tex}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute float size;attribute vec3 color;varying vec3 vC;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*(320./-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D tex;varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.)*texture2D(tex,gl_PointCoord);}'});
  const pObj=new THREE.Points(geo,mat);scene.add(pObj);ng={obj:pObj,geo,dispose(){geo.dispose();mat.dispose()}};
  edges=nodes.filter(n=>n.g3.p);ep=new Float32Array(edges.length*6);const ec=new Float32Array(edges.length*6);
  edges.forEach((n,k)=>{const a=cur[n.g3.p.g3.i],b=cur[n.g3.i];ep.set([a.x,a.y,a.z,b.x,b.y,b.z],k*6);const c=new THREE.Color(PAL[n.g3.b%PAL.length]);ec.set([c.r,c.g,c.b,c.r,c.g,c.b],k*6)});
  const eGeo=new THREE.BufferGeometry();eGeo.setAttribute('position',new THREE.BufferAttribute(ep,3));eGeo.setAttribute('color',new THREE.BufferAttribute(ec,3));
  const eMat=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.38,blending:THREE.AdditiveBlending,depthWrite:false});
  const lObj=new THREE.LineSegments(eGeo,eMat);scene.add(lObj);eg={obj:lObj,dispose(){eGeo.dispose();eMat.dispose()}};
  lab=nodes.map(n=>{const d=document.createElement('div');d.className='lb'+(n.g3.d===0?' root':n.g3.d===1?' br':'');d.textContent=n.l;LB.append(d);return d});
  hov=null;card.hidden=true;
}
function pick(x,y){let best=null,bd=22;for(const n of nodes){if(!n.g3.vis)continue;const d=Math.hypot(n.g3.sx-x,n.g3.sy-y);if(d<bd){bd=d;best=n}}return best}
function showCard(n){if(!n){card.hidden=true;return}const cr=[];let x=n.g3.p;while(x&&x.g3.d>0){cr.unshift(x.l);x=x.g3.p}
  const m=M.mastery?Math.round(M.mastery(n)*100):0;
  card.innerHTML=`<small>${esc(cr.join(' › ')||'Español')}</small><h2>${esc(n.l)}${n.lv?`<span class="tag">${esc(n.lv)}</span>`:''}</h2><p>${esc(n.ru||'')}${n.c?` · тем внутри: ${n.c.filter(c=>c.ok!==false).length}`:''} · изучено ${m}%</p><small>Клик — открыть на карте</small>`;card.hidden=false}
/* zoom toward the point under the cursor (or the star there) */
function zoomTo(x,y,nr){nr=Math.min(1200,Math.max(60,nr));if(!cam){rad=nr;return}
  const star=pick(x,y);let P;
  if(star)P=cur[star.g3.i].clone();
  else{const v=new THREE.Vector3(x/innerWidth*2-1,-(y/innerHeight)*2+1,.5).unproject(cam),dir=v.sub(cam.position).normalize(),n=tgt.clone().sub(cam.position).normalize(),d=dir.dot(n);
    if(d<=.01){rad=nr;return}P=cam.position.clone().add(dir.multiplyScalar(tgt.clone().sub(cam.position).dot(n)/d))}
  const f=1-nr/rad;tgt.lerp(P,f);if(tgt.length()>450)tgt.setLength(450);rad=nr;tgtFly=null}
function frame(){
  raf=requestAnimationFrame(frame);
  idle++;if(!drag&&idle>90&&!M.rm)th+=.0007;
  if(flyT){rad+=(flyT-rad)*.05;if(Math.abs(flyT-rad)<1)flyT=0}
  if(tgtFly){tgt.lerp(tgtFly,.08);if(tgt.distanceTo(tgtFly)<.5)tgtFly=null}
  cam.position.set(tgt.x+rad*Math.sin(ph)*Math.cos(th),tgt.y+rad*Math.cos(ph),tgt.z+rad*Math.sin(ph)*Math.sin(th));cam.lookAt(tgt);
  const W=innerWidth,H=innerHeight,v=new THREE.Vector3();
  for(const n of nodes){v.copy(cur[n.g3.i]).project(cam);n.g3.sx=(v.x+1)/2*W;n.g3.sy=(1-v.y)/2*H;n.g3.vis=v.z<1}
  const b=drag&&drag.moved?null:pick(mouse.x,mouse.y);
  if(b!==hov){if(hov)sz[hov.g3.i]/=1.8;hov=b;if(hov)sz[hov.g3.i]*=1.8;ng.geo.attributes.size.needsUpdate=true;showCard(hov);cv.style.cursor=hov?'pointer':''}
  for(const n of nodes){const L=lab[n.g3.i],g=n.g3;if(!g.vis){L.style.opacity=0;continue}
    const dist=cam.position.distanceTo(cur[g.i]);
    const show=g.d<=1||n===hov||(hov&&(g.p===hov||hov.g3.p===n))||(n.c&&dist<300)||dist<170;
    L.style.opacity=show?1:0;if(show)L.style.transform=`translate(${g.sx}px,${g.sy}px) ${g.d===0?'translate(-50%,18px)':'translate(10px,-50%)'}`}
  R.render(scene,cam)}
cv.addEventListener('pointerdown',e=>{mouse={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});drag={x:e.clientX,y:e.clientY,th,ph,rad,d:null,moved:false};idle=0;flyT=0});
cv.addEventListener('pointermove',e=>{mouse={x:e.clientX,y:e.clientY};if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});idle=0;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(drag.d==null){drag.d=d;drag.rad=rad}zoomTo((a.x+b.x)/2,(a.y+b.y)/2,drag.rad*drag.d/d);return}
  th=drag.th-(e.clientX-drag.x)*.005;ph=Math.min(2.9,Math.max(.2,drag.ph-(e.clientY-drag.y)*.005))});
cv.addEventListener('pointerup',e=>{pts.delete(e.pointerId);const click=drag&&!drag.moved&&!pts.size;if(!pts.size)drag=null;
  if(click){const n=pick(e.clientX,e.clientY);if(n){close();setTimeout(()=>M.openTo(n),60)}}});
cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);if(!pts.size)drag=null});
cv.addEventListener('wheel',e=>{e.preventDefault();zoomTo(e.clientX,e.clientY,rad*Math.exp(e.deltaY*.0012));idle=0;flyT=0},{passive:false});
cv.addEventListener('dblclick',e=>{if(!pick(e.clientX,e.clientY)){tgtFly=new THREE.Vector3();flyT=620}});
async function open(){wrap.hidden=false;msg.textContent='Загружаю 3D…';msg.hidden=false;
  try{await loadThree()}catch(e){msg.textContent='Не удалось загрузить 3D-библиотеку. Проверьте интернет и попробуйте ещё раз.';return}
  msg.hidden=true;if(!R)setup();build();resize();rad=1100;flyT=620;tgt.set(0,0,0);tgtFly=null;cancelAnimationFrame(raf);frame()}
function close(){wrap.hidden=true;cancelAnimationFrame(raf);raf=0}
$('g3btn').onclick=open;$('g3close').onclick=close;
addEventListener('keydown',e=>{if(!wrap.hidden&&e.key==='Escape'){e.stopPropagation();close()}},true);
}
