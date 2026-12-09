{
const L_=window.LANG;
const NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id);
const svg=$('svg'),cam=$('cam'),EG=$('edges'),NG=$('nodes'),stage=$('stage');
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

let T=null,C={},all=[],byId={};
let multi=false;try{multi=localStorage.getItem(L_.store+'multi')==='1'}catch(e){}
let sel=null,focus=null,view={x:0,y:0,k:1},anim=null;
const els={},leaving=new Set();let shiftHeld=false;
const small=()=>innerWidth<600;

/* ---------- layout ---------- */
const LV=['A1','A2','B1','B2','C1','C2'];let range={a:0,b:5};
try{const r=JSON.parse(localStorage.getItem(L_.store+'range'));if(r&&r.a>=0&&r.b<=5&&r.a<=r.b)range=r}catch(e){}
function markOk(){(function w(n){if(n.c){n.c.forEach(w);n.ok=n.c.some(c=>c.ok)}else{const i=LV.indexOf(n.lv);n.ok=i<0||(i>=range.a&&i<=range.b)}})(T);T.ok=true}
const kids=n=>(n.c||[]).filter(c=>c.ok);
function vis(){const o=[];(function w(n){o.push(n);if(n.open)kids(n).forEach(w)})(T);return o}
function layout(){
  const DX=small()?185:215,ROW=34,pos={};let leaf=0;
  (function w(n){const K=kids(n);if(n.open&&K.length){K.forEach(w);const a=pos[K[0].id].y,b=pos[K[K.length-1].id].y;pos[n.id]={x:n.d*DX,y:(a+b)/2}}else{pos[n.id]={x:n.d*DX,y:leaf*ROW};leaf++}})(T);
  const off=pos[T.id].y;for(const k in pos)pos[k].y-=off;return pos;
}

/* ---------- nodes ---------- */
function mk(n){
  const g=document.createElementNS(NS,'g');g.setAttribute('tabindex','0');g.setAttribute('role','button');
  g.setAttribute('aria-label',n.l+(n.ru?' — '+n.ru:'')+(n.lv?', уровень '+n.lv:''));
  const c=document.createElementNS(NS,'circle');c.setAttribute('class','dot');
  const t=document.createElementNS(NS,'text');t.setAttribute('dy','.35em');t.textContent=n.l;
  if(n.lv){const s=document.createElementNS(NS,'tspan');s.setAttribute('class','lv');s.setAttribute('dx','8');s.textContent=n.lv;t.append(s)}
  const ti=document.createElementNS(NS,'title');ti.textContent=n.ru||'';const rg=document.createElementNS(NS,'circle');rg.setAttribute('class','ring');rg.setAttribute('transform','rotate(-90)');g.append(ti,rg,c,t);
  g.addEventListener('click',e=>{e.stopPropagation();shiftHeld=e.shiftKey;hit(n);shiftHeld=false});
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();hit(n)}});
  const p=document.createElementNS(NS,'path');p.setAttribute('class','e');
  return els[n.id]={g,c,t,p,rg,cx:0,cy:0,s:0,o:0};
}
function chain(){const s=new Set();let x=sel||focus;while(x){s.add(x.id);x=x.p}return s}
function render(){
  const path=chain();
  for(const n of [...vis(),...leaving]){
    const E=els[n.id]||mk(n);
    if(!E.g.isConnected){if(leaving.has(n))continue;NG.append(E.g);if(n.p)EG.append(E.p)}
    const r=n===T?11:(n.c?7:5);E.c.setAttribute('r',Math.max(.01,r*E.s));E.t.setAttribute('x',r+10);
    if(n!==T&&window.Mde.mastery){const m=window.Mde.mastery(n),R=r+4,L=2*Math.PI*R;E.rg.setAttribute('r',R*E.s);E.rg.style.strokeDasharray=`${(L*m*E.s).toFixed(1)} ${L.toFixed(1)}`;E.rg.style.opacity=m>0?1:0}
    E.g.setAttribute('transform',`translate(${E.cx.toFixed(1)},${E.cy.toFixed(1)})`);E.g.style.opacity=E.o;
    const dim=!multi&&focus&&!path.has(n.id)&&n.p!==focus&&n!==T&&!(sel&&n.p===sel.p);
    E.g.setAttribute('class','n'+(n===T?' root':'')+(n.c?' has':'')+(n.open&&n!==T?' open':'')+(n===sel?' sel':'')+(dim?' dim':''));
    if(n.p){const P=els[n.p.id],x1=P.cx,y1=P.cy,x2=E.cx,y2=E.cy,m=(x1+x2)/2;
      E.p.setAttribute('d',`M${x1.toFixed(1)} ${y1.toFixed(1)}C${m.toFixed(1)} ${y1.toFixed(1)},${m.toFixed(1)} ${y2.toFixed(1)},${x2.toFixed(1)} ${y2.toFixed(1)}`);
      E.p.style.opacity=E.o;E.p.setAttribute('class','e'+(path.has(n.id)?' on':'')+(dim?' dim':''))}
  }
  cam.setAttribute('transform',`translate(${view.x.toFixed(1)},${view.y.toFixed(1)}) scale(${view.k.toFixed(3)})`);
}

