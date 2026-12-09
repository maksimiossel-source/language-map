/* English verb forms engine: 3rd person -s, -ing, -ed spelling rules, irregular V2/V3,
   all tenses in affirmative, negative (suffix "-") and question (suffix "?") forms.
   Same interface as the Spanish engine: make(dict) → {dict, conj(v,t), kind(v)}. */
(function(root){
const plain=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');
const V='aeiou';
const isV=c=>V.includes(c);
const syl=w=>(w.match(/[aeiouy]+/g)||[]).length;
function dbl(w,v){if(v&&v.dbl!=null)return v.dbl;const n=w.length;if(n<3)return false;const a=w[n-3],b=w[n-2],c=w[n-1];
  return syl(w)===1&&!isV(a)&&isV(b)&&!isV(c)&&!'wxy'.includes(c)}
function s3(w){if(w==='have')return 'has';if(w==='be')return 'is';if(/(s|x|z|ch|sh|o)$/.test(w))return w+'es';if(/[^aeiou]y$/.test(w))return w.slice(0,-1)+'ies';return w+'s'}
function ing(w,v){if(v&&v.ing)return v.ing;if(/ie$/.test(w))return w.slice(0,-2)+'ying';if(/[^eioy]e$/.test(w)&&w!=='be')return w.slice(0,-1)+'ing';if(dbl(w,v))return w+w.slice(-1)+'ing';return w+'ing'}
function ed(w,v){if(/e$/.test(w))return w+'d';if(/[^aeiou]y$/.test(w))return w.slice(0,-1)+'ied';if(dbl(w,v))return w+w.slice(-1)+'ed';return w+'ed'}
const RAW={s3:w=>w+'s',ing:w=>w+'ing',ed:w=>w+'ed'};   /* "by the rule" baseline without spelling rules */
const P=['I','you','he','we','you','they'];
const BE_PRES=['am','are','is','are','are','are'],BE_PAST=['was','were','was','were','were','were'];
const NEG={am:'am not',are:"aren't",is:"isn't",was:"wasn't",were:"weren't",have:"haven't",has:"hasn't",had:"hadn't",will:"won't",would:"wouldn't",do:"don't",does:"doesn't",did:"didn't"};
const cap=s=>s[0].toUpperCase()+s.slice(1);
const TENSES=[['ps','Present Simple'],['pc','Present Continuous'],['pp','Present Perfect'],['ppc','Present Perfect Continuous'],['pas','Past Simple'],['pac','Past Continuous'],['pap','Past Perfect'],['papc','Past Perfect Continuous'],['fs','Future Simple'],['fc','Future Continuous'],['fp','Future Perfect'],['fpc','Future Perfect Cont.'],['gt','be going to'],['cond','would + V'],['condc','would be + V-ing'],['condp','would have + V3'],['imp','Imperative'],['impn','Negative imperative']];
const IMPT=['imp','impn'];
/* builds [aux, rest] per person; aux is what moves in questions / takes "not" */
function parts(v,t,F){const b=v.inf,i=F;
  const be=b==='be';
  switch(t){
    case 'ps':return P.map((p,k)=>be?[BE_PRES[k],'',true]:[null,k===2?F.s3(b):b]);
    case 'pc':return P.map((p,k)=>[BE_PRES[k],F.ing(b)]);
    case 'pp':return P.map((p,k)=>[k===2?'has':'have',F.v3]);
    case 'ppc':return P.map((p,k)=>[k===2?'has':'have','been '+F.ing(b)]);
    case 'pas':return P.map((p,k)=>be?[BE_PAST[k],'',true]:[null,F.v2]);
    case 'pac':return P.map((p,k)=>[BE_PAST[k],F.ing(b)]);
    case 'pap':return P.map(()=>['had',F.v3]);
    case 'papc':return P.map(()=>['had','been '+F.ing(b)]);
    case 'fs':return P.map(()=>['will',b]);
    case 'fc':return P.map(()=>['will','be '+F.ing(b)]);
    case 'fp':return P.map(()=>['will','have '+F.v3]);
    case 'fpc':return P.map(()=>['will','have been '+F.ing(b)]);
    case 'gt':return P.map((p,k)=>[BE_PRES[k],'going to '+b]);
    case 'cond':return P.map(()=>['would',b]);
    case 'condc':return P.map(()=>['would','be '+F.ing(b)]);
    case 'condp':return P.map(()=>['would','have '+F.v3]);
  }}
function render(v,t,pol,F){
  if(t==='imp'||t==='impn'){const neg=t==='impn'||pol==='-';const b=v.inf;
    const f=neg?(b==='be'?"don't be":"don't "+b):b;return ['—',f,'—',neg?"let's not "+b:"let's "+b,'—','—']}
  const ps=parts(v,t,F);
  return ps.map(([aux,rest,lone],k)=>{
    if(aux===null){ /* simple tenses need do-support in - and ? */
      const doAux=t==='pas'?'did':(k===2?'does':'do');
      if(pol==='-')return NEG[doAux]+' '+v.inf;
      if(pol==='?')return cap(doAux)+' '+P[k]+' '+v.inf+'?';
      return rest}
    if(pol==='-')return (NEG[aux]||aux+' not')+(rest?' '+rest:'');
    if(pol==='?')return cap(aux)+' '+P[k]+(rest?' '+rest:'')+'?';
    return aux+(rest?' '+rest:'')});
}
function forms(v,regular){const b=v.inf;
  if(regular){const e=RAW.ed(b);return {s3:RAW.s3,ing:RAW.ing,v2:e,v3:e}}
  return {s3:w=>s3(w),ing:w=>ing(w,v),v2:v.v2||ed(b,v),v3:v.v3||ed(b,v)}}
function split(t){const m=t.match(/^([a-z]+)([-?]?)$/);return m?[m[1],m[2]||'']:[t,'']}
function diff(actual,rule){if(actual===rule)return null;let a=0;while(a<actual.length&&a<rule.length&&actual[a]===rule[a])a++;
  let b=0;while(b<actual.length-a&&b<rule.length-a&&actual[actual.length-1-b]===rule[rule.length-1-b])b++;
  if(a+b>=actual.length){if(a>0)a=actual.length-b-1;else b=Math.max(0,actual.length-1)}a=Math.max(0,a);
  return [actual.slice(0,a),actual.slice(a,actual.length-b),actual.slice(actual.length-b)]}
function regular(inf,t){const v={inf};const [base,pol]=split(t);
  if(base==='part')return RAW.ed(inf);if(base==='v2')return RAW.ed(inf);if(base==='ing')return RAW.ing(inf);if(base==='s3')return RAW.s3(inf);
  return render(v,base,pol,forms(v,true))}
function make(list){
  const dict={};list.forEach(v=>dict[v.inf]=v);const cache={};
  function build(v,t){const [base,pol]=split(t),F=forms(v,false);
    if(base==='part')return F.v3;if(base==='v2')return F.v2;if(base==='ing')return F.ing(v.inf);if(base==='s3')return F.s3(v.inf);
    if(v.inf==='be'&&(base==='pp'||base==='pap'||base==='fp'||base==='condp')){}
    return render(v,base,pol,F)}
  function conj(v,t){const k=v.inf+'|'+t;if(cache[k])return cache[k];
    const f=build(v,t),r=regular(v.inf,t);
    const rows=Array.isArray(f)?f.map((x,i)=>({form:x,rule:r[i],d:x==='—'?null:diff(x,r[i])})):{form:f,rule:r,d:diff(f,r)};
    return cache[k]=rows}
  function kind(v){if(v.v2||v.v3||(v.t||[]).includes('irr'))return 'irr';
    for(const t of ['s3','ing','v2'])if(conj(v,t).d)return 'stem';return 'reg'}
  return {dict,conj,kind,regular};
}
const API={make,regular,TENSES,IMPT,plain,forms3:v=>v};
if(typeof module!=='undefined')module.exports=API;else root.Conj=API;
})(this);
