/* Language pack: English. Everything language-specific the shared app needs. */
(function(){
const TN={ps:'Present Simple',pc:'Present Continuous',pp:'Present Perfect',ppc:'Present Perf. Cont.',pas:'Past Simple',pac:'Past Continuous',pap:'Past Perfect',papc:'Past Perf. Cont.',fs:'Future Simple',fc:'Future Continuous',fp:'Future Perfect',fpc:'Future Perf. Cont.',gt:'be going to',cond:'would + V',condc:'would be + V-ing',condp:'would have + V3',imp:'Imperative',impn:"Don't + V",part:'V3',v2:'V2',ing:'V-ing',s3:'he/she/it'};
for(const k of Object.keys(TN)){TN[k+'-']=TN[k]+' · −';TN[k+'?']=TN[k]+' · ?'}
window.LANG={
  code:'en',store:'mde-en-',dbDoc:'progress-en',
  title:'English Map',rootLabel:'English',
  speech:'en-GB',speechRe:/^en/i,speechMain:/^en[-_](GB|US)/i,
  voiceTest:"Hello! Let's learn English together.",
  femRe:/samantha|karen|zira|susan|hazel|libby|sonia|jenny|aria|emma|serena|kate|moira|tessa|victoria|fiona|allison|ava|joanna|amy|female|woman/i,
  maleRe:/daniel|david|mark|george|ryan|guy|\balex\b|fred|tom|oliver|arthur|\bmale|\bman\b/i,
  aiLang:'английском (британский вариант)',
  defaultVerb:'go',verbHint:'Глагол: go или «идти»',
  unknownRe:/^[a-z]+$/,
  verbTab:'Формы глагола',
  polar:true,noPolar:['imp','impn'],
  TK:{'present-simple':'ps','present-continuous':'pc','present-perfect':'pp','present-perfect-continuous':'ppc','past-simple':'pas','past-continuous':'pac','past-perfect':'pap','past-perfect-continuous':'papc','future-simple':'fs','be-going-to':'gt','future-continuous':'fc','future-perfect':'fp','future-perfect-continuous':'fpc','second-conditional':'cond','third-conditional':'condp','imperative':'imp','questions':'ps?','negatives':'ps-','irregular-verbs':'pas','past-simple-vs-present-perfect':'pp','present-simple-vs-continuous':'ps','past-simple-vs-past-continuous':'pac','will-vs-going-to':'gt','present-for-future':'pc','passive-voice':'pp'},
  TN,
  PR:['I','you','he / she / it','we','you (мн.)','they'],
  SUBJ:['I','you','he','we','you','they'],
  IMPT:['imp','impn'],PRI:['—','you','—','we (let’s)','—','—'],
  KL:{reg:'правильный',stem:'меняется написание',irr:'неправильный'},
  TAGL:{irr:'неправильный'},
  groups:[['reg','Правильные',(v,CJ)=>CJ.kind(v)==='reg'],['stem','Орфография',(v,CJ)=>CJ.kind(v)==='stem'],['irr','Неправильные',(v,CJ)=>CJ.kind(v)==='irr'],
    ['same','V1 = V2 = V3',v=>v.v2&&v.v2===v.inf&&v.v3===v.inf],['v23','V2 = V3',v=>v.v2&&v.v2===v.v3&&v.v2!==v.inf],['diff','Все формы разные',v=>v.v2&&v.v2!==v.v3&&v.v3!==v.inf]],
  why(v,CJ){const o=[];
    if(CJ.kind(v)==='irr'){o.push(`Неправильный глагол: ${v.inf} — ${v.v2} — ${v.v3}. Вторая форма (V2) идёт в Past Simple, третья (V3) — во все Perfect-времена и в пассив.`);
      if(v.inf==='be')o.push('be неправильный и в настоящем: am / is / are, и в прошедшем: was / were. Вопросы и отрицания строятся без do.');
      if(v.inf==='have')o.push('В третьем лице — has.')}
    else{const s=CJ.conj(v,'s3'),g=CJ.conj(v,'ing'),e=CJ.conj(v,'v2');
      if(s.d)o.push(`he/she/it: ${s.form} — ${/ies$/.test(s.form)?'согласная + y → ies':'после s, x, z, ch, sh, o добавляется -es'}.`);
      if(g.d)o.push(`-ing: ${g.form} — ${/ying$/.test(g.form)&&/ie$/.test(v.inf)?'ie → y':/(.)\1ing$/.test(g.form)?'последняя согласная удваивается':'немая e выпадает'}.`);
      if(e.d)o.push(`-ed: ${e.form} — ${/ied$/.test(e.form)?'согласная + y → ied':/(.)\1ed$/.test(e.form)?'последняя согласная удваивается':'к e добавляется только -d'}.`)}
    return o.join(' ')},
  showRule:v=>true,
  strip(v,CJ,cell){const it=[['V1',{form:v.inf,d:null}],['V2',CJ.conj(v,'v2')],['V3',CJ.conj(v,'part')],['V-ing',CJ.conj(v,'ing')],['he/she/it',CJ.conj(v,'s3')]];
    return `<div class="v3strip">${it.map(([l,r],i)=>`${i===3?'<span class="sep">·</span>':''}<span class="v3"><small>${l}</small><b>${cell(r)}</b></span>`).join('')}</div>`},
  MX:[['Present',['ps','pc','pp','ppc']],['Past',['pas','pac','pap','papc']],['Future',['fs','gt','fc','fp','fpc']],['would (условные)',['cond','condc','condp']],['Imperative',['imp','impn']]],
  partNote:(pa,cell)=>`Третья форма (V3): <b>${cell}</b>.`,
  /* trainer */
  MARK:{ps:'Usually',pc:'Right now',pp:'Already',ppc:'For an hour',pas:'Yesterday',pac:'At 8 pm yesterday',pap:'By then',papc:'Before that',fs:'Tomorrow',fc:'This time tomorrow',fp:'By Friday',fpc:'By June',gt:'Next week',cond:'In that case,',condc:'In that case,',condp:'In that case,',imp:'',impn:''},
  impWrap:['','!'],
  BLITZ:['ps','pc','pp','pas','pac','fs','gt','cond'],blitzDefault:'pas',
  distractTenses(t){const b=t.replace(/[-?]$/,''),p=t.slice(b.length);if(this.IMPT.includes(b))return ['ps','imp','impn'];return ['ps','pc','pp','pas','pac','pap','fs'].map(x=>x+p)},
  negFix:(t,f)=>f,
  accents:[],
  pal:['#FF4D5E','#FF8A5B','#FFC857','#FF6FA3','#E63946','#FFA8A8','#F4A261','#D6336C','#FF9F1C','#C9184A','#FFB4A2','#EF476F'],palRoot:'#FFE8E8',g3bg:0x10070A,
  emptyNote:'Справка по этой теме ещё не написана.'
};})();