/* ---------- animation: old branch leaves, camera flies, new nodes arrive ---------- */
const easeOut=t=>1-Math.pow(1-t,3),easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function go(removed=[],target=null){
  const pos=layout(),v=vis(),start=performance.now(),tw=[];
  const D=rm?1:850,G=rm?1:220;
  const hasGone=removed.some(n=>els[n.id]&&els[n.id].g.isConnected),M0=hasGone&&!rm?160:0;
  for(const n of v){const E=els[n.id]||mk(n),isNew=!E.g.isConnected||E.o<.05;
    if(isNew){const P=n.p?els[n.p.id]:null;E.cx=P?P.cx:0;E.cy=P?P.cy:0;E.s=0;E.o=0}
    const i=n.p?kids(n.p).indexOf(n):0;
    tw.push({E,n,x0:E.cx,y0:E.cy,s0:E.s,o0:E.o,x1:pos[n.id].x,y1:pos[n.id].y,delay:isNew?M0+(rm?0:260)+i*(rm?0:35):M0,dur:isNew?(rm?1:620):D,isNew})}
  for(const n of removed){const E=els[n.id];if(E&&E.g.isConnected){const P=els[n.p.id];
    tw.push({E,n,x0:E.cx,y0:E.cy,s0:E.s,o0:E.o,x1:E.cx+(P.cx-E.cx)*.35,y1:E.cy+(P.cy-E.cy)*.35,delay:0,dur:G,gone:true})}}
  const v0={...view};let v1=v0;
  if(target==='home')v1=fitView();
  else if(target==='all'){const W=svg.clientWidth,H=svg.clientHeight,ys=v.map(n=>pos[n.id].y),xs=v.map(n=>pos[n.id].x),y0=Math.min(...ys),y1=Math.max(...ys),x1=Math.max(...xs);
    const k=Math.max(small()?.5:.55,Math.min(1,(H-90)/(y1-y0+40),(W-60)/(x1+300))),tall=(y1-y0)*k>H-90;v1={k,x:small()?16:40,y:tall?40-y0*k:H/2-((y0+y1)/2)*k}}
  else if(target){const W=svg.clientWidth,H=svg.clientHeight,k=small()?.9:1.12;
    const K=target.open&&kids(target).length?kids(target).map(c=>pos[c.id]):[pos[target.id]];
    const xs=[pos[target.id].x,...K.map(p=>p.x)],ys=K.map(p=>p.y);
    const cx=(Math.min(...xs)+Math.max(...xs))/2+70,cy=(Math.min(...ys)+Math.max(...ys))/2;
    const fx=sel?(small()?.5:.33):.5,fy=sel&&small()?.2:.5;
    v1={k,x:W*fx-cx*k,y:H*fy-cy*k}}
  cancelAnimationFrame(anim);
  for(const n of leaving)if(!tw.some(a=>a.gone&&a.n===n)){els[n.id].g.remove();els[n.id].p.remove()}
  leaving.clear();for(const a of tw)if(a.gone)leaving.add(a.n);
  (function f(now){let done=true;
    for(const a of tw){const t=Math.min(1,Math.max(0,(now-start-a.delay)/a.dur));if(t<1)done=false;
      if(a.gone){const e=t*t;a.E.cx=a.x0+(a.x1-a.x0)*e;a.E.cy=a.y0+(a.y1-a.y0)*e;a.E.o=a.o0*(1-t);a.E.s=a.s0*(1-e);
        if(t>=1&&leaving.has(a.n)){a.E.g.remove();a.E.p.remove();leaving.delete(a.n)}continue}
      const e=a.isNew?easeOut(t):easeIO(t);
      a.E.cx=a.x0+(a.x1-a.x0)*e;a.E.cy=a.y0+(a.y1-a.y0)*e;a.E.o=a.o0+(1-a.o0)*Math.min(1,t*1.6);a.E.s=a.s0+(1-a.s0)*e}
    const tc=easeIO(Math.min(1,Math.max(0,(now-start-M0)/D)));if(tc<1&&v1!==v0)done=false;
    view={k:v0.k+(v1.k-v0.k)*tc,x:v0.x+(v1.x-v0.x)*tc,y:v0.y+(v1.y-v0.y)*tc};
    render();anim=done?null:requestAnimationFrame(f);
  })(start);
}

/* ---------- navigation ---------- */
function openTo(t,keepOthers){
  const before=new Set(vis());
  const keep=new Set();let x=t.c?t:t.p;while(x){keep.add(x);x=x.p}
  for(const n of all)n.open=keep.has(n)||(!!keepOthers&&n.open);
  sel=t.c?null:t;focus=t.c?t:t.p;
  const after=new Set(vis());
  go([...before].filter(n=>!after.has(n)),t.c?t:t.p);
  if(sel){show(sel);setHash(sel.id)}else{hidePanel(false);setHash(t===T?'':t.id)}
}
function hit(n){
  if(n===T){home();return}
  if(n.c&&n.open){const before=new Set(vis());const d=[];(function w(x){(x.c||[]).forEach(c=>{d.push(c);w(c)})})(n);
    d.forEach(x=>x.open=false);n.open=false;if(sel&&d.includes(sel)){sel=null;hidePanel(false)}
    focus=n.p===T?null:n.p;const after=new Set(vis());go([...before].filter(x=>!after.has(x)),n.p===T?'home':n.p);setHash(focus?focus.id:'');return}
  openTo(n,multi||shiftHeld);
}
function expandAll(){const before=new Set(vis());for(const n of all)if(n.c)n.open=true;sel=null;focus=null;hidePanel(false);
  const after=new Set(vis());go([...before].filter(x=>!after.has(x)),'all');setHash('')}
