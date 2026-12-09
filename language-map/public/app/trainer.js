/* Trainer + spaced repetition + cross-device progress.
   Loaded after app.js; uses Mde (exported by app.js) for shared helpers. */
{
const {esc,CJref,cellHTML,why,KC,KL,TK,TN,speakText,rerenderPanel,panelState,$}=window.Mde;
const L_=window.LANG,PR=L_.PR,SUBJ=L_.SUBJ,MARK=L_.MARK,IMPT=L_.IMPT||[],SUBI=L_.PRI||[];
const who=(t,i)=>IMPT.includes(t)?SUBI[i]:SUBJ[i];
const SIMPLE=L_.BLITZ;
const BOX=[0,1,3,7,21,45];
const LEN=10;
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const nrm=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
const plain=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');

/* ---------- progress store ---------- */
const PG={srs:{},days:{},toc:{},seen:{},ver:0};
try{const s=JSON.parse(localStorage.getItem(L_.store+'prog')||'null');if(s&&s.srs){PG.srs=s.srs;PG.days=s.days||{};PG.toc=s.toc||{};PG.seen=s.seen||{}}}catch(e){}
let pref=null,saving=false,dirty=false,synced=false;
const dstr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dstr(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dstr(d)};
const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
function persist(){PG.ver++;window.Mde.onProgress&&window.Mde.onProgress();try{localStorage.setItem(L_.store+'prog',JSON.stringify(PG))}catch(e){}dirty=true;flush();drawBadge()}
async function flush(){if(!pref||saving||!dirty)return;saving=true;dirty=false;
  try{await pref.set({srs:PG.srs,days:PG.days,toc:PG.toc,seen:PG.seen,at:Date.now()});synced=true}catch(e){synced=false}
  saving=false;if(dirty)setTimeout(flush,1500)}
function merge(r){
  for(const [k,x] of Object.entries(r.srs||{})){const m=PG.srs[k];if(!m||(x.t||0)>(m.t||0))PG.srs[k]=x}
  for(const [d,x] of Object.entries(r.days||{})){const m=PG.days[d];if(!m||x.n>m.n)PG.days[d]=x}
  for(const [k,x] of Object.entries(r.toc||{})){const m=PG.toc[k];if(!m||(x.t||0)>(m.t||0))PG.toc[k]=x}
  Object.assign(PG.seen,r.seen||{});PG.ver++;
}
(async()=>{try{
  if(!window.claude||!window.claude.use)return;
  const [db,u]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
  if(!db||!u)return;const id=await u.id();if(!id)return;
  pref=db.doc('data/users/'+id+'/'+L_.dbDoc);
  const sn=await pref.get();if(sn.exists)merge(sn.data()||{});
  synced=true;try{localStorage.setItem(L_.store+'prog',JSON.stringify(PG))}catch(e){}
  dirty=true;flush();drawBadge();if(!rev.hidden)drawRev();window.Mde.onProgress&&window.Mde.onProgress();
}catch(e){pref=null}})();

function record(q,ok){
  if(q.v.unknown)return;
  const k=q.v.inf+'|'+q.t+'|'+q.i,it=PG.srs[k]||{b:0},d=today();
  it.b=ok?Math.min((it.b||0)+1,5):0;it.due=ok?addDays(d,BOX[it.b]):d;it.t=Date.now();it.n=(it.n||0)+1;if(!ok)it.e=(it.e||0)+1;
  PG.srs[k]=it;const dd=PG.days[d]||{n:0,ok:0};dd.n++;if(ok)dd.ok++;PG.days[d]=dd;persist();
}
const dueKeys=()=>{const d=today();return Object.keys(PG.srs).filter(k=>PG.srs[k].due<=d)};
function streak(){let s=0,d=today();if(!PG.days[d])d=addDays(d,-1);while(PG.days[d]&&PG.days[d].n){s++;d=addDays(d,-1)}return s}
function acc7(){let n=0,ok=0;for(let i=0;i<7;i++){const x=PG.days[addDays(today(),-i)];if(x){n+=x.n;ok+=x.ok}}return n?Math.round(ok*100/n):null}

/* ---------- questions ---------- */
let SENT=[];fetch('data/sentences.json').then(r=>r.json()).then(d=>{SENT=d}).catch(()=>{});
let lastSent=null;
function keyQ(k){const [inf,t,i]=k.split('|');const CJ=CJref();const v=CJ.dict[inf];if(!v)return null;const row=CJ.conj(v,t)[+i];return {v,t,i:+i,ans:row.form,row}}
function makeQ(t,pool){
  const CJ=CJref();
  const due=dueKeys().filter(k=>k.split('|')[1]===t);
  if(due.length&&Math.random()<.35){const q=keyQ(rnd(due));if(q)return q}
  const bank=SENT.filter(x=>x.t===t&&x!==lastSent&&CJ.dict[x.v]);
  if(bank.length&&Math.random()<.6&&(!pool.length||pool.length>20||pool.some(v=>bank.some(x=>x.v===v.inf)))){
    const x=rnd(bank);lastSent=x;const v=CJ.dict[x.v],row=CJ.conj(v,t)[x.i];return {v,t,i:x.i,ans:row.form,row,sent:x}}
  const v=rnd(pool),i=IMPT.includes(t)?1+Math.floor(Math.random()*5):Math.floor(Math.random()*6),row=CJ.conj(v,t)[i];
  return {v,t,i,ans:row.form,row};
}
function opts(q){
  const CJ=CJref(),seen=new Set([q.ans]),out=[q.ans];
  const A=q.row.d?[q.row.rule]:[];
  const B=shuffle(L_.distractTenses(q.t).filter(x=>x!==q.t).map(x=>{const f=CJ.conj(q.v,x)[q.i].form;return L_.negFix?L_.negFix(q.t,f):f}));
  const C=shuffle([0,1,2,3,4,5].filter(j=>j!==q.i&&!(IMPT.includes(q.t)&&j===0)).map(j=>CJ.conj(q.v,q.t)[j].form));
  const take=x=>{if(x&&x!=='—'&&!seen.has(x)&&out.length<4){seen.add(x);out.push(x)}};
  A.forEach(take);while(out.length<4&&(B.length||C.length)){take(B.shift());take(C.shift())}
  return shuffle(out);
}
function pool(S){const CJ=CJref(),all=window.Mde.verbs();
  if(S.src==='all')return all;
  if(S.src==='err'){const s=new Set(Object.entries(PG.srs).filter(([k,x])=>x.e).map(([k])=>k.split('|')[0]));const l=all.filter(v=>s.has(v.inf));if(l.length)return l}
  return all.filter(v=>CJ.freq.includes(v.inf));
}
function diffSpan(user,ans){if(!user)return '—';
  let a=0;while(a<user.length&&a<ans.length&&user[a]===ans[a])a++;
  let b=0;while(b<user.length-a&&b<ans.length-a&&user[user.length-1-b]===ans[ans.length-1-b])b++;
  const mid=user.slice(a,user.length-b);
  return esc(user.slice(0,a))+(mid?`<s class="bad">${esc(mid)}</s>`:'<s class="bad">·</s>')+esc(user.slice(user.length-b))}

/* ---------- session state ---------- */
function newSession(S,t){S.t=t;S.n=0;S.ok=0;S.run=0;S.errs=[];S.done=false;S.res=null;S.q=null;S.typed='';next(S)}
function next(S){
  if(S.review){if(S.idx>=S.queue.length){S.done=true;S.q=null;return}S.q=keyQ(S.queue[S.idx++]);if(!S.q)return next(S)}
  else{if(S.n>=LEN){S.done=true;S.q=null;return}S.q=makeQ(S.t,pool(S))}
  S.opts=S.mode==='choice'?opts(S.q):null;S.res=null;S.typed='';S.pick=null;
}
function answer(S,val){
  if(!S.q||S.res)return;const q=S.q;let ok;
  if(S.mode==='choice'){S.pick=val;ok=val===q.ans;S.res={ok}}
  else{S.typed=val;const a=nrm(val),b=nrm(q.ans);ok=a===b;S.res={ok,accent:!ok&&plain(a)===plain(b)}}
  S.n++;if(ok){S.ok++;S.run++}else{S.run=0;S.errs.push(q)}
  record(q,ok);
}

/* ---------- rendering ---------- */
function sentLine(q,res){const [a,b]=(q.sent.s||q.sent.es).split('___');const who=IMPT.includes(q.t)?SUBI[q.i]:PR[q.i];
  return `<div class="tline">${esc(a)}<span class="blank${res?(res.ok?' ok':' no'):''}">${res?esc(q.ans):'&nbsp;'}</span>${esc(b||'')}</div><div class="tru">${esc(q.sent.ru)}${res?'':` · <i>${esc(who)}</i>`}</div>`}
function verbHead(q){const k=CJref().kind(q.v);
  return `<div class="tq"><div class="tchips"><span>${esc(window.Mde.TN[q.t])}</span><span>${esc(IMPT.includes(q.t)?SUBI[q.i]:PR[q.i])}</span></div>
    <div class="tverb" style="color:${KC[k]}">${esc(q.v.inf)}</div><div class="tru">${esc(q.v.ru)}</div></div>`}
function feedback(S){const q=S.q,r=S.res,k=CJref().kind(q.v),w=q.row.d?why(q.v):'';
  if(r.ok)return `<div class="fb ok"><b>Верно.</b> ${cellHTML(q.row,k)}${w?`<div class="fbw">${esc(w)}</div>`:''}</div>`;
  const yours=S.mode==='type'?`<div class="fbw">Ваш ответ: ${diffSpan(nrm(S.typed),q.ans)}${r.accent?' — ошибка только в ударении.':''}</div>`:'';
  return `<div class="fb no"><b>${r.accent?'Почти.':'Неверно.'}</b> Правильно: ${cellHTML(q.row,k)}${yours}${w?`<div class="fbw">${esc(w)}</div>`:''}<div class="fbw">Форма вернётся в повторение сегодня.</div></div>`}
function sessionHTML(S){
  const total=S.review?S.queue.length:LEN;
  if(S.done){const pct=S.n?Math.round(S.ok*100/S.n):0;
    return `<div class="sum"><div class="sbig">${S.ok} из ${S.n}</div><div class="tru">${pct>=90?'Отлично!':pct>=70?'Хорошо, ещё немного практики.':'Эти формы стоит повторить.'}</div>
    ${S.errs.length?`<h3>Ошибки — уже в повторении</h3>${S.errs.map(q=>`<div class="row"><span>${esc(q.v.inf)} · ${esc(who(q.t,q.i))} · ${esc(window.Mde.TN[q.t])}</span><span class="f">${cellHTML(q.row,CJref().kind(q.v))}</span></div>`).join('')}`:''}
    <div class="tact"><button class="go" data-tr="again">${S.review?'Готово':'Ещё '+LEN}</button>${!S.review?`<button class="go ghost" data-tr="openrev">Повторение</button>`:''}</div></div>`}
  const q=S.q;
  let h=`<div class="tprog"><span>${Math.min(S.n+(S.res?0:1),total)} / ${total}</span><span class="bar"><i style="width:${Math.round(S.n*100/total)}%"></i></span>${S.run>=3?`<b>серия ${S.run}</b>`:''}</div>`;
  if(S.mode==='choice'){
    h+=`<div class="tsent"><div class="tru">Вставьте <b style="color:${KC[CJref().kind(q.v)]}">${esc(q.v.inf)}</b> — ${esc(q.v.ru)} · ${esc(window.Mde.TN[q.t])}</div>
      ${q.sent?sentLine(q,S.res):`<div class="tline">${IMPT.includes(q.t)?`(${esc(SUBI[q.i])}) ${L_.impWrap[0]}`:(/\?$/.test(q.t)?esc(MARK[q.t.slice(0,-1)]||'')+' … ':esc(MARK[q.t]||MARK[q.t.replace(/-$/,'')]||'')+' '+esc(SUBJ[q.i])+' ')}<span class="blank${S.res?(S.res.ok?' ok':' no'):''}">${S.res?esc(q.ans):'&nbsp;'}</span>${IMPT.includes(q.t)?L_.impWrap[1]:''}</div>`}</div>
      <div class="topts">${S.opts.map((o,j)=>{let c='';if(S.res){if(o===q.ans)c='ok';else if(o===S.pick)c='no'}return `<button data-opt="${j}" class="${c}"${S.res?' disabled':''}><span>${esc(o)}</span><small>${j+1}</small></button>`}).join('')}</div>`;
  }else{
    h+=verbHead(q)+(q.sent?`<div class="tsent">${sentLine(q,S.res)}</div>`:'')+`<label class="tin"><span>Ваш ответ</span><input id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(S.typed)}"${S.res?` disabled class="${S.res.ok?'ok':'no'}"`:''}></label>
      ${S.res?'':`<div class="accs">${L_.accents.map(c=>`<button data-acc="${c}" aria-label="Вставить ${c}">${c}</button>`).join('')}</div>`}`;
  }
  if(S.res)h+=feedback(S);
  h+=`<div class="tfoot"><span>${S.mode==='choice'?'Клавиши 1–4 · Enter — дальше':'Enter — проверить и дальше'}</span>${S.res?`<button class="go" data-tr="next">Дальше</button>`:(S.mode==='type'?`<button class="go" data-tr="check">Проверить</button>`:'')}</div>`;
  return h;
}

/* ---------- blitz ---------- */
const BZ={on:false,end:0,score:0,combo:1,q:null,opts:null,errs:[],tenses:null,timer:null,last:null,flash:''};
function bzNext(){const t=rnd([...BZ.tenses]);BZ.q=makeQ(t,pool(TR));BZ.opts=opts(BZ.q)}
function bzStart(){BZ.on=true;BZ.end=Date.now()+60000;BZ.score=0;BZ.combo=1;BZ.errs=[];BZ.n=0;BZ.ok=0;bzNext();clearInterval(BZ.timer);
  BZ.timer=setInterval(()=>{const st=panelState();if(!st.trainer){clearInterval(BZ.timer);BZ.on=false;return}
    const left=Math.max(0,BZ.end-Date.now()),el=$('btime');if(el){el.textContent=Math.ceil(left/1000);el.parentElement.style.setProperty('--p',(left/600)+'%')}
    if(!left){clearInterval(BZ.timer);BZ.on=false;BZ.done=true;rerenderPanel()}},200);
  BZ.done=false;rerenderPanel()}
function bzHTML(cur){
  if(!BZ.tenses)BZ.tenses=new Set([SIMPLE.includes(cur)?cur:L_.blitzDefault]);
  if(!BZ.on&&!BZ.done)return `<p class="tru">60 секунд. Случайные глаголы и лица из выбранных времён. Верный ответ даёт очки × комбо, ошибка сбрасывает комбо.</p>
    <h3>Времена</h3><div class="tsrc">${SIMPLE.map(t=>`<button data-bt="${t}" aria-pressed="${BZ.tenses.has(t)}">${esc(window.Mde.TN[t])}</button>`).join('')}</div>
    <div class="tact"><button class="go" data-tr="bstart">Старт</button></div>`;
  if(BZ.done)return `<div class="sum"><div class="sbig">${BZ.score}</div><div class="tru">очков · ${BZ.ok} из ${BZ.n} верно</div>
    ${BZ.errs.length?`<h3>Ошибки — уже в повторении</h3>${BZ.errs.map(q=>`<div class="row"><span>${esc(q.v.inf)} · ${esc(who(q.t,q.i))} · ${esc(window.Mde.TN[q.t])}</span><span class="f">${cellHTML(q.row,CJref().kind(q.v))}</span></div>`).join('')}`:''}
    <div class="tact"><button class="go" data-tr="bstart">Ещё раз</button><button class="go ghost" data-tr="breset">Настройки</button></div></div>`;
  const q=BZ.q,left=Math.max(0,BZ.end-Date.now());
  return `<div class="bz"><div><small>очки</small><b>${BZ.score}</b></div><div class="ring" style="--p:${left/600}%"><span id="btime">${Math.ceil(left/1000)}</span></div><div class="r"><small>комбо</small><b style="color:var(--stem)">×${BZ.combo}</b></div></div>
    <div class="bzq ${BZ.flash}">${esc(who(q.t,q.i))} · ${esc(window.Mde.TN[q.t])}<div class="tverb" style="color:${KC[CJref().kind(q.v)]}">${esc(q.v.inf)}</div></div>
    <div class="topts big">${BZ.opts.map((o,j)=>`<button data-bopt="${j}"><span>${esc(o)}</span><small>${j+1}</small></button>`).join('')}</div>`;
}
function bzAnswer(j){if(!BZ.on)return;const q=BZ.q,ok=BZ.opts[j]===q.ans;BZ.n++;
  if(ok){BZ.ok++;BZ.score+=10*BZ.combo;BZ.combo=Math.min(BZ.combo+1,8);BZ.flash='fok'}else{BZ.combo=1;BZ.errs.push(q);BZ.flash='fno'}
  record(q,ok);bzNext();rerenderPanel();BZ.flash='';setTimeout(()=>{const el=document.querySelector('.bzq');if(el)el.classList.remove('fok','fno')},260)}

/* ---------- panel trainer ---------- */
const TR={mode:'choice',src:'freq'};
try{TR.mode=localStorage.getItem(L_.store+'tmode')||'choice';TR.src=localStorage.getItem(L_.store+'tsrc')||'freq'}catch(e){}
function trainerTab(n){
  const t=TK[n.id];if(!CJref())return '<p class="note">Загружаю глаголы…</p>';
  if(TR.mode!=='blitz'&&(TR.t!==t||!TR.started)){TR.started=true;newSession(TR,t)}
  const errN=new Set(Object.entries(PG.srs).filter(([k,x])=>x.e).map(([k])=>k.split('|')[0])).size;
  return `<div class="tmodes"><div class="seg2">${[['choice','Выбор'],['type','Ввод'],['blitz','Блиц']].map(([m,l])=>`<button data-tm="${m}" aria-pressed="${TR.mode===m}">${l}</button>`).join('')}</div>
    <button class="lnk" data-tr="openrev">Повторение${dueKeys().length?` (${dueKeys().length})`:''}</button></div>
    <div class="tsrc">${[['freq','Частые глаголы'],['all','Все глаголы'],['err',`Мои ошибки${errN?' · '+errN:''}`]].map(([s,l])=>`<button data-ts="${s}" aria-pressed="${TR.src===s}">${l}</button>`).join('')}</div>
    <div id="trbox">${TR.mode==='blitz'?bzHTML(t):sessionHTML(TR)}</div>`;
}

/* ---------- review overlay ---------- */
const rev=$('rev'),rbody=$('rbody');let RV=null;
function dueLabel(d){const n=daysBetween(today(),d);return n<=0?'сегодня':n===1?'завтра':`через ${n} дн.`}
function drawRev(){
  if(RV&&!RV.done&&RV.q){rbody.innerHTML=`<div class="rhead"><h2>Повторение</h2><div class="seg2">${[['choice','Выбор'],['type','Ввод']].map(([m,l])=>`<button data-rm="${m}" aria-pressed="${RV.mode===m}">${l}</button>`).join('')}</div></div>${sessionHTML(RV)}`;focusIn(rbody);return}
  if(RV&&RV.done){rbody.innerHTML=`<div class="rhead"><h2>Повторение</h2></div>${sessionHTML(RV)}`;return}
  const due=dueKeys(),a=acc7(),s=streak();
  const days=[...Array(7)].map((_,i)=>addDays(today(),i-6)),mx=Math.max(1,...days.map(d=>(PG.days[d]||{}).n||0));
  const wd=['вс','пн','вт','ср','чт','пт','сб'];
  const queue=Object.entries(PG.srs).sort((x,y)=>x[1].due<y[1].due?-1:x[1].due>y[1].due?1:(x[1].b-y[1].b)).slice(0,10);
  rbody.innerHTML=`<div class="rhead"><h2>Повторение</h2></div>
    <div class="cards"><div><b style="color:${due.length?'var(--bad)':'var(--reg)'}">${due.length}</b><span>повторить сегодня</span></div><div><b>${a==null?'—':a+'%'}</b><span>точность за неделю</span></div><div><b style="color:var(--stem)">${s}</b><span>${s===1?'день':'дней'} подряд</span></div></div>
    ${due.length?`<button class="go wide" data-rv="start">Повторить ${due.length} ${due.length%10===1&&due.length%100!==11?'форму':(due.length%10>=2&&due.length%10<=4&&(due.length%100<10||due.length%100>=20))?'формы':'форм'}</button>`:`<p class="note">${Object.keys(PG.srs).length?'На сегодня всё повторено. Ошибки из тренажёра появятся здесь.':'Пока пусто. Позанимайтесь в тренажёре: ошибки и выученные формы будут возвращаться сюда.'}</p>`}
    <h3>Ответов за неделю</h3><div class="bars">${days.map(d=>{const x=PG.days[d]||{n:0,ok:0};return `<div><i style="height:${Math.round(x.n*72/mx)}px" title="${x.n} ответов, ${x.ok} верно"></i><span>${wd[new Date(d+'T12:00:00').getDay()]}</span></div>`}).join('')}</div>
    ${queue.length?`<h3>Очередь</h3>${queue.map(([k,x])=>{const [inf,t,i]=k.split('|'),c=x.due<=today()?'var(--bad)':x.b>=3?'var(--reg)':'var(--stem)';return `<div class="row"><span><i class="qd" style="background:${c}"></i><b>${esc(inf)}</b> · ${esc(who(t,+i))} · ${esc(window.Mde.TN[t]||t)}</span><span style="color:${c};font-size:13px">${dueLabel(x.due)}</span></div>`}).join('')}`:''}
    <p class="note">Ошибка — форма вернётся сегодня. Верный ответ — через 1, 3, 7, 21, 45 дней. ${pref?(synced?'Прогресс общий для всех ваших устройств.':'Синхронизация…'):'Прогресс сохранён в этом браузере.'}</p>`;
}
function openRev(){RV=null;rev.hidden=false;drawRev();setTimeout(()=>rbody.querySelector('button')?.focus(),0)}
function closeRev(){rev.hidden=true;RV=null;rerenderPanel()}
rev.addEventListener('click',e=>{if(e.target===rev){closeRev();return}
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='rclose'){closeRev();return}
  if(b.dataset.rv==='start'){RV={review:true,queue:shuffle(dueKeys()),idx:0,mode:TR.mode==='type'?'type':'choice',n:0,ok:0,run:0,errs:[]};next(RV);drawRev();return}
  if(b.dataset.rm){RV.mode=b.dataset.rm;if(!RV.res){RV.opts=RV.mode==='choice'?opts(RV.q):null}drawRev();return}
  if(handleSession(RV,b))drawRev();
  if(b.dataset.tr==='again'){RV=null;drawRev()}});
