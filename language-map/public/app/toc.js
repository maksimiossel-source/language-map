/* "Оглавление": learn the structure by heart (build / recognise / recall) + mastery rings on the map. */
{
const M=window.Mde,{esc,$}=M;
const plain=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');
const nrm=s=>plain((s||'').toLowerCase()).replace(/ё/g,'е').replace(/[^a-zа-я0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return m||n;let p=[...Array(n+1).keys()];
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function cands(n){const o=[nrm(n.l)];if(n.ru)nrm(n.ru).split(/ (?=[а-я])/).length&&o.push(nrm(n.ru),...nrm(n.ru.split(/[:,]/)[0]).split(' / '));return o.filter(Boolean)}
function score(line,n){line=nrm(line);if(!line)return 0;let best=0;
  for(const c of cands(n)){if(line===c)return 3;
    if(lev(line,c)<=Math.max(1,Math.floor(c.length/6)))best=Math.max(best,2);
    else if(line.length>=4&&(c.includes(line)||c.split(' ').some(w=>w.length>=4&&lev(w,line)<=1)))best=Math.max(best,1)}
  return best}

/* ---------- knowledge store ---------- */
const P=()=>M.prog.PG;
function mark(n,ok){const x=P().toc[n.id]||{n:0};x.ok=ok?1:0;x.n=(x.n||0)+1;x.t=Date.now();P().toc[n.id]=x;M.prog.persist()}
const known=n=>!!(P().toc[n.id]&&P().toc[n.id].ok);

/* ---------- mastery (0..1) for rings on the map ---------- */
let mcache={},mver=-1;
function tensePct(t){if(!t)return null;let ok=0;for(const [k,x] of Object.entries(P().srs))if(k.split('|')[1]===t&&x.b>=1)ok++;return Math.min(1,ok/15)}
function mastery(n){
  if(mver!==P().ver){mcache={};mver=P().ver}
  if(n.id in mcache)return mcache[n.id];
  let v;
  if(n.c&&n.c.length){const ch=n.c.map(mastery);v=(ch.reduce((a,b)=>a+b,0)/ch.length)*.8+(known(n)?.2:0)}
  else{const tp=tensePct(M.TK[n.id]);v=(known(n)?.4:0)+(P().seen[n.id]?.2:0)+(tp==null?(P().seen[n.id]?.4:0):tp*.4)}
  return mcache[n.id]=Math.min(1,v)}
M.mastery=mastery;

/* ---------- overlay ---------- */
const ov=$('toc'),tb=$('tbody');
const S={mode:'build',node:null};
try{S.mode=localStorage.getItem(window.LANG.store+'tocmode')||'build'}catch(e){}
function root(){return M.tree()}
function kids(n){return (n.c||[]).filter(c=>c.ok!==false)}
function start(){const n=S.node,K=kids(n);
  S.done=false;S.res=null;
  if(S.mode==='build'){const others=[];(function w(x){if(x!==n&&x.c&&x.d===n.d)x.c.forEach(c=>others.push(c));(x.c||[]).forEach(w)})(root());
    S.placed={};S.sel=null;S.first={};S.pool=shuffle([...K,...shuffle(others.filter(o=>!K.includes(o))).slice(0,2)]);S.flash=null}
  if(S.mode==='recall1'){S.st={};S.cur=0;S.hint={};S.val=''}
  if(S.mode==='list'){S.text=''}
}
function crumbs(){const a=[];let x=S.node;while(x){a.unshift(x);x=x.p}
  return a.map((x,i)=>i===a.length-1?`<b>${esc(x.l)}</b>`:`<button class="lnk" data-tn="${esc(x.id)}">${esc(x.l)}</button>`).join(' › ')}
const pct=x=>Math.round(mastery(x)*100);
function draw(){
  const n=S.node,K=kids(n);
  let h=`<div class="rhead"><h2>Оглавление</h2><div class="seg2">${[['build','Собрать'],['recall1','Узнать'],['list','Вспомнить']].map(([m,l])=>`<button data-tm2="${m}" aria-pressed="${S.mode===m}">${l}</button>`).join('')}</div></div>
    <div class="crumb tcrumb">${crumbs()}</div>`;
  if(S.mode==='build'){
    h+=`<p class="tru">Поставьте каждую ветку «${esc(n.l)}» на место по русской подсказке. Нажмите на карточку, потом на место, или перетащите. Две карточки лишние.</p>
    <div class="tb2"><div class="slots">${K.map((c,i)=>{const p=S.placed[c.id];return `<div class="slot"><span class="hint">${i+1}. ${esc(c.ru||'')}</span>${p?`<span class="fill${S.first[c.id]?'':' late'}">${esc(c.l)}</span>`:`<button class="drop${S.flash===c.id?' bad':''}" data-slot="${esc(c.id)}" aria-label="Место для: ${esc(c.ru||'')}">${S.sel?'поставить сюда':'—'}</button>`}</div>`}).join('')}</div>
    <div class="pool">${S.pool.filter(c=>!S.placed[c.id]).map(c=>`<button class="card${S.sel===c.id?' on':''}" draggable="true" data-card="${esc(c.id)}">${esc(c.l)}</button>`).join('')}</div></div>`;
    const done=K.every(c=>S.placed[c.id]);
    if(done){const f=K.filter(c=>S.first[c.id]).length;h+=`<div class="fb ok"><b>Собрано!</b> С первой попытки: ${f} из ${K.length}.</div>`}
  }
  if(S.mode==='recall1'){
    h+=`<p class="tru">Названия скрыты. Назовите каждую ветку «${esc(n.l)}» — по-испански или по-русски.</p><div class="rlist">${K.map((c,i)=>{const st=S.st[c.id];
      if(st)return `<div class="rrow ${st}"><span class="ri">${i+1}</span><b>${esc(c.l)}</b><small>${esc(c.ru||'')}</small>${st==='shown'?'<em>показано</em>':''}</div>`;
      if(i===S.cur)return `<div class="rrow act"><span class="ri">${i+1}</span><input id="tocin" autocomplete="off" spellcheck="false" placeholder="${S.hint[c.id]?esc(c.l[0])+'…  ('+c.l.length+' букв)':'Название ветки…'}" value="${esc(S.val)}" aria-label="Название ветки ${i+1}">
        <button class="go ghost sm" data-th="${esc(c.id)}">Подсказка</button><button class="go ghost sm" data-tshow="${esc(c.id)}">Показать</button></div>`;
      return `<div class="rrow"><span class="ri">${i+1}</span><span class="q">? ? ?</span>${c.lv?`<small>${esc(c.lv)}</small>`:''}</div>`}).join('')}</div>`;
    if(S.flash)h+=`<div class="fb no"><b>Не то.</b> Попробуйте ещё или возьмите подсказку.</div>`;
    if(K.every(c=>S.st[c.id])){const ok=K.filter(c=>S.st[c.id]==='ok').length;h+=`<div class="fb ok"><b>Готово:</b> ${ok} из ${K.length} без подсказки.</div>`}
  }
  if(S.mode==='list'){
    if(!S.res){h+=`<p class="tru">Перечислите все ветки «${esc(n.l)}» по памяти: по одной в строке, порядок неважен. Всего ${K.length}.</p>
      <textarea id="toclist" rows="${Math.min(12,K.length+1)}" spellcheck="false" placeholder="одна ветка — одна строка">${esc(S.text)}</textarea>
      <div class="tact"><button class="go" data-tcheck="1">Проверить</button></div>`}
    else{const ok=K.filter(c=>S.res[c.id]).length;
      h+=`<div class="sbig">${ok} / ${K.length}</div><div class="tru">опечатки и сокращения засчитаны</div><div class="rlist">${K.map(c=>S.res[c.id]?`<div class="rrow ok"><span class="ri">✓</span><b>${esc(c.l)}</b><small>«${esc(S.res[c.id])}»</small></div>`:`<div class="rrow miss"><span class="ri">✗</span><b>${esc(c.l)}</b><small>${esc(c.ru||'')}</small></div>`).join('')}</div>
      ${S.extra.length?`<p class="note">Не узнал: ${S.extra.map(esc).join(', ')}</p>`:''}<div class="tact"><button class="go" data-tagain="1">Ещё раз</button></div>`}
  }
  const deeper=K.filter(c=>c.c&&kids(c).length);
  if(deeper.length)h+=`<h3>Дальше вглубь</h3><div class="tsrc">${deeper.map(c=>`<button data-tn="${esc(c.id)}">${esc(c.l)} <small>${pct(c)}%</small></button>`).join('')}</div>`;
  const tops=kids(root()),weak=tops.slice().sort((a,b)=>mastery(a)-mastery(b))[0];
  h+=`<h3>Прогресс</h3><div class="cards"><div><b>${pct(root())}%</b><span>вся карта</span></div><div><b>${Object.values(P().toc).filter(x=>x.ok).length}</b><span>названий выучено</span></div><div><b>${pct(n)}%</b><span>${esc(n.l)}</span></div></div>
    ${weak?`<button class="go ghost wide" data-tn="${esc(weak.id)}">Самая слабая ветка → ${esc(weak.l)}</button>`:''}`;
  tb.innerHTML=h;
  const i=$('tocin');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}
}
function open(nodeId){S.node=(nodeId&&M.byId(nodeId))||S.node||root();if(!S.node.c)S.node=S.node.p;start();ov.hidden=false;draw()}
function close(){ov.hidden=true;M.rerenderMap()}
$('tocbtn').onclick=()=>open(M.focusId());
function place(cardId,slotId){const c=M.byId(slotId);if(!c||S.placed[slotId])return;
  if(cardId===slotId){S.placed[slotId]=1;if(S.first[slotId]===undefined)S.first[slotId]=true;mark(c,S.first[slotId]);S.sel=null;S.flash=null}
  else{S.first[slotId]=false;S.flash=slotId;S.sel=null;setTimeout(()=>{if(S.flash===slotId){S.flash=null;draw()}},700)}
  draw()}
function check1(){const n=S.node,K=kids(n),c=K[S.cur];if(!c)return;const v=$('tocin').value;S.val=v;
  if(score(v,c)>0){S.st[c.id]=S.hint[c.id]?'hint':'ok';mark(c,!S.hint[c.id]);S.val='';S.flash=null;nextRow()}else{S.flash=true}draw()}
function nextRow(){const K=kids(S.node);let i=0;while(i<K.length&&S.st[K[i].id])i++;S.cur=i}
function checkList(){const K=kids(S.node),lines=($('toclist').value||'').split(/\n|;/).map(s=>s.trim()).filter(Boolean);S.text=$('toclist').value;
  const pairs=[];lines.forEach((l,li)=>K.forEach(c=>{const s=score(l,c);if(s)pairs.push([s,li,c])}));
  pairs.sort((a,b)=>b[0]-a[0]);const usedL=new Set(),res={};
  for(const [s,li,c] of pairs){if(usedL.has(li)||res[c.id])continue;usedL.add(li);res[c.id]=lines[li]}
  S.res=res;S.extra=lines.filter((l,i)=>!usedL.has(i));K.forEach(c=>mark(c,!!res[c.id]));draw()}
ov.addEventListener('click',e=>{if(e.target===ov){close();return}
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='tclose'){close();return}
  if(b.dataset.tm2){S.mode=b.dataset.tm2;try{localStorage.setItem(window.LANG.store+'tocmode',S.mode)}catch(err){}start();draw();return}
  if(b.dataset.tn){S.node=M.byId(b.dataset.tn);start();draw();return}
  if(b.dataset.card){S.sel=S.sel===b.dataset.card?null:b.dataset.card;draw();return}
  if(b.dataset.slot){if(S.sel)place(S.sel,b.dataset.slot);return}
  if(b.dataset.th){S.hint[b.dataset.th]=1;S.val=$('tocin').value;draw();return}
  if(b.dataset.tshow){const c=M.byId(b.dataset.tshow);S.st[c.id]='shown';mark(c,false);S.val='';S.flash=null;nextRow();draw();return}
  if(b.dataset.tcheck){checkList();return}
  if(b.dataset.tagain){start();draw();return}});
ov.addEventListener('dragstart',e=>{const b=e.target.closest('[data-card]');if(b){e.dataTransfer.setData('text/plain',b.dataset.card);S.sel=b.dataset.card}});
ov.addEventListener('dragover',e=>{if(e.target.closest('[data-slot]'))e.preventDefault()});
ov.addEventListener('drop',e=>{const s=e.target.closest('[data-slot]');if(s){e.preventDefault();place(e.dataTransfer.getData('text/plain')||S.sel,s.dataset.slot)}});
ov.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
  if(e.target.id==='tocin'&&e.key==='Enter'){e.preventDefault();check1()}
  if(e.target.id==='toclist'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();checkList()}});
addEventListener('keydown',e=>{if(!ov.hidden&&e.key==='Escape'){e.stopPropagation();close()}},true);
}