function home(){const before=new Set(vis());for(const n of all)n.open=n===T;sel=null;focus=null;hidePanel(false);
  const after=new Set(vis());go([...before].filter(x=>!after.has(x)),'home');setHash('')}
function fitView(){return {k:small()?.85:1,x:small()?20:Math.max(40,svg.clientWidth*.14),y:svg.clientHeight/2}}
let hashLock=false;
function setHash(id){hashLock=true;try{if(id)location.hash=id;else if(location.hash)history.replaceState(null,'',location.pathname+location.search)}catch(e){}setTimeout(()=>hashLock=false,0)}
addEventListener('hashchange',()=>{if(hashLock)return;const n=byId[location.hash.slice(1)];if(n&&n!==sel)openTo(n)});

/* ---------- reference panel ---------- */
const pn=$('pn'),pb=$('pbody');let tab='uso',verb='hablar';
function crumbs(n){const a=[];let x=n.p;while(x&&x!==T){a.unshift(x);x=x.p}return a.map(x=>`<button data-go="${esc(x.id)}">${esc(x.l)}</button>`).join(' › ')}
/* ---------- conjugation tab ---------- */
let CJ=null,VL=[],vgroup='freq',vmode='one',showRule=true;
try{verb=localStorage.getItem(L_.store+'verb')||L_.defaultVerb;vmode=localStorage.getItem(L_.store+'vmode')||'one';showRule=localStorage.getItem(L_.store+'rule')!=='0'}catch(e){verb=L_.defaultVerb}
const TK=L_.TK;
const PR=L_.PR;
const KC={reg:'var(--reg)',stem:'var(--stem)',irr:'var(--irr)'},KL=L_.KL;
const TAGL=L_.TAGL;
const GROUPS=[['freq','Частые'],...L_.groups.map(g=>[g[0],g[1]])];
function why(v){return L_.why(v,CJ,Conj)}
function vfind(inf){inf=inf.trim().toLowerCase();if(CJ.dict[inf])return CJ.dict[inf];
  if(L_.unknownRe.test(inf)&&inf.length>2)return {inf,ru:'нет в словаре: показаны формы по правилу',t:[],unknown:true};return null}
function inGroup(g){if(g==='freq')return VL.filter(v=>CJ.freq.includes(v.inf)).sort((a,b)=>CJ.freq.indexOf(a.inf)-CJ.freq.indexOf(b.inf));const G=L_.groups.find(x=>x[0]===g);return G?VL.filter(v=>G[2](v,CJ)):[]}
function cell(r,k){if(!r.d)return esc(r.form);return `${esc(r.d[0])}<mark style="--c:${KC[k]}">${esc(r.d[1])}</mark>${esc(r.d[2])}`}
const PRI=L_.PRI||[],IMPT_=L_.IMPT||[];
let pol='',polNode=null;const PK=key=>L_.polar&&pol&&!IMPT_.includes(key)&&!(L_.noPolar||[]).includes(key)?key+pol:key;
function tableOne(v,t,k){t=PK(t);const rows=CJ.conj(v,t),imp=IMPT_.includes(t),L=imp?PRI:PR;
  return `<div class="ctab">${rows.map((r,i)=>imp&&i===0?'':`<div class="row"><span>${L[i]}</span><span class="f">${showRule&&r.d&&L_.showRule(v)?`<s>${esc(r.rule)}</s>`:''}${fbtn(r,k,t,i,L[i])}</span></div>`).join('')}</div><div id="fcard" class="fcard" hidden></div><p class="note">Нажмите на форму — услышите её и получите примеры.</p>`}
const MX=L_.MX;
function matrix(v,t,k){const pa=CJ.conj(v,'part');
  const tbl=([title,cols])=>{const imp=IMPT_.includes(cols[0]),L=imp?PRI:PR;
    const head=cols.map(key=>`<th${key===t?' class="cur"':''}>${esc(TN[key])}</th>`).join('');
    const body=L.map((p,i)=>imp&&i===0?'':`<tr><td class="pp">${p.split(' / ')[0]}</td>${cols.map(key=>{const r=CJ.conj(v,PK(key))[i];return `<td${key===t?' class="cur"':''}${r.d?` style="background:color-mix(in srgb,${KC[k]} 10%,transparent)"`:''}>${r.form==='—'?'—':fbtn(r,k,PK(key),i,L[i])}</td>`}).join('')}</tr>`).join('');
    return `<h3 class="mxh">${esc(title)}</h3><div class="mx"><table><thead><tr><th></th>${head}</tr></thead><tbody>${body}</tbody></table></div>`};
  return MX.map(tbl).join('')+`<div id="fcard" class="fcard" hidden></div><p class="note">${L_.partNote(pa,cell(pa,k))} Нажмите на любую форму — услышите её и получите примеры.</p>`}
function fbtn(r,k,t,i,who){return `<button class="fbtn" data-form="${esc(r.form)}" data-ft="${esc(t)}" data-who="${esc(who)}" aria-label="Послушать и примеры: ${esc(r.form)}">${cell(r,k)}</button>`}
/* ---------- examples for a clicked form ---------- */
let EXS=null,sampler=undefined,lastErr='';const exCache={};
try{Object.assign(exCache,JSON.parse(localStorage.getItem(L_.store+'ex')||'{}'))}catch(e){}
function localEx(form){
  if(!EXS){EXS=[];for(const c of Object.values(C))(c.ex||[]).forEach(e=>EXS.push(e));
    fetch('data/sentences.json').then(r=>r.json()).then(d=>{for(const x of d){const v=CJ&&CJ.dict[x.v];if(v)EXS.push([(x.s||x.es).replace('___',CJ.conj(v,x.t)[x.i].form),x.ru])}}).catch(()=>{})}
  const f=Conj.plain(form.toLowerCase()),re=new RegExp('(^|[^a-zñ])'+f.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-zñ]|$)');
  return EXS.filter(e=>re.test(Conj.plain(e[0].toLowerCase()))).slice(0,3)}
