/* Conjugation engine: regular rules + stem changes + spelling rules + irregular overrides.
   Works in the browser (window.Conj) and in Node (module.exports) for tests. */
(function(root){
const END={
  pres:{ar:['o','as','a','amos','áis','an'],er:['o','es','e','emos','éis','en'],ir:['o','es','e','imos','ís','en']},
  indef:{ar:['é','aste','ó','amos','asteis','aron'],er:['í','iste','ió','imos','isteis','ieron'],ir:['í','iste','ió','imos','isteis','ieron']},
  impf:{ar:['aba','abas','aba','ábamos','abais','aban'],er:['ía','ías','ía','íamos','íais','ían'],ir:['ía','ías','ía','íamos','íais','ían']}
};
const FUT=['é','ás','á','emos','éis','án'],COND=['ía','ías','ía','íamos','íais','ían'],STRONG=['e','iste','o','imos','isteis','ieron'];
const AUX={perf:['he','has','ha','hemos','habéis','han'],plus:['había','habías','había','habíamos','habíais','habían'],
  futp:['habré','habrás','habrá','habremos','habréis','habrán'],condp:['habría','habrías','habría','habríamos','habríais','habrían'],
  ant:['hube','hubiste','hubo','hubimos','hubisteis','hubieron'],
  subjperf:['haya','hayas','haya','hayamos','hayáis','hayan'],subjplus:['hubiera','hubieras','hubiera','hubiéramos','hubierais','hubieran']};
const SUBJ_END={ar:['e','es','e','emos','éis','en'],er:['a','as','a','amos','áis','an'],ir:['a','as','a','amos','áis','an']};
const SUBJ_IRR={ser:'sea seas sea seamos seáis sean',estar:'esté estés esté estemos estéis estén',ir:'vaya vayas vaya vayamos vayáis vayan',
  haber:'haya hayas haya hayamos hayáis hayan',saber:'sepa sepas sepa sepamos sepáis sepan',dar:'dé des dé demos deis den'};
const IMP_TU={decir:'di',hacer:'haz',ir:'ve',poner:'pon',salir:'sal',ser:'sé',tener:'ten',venir:'ven'};
const MOODS={ind:['pres','indef','impf','fut','cond'],subj:['subj','subjimp'],imp:['impa','impn']};
const IMPT=['impa','impn'];
function accentLast(s){const m={a:'á',e:'é',i:'í',o:'ó',u:'ú'};for(let i=s.length-1;i>=0;i--){if(m[s[i]])return s.slice(0,i)+m[s[i]]+s.slice(i+1);if('áéíóú'.includes(s[i]))return s}return s}
function subjOrth(st,g){if(g!=='ar')return st;return st.replace(/c$/,'qu').replace(/g$/,'gu').replace(/z$/,'c')}
const TENSES=[['pres','Presente'],['indef','Indefinido'],['impf','Imperfecto'],['fut','Futuro'],['cond','Condicional'],['subj','Subj. presente'],['subjimp','Subj. imperfecto'],['impa','Imperativo'],['impn','Imper. negativo']];
const plain=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');
const parts=inf=>{const p=plain(inf);return {stem:inf.slice(0,-2),g:p.slice(-2)}};
const vowelStem=st=>/[aeo]$/.test(plain(st));
function lastSwap(st,from,to){const i=st.lastIndexOf(from);return i<0?st:st.slice(0,i)+to+st.slice(i+from.length)}

/* pure regular forms: the "by the rule" baseline */
function regular(inf,t){
  const {stem,g}=parts(inf);
  if(t==='part')return stem+(g==='ar'?'ado':'ido');
  if(AUX[t]){const p=regular(inf,'part');return AUX[t].map(a=>a+' '+p)}
  if(t==='fut')return FUT.map(e=>plain(inf)+e);
  if(t==='cond')return COND.map(e=>plain(inf)+e);
  if(t==='subj')return SUBJ_END[g].map(e=>subjOrth(stem,g)+e);
  if(t==='subjimp'){const b=regular(inf,'indef')[5].slice(0,-3);return ['ra','ras','ra','ramos','rais','ran'].map((e,i)=>(i===3?accentLast(b):b)+e)}
  if(t==='impa'){const p=regular(inf,'pres'),sj=regular(inf,'subj');return ['—',p[2],sj[2],sj[3],inf.slice(0,-1)+'d',sj[5]]}
  if(t==='impn'){const sj=regular(inf,'subj');return ['—','no '+sj[1],'no '+sj[2],'no '+sj[3],'no '+sj[4],'no '+sj[5]]}
  return END[t][g].map(e=>stem+e);
}

function build(v,t,dict){
  if(v.like&&dict){const base=dict[v.like],pre=v.inf.slice(0,v.inf.length-base.inf.length);
    const f=build(base,t,dict);return Array.isArray(f)?f.map((x,j)=>x==='—'?x:(t==='impa'&&j===1&&/^(ten|pon|ven|sal)$/.test(x))?accentLast(pre+x):x.split(' ').map((w,i,a)=>i===a.length-1?pre+w:w).join(' ')):pre+f}
  const {stem,g}=parts(v.inf),tags=v.t||[];
  if(t==='part'){if(v.part)return v.part;if(vowelStem(stem)&&g!=='ar'&&!tags.includes('uir'))return stem+'ído';return regular(v.inf,'part')}
  if(AUX[t]){const p=build(v,'part',dict);return AUX[t].map(a=>a+' '+p)}
  if(t==='fut'||t==='cond'){const s=v.fut||plain(v.inf);return (t==='fut'?FUT:COND).map(e=>s+e)}
  if(t==='impf')return v.imp||regular(v.inf,'impf');
  if(t==='subj'){
    if(SUBJ_IRR[v.inf])return SUBJ_IRR[v.inf].split(' ');
    const ys=build(v,'pres',dict)[0].slice(0,-1);
    let ns=ys;
    if(ys.replace('ie','e')===stem||ys.replace('ue','o')===stem||ys.replace('ue','u')===stem){ns=stem;
      if(g==='ir'&&tags.includes('e-ie'))ns=lastSwap(stem,'e','i');
      if(g==='ir'&&tags.includes('o-ue'))ns=lastSwap(stem,'o','u');}
    return SUBJ_END[g].map((e,i)=>subjOrth(i===3||i===4?ns:ys,g)+e);
  }
  if(t==='subjimp'){const b=build(v,'indef',dict)[5].slice(0,-3);return ['ra','ras','ra','ramos','rais','ran'].map((e,i)=>(i===3?accentLast(b):b)+e)}
  if(t==='impa'){const p=build(v,'pres',dict),sj=build(v,'subj',dict);
    const vos=v.inf.slice(0,-1)+'d';
    return ['—',IMP_TU[v.inf]||p[2],sj[2],v.inf==='ir'?'vamos':sj[3],vos,sj[5]]}
  if(t==='impn'){const sj=build(v,'subj',dict);return ['—','no '+sj[1],'no '+sj[2],'no '+sj[3],'no '+sj[4],'no '+sj[5]]}
  if(t==='pres'){
    if(v.pres)return v.pres.slice();
    const f=END.pres[g].map((e,i)=>{let s=stem;
      if([0,1,2,5].includes(i)){
        if(tags.includes('e-ie'))s=lastSwap(s,'e','ie');
        else if(tags.includes('o-ue'))s=lastSwap(s,'o','ue');
        else if(tags.includes('u-ue'))s=lastSwap(s,'u','ue');
        else if(tags.includes('e-i'))s=lastSwap(s,'e','i');
        if(tags.includes('uir'))s=s+'y';}
      if(i===0){
        if(tags.includes('zco')&&/c$/.test(s))s=s.slice(0,-1)+'zc';
        if(/gu$/.test(s)&&g!=='ar')s=s.slice(0,-1);
        else if(/g$/.test(s)&&g!=='ar')s=s.slice(0,-1)+'j';}
      return s+e});
    if(v.yo)f[0]=v.yo;
    return f;
  }
  if(t==='indef'){
    if(v.indef)return v.indef.slice();
    if(v.strong)return STRONG.map(e=>v.strong+(e==='ieron'&&/j$/.test(v.strong)?'eron':e));
    const f=END.indef[g].map(e=>stem+e);
    if(g==='ar'){f[0]=f[0].replace(/c(é)$/,'qu$1').replace(/g(é)$/,'gu$1').replace(/z(é)$/,'c$1')}
    else{
      if(g==='ir'&&(tags.includes('e-ie')||tags.includes('e-i'))){const s=lastSwap(stem,'e','i');f[2]=s+'ió';f[5]=s+'ieron'}
      if(g==='ir'&&tags.includes('o-ue')){const s=lastSwap(stem,'o','u');f[2]=s+'ió';f[5]=s+'ieron'}
      if(tags.includes('uir')||vowelStem(stem)){f[2]=stem+'yó';f[5]=stem+'yeron';
        if(!tags.includes('uir')){f[1]=stem+'íste';f[3]=stem+'ímos';f[4]=stem+'ísteis'}}
    }
    return f;
  }
}
/* split a form into [same, changed, same] against the rule form */
function diff(actual,rule){
  if(actual===rule)return null;
  let a=0;while(a<actual.length&&a<rule.length&&actual[a]===rule[a])a++;
  let b=0;while(b<actual.length-a&&b<rule.length-a&&actual[actual.length-1-b]===rule[rule.length-1-b])b++;
  if(a+b>=actual.length){if(a>0)a=actual.length-b-1;else b=Math.max(0,actual.length-1)}
  a=Math.max(0,a);return [actual.slice(0,a),actual.slice(a,actual.length-b),actual.slice(actual.length-b)];
}
function make(dictArr){
  const dict={};dictArr.forEach(v=>dict[v.inf]=v);
  const cache={};
  function conj(v,t){const k=v.inf+'|'+t;if(cache[k])return cache[k];
    const f=build(v,t,dict),r=regular(v.inf,t);
    const rows=Array.isArray(f)?f.map((x,i)=>({form:x,rule:r[i],d:diff(x,r[i])})):{form:f,rule:r,d:diff(f,r)};
    return cache[k]=rows}
  function kind(v){if((v.t||[]).includes('irr'))return 'irr';
    for(const t of ['pres','indef','impf','fut','part','subj']){const c=conj(v,t);if((Array.isArray(c)?c:[c]).some(x=>x.d))return 'stem'}return 'reg'}
  return {dict,conj,kind,regular};
}
const API={make,regular,TENSES,MOODS,IMPT,plain};
if(typeof module!=='undefined')module.exports=API;else root.Conj=API;
})(this);
