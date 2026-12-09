/* Settings: "your own AI" (bring your own API key) and progress export/import.
   The key stays in this browser (localStorage) and is sent only to the provider's API. */
{
const M=window.Mde,$=M.$,esc=M.esc,L_=window.LANG;
const KEY='mde-ai';
const PROV={
  openai:{name:'OpenAI (ChatGPT)',base:'https://api.openai.com/v1',model:'gpt-4o-mini',hint:'Ключ: platform.openai.com → API keys'},
  anthropic:{name:'Anthropic (Claude)',base:'https://api.anthropic.com/v1',model:'claude-haiku-5-5',hint:'Ключ: console.anthropic.com → API keys'},
  compat:{name:'Совместимый с OpenAI',base:'https://openrouter.ai/api/v1',model:'',hint:'OpenRouter, Groq, локальный сервер и т. п.: адрес API и модель'}
};
let cfg={prov:'',key:'',model:'',base:''};
try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};
const configured=()=>!!(cfg.prov&&cfg.key&&(cfg.model||PROV[cfg.prov].model));

async function ask(prompt){
  if(!configured())throw {code:'no_ai'};
  const p=PROV[cfg.prov],model=cfg.model||p.model,base=(cfg.base||p.base).replace(/\/+$/,'');
  let r,text;
  if(cfg.prov==='anthropic'){
    r=await fetch(base+'/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':cfg.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model,max_tokens:700,messages:[{role:'user',content:prompt}]})});
    const d=await r.json().catch(()=>({}));if(!r.ok)throw {code:'http_'+r.status,message:(d.error&&d.error.message)||r.statusText};
    text=(d.content||[]).map(x=>x.text||'').join('');
  }else{
    r=await fetch(base+'/chat/completions',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+cfg.key},
      body:JSON.stringify({model,temperature:.8,messages:[{role:'system',content:'Ты помогаешь изучать языки. Отвечай строго в запрошенном формате, без пояснений.'},{role:'user',content:prompt}]})});
    const d=await r.json().catch(()=>({}));if(!r.ok)throw {code:'http_'+r.status,message:(d.error&&d.error.message)||r.statusText};
    text=((d.choices||[])[0]||{}).message?.content||'';
  }
  return text;
}
async function json(prompt){const t=await ask(prompt),a=t.indexOf('['),z=t.lastIndexOf(']');if(a<0||z<a)throw {code:'empty'};return JSON.parse(t.slice(a,z+1))}

/* ---------- settings modal ---------- */
const ov=$('set'),body=$('setbody');
function draw(msg){
  const p=PROV[cfg.prov];
  body.innerHTML=`<div class="rhead"><h2>Настройки</h2></div>
  <h3>Свой ИИ для примеров</h3>
  <p class="tru">Если подключить свою модель, при нажатии на форму глагола она будет придумывать примеры. ${window.claude?'Внутри Claude это работает и без настройки.':''}</p>
  <label class="fld"><span>Сервис</span><select id="aiProv"><option value="">— не подключать —</option>${Object.entries(PROV).map(([k,v])=>`<option value="${k}"${cfg.prov===k?' selected':''}>${esc(v.name)}</option>`).join('')}</select></label>
  ${p?`<p class="note">${esc(p.hint)}</p>
  <label class="fld"><span>API-ключ</span><input id="aiKey" type="password" autocomplete="off" spellcheck="false" value="${esc(cfg.key)}" placeholder="sk-…"></label>
  <label class="fld"><span>Модель</span><input id="aiModel" spellcheck="false" value="${esc(cfg.model)}" placeholder="${esc(p.model||'например, openai/gpt-4o-mini')}"></label>
  ${cfg.prov==='compat'?`<label class="fld"><span>Адрес API</span><input id="aiBase" spellcheck="false" value="${esc(cfg.base)}" placeholder="${esc(p.base)}"></label>`:''}
  <div class="tact"><button class="go" data-ai="test">Сохранить и проверить</button>${cfg.key?`<button class="go ghost" data-ai="clear">Удалить ключ</button>`:''}</div>
  <p class="note">Ключ хранится только в этом браузере и отправляется напрямую в ${esc(p.name)}. Поставьте на ключ лимит расходов в кабинете сервиса.</p>`:''}
  ${msg?`<div class="fb ${msg.ok?'ok':'no'}"><b>${msg.ok?'Работает.':'Не получилось.'}</b> ${esc(msg.text)}</div>`:''}
  <h3>Прогресс</h3>
  <p class="tru">${window.claude?'Внутри Claude прогресс синхронизируется сам.':'Прогресс хранится в этом браузере. Чтобы перенести его на другое устройство, сохраните файл и загрузите его там.'}</p>
  <div class="tact"><button class="go ghost" data-ai="export">Сохранить прогресс в файл</button><label class="go ghost filebtn">Загрузить из файла<input type="file" id="progFile" accept="application/json,.json" hidden></label></div>`;
}
function read(){const g=id=>{const e=$(id);return e?e.value.trim():''};cfg.key=g('aiKey')||cfg.key;cfg.model=g('aiModel');if($('aiBase'))cfg.base=g('aiBase');save()}
body.addEventListener('change',e=>{if(e.target.id==='aiProv'){cfg={prov:e.target.value,key:cfg.prov===e.target.value?cfg.key:'',model:'',base:''};save();draw()}
  if(e.target.id==='progFile'&&e.target.files[0]){const f=e.target.files[0];f.text().then(t=>{const d=JSON.parse(t);if(!d||!d.srs)throw 0;M.prog.importData(d);draw({ok:true,text:'Прогресс загружен и объединён с текущим.'})}).catch(()=>draw({ok:false,text:'Это не файл прогресса.'}))}});
body.addEventListener('click',async e=>{const b=e.target.closest('[data-ai]');if(!b)return;const a=b.dataset.ai;
  if(a==='test'){read();if(!configured()){draw({ok:false,text:'Укажите ключ и модель.'});return}
    b.textContent='Проверяю…';b.disabled=true;
    try{const t=await ask('Ответь одним словом: ok');draw({ok:true,text:`Модель ответила: «${t.trim().slice(0,40)}». Теперь примеры к формам будет придумывать она.`})}
    catch(err){draw({ok:false,text:(err&&err.message&&!/fetch/i.test(err.message)&&err.message)||'Сервис не ответил. Проверьте ключ, модель и адрес. Внутри Claude прямые запросы к другим сервисам заблокированы — это работает на опубликованном сайте.'})}}
  if(a==='clear'){cfg.key='';save();draw()}
  if(a==='export'){const d=M.prog.exportData(),blob=new Blob([JSON.stringify(d)],{type:'application/json'}),u=URL.createObjectURL(blob),l=document.createElement('a');
    l.href=u;l.download=`progress-${L_.code}-${new Date().toISOString().slice(0,10)}.json`;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
});
$('setbtn').onclick=()=>{ov.hidden=false;draw()};
ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('#setclose'))ov.hidden=true});
addEventListener('keydown',e=>{if(!ov.hidden&&e.key==='Escape'){e.stopPropagation();ov.hidden=true}},true);
M.ai={configured,json,name:()=>configured()?PROV[cfg.prov].name:''};
}