function exRow(e){return `<div class="ex"><b>${esc(e[0])}<button class="say" data-say="${esc(e[0])}" aria-label="Послушать пример">▶</button></b><span>${esc(e[1])}</span></div>`}
async function openForm(b){
  const form=b.dataset.form,t=b.dataset.ft,who=b.dataset.who,v=vfind(verb)||CJ.dict[L_.defaultVerb],fc=$('fcard');if(!fc||form==='—')return;
  speak(form.replace(/^no /,'no '));
  pb.querySelectorAll('.fbtn.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');
  const key=v.inf+'|'+t+'|'+form,loc=localEx(form);
  fc.hidden=false;
  const head=`<div class="fhead"><span class="fbig">${esc(form)}</span><button class="say big" data-say="${esc(form)}" aria-label="Послушать ещё раз">▶</button><span class="fmeta">${esc(who)} · ${esc(TN[t]||t)} · ${esc(v.inf)} — ${esc(v.ru)}</span></div>`;
  const render=(gen,state)=>{fc.innerHTML=head+(loc.length?`<h3>Из справочника</h3>${loc.map(exRow).join('')}`:'')+
    (gen&&gen.length?`<h3>Ещё примеры</h3>${gen.map(exRow).join('')}`:'')+
    (state==='load'?`<p class="note">ИИ придумывает примеры…</p>`:state==='off'?(loc.length?'':`<p class="note">Примеров с этой формой в справочнике пока нет.</p>`):state==='err'?`<p class="note">Не удалось получить примеры. ${esc(lastErr)}</p><button class="lnk" data-more="1">Попробовать ещё раз</button>`:'')+
    (gen&&gen.length&&state!=='load'?`<button class="lnk" data-more="1">Другие примеры</button>`:'')};
  if(exCache[key]&&!b.dataset.fresh){render(exCache[key]);return}
  if(sampler===undefined){try{sampler=window.claude&&window.claude.use?await window.claude.use('sample'):null}catch(e){sampler=null}}
  if(!sampler&&!(window.Mde.ai&&window.Mde.ai.configured())){render(null,'off');return}
  render(null,'load');
  const prompt=`Придумай 3 коротких естественных предложения на ${L_.aiLang} (уровень A2–B1), в каждом из которых есть форма «${form}» глагола «${v.inf}» (${TN[t]||t}, лицо: ${who}). Форма должна стоять в предложении ровно в таком написании. Темы — повседневная жизнь, разные ситуации. Верни только JSON: массив из 3 объектов {"es": "предложение", "ru": "перевод на русский"}.`;
  try{const opts={modelTier:'quick',cache:!b.dataset.fresh};let r=null;
    if(!sampler)r=await window.Mde.ai.json(prompt);
    else try{r=await sampler.json(prompt,opts)}catch(e1){if(e1&&(e1.code==='not_granted'||e1.code==='rate_limited'))throw e1}
    if(sampler&&(!r||(!Array.isArray(r)&&!Array.isArray(r.examples)))){const t=await sampler(prompt,opts),tx=(t&&t.text)||'',a=tx.indexOf('['),z=tx.lastIndexOf(']');r=a>=0&&z>a?JSON.parse(tx.slice(a,z+1)):[]}
    if(!Array.isArray(r))r=r.examples||[];
    const f=Conj.plain(form.toLowerCase());
    const gen=r.map(x=>x&&[x.es||x.spanish||x.sentence||x.text,x.ru||x.russian||x.translation]).filter(x=>x&&typeof x[0]==='string'&&typeof x[1]==='string'&&Conj.plain(x[0].toLowerCase()).includes(f)).slice(0,3).map(x=>[x[0].slice(0,200),x[1].slice(0,200)]);
    if(!gen.length)throw {code:'empty'};
    exCache[key]=gen;try{localStorage.setItem(L_.store+'ex',JSON.stringify(exCache))}catch(e){}
    if(fc.isConnected)render(gen)}
  catch(e){const code=e&&e.code;if(code==='not_granted')sampler=null;lastErr=code==='not_granted'?'Доступ к Claude не разрешён для этой страницы.':code==='rate_limited'?'Слишком много запросов, подождите минуту.':code==='empty'?'ИИ ответил, но без нужной формы. Нажмите «Попробовать ещё раз».':(e&&e.message)?'Ошибка: '+e.message:'Ошибка: '+(code||'нет ответа');if(fc.isConnected)render(null,'err')}
}
function conjTab(n){
  const t0=TK[n.id];if(n.id!==polNode){polNode=n.id;pol=/[-?]$/.test(t0)?t0.slice(-1):''}const t=t0.replace(/[-?]$/,'');if(!CJ)return '<p class="note">Загружаю глаголы…</p>';
  const v=vfind(verb)||CJ.dict[L_.defaultVerb],k=v.unknown?'reg':CJ.kind(v),list=inGroup(vgroup);
  const idx=list.findIndex(x=>x.inf===v.inf);
  const same=v.unknown?[]:VL.filter(x=>x!==v&&((v.like&&(x.like===v.like||x.inf===v.like))||(x.like===v.inf)||(!v.like&&k!=='reg'&&!(v.t||[]).includes('irr')&&(v.t||[]).length&&JSON.stringify(x.t)===JSON.stringify(v.t)))).slice(0,6);
  return `<div class="vsearch"><label class="pin vin"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="vq" placeholder="${esc(L_.verbHint)}" autocomplete="off" spellcheck="false" aria-label="Найти глагол"></label><ul id="vdrop" class="vdrop" hidden></ul></div>
  <div class="vgroups">${GROUPS.map(([g,l])=>`<button data-vg="${g}" aria-pressed="${g===vgroup}">${l}</button>`).join('')}</div>
  <div class="vlist">${list.map(x=>`<button data-verb="${esc(x.inf)}" style="--c:${KC[CJ.kind(x)]}" aria-pressed="${x.inf===v.inf}">${esc(x.inf)}</button>`).join('')}</div>
  <div class="vhead"><button class="ib" data-step="-1" aria-label="Предыдущий глагол"${idx<0?' disabled':''}><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
    <div><div class="vname" style="color:${KC[k]}">${esc(v.inf)}${canSay?`<button class="say" data-say="${esc(v.inf)}" aria-label="Послушать">▶</button>`:''}</div><div class="vru">${esc(v.ru)} · ${KL[k]}${(v.t||[]).filter(x=>x!=='irr').map(x=>' · '+TAGL[x]).join('')}</div></div>
    <button class="ib" data-step="1" aria-label="Следующий глагол"${idx<0?' disabled':''}><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div>
  ${k!=='reg'&&!v.unknown?`<div class="whybox" style="--c:${KC[k]}">${esc(why(v))}</div>`:''}
  ${L_.strip&&!v.unknown?L_.strip(v,CJ,r=>cell(r,k)):''}
  <div class="vtools">${L_.polar?`<div class="seg2">${[['','Утверждение'],['-','Отрицание'],['?','Вопрос']].map(([p,l])=>`<button data-pol="${p}" aria-pressed="${p===pol}">${l}</button>`).join('')}</div>`:''}<div class="seg2"><button data-vm="one" aria-pressed="${vmode==='one'}">Одно время</button><button data-vm="all" aria-pressed="${vmode==='all'}">Все времена</button></div>
    ${vmode==='one'?`<label class="chk"><input type="checkbox" id="vrule"${showRule?' checked':''}> по правилу было бы</label>`:''}</div>
  ${vmode==='one'?tableOne(v,t,k):matrix(v,t,k)}
  <div class="legend"><span><i style="background:var(--reg)"></i>правильный</span><span><i style="background:var(--stem)"></i>смена корня / написания</span><span><i style="background:var(--irr)"></i>неправильный</span></div>
  ${same.length?`<p class="note">Так же спрягаются: ${same.map(x=>`<button class="lnk" data-verb="${esc(x.inf)}">${esc(x.inf)}</button>`).join(', ')}</p>`:''}`;
}
function setVerb(inf){verb=inf;try{localStorage.setItem(L_.store+'verb',inf)}catch(e){}show(sel)}
let vhits=[],vhi=0;
function vdrop(){const q=$('vq'),d=$('vdrop');if(!q||!d)return;const s=Conj.plain(q.value.trim().toLowerCase());
  if(!s){d.hidden=true;return}
  const rank=v=>{const i=Conj.plain(v.inf),r=Conj.plain(v.ru.toLowerCase()),w=r.split(/,\s*|\s*\(/);return i.startsWith(s)?(i===s?0:1):r===s?2:w.includes(s)?2.5:r.startsWith(s)?3:r.includes(s)?4:9};
  vhits=VL.map(v=>[rank(v),v]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[1].inf.length-b[1].inf.length).map(x=>x[1]).slice(0,8);
  const u=vfind(q.value);if(u&&u.unknown)vhits.push(u);vhi=0;
  d.innerHTML=vhits.length?vhits.map((v,i)=>{const k=v.unknown?'reg':CJ.kind(v);return `<li data-i="${i}" aria-selected="${i===0}"><i style="background:${KC[k]}"></i><b>${esc(v.inf)}</b><span>${esc(v.ru)}</span><small style="color:${KC[k]}">${v.like?'как '+esc(v.like):KL[k]}</small></li>`}).join(''):'<li class="empty">Не нашёл. Введите инфинитив на -ar, -er или -ir.</li>';
  d.hidden=false}
pb.addEventListener('input',e=>{if(e.target.id==='vq')vdrop()});
pb.addEventListener('keydown',e=>{if(e.target.id!=='vq')return;const d=$('vdrop');
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();vhi=Math.max(0,Math.min(vhits.length-1,vhi+(e.key==='ArrowDown'?1:-1)));[...d.children].forEach((li,i)=>li.setAttribute('aria-selected',i===vhi))}
  else if(e.key==='Enter'&&vhits[vhi]){const v=vhits[vhi];if(v.unknown)setVerb(v.inf);else{if(!inGroup(vgroup).includes(v))vgroup='freq';setVerb(v.inf)}}
  else if(e.key==='Escape'){e.stopPropagation();d.hidden=true}});