$('revbtn').onclick=openRev;
function drawBadge(){const n=dueKeys().length,bd=$('revn');bd.textContent=n;bd.hidden=!n}
drawBadge();

/* ---------- shared session handlers ---------- */
function handleSession(S,b){
  if(!S)return false;
  if(b.dataset.opt!=null){answer(S,S.opts[+b.dataset.opt]);return true}
  if(b.dataset.tr==='next'){next(S);return true}
  if(b.dataset.tr==='check'){const i=b.closest('#trbox,#rbody').querySelector('#tin');if(i&&i.value.trim()){answer(S,i.value)}return true}
  if(b.dataset.acc){const i=b.closest('#trbox,#rbody').querySelector('#tin');if(i){const p=i.selectionStart??i.value.length;i.value=i.value.slice(0,p)+b.dataset.acc+i.value.slice(i.selectionEnd??p);S.typed=i.value;i.focus();i.setSelectionRange(p+1,p+1)}return false}
  return false;
}
function focusIn(root){const i=root.querySelector('#tin:not([disabled])');if(i){i.focus();const l=i.value.length;i.setSelectionRange(l,l)}else{const nb=root.querySelector('[data-tr=next]');if(nb)nb.focus({preventScroll:true})}}

function panelClick(b){
  if(b.dataset.tm){TR.mode=b.dataset.tm;try{localStorage.setItem(L_.store+'tmode',TR.mode)}catch(e){}TR.started=false;BZ.on=false;BZ.done=false;clearInterval(BZ.timer);return true}
  if(b.dataset.ts){TR.src=b.dataset.ts;try{localStorage.setItem(L_.store+'tsrc',TR.src)}catch(e){}TR.started=false;return true}
  if(b.dataset.tr==='openrev'){openRev();return false}
  if(b.dataset.tr==='again'){TR.started=false;return true}
  if(b.dataset.tr==='bstart'){bzStart();return false}
  if(b.dataset.tr==='breset'){BZ.done=false;return true}
  if(b.dataset.bt){const t=b.dataset.bt;if(BZ.tenses.has(t)&&BZ.tenses.size>1)BZ.tenses.delete(t);else BZ.tenses.add(t);return true}
  if(b.dataset.bopt!=null){bzAnswer(+b.dataset.bopt);return false}
  return handleSession(TR,b);
}
function keys(e,S,root,isPanel){
  const inInput=e.target.id==='tin';
  if(isPanel&&TR.mode==='blitz'&&BZ.on&&/^[1-4]$/.test(e.key)){e.preventDefault();bzAnswer(+e.key-1);return true}
  if(!S||!S.q)return false;
  if(inInput&&e.key==='Enter'){e.preventDefault();if(!S.res){if(e.target.value.trim())answer(S,e.target.value)}else next(S);return true}
  if(inInput)return false;
  if(S.mode==='choice'&&!S.res&&/^[1-4]$/.test(e.key)){e.preventDefault();answer(S,S.opts[+e.key-1]);return true}
  if(S.res&&e.key==='Enter'){e.preventDefault();next(S);return true}
  return false;
}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(!rev.hidden){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeRev();return}if(keys(e,RV,rbody,false)){e.stopPropagation();drawRev()}return}
  const st=panelState();if(!st.trainer)return;
  if(e.target.closest&&e.target.closest('input')&&e.target.id!=='tin')return;
  if(keys(e,TR,$('pbody'),true)){e.stopPropagation();rerenderPanel()}
},true);
document.addEventListener('input',e=>{if(e.target.id==='tin'){const S=!rev.hidden?RV:TR;if(S)S.typed=e.target.value}});

window.Mde.prog={PG,persist,exportData:()=>({lang:L_.code,srs:PG.srs,days:PG.days,toc:PG.toc,seen:PG.seen,at:Date.now()}),importData:d=>{merge(d);persist();drawBadge()},seen:id=>{if(!PG.seen[id]){PG.seen[id]=1;persist()}}};
window.Mde.trainer={trainerTab,panelClick,focus:()=>focusIn($('pbody')),dueCount:()=>dueKeys().length};
}
