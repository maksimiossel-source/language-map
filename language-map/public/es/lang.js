/* Language pack: Spanish. Everything language-specific the shared app needs. */
window.LANG={
  code:'es',store:'mde-',dbDoc:'progress',
  title:'Mapa del Español',rootLabel:'Español',
  speech:'es-ES',speechRe:/^es/i,speechMain:/^es[-_]ES/i,
  voiceTest:'Hola, ¿qué tal? Vamos a aprender español juntos.',
  femRe:/m[oó]nica|paulina|marisol|helena|laura|elvira|sabina|dalia|elena|luc[ií]a|ximena|abril|esperanza|camila|paloma|conchita|pen[eé]lope|lupe|isabela|triana|vera|irene|ines|in[eé]s|female|mujer|eea|eef/i,
  maleRe:/jorge|diego|pablo|[aá]lvaro|juan|ra[uú]l|enrique|miguel|carlos|alonso|\bmale|hombre|andr[eé]s|tom[aá]s|jos[eé]|eec|eed/i,
  aiLang:'испанском (вариант Испании)',
  defaultVerb:'tener',verbHint:'Глагол: tener или «иметь»',
  unknownRe:/^[a-záéíóúñü]+(ar|er|ir|ír)$/,
  verbTab:'Спряжение',
  TK:{'presente':'pres','preterito-perfecto':'perf','preterito-indefinido':'indef','preterito-imperfecto':'impf','pluscuamperfecto':'plus','futuro-simple':'fut','futuro-perfecto':'futp','condicional-simple':'cond','condicional-perfecto':'condp','preterito-anterior':'ant','presente-de-subjuntivo':'subj','preterito-perfecto-de-subjuntivo':'subjperf','imperfecto-de-subjuntivo':'subjimp','pluscuamperfecto-de-subjuntivo':'subjplus','imperativo-afirmativo':'impa','imperativo-negativo':'impn'},
  TN:{pres:'Presente',perf:'Pret. perfecto',indef:'Indefinido',impf:'Imperfecto',plus:'Pluscuamperfecto',fut:'Futuro',futp:'Futuro perfecto',cond:'Condicional',condp:'Condicional perfecto',ant:'Pret. anterior',subj:'Subj. presente',subjperf:'Subj. perfecto',subjimp:'Subj. imperfecto',subjplus:'Subj. pluscuamp.',impa:'Imperativo',impn:'Imperativo negativo'},
  PR:['yo','tú','él / ella / usted','nosotros','vosotros','ellos / ustedes'],
  SUBJ:['yo','tú','él','nosotros','vosotros','ellos'],
  IMPT:['impa','impn'],PRI:['—','tú','usted','nosotros','vosotros','ustedes'],
  KL:{reg:'правильный',stem:'смена корня или написания',irr:'неправильный'},
  TAGL:{'e-ie':'e → ie','o-ue':'o → ue','u-ue':'u → ue','e-i':'e → i','zco':'yo на -zco','uir':'-uir: + y','orth':'орфография','vowel':'гласная основа','part':'неправильное причастие','irr':'неправильный'},
  groups:[['reg','Правильные',(v,CJ)=>CJ.kind(v)==='reg'],['e-ie','e → ie',v=>(v.t||[]).includes('e-ie')],['o-ue','o → ue',v=>(v.t||[]).includes('o-ue')],['e-i','e → i',v=>(v.t||[]).includes('e-i')],
    ['zco','-zco / -uir',v=>(v.t||[]).some(x=>x==='zco'||x==='uir')],['orth','Орфография',v=>(v.t||[]).some(x=>x==='orth'||x==='vowel'||x==='part')],['irr','Неправильные',v=>(v.t||[]).includes('irr')]],
  why(v,CJ,Conj){const t=v.t||[],g=Conj.plain(v.inf).slice(-2),o=[];
    if(t.includes('irr'))o.push('Неправильный: эти формы нужно запомнить.'+(v.like?` Спрягается как ${v.like}.`:''));
    if(t.includes('e-ie'))o.push('В presente под ударением e → ie, кроме nosotros и vosotros.'+(g==='ir'?' В indefinido в 3-м лице e → i.':''));
    if(t.includes('o-ue'))o.push('В presente под ударением o → ue, кроме nosotros и vosotros.'+(g==='ir'?' В indefinido в 3-м лице o → u.':''));
    if(t.includes('u-ue'))o.push('Единственный глагол с u → ue в presente.');
    if(t.includes('e-i'))o.push('e → i в presente под ударением и в 3-м лице indefinido.');
    if(t.includes('zco'))o.push('В presente у yo окончание -zco.');
    if(t.includes('uir'))o.push('Между корнем и окончанием появляется y.');
    if(t.includes('vowel'))o.push('Корень на гласную: между гласными i превращается в y.');
    if(t.includes('orth')||(!t.length&&CJ.kind(v)!=='reg'))o.push('Меняется только написание, чтобы сохранить звук: c → qu, g → gu, z → c, g → j.');
    if(t.includes('part'))o.push(`Неправильное причастие: ${v.part}.`);
    return o.join(' ')},
  showRule:v=>v.inf.length>2,
  MX:[['Indicativo · простые времена',['pres','indef','impf','fut','cond']],['Indicativo · сложные времена (haber + participio)',['perf','plus','futp','condp','ant']],['Subjuntivo',['subj','subjperf','subjimp','subjplus']],['Imperativo',['impa','impn']]],
  partNote:(pa,cell)=>`Participio: <b>${cell}</b>.`,
  /* trainer */
  MARK:{pres:'Normalmente',perf:'Hoy',indef:'Ayer',impf:'Antes',plus:'Cuando llegaste,',fut:'Mañana',futp:'Para el lunes',cond:'En ese caso,',condp:'En ese caso,',ant:'Apenas',subj:'Es posible que',subjperf:'Es posible que',subjimp:'Era necesario que',subjplus:'Ojalá',impa:'',impn:''},
  impWrap:['¡','!'],
  BLITZ:['pres','indef','impf','fut','cond','subj','subjimp','impa'],blitzDefault:'indef',
  distractTenses(t){return this.IMPT.includes(t)?['pres','subj','impa','impn']:t.startsWith('subj')?['pres','subj','subjimp','indef','impf']:['pres','indef','impf','fut','cond','perf']},
  negFix:(t,f)=>t==='impn'&&!f.startsWith('no ')?'no '+f:f,
  accents:['á','é','í','ó','ú','ñ','ü'],
  emptyNote:'Справка по этой теме ещё не написана.'
};