pb.addEventListener('change',e=>{if(e.target.id==='vrule'){showRule=e.target.checked;try{localStorage.setItem(L_.store+'rule',showRule?'1':'0')}catch(err){}show(sel)}});
const canSay=true;const vlist=$('vlist');
/* ---------- voices: system Spanish voices + Claude voices ---------- */
const FEM=L_.femRe,MALE=L_.maleRe;
const CLV=[['airy','Claude · airy'],['buttery','Claude · buttery'],['glassy','Claude · glassy'],['rounded','Claude · rounded']];
let sys=[],tts=null,voiceId=null;try{voiceId=localStorage.getItem(L_.store+'voice2')}catch(e){}
const hasSys='speechSynthesis' in window;
function loadVoices(){if(!hasSys)return;sys=speechSynthesis.getVoices().filter(v=>L_.speechRe.test(v.lang));
  const sc=v=>(L_.speechMain.test(v.lang)?3:1)+(FEM.test(v.name)?6:0)-(MALE.test(v.name)&&!FEM.test(v.name)?10:0)+(/google|natural|online|neural/i.test(v.name)?2:0);
  sys.sort((a,b)=>sc(b)-sc(a));sys.forEach(v=>v.fem=FEM.test(v.name)&&!MALE.test(v.name));drawVoices()}
if(hasSys){loadVoices();speechSynthesis.addEventListener?.('voiceschanged',loadVoices);setTimeout(loadVoices,800)}
try{window.claude?.use?.('tts').then(t=>{tts=t;drawVoices()}).catch(()=>{})}catch(e){}
function options(){return [...sys.map(v=>({id:'sys:'+v.name,name:v.name,sub:v.lang+(v.fem?' · женский':''),v})),...(tts?CLV.map(([k,n])=>({id:'claude:'+k,name:n,sub:'голос Claude'})):[])]}
function current(){const o=options();return o.find(x=>x.id===voiceId)||o.find(x=>x.v&&x.v.fem)||(tts?o.find(x=>x.id==='claude:airy'):null)||o[0]}
function speak(text,opt){opt=opt||current();if(!opt){return}
  if(opt.id.startsWith('claude:')){try{speechSynthesis?.cancel()}catch(e){}tts.speak(text,{voice:opt.id.slice(7),language:L_.code,rate:.9}).catch(()=>{});return}
  try{tts?.stop?.()}catch(e){}
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=opt.v;u.lang=opt.v.lang;u.rate=.9;speechSynthesis.speak(u)}catch(e){}}
function drawVoices(){const o=options(),cur=current();
  vlist.innerHTML=o.length?o.map(x=>`<li><label><input type="radio" name="vo" value="${esc(x.id)}"${cur&&x.id===cur.id?' checked':''}><span><b>${esc(x.name)}</b><small>${esc(x.sub)}</small></span></label><button class="say" data-try="${esc(x.id)}" aria-label="Прослушать ${esc(x.name)}">▶</button></li>`).join(''):'<li class="empty">В этом браузере нет испанских голосов. Попробуйте Edge или Chrome.</li>'}
vlist.addEventListener('change',e=>{voiceId=e.target.value;try{localStorage.setItem(L_.store+'voice2',voiceId)}catch(err){}});
vlist.addEventListener('click',e=>{const b=e.target.closest('[data-try]');if(b)speak(L_.voiceTest,options().find(x=>x.id===b.dataset.try))});
const vpop=$('vpop');
$('vbtn').onclick=e=>{e.stopPropagation();vpop.hidden=!vpop.hidden;if(!vpop.hidden){loadVoices();drawVoices()}};
document.addEventListener('click',e=>{if(!vpop.hidden&&!e.target.closest('#vpop'))vpop.hidden=true});
function show(n){window.Mde.prog&&window.Mde.prog.seen(n.id);
  const c=C[n.id];
  let h=`<div class="crumb">${crumbs(n)}</div><h2>${esc(n.l)}${n.lv?`<span class="tag">${esc(n.lv)}</span>`:''}</h2><p class="ru">${esc(n.ru||'')}</p>`;
  if(!c){h+=`<p class="note">${esc(L_.emptyNote)}</p>`;pb.innerHTML=h;pn.classList.add('show');return}
  if(c.rules){
    h+=`<h3>Суть</h3><p class="how">${esc(c.sum)}</p><h3>Правила</h3><ul class="uso">${c.rules.map(u=>`<li>${esc(u)}</li>`).join('')}</ul>
      <h3>Примеры</h3>${c.ex.map(e=>`<div class="ex"><b>${esc(e[0])}${canSay?`<button class="say" data-say="${esc(e[0])}" aria-label="Послушать">▶ слушать</button>`:''}</b><span>${esc(e[1])}</span></div>`).join('')}
      <h3>Обратите внимание</h3><div class="irrbox">${esc(c.pit)}</div>`;
    pb.innerHTML=h;pn.classList.add('show');pn.classList.remove('wide');return}
  h+=`<div class="tabs" role="tablist">
    <button role="tab" data-tab="uso" aria-selected="${tab==='uso'}">Справка</button>
    <button role="tab" data-tab="conj" aria-selected="${tab==='conj'}">${esc(L_.verbTab)}</button>
    <button role="tab" data-tab="train" aria-selected="${tab==='train'}">Тренажёр</button></div>`;
  if(tab==='uso'){
    h+=`<h3>Когда употребляется</h3><ul class="uso">${c.uso.map(u=>`<li>${esc(u)}</li>`).join('')}</ul>
      <h3>Как образуется</h3><p class="how">${esc(c.how)}</p>
      <h3>Слова-маркеры</h3><div class="chips">${c.markers.split(', ').map(m=>`<span class="chip">${esc(m)}</span>`).join('')}</div>
      <h3>Примеры</h3>${c.ex.map(e=>`<div class="ex"><b>${esc(e[0])}${canSay?`<button class="say" data-say="${esc(e[0])}" aria-label="Послушать">▶ слушать</button>`:''}</b><span>${esc(e[1])}</span></div>`).join('')}
      <h3>Неправильные формы</h3><div class="irrbox">${esc(c.irr)}</div>`;
  }else if(tab==='train'){
    h+=window.Mde.trainer.trainerTab(n);
  }else{
    h+=conjTab(n);
  }
  pb.innerHTML=h;pn.classList.add('show');pn.classList.toggle('wide',tab==='conj'&&vmode==='all');
  if(tab==='train')window.Mde.trainer.focus();
}
function hidePanel(r=true){pn.classList.remove('show','wide');if(r){sel=null;render();setHash(focus?focus.id:'')}}
pb.addEventListener('click',e=>{const li=e.target.closest('#vdrop li[data-i]');if(li){const v=vhits[+li.dataset.i];if(v){if(!v.unknown&&!inGroup(vgroup).includes(v))vgroup='freq';setVerb(v.inf)}return}
  const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('fbtn')){openForm(b);return}
  if(b.dataset.more){const on=pb.querySelector('.fbtn.on');if(on){on.dataset.fresh='1';openForm(on).then(()=>{delete on.dataset.fresh})}return}
  if(tab==='train'&&!b.dataset.tab&&!b.dataset.go&&!b.dataset.say&&window.Mde.trainer){if(window.Mde.trainer.panelClick(b))show(sel);return}
  if(b.dataset.go){const n=byId[b.dataset.go];if(n)openTo(n)}
  else if(b.dataset.tab){tab=b.dataset.tab;show(sel)}
  else if(b.dataset.verb){setVerb(b.dataset.verb)}
  else if(b.dataset.vg){vgroup=b.dataset.vg;const l=inGroup(vgroup);if(l.length&&!l.some(x=>x.inf===verb))verb=l[0].inf;setVerb(verb)}
  else if(b.dataset.pol!=null){pol=b.dataset.pol;show(sel)}
  else if(b.dataset.vm){vmode=b.dataset.vm;try{localStorage.setItem(L_.store+'vmode',vmode)}catch(err){}show(sel)}
  else if(b.dataset.step){const l=inGroup(vgroup),i=l.findIndex(x=>x.inf===verb);if(i>=0)setVerb(l[(i+ +b.dataset.step+l.length)%l.length].inf)}
  else if(b.dataset.say)speak(b.dataset.say)});
$('close').onclick=()=>hidePanel();
$('home').onclick=home;$('expandAll').onclick=expandAll;$('collapseAll').onclick=home;

/* ---------- multi-branch mode ---------- */
const mb=$('multi');
function drawMulti(){mb.setAttribute('aria-pressed',multi);mb.title=multi?'Открыто может быть несколько веток':'Открыта одна ветка, остальные сворачиваются'}
mb.onclick=()=>{multi=!multi;try{localStorage.setItem(L_.store+'multi',multi?'1':'0')}catch(e){}drawMulti();render()};
drawMulti();

/* ---------- level filter ---------- */
const lvb=$('lvbtns');
function drawLv(){const full=range.a===0&&range.b===5;
  lvb.innerHTML=LV.map((l,i)=>`<button data-l="${i}" aria-pressed="${!full&&i>=range.a&&i<=range.b}">${l}</button>`).join('')+`<button data-l="all" aria-pressed="${full}">все</button>`;
  $('lvsum').textContent=full?'все уровни':(range.a===range.b?'только '+LV[range.a]:LV[range.a]+'–'+LV[range.b])}
lvb.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.l,full=range.a===0&&range.b===5;
  if(v==='all')range={a:0,b:5};else{const i=+v;range=(!full&&range.a===range.b&&range.a!==i)?{a:Math.min(range.a,i),b:Math.max(range.a,i)}:{a:i,b:i}}
  try{localStorage.setItem(L_.store+'range',JSON.stringify(range))}catch(err){}
  drawLv();applyFilter()});
function applyFilter(){const before=new Set(vis());markOk();
  if(sel&&!sel.ok){sel=null;hidePanel(false)}
  if(focus&&!focus.ok){for(const n of all)n.open=n===T;focus=null}
  for(const n of all)if(n.open&&!n.ok)n.open=false;
  const after=new Set(vis());go([...before].filter(x=>!after.has(x)),sel?sel.p:(focus||'home'));
  if(!pal.hidden)find()}

/* ---------- search palette ---------- */
const pal=$('pal'),q=$('q'),res=$('res');let hits=[],hi=0;
function openPal(){pal.hidden=false;q.value='';find();setTimeout(()=>q.focus(),0)}
function closePal(){pal.hidden=true}
function find(){
  const s=norm(q.value.trim());
  hits=all.filter(n=>n!==T&&n.ok&&(!s||n.key.includes(s))).sort((a,b)=>(+!!a.c-+!!b.c)||(norm(a.l).startsWith(s)?-1:0)-(norm(b.l).startsWith(s)?-1:0)).slice(0,40);
  if(!s)hits=all.filter(n=>n.ok&&(n.d===1||C[n.id])).slice(0,40);
  hi=0;
  res.innerHTML=hits.length?hits.map((n,i)=>`<li role="option" data-i="${i}" aria-selected="${i===hi}"><div><div class="rl">${esc(n.l)}</div><div class="rc">${esc(n.ru||'')}${n.p&&n.p!==T?' · '+esc(n.p.l):''}</div></div><span class="rv">${esc(n.lv||'')}</span></li>`).join(''):'<li class="empty">Ничего не нашлось</li>';
}
function mark(){[...res.children].forEach((li,i)=>li.setAttribute('aria-selected',i===hi));res.children[hi]?.scrollIntoView({block:'nearest'})}
q.addEventListener('input',find);
q.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();hi=Math.min(hits.length-1,hi+1);mark()}
  else if(e.key==='ArrowUp'){e.preventDefault();hi=Math.max(0,hi-1);mark()}
  else if(e.key==='Enter'&&hits[hi]){closePal();openTo(hits[hi])}
  else if(e.key==='Escape')closePal()});
res.addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(li){closePal();openTo(hits[+li.dataset.i])}});
pal.addEventListener('click',e=>{if(e.target===pal)closePal()});
$('openSearch').onclick=openPal;
addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();pal.hidden?openPal():closePal()}
  else if(e.key==='Escape'){if(!pal.hidden)closePal();else if(pn.classList.contains('show'))hidePanel()}});

/* ---------- pan, wheel and pinch zoom ---------- */
const pts=new Map();let drag=null,pinch=null;
function zoomAt(mx,my,k){k=Math.min(2.6,Math.max(.2,k));view.x=mx-(mx-view.x)*k/view.k;view.y=my-(my-view.y)*k/view.k;view.k=k;render()}
stage.addEventListener('pointerdown',e=>{if(e.target.closest('.n'))return;stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===1){drag={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y};stage.classList.add('drag')}
  if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),k:view.k};drag=null}});
stage.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pts.size===2){const [a,b]=[...pts.values()],r=svg.getBoundingClientRect();zoomAt((a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top,pinch.k*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d)}
  else if(drag){cancelAnimationFrame(anim);view.x=drag.vx+e.clientX-drag.x;view.y=drag.vy+e.clientY-drag.y;render()}});
const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(!pts.size){drag=null;stage.classList.remove('drag')}};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
stage.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,view.k*Math.exp(-e.deltaY*.0015))},{passive:false});

/* ---------- stars and theme ---------- */
let sh='';for(let i=0;i<140;i++){const r=Math.random()<.85?.7:1.4;sh+=`<circle cx="${(Math.random()*100).toFixed(2)}%" cy="${(Math.random()*100).toFixed(2)}%" r="${r}" fill="#fff" opacity="${(.15+Math.random()*.5).toFixed(2)}"/>`}
$('stars').innerHTML=sh;
const root=document.documentElement,ti=$('ticon');
const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon='<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
function setTheme(t){root.dataset.theme=t;ti.innerHTML=t==='dark'?sun:moon;$('theme').setAttribute('aria-label',t==='dark'?'Светлая тема':'Тёмная тема');try{localStorage.setItem('mde-theme',t)}catch(e){}}
let saved=null;try{saved=localStorage.getItem('mde-theme')}catch(e){}
setTheme(saved||root.dataset.theme||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'));
$('theme').onclick=()=>setTheme(root.dataset.theme==='dark'?'light':'dark');

/* ---------- shared helpers for trainer.js ---------- */
let rrT=null;
const TN=L_.TN;
window.Mde={openTo:n=>openTo(n),tree:()=>T,byId:id=>byId[id],focusId:()=>focus?focus.id:null,rerenderMap:()=>render(),onProgress:()=>{clearTimeout(rrT);rrT=setTimeout(render,50)},esc,$,KC,KL,TK,TN,why,CJref:()=>CJ,verbs:()=>VL,cellHTML:(r,k)=>cell(r,k),speakText:t=>speak(t),
  rerenderPanel:()=>{if(sel&&pn.classList.contains('show'))show(sel)},
  panelState:()=>({trainer:pn.classList.contains('show')&&tab==='train'&&!!sel&&!!TK[sel.id]})};

/* ---------- load ---------- */
fetch('data/verbs.json').then(r=>r.json()).then(d=>{CJ=Conj.make(d.verbs);CJ.freq=d.freq;VL=d.verbs.slice().sort((a,b)=>a.inf.localeCompare(b.inf,L_.code));if(sel&&tab==='conj')show(sel)}).catch(()=>{});
Promise.all([fetch('data/tree.json').then(r=>r.json()),fetch('data/content.json').then(r=>r.json())]).then(([tree,content])=>{
  T=tree;C=content;
  (function w(n,p,d){n.p=p;n.d=d;n.open=false;all.push(n);byId[n.id]=n;(n.c||[]).forEach(c=>w(c,n,d+1))})(T,null,0);
  for(const n of all){const path=[];let x=n;while(x){path.push(x.l);x=x.p}n.key=norm([n.l,n.ru||'',...path].join(' '))}
  markOk();drawLv();T.open=true;$('loading').remove();view=fitView();
  const start=byId[location.hash.slice(1)];if(start&&!start.ok){range={a:0,b:5};markOk();drawLv()}
  go();if(start)setTimeout(()=>openTo(start),700);
}).catch(()=>{$('loading').textContent='Не удалось загрузить карту. Обновите страницу.'});
}
