'use strict';
const $=q=>document.querySelector(q),esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const NAV=[['conversion','↔','Convertir'],['lire','◈','Lire une date'],['mois','▦','Calendrier'],['age','⌛','Calculer']];
const UTILITY=[['registre','▤','Mes calculs'],['aide','?','Aide et sources']];
const CAL=[['fr','France historique (réforme de 1582)'],['g','Grégorien'],['j','Julien']];
let monthState={year:new Date().getFullYear(),month:new Date().getMonth()+1,calendar:'fr'};
let page='conversion',saved=[],result=null,installPrompt=null,toastTimer,storageOK=true;try{const raw=localStorage.getItem('calendarium.v1');if(raw)saved=restore(JSON.parse(raw)).calculs}catch(e){storageOK=false}
function restore(obj){if(!obj||obj.version!==1||!Array.isArray(obj.calculs)||obj.calculs.some(x=>!x||typeof x.id!=='string'||typeof x.label!=='string'||typeof x.title!=='string'||typeof x.text!=='string'||typeof x.date!=='string'))throw Error('Sauvegarde Chronos invalide.');return {version:1,calculs:obj.calculs.map(x=>({id:x.id,label:x.label,title:x.title,text:x.text,date:x.date}))}}
function persist(next){try{localStorage.setItem('calendarium.v1',JSON.stringify({version:1,calculs:next}));saved=next;storageOK=true;return true}catch(e){toast('Impossible d’enregistrer : exportez vos calculs immédiatement.',true);return false}}
function toast(t,error=false){let el=$('#toast');el.textContent=t;el.className=error?'error':'';el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4500)}
function heading(t,d){return '<div class="heading"><div><h1>'+esc(t)+'</h1>'+(d?'<p>'+esc(d)+'</p>':'')+'</div></div>'}
function button(act,t,id='',primary=false){return '<button type="button" class="'+(primary?'primary':'secondary')+'" data-act="'+act+'" '+(id?'data-id="'+esc(id)+'"':'')+'>'+esc(t)+'</button>'}
const input=(name,label,placeholder='',val='',extra='')=>'<label class="field">'+esc(label)+'<input name="'+name+'" placeholder="'+esc(placeholder)+'" value="'+esc(val)+'" '+extra+'></label>';
const select=(name,label,values,selected)=>'<label class="field">'+esc(label)+'<select name="'+name+'">'+values.map(x=>'<option value="'+esc(x[0])+'" '+(String(x[0])===String(selected)?'selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select></label>';
const submit=t=>'<button type="submit" class="primary">'+esc(t)+'</button>';
const form=(id,fields,t)=>'<form id="'+id+'"><div class="form-grid">'+fields+'</div><div class="actions" style="margin-top:14px">'+submit(t)+'</div></form>';
const panel=(t,body)=>'<section class="panel"><h2>'+esc(t)+'</h2>'+body+'</section>';
const card=(label,value)=>'<div class="date-card"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>';
const info=(t)=>'<p class="note">'+esc(t)+'</p>';
function show(title, cards, extra=''){let texts=cards.map(([k,v])=>k+' : '+v);result={title,text:[title,...texts,extra].filter(Boolean).join('\n')};$('#result').innerHTML='<div class="result"><h3>'+esc(title)+'</h3><div class="date-cards">'+cards.map(([k,v])=>card(k,v)).join('')+'</div>'+(extra?info(extra):'')+'<div class="actions" style="margin-top:16px">'+button('copy','Copier')+button('save','Enregistrer le calcul','',true)+'</div></div>';$('#result').scrollIntoView?.({behavior:'smooth',block:'nearest'})}
function resultError(t){result=null;if(!$('#result')){toast(t,true);return}$('#result').innerHTML='<p class="notice" role="alert">'+esc(t)+'</p>'}
function convert(n,cal='fr'){const g=fromJdn(n),j=fromJdn(n,'j'),fr=fromFrance(n),r=toRep(n);show(weekday(n)[0].toUpperCase()+weekday(n).slice(1)+' '+dateText(cal==='fr'?fr:cal==='j'?j:g),[['Grégorien',dateText(g)],['Julien',dateText(j)],['France (règle générale)',dateText(fr)],['Républicain',r?repText(r):'Hors période historique'],...(r?[['Décade',r.m===13?'Jour complémentaire':DEC[(r.d-1)%10]]]:[])],'Les équivalences grégoriennes antérieures à la réforme sont proleptiques. Le calendrier de l’acte dépend de la région et de l’époque.')}
const CONVERT_CAL=[['g','Grégorien'],['r','Républicain'],['j','Julien']];
const CAL_NAME={g:'grégorien',r:'républicain',j:'julien',fr:'français (réforme de 1582)'};
const conversion={from:'r',to:'g',date:{d:'',m:'',y:''},advanced:false,fr:false};
let conversionValue=null,convertedJdn=null;
const HISTORY=[
 ['États pontificaux, Espagne, Portugal','1582','4 octobre → 15 octobre','10','https://ceti.obspm.fr/public/ressources_lu/pages_calendriers/mctc-calendrier-gregorien.html'],
 ['Royaume de France (règle générale)','1582','9 décembre → 20 décembre','10','https://ceti.obspm.fr/public/ressources_lu/pages_calendriers/mctc-calendrier-gregorien.html'],
 ['Grande-Bretagne','1752','2 septembre → 14 septembre','11','https://ceti.obspm.fr/public/ressources_lu/pages_calendriers/mctc-calendrier-gregorien.html'],
 ['Russie (calendrier civil)','1918','31 janvier → 14 février','13','https://blogs.loc.gov/law/2016/01/christmas-soviet-style/']
];
function calOptions(){return CONVERT_CAL.concat(conversion.fr?[['fr','France historique (réforme de 1582)']]:[])}
function fromInputDate(state){const {d,m,y}=state.date;if(!d||!m||!y)return null;return state.from==='r'?repToJdn(+y,+m,+d):civilToJdn({y:+y,m:+m,d:+d},state.from)}
function inCalendar(n,cal){if(cal==='r'){let r=toRep(n);if(!r)throw Error('Cette date est hors de la période républicaine historique (22 septembre 1792 – 31 décembre 1805).');return r}
 const date=cal==='fr'?fromFrance(n):fromJdn(n,cal);
 if(date.y<1||date.y>9999)throw Error('La date d’arrivée dépasse les années prises en charge (1 à 9999).');
 return date;
}
const fmtDate=(date,cal)=>cal==='r'?repText(date):dateText(date);
const capitalize=s=>s[0].toUpperCase()+s.slice(1);
function sourceFields(){const state=conversion,d=state.date,r=state.from==='r';
 return input('cDay','Jour','JJ',d.d,'type="number" inputmode="numeric" min="1" max="'+(r?30:31)+'"')+
 select('cMonth','Mois',[['','Choisir…'],...(r?REP:MONTHS).map((m,i)=>[i+1,capitalize(m)])],d.m)+
 (r?select('cYear','Année',[['','Choisir…'],...ROMAN.slice(1).map((v,i)=>[i+1,'An '+v])],d.y):input('cYear','Année','AAAA',d.y,'type="number" inputmode="numeric" min="1" max="9999"'));
}
function historyTable(){return '<div class="history-list">'+HISTORY.map(([place,year,transition,days,url])=>'<article><div><strong>'+esc(place)+'</strong><span>'+esc(year)+' · '+esc(days)+' dates sautées</span></div><div>'+esc(transition)+'</div><a href="'+esc(url)+'" target="_blank" rel="noopener">Source ↗</a></article>').join('')+'</div><p class="note">Repères non exhaustifs : frontières, juridictions et confessions peuvent modifier la date d’adoption. Vérifiez le calendrier réellement employé dans l’acte. Le calendrier historique français ne corrige ni le millésime ancien ni la période républicaine.</p>'}
function converterView(){return '<section class="panel converter" aria-label="Convertisseur de calendriers"><form id="unified-conversion" novalidate><div class="conversion-block"><h2>Date de départ</h2>'+select('cFrom','Calendrier de départ',calOptions(),conversion.from)+'<div class="conversion-fields" id="conversion-fields">'+sourceFields()+'</div></div><div class="reverse-line"><button type="button" class="reverse-button secondary" data-act="invert" id="invert" disabled><span aria-hidden="true">⇅</span> Inverser les calendriers</button></div><div class="conversion-block"><h2>Date d’arrivée</h2>'+select('cTo','Calendrier d’arrivée',calOptions(),conversion.to)+'<div id="result" aria-live="polite" aria-atomic="true"></div></div></form><details class="converter-advanced" id="conversion-advanced" '+(conversion.advanced?'open':'')+'><summary>Options avancées et repères historiques</summary><label class="check conversion-check"><input type="checkbox" name="showFrance" '+(conversion.fr?'checked':'')+'>Afficher le mode France historique (avant/après décembre 1582)</label>'+info('La réforme grégorienne française a fait succéder le 20 décembre 1582 au 9 décembre. Ce mode utilise le julien avant le changement et le grégorien après ; il ne devine pas le calendrier d’un acte.')+'<h3>Adoption du calendrier grégorien</h3>'+historyTable()+'<div class="actions">'+button('example-russia','Essayer : révolution d’Octobre 1917')+'</div></details></section>'}
function convertLive(){
 conversionValue=null;convertedJdn=null;result=null;const output=$('#result'),invert=$('#invert');if(!output||!invert)return;invert.disabled=true;
 try{
  const n=fromInputDate(conversion);if(n===null){output.innerHTML='<div class="conversion-empty">Saisissez une date de départ pour obtenir son équivalence.</div>';return}
  const dest=inCalendar(n,conversion.to),src=inCalendar(n,conversion.from),target=fmtDate(dest,conversion.to),source=fmtDate(src,conversion.from),week=capitalize(weekday(n));
  const sentence='Le '+source+' ('+CAL_NAME[conversion.from]+') correspond au '+target+' ('+CAL_NAME[conversion.to]+').';
  const rep=conversion.to==='r'?dest:conversion.from==='r'?src:null;
  const decade=rep?(rep.m===13?'Jour complémentaire':capitalize(DEC[(rep.d-1)%10])):'';
  const warning=(conversion.from==='g'||conversion.to==='g')&&n<jdn({y:1582,m:10,d:15})?'Équivalence grégorienne calculée avant l’introduction du calendrier en 1582.':'';
  conversionValue=target;convertedJdn=n;result={title:week+' '+target,text:[sentence,'Jour de la semaine : '+week,decade?'Calendrier républicain : '+decade:'',warning].filter(Boolean).join('\n')};invert.disabled=false;
  output.innerHTML='<div class="live-result"><span class="result-weekday">'+esc(week)+'</span><strong class="result-date">'+esc(target)+'</strong><p>'+esc(sentence)+'</p>'+(decade?'<p class="note">'+esc(decade)+'</p>':'')+(warning?'<p class="note">'+esc(warning)+'</p>':'')+'<div class="actions">'+button('copy-date','Copier la date','',true)+button('save','Enregistrer le calcul')+'</div></div>';
 }catch(error){output.innerHTML='<div class="conversion-error" role="alert">'+esc(error.message)+'</div>'}
}
function changeConverter(name,value){
 if(name==='cDay'||name==='cMonth'||name==='cYear'){conversion.date[{cDay:'d',cMonth:'m',cYear:'y'}[name]]=value;convertLive();return}
 if(name==='cFrom'){
  if((value==='r')!==(conversion.from==='r'))conversion.date={d:'',m:'',y:''};
  conversion.from=value;$('#conversion-fields').innerHTML=sourceFields();convertLive();
 }
 if(name==='cTo'){conversion.to=value;convertLive()}
}
function invertConversion(){
 if(convertedJdn===null)return;
 const [from,to]=[conversion.to,conversion.from],date=inCalendar(convertedJdn,from);Object.assign(conversion,{from,to,date:{d:String(date.d),m:String(date.m),y:String(date.y)}});render();
}
function updateConversionAdvanced(){
 const details=$('#conversion-advanced');if(details)conversion.advanced=details.open;
}

function monthView(){
 const y=monthState.year,m=monthState.month,cal=monthState.calendar;
 const a=monthEntries(y,m,cal);
 let cells=Array(a[0].weekday).fill('<span aria-hidden="true"></span>');
 for(let d of a){cells.push('<button type="button" class="day" data-act="month-date" data-id="'+d.n+'" aria-label="'+esc(weekday(d.n)+' '+d.day+' '+MONTHS[m-1]+' '+y)+'">'+d.day+'</button>')}
 return heading('Calendrier mensuel','Visualisez les jours de la semaine dans le calendrier historique choisi.')+
 panel('Choisir un mois',form('month',input('year','Année','1765',String(y),'type="number" min="1" max="9999" required')+select('month','Mois',MONTHS.map((n,i)=>[i+1,n]),m)+select('calendar','Calendrier',CAL,cal),'Afficher'))+
 '<section class="panel"><div class="month-nav">'+button('month-prev','← Précédent')+'<h2>'+esc(MONTHS[m-1]+' '+y)+'</h2>'+button('month-next','Suivant →')+'</div><div class="calendar-days">'+DAYS.map(x=>'<span>'+esc(x.slice(0,3))+'</span>').join('')+cells.join('')+'</div>'+
 (cal==='fr'&&y===1582&&m===12?'<p class="notice" style="margin-top:14px">En France, le 9 décembre 1582 a été immédiatement suivi du 20 décembre. Les dix dates intermédiaires sont absentes.</p>':'')+
 '<p class="note">Sélectionnez un jour pour afficher toutes ses équivalences calendaires.</p></section><div id="result" aria-live="polite"></div>';
}
/* Guide des styles. Les exemples sont calculés dans le calendrier de l'acte,
   indépendamment d'une éventuelle conversion au calendrier grégorien. */
const STYLE_GUIDE=[
 {id:'janvier',name:'Circoncision',subtitle:'Style du 1er janvier',start:'1er janvier',rule:'Millésime inchangé, quelle que soit la date.',context:'Usage moderne ; généralisé dans le royaume de France au XVIe siècle.',example:'15/02/1500',sample:'15 février 1500'},
 {id:'noel',name:'Nativité',subtitle:'Style de Noël · style delphinal',start:'25 décembre',rule:'Du 25 au 31 décembre : retrancher un an. Le reste de l’année est inchangé.',context:'Employé notamment dans le Dauphiné et dans des territoires de l’Empire ; vérifier l’époque et la juridiction.',example:'27/12/1500',sample:'27 décembre 1499'},
 {id:'florence',name:'Annonciation — florentin',subtitle:'Incarnation · mode florentin',start:'25 mars',rule:'Du 1er janvier au 24 mars : ajouter un an. À partir du 25 mars, millésime inchangé.',context:'Florence ; attesté également en Lorraine et dans les actes de la cour de Forez au Moyen Âge.',example:'15/02/1500',sample:'15 février 1501'},
 {id:'pise',name:'Annonciation — pisan',subtitle:'Incarnation · mode pisan',start:'25 mars',rule:'Du 25 mars au 31 décembre : retrancher un an. Jusqu’au 24 mars, millésime inchangé.',context:'Pise ; attesté aussi dans des documents méridionaux, notamment à Marseille au Moyen Âge.',example:'10/04/1500',sample:'10 avril 1499'},
 {id:'paques',name:'Pâques',subtitle:'Style pascal · style de France / de Paris',start:'Pâques (date mobile)',rule:'Calculer les deux Pâques successives. Certaines dates de mars ou avril peuvent être absentes ou se présenter deux fois.',context:'Très répandu dans la chancellerie royale française ; pratiqué notamment à l’officialité de Lyon. Le changement pouvait avoir lieu lors des offices du Vendredi ou Samedi saints.',example:'03/04/1491',sample:'3 avril 1491 ou 3 avril 1492'},
 {id:'venise',name:'Vénitien',subtitle:'More veneto',start:'1er mars',rule:'En janvier et février : ajouter un an. À partir du 1er mars, millésime inchangé.',context:'Venise.',example:'15/02/1500',sample:'15 février 1501'},
 {id:'avril',name:'Style du 1er avril',subtitle:'Usage toulousain attesté',start:'1er avril',rule:'De janvier à mars inclus : ajouter un an. À partir du 1er avril, millésime inchangé.',context:'Notaires de Toulouse et de sa région, dans certains actes médiévaux.',example:'29/03/1500',sample:'29 mars 1501'}
];
const STYLE_OPTIONS=STYLE_GUIDE.map(s=>[s.id,s.name+' — '+s.start]);
const STYLE_SOURCES=[
 ['Archives nationales : les abréviations des mois','https://girophares.archives-nationales.culture.gouv.fr/sites/default/files/2024-12/aide%20a%20la%20saisie_V2_0.pdf'],
 ['Vocabulaire international de la diplomatique, nos 575–588 : ères et styles','https://www.cei.lmu.de/VID/'],
 ['Archives patrimoniales d’Angers : calendriers et début de l’année','https://archives.angers.fr/aide-memoire/angers-en-dates/comprendre-les-dates-calendriers-et-debut-d-annee/index.html'],
 ['Édouard Perroy, « Les débuts du style de l’Annonciation en Forez », Provence historique, 1973, p. 217–225','https://www.persee.fr/doc/prohi_0033-1856_1973_num_23_93_3278'],
 ['IRHT-CNRS : Millesimo, outil de chronologie médiévale','https://www.irht.cnrs.fr/fr/ressources/sites-web-outils-corpus/millesimo'],
 ['Benoît-Michel Tock et Olivier Guyotjeannin, « Mos presentis patrie » : les styles de changement du millésime dans les actes français (XIe–XVIe siècle)','https://www.persee.fr/doc/bec_0373-6237_1999_num_157_1_450961']
];
const styleGuideState={date:'15/02/1500',cal:'j'};
const styleFormState={date:'',style:'read',cal:'j'};
function styleResultRows(raw,cal){
 const d=parseDate(raw);
 if(!Number.isInteger(d.y)||d.y<1||d.y>9998||d.m<1||d.m>12||d.d<1||d.d>31||d.d>(d.m===2?29:dim(2000,d.m,cal)))throw Error('Jour, mois ou année transcrits invalides.');
 return STYLE_GUIDE.map(s=>{
  try{const values=styleCandidates(d,s.id,cal).map(r=>dateText(r.date));return {style:s,values,error:values.length?'':'Pas de date possible dans ce millésime.'}}
  catch(error){return {style:s,values:[],error:error.message}}
 });
}
function styleGuideResults(){
 const el=$('#style-comparison-result');if(!el)return;
 try{
  const rows=styleResultRows(styleGuideState.date,styleGuideState.cal);
  const title='Date lue : '+dateText(parseDate(styleGuideState.date))+' · '+(styleGuideState.cal==='j'?'julien':'grégorien');
  el.innerHTML='<div class="style-result-title">'+esc(title)+'</div><div class="style-compare-list">'+rows.map(({style:s,values,error})=>'<article class="style-compare-row"><div><strong>'+esc(s.name)+'</strong><span class="note">'+esc(s.start)+'</span></div><div class="style-compare-value">'+(values.length?values.map(v=>'<strong>'+esc(v)+'</strong>').join('<span class="note">ou</span>'):'<span class="note">'+esc(error)+'</span>')+(values.length===2?'<span class="badge warn">Deux dates possibles</span>':'')+'</div><div>'+button('guide-to-style','Rectifier',s.id)+'</div></article>').join('')+'</div><p class="note">Ces résultats sont des hypothèses alternatives, et non une identification du style de l’acte. Le jour et le mois restent dans le calendrier sélectionné ; seule l’année est rectifiée. Pour le style pascal, le calcul suppose un changement d’année le dimanche de Pâques.</p>';
 }catch(error){el.innerHTML='<p class="notice" role="alert">'+esc(error.message)+'</p>'}
}
function stylesGuideView(){
 const overview='<div class="style-identity-grid">'+
 [['Calendrier','Le système qui fixe les jours, mois et années bissextiles : julien, grégorien…'],['Ère','Le point d’origine du décompte des années, par exemple l’ère chrétienne.'],['Style','Le moment de l’année où change le millésime : 1er janvier, 25 mars, Pâques…']].map(([t,d])=>'<div class="style-definition"><h3>'+esc(t)+'</h3><p>'+esc(d)+'</p></div>').join('')+'</div>';
 const formulas=[
 ['An de grâce · an de Dieu · an du Seigneur','Formules usuelles de datation chrétienne. Elles ne prouvent pas que l’année commence le 1er janvier.'],
 ['De l’Incarnation · anno Incarnationis','Peut évoquer l’Annonciation, mais ce nom n’établit pas à lui seul un changement de millésime le 25 mars, ni le mode florentin ou pisan.'],
 ['De la Nativité · anno Nativitatis','Peut évoquer la naissance du Christ. Il faut vérifier si le rédacteur suivait effectivement le style de Noël.'],
 ['Avant / après Pâques · ante / post Pascham','Indications particulièrement utiles pour trancher une date double dans un millésime pascal ; consulter aussi la pratique de l’office de changement d’année.'],
 ['Ancien / nouveau style · a. st. / n. st.','Dans l’édition des actes médiévaux, le nouveau style est le plus souvent le millésime ramené au 1er janvier. Ces expressions peuvent aussi signaler le calendrier julien ou grégorien dans d’autres contextes.'],
 ['An du règne · an de la Passion · indiction','Autres systèmes de datation : année depuis l’avènement d’un souverain, comput fondé sur la Passion, ou cycle de quinze ans. Ils demandent d’autres données et ne se convertissent pas par un simple changement de millésime.']
 ];
 const glossary='<dl class="style-glossary">'+formulas.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
 const cards='<div class="style-card-grid">'+STYLE_GUIDE.map(s=>'<article class="style-guide-card"><div class="style-card-top"><span class="style-start">'+esc(s.start)+'</span><h3>'+esc(s.name)+'</h3><p class="note">'+esc(s.subtitle)+'</p></div><p><strong>Règle </strong>'+esc(s.rule)+'</p><p><strong>Usage </strong>'+esc(s.context)+'</p><div class="style-example"><span class="note">Exemple (date lue → année rectifiée)</span><strong>'+esc(s.example)+' → '+esc(s.sample)+'</strong></div>'+button('style-example','Essayer cette date',s.id)+'</article>').join('')+'</div>';
 const local='<p>Dans les minutes notariales étudiées par Édouard Perroy, vers 1320–1330, la cour de Forez datait selon l’Annonciation florentine, tandis que le bailliage de Mâcon et l’officialité de Lyon utilisaient le style pascal. Le notaire pouvait donc suivre des usages distincts selon l’autorité compétente.</p><div class="style-local-date"><div><span class="note">Cour de Forez</span><strong>12 avril 1324</strong></div><div><span class="note">Cour royale, avant Pâques</span><strong>12 avril 1323</strong></div></div><p>Barthélemy Floris, notaire de Montbrison, a précisé cette double datation dans un acte du 12 avril : Pâques tombait le 15 avril 1324. Les deux dates renvoient au même jour, dans le calendrier julien. Sans la mention « avant Pâques », le 12 avril 1323 du style pascal serait ambigu : il pourrait correspondre au 12 avril 1323 ou au 12 avril 1324 ramenés au 1er janvier.</p><div class="actions">'+button('style-forez','Comparer le 12/04/1323')+'</div><p class="note">Source : Édouard Perroy, Provence historique, 1973, p. 217–218. Ne pas généraliser cette pratique à toutes les paroisses du Forez ni à tous les siècles.</p>';
 return panel('Calendrier, ère et style : trois notions différentes',overview+'<div class="notice style-notice">« An de grâce 1500 » ne donne pas, à lui seul, la date du changement d’année. Il faut identifier le lieu, l’époque et la juridiction qui a produit le document.</div>')+
  panel('Les sept styles occidentaux pris en charge',cards)+
  panel('Expressions rencontrées dans les archives',glossary)+
  panel('Un cas concret : le Forez médiéval',local)+
  panel('Autres ères et changements de calendrier',info('Le style byzantin commençait au 1er septembre et se combinait souvent avec un décompte depuis la création supposée du monde. Les usages slaves de mars et d’ultra-mars, l’Hégire, l’ère hispanique et les années de règne ne relèvent pas de ce comparateur. Un nombre inscrit dans le texte ne suffit pas à choisir son ère.')+info('En France, la généralisation du 1er janvier à la suite des édits de Charles IX (1563/1564, application progressive ; emploi général à partir de 1568) est distincte de l’adoption du calendrier grégorien en décembre 1582.')+info('Pour documenter votre interprétation, conservez toujours la date transcrite à l’identique, la date normalisée, le calendrier retenu, le style et les éléments qui justifient ce choix.'))+
  panel('Sources et approfondissements','<ul class="source-list">'+STYLE_SOURCES.map(([t,url])=>'<li><a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(t)+'</a></li>').join('')+'</ul>');
}

/* Quatre espaces, avec un outil actif à la fois. Les anciens liens restent utilisables. */
const CALENDAR_TOOLS=[['mois','Mois et jours de la semaine'],['fetes','Fêtes fixes et mobiles']];
const CALC_TOOLS=[['age','Âge ou écart'],['birth','Naissance estimée'],['shift','Date relative ou décalage'],['overlap','Comparer deux périodes'],['reign','Année de règne']];
let calendarTool='mois',calcTool='age';
let guideOpen=false,lastHash=null;
const toolSelector=(id,options,value)=>'<div class="tool-selector">'+select(id,'Outil',options,value)+'</div>';
function fold(title,body,attrs=''){return '<details class="tool-fold" '+attrs+'><summary>'+esc(title)+'</summary><div class="fold-body">'+body+'</div></details>'}
const RESULT='<div id="result" aria-live="polite"></div>';
const fixedFeasts=[
 ['epiphanie','Épiphanie',1,6],['chandeleur','Chandeleur (Présentation)',2,2],['joseph','Saint-Joseph',3,19],['annonciation','Annonciation',3,25],['jean','Saint-Jean-Baptiste (Nativité)',6,24],['pierrepaul','Saints Pierre et Paul',6,29],['assomption','Assomption',8,15],['michel','Saint-Michel (archanges)',9,29],['toussaint','Toussaint',11,1],['martin','Saint-Martin de Tours',11,11],['noel','Noël',12,25]
];
const mobileFeasts=[['cendres','Mercredi des Cendres',-46],['rameaux','Rameaux',-7],['vendredi','Vendredi saint',-2],['paques','Pâques',0],['ascension','Ascension',39],['pentecote','Pentecôte',49],['trinite','Trinité',56],['dieu','Fête-Dieu',60]];
const FEAST_OPTIONS=[['mobile','Toutes les fêtes mobiles'],['fixed','Toutes les fêtes fixes'],...fixedFeasts.map(([id,n])=>['fix-'+id,n]),...mobileFeasts.map(([id,n])=>['mob-'+id,n])];
function feastView(){return panel('Retrouver une fête',form('feast',select('feast','Fête',FEAST_OPTIONS,'mobile')+input('year','Année (millésime ramené au 1er janvier)','1765','1765','type="number" min="1" max="9998" required')+select('cal','Calendrier',CAL,'fr')+select('relative','Date recherchée',[['0','Jour de la fête'],['-1','Veille'],['1','Lendemain']],'0'),'Afficher la date')+info('Dates traditionnelles occidentales, non exhaustives. Les fêtes peuvent être transférées ou varier localement ; vérifiez le sanctoral de l’époque et du diocèse.')+'<p class="note"><a href="https://nominis.cef.fr/" target="_blank" rel="noopener">Nominis (CEF)</a> · <a href="https://millesimo.irht.cnrs.fr/" target="_blank" rel="noopener">Millesimo (IRHT-CNRS)</a></p>')+RESULT}
function calendarView(){return heading('Calendrier','')+toolSelector('calendar-tool',CALENDAR_TOOLS,calendarTool)+(calendarTool==='fetes'?feastView():monthView().replace(/^<div class="heading">[\s\S]*?<\/div><\/div>/,''))}
const SHIFT_OPTIONS=[['days','Ajouter ou retirer des jours'],['previous-month','Jour du mois précédent'],['next-month','Jour du mois suivant'],...DAYS.map((d,i)=>['prev-'+i,capitalize(d)+' précédent']),...DAYS.map((d,i)=>['next-'+i,capitalize(d)+' suivant'])];
function shiftFields(){return input('date','Date de référence','01/01/1900','','required')+select('cal','Calendrier',CAL,'fr')+select('mode','Date recherchée',SHIFT_OPTIONS,'days')+'<div id="shift-value">'+input('days','Nombre de jours (négatif pour retirer)','-7','','type="number" min="-365000" max="365000" required')+'</div>'}
function updateShiftFields(){const f=$('#shift'),el=$('#shift-value');if(!f||!el)return;const mode=f.elements.mode.value,needs=mode==='days'||mode.endsWith('-month');el.hidden=!needs;el.innerHTML=needs?input('days',mode==='days'?'Nombre de jours (négatif pour retirer)':'Jour du mois',mode==='days'?'-7':'15','',mode==='days'?'type="number" min="-365000" max="365000" required':'type="number" min="1" max="31" required'):''}
function calcView(){
 let h='';
 if(calcTool==='age')h=panel('Âge ou écart entre deux dates',form('age',input('start','Première date','04/02/1888','','required')+select('startCal','Calendrier de départ',CAL,'fr')+input('end','Seconde date','13/10/1919','','required')+select('endCal','Calendrier d’arrivée',CAL,'fr'),'Calculer l’écart'));
 if(calcTool==='birth')h=panel('Retrouver une fenêtre de naissance',form('birth',input('death','Date de décès / de l’acte','19/06/1935','','required')+select('cal','Calendrier de l’acte',CAL,'fr')+input('age','Âge déclaré en années révolues','45','','type="number" min="0" max="150" required')+input('tolerance','Marge d’erreur (± années)','0','0','type="number" min="0" max="20" required'),'Estimer'));
 if(calcTool==='shift')h=panel('Retrouver une date relative',form('shift',shiftFields(),'Calculer')+info('« Lundi précédent » désigne strictement le lundi avant la date de référence, même si celle-ci tombe un lundi.'));
 if(calcTool==='overlap')h=panel('Vérifier la compatibilité de deux périodes',form('overlap',input('a','Période 1 — du','01/01/1780','','required')+input('b','Au','31/12/1782','','required')+input('c','Période 2 — du','01/01/1781','','required')+input('d','Au','31/12/1783','','required')+select('cal','Calendrier des quatre dates',CAL,'fr'),'Comparer')+info('Une date exacte correspond à une période d’un seul jour. Le chevauchement rend les estimations compatibles, sans prouver leur identité.'));
 if(calcTool==='reign')h=panel('Convertir une année de règne',form('reign',input('start','Date d’origine du règne attestée','14/05/1643','','required')+select('cal','Calendrier',CAL,'fr')+input('year','Numéro de l’année de règne (I, II, XIX, 19…)','XX','','required'),'Estimer la période')+info('Hypothèse : les années de règne commencent à l’anniversaire de la date d’origine indiquée. Les usages historiques peuvent retenir l’avènement, le sacre ou une autre convention.'));
 return heading('Calculer','')+toolSelector('calc-tool',CALC_TOOLS,calcTool)+h+RESULT;
}
function readingView(){
 return heading('Lire une date ancienne','')+panel('Décoder et rectifier une date',form('style',input('date','Date transcrite ou nombre romain','15 7bre MDCLII',styleFormState.date,'required')+select('style','Style du document',[['read','Lire sans rectifier le millésime'],['compare','Inconnu — comparer les styles'],...STYLE_OPTIONS],styleFormState.style)+select('cal','Calendrier du document',[['j','Julien'],['g','Grégorien']],styleFormState.cal),'Interpréter')+'<div class="reading-hint"><strong>7bre</strong> = septembre · <strong>8bre</strong> = octobre · <strong>9bre</strong> = novembre · <strong>Xbre / 10bre</strong> = décembre<br><span class="note">MDCLII seul donne 1652. Les nombres romains sont lus selon les formes usuelles.</span></div><div class="actions reading-examples">'+button('read-example','Exemple : 15 7bre MDCLII','abbrev')+button('read-example','Exemple : 15/02/1500','style')+'</div>'+info('La formule « an de grâce » ne suffit pas à identifier le début de l’année.')+'<div id="style-comparison-result" aria-live="polite"></div>')+RESULT+fold('Guide des styles, expressions et sources',stylesGuideView(),'id="style-guide" '+(guideOpen?'open':''))+fold('Dates liées aux fêtes ou aux jours de la semaine','<div class="actions">'+button('nav','Calendrier des fêtes','fetes')+button('nav','Dates relatives','shift')+'</div>');
}
function runReading(){
 const dest=$('#style-comparison-result');if(dest)dest.innerHTML='';$('#result').innerHTML='';result=null;
 const p=historicDate(styleFormState.date);
 if(p.number!==undefined){if(!Number.isInteger(p.number)||p.number<1)throw Error('Nombre entier positif attendu.');show('Nombre interprété',[['Transcription',styleFormState.date],['Valeur',String(p.number)]],'Un nombre seul ne permet pas de reconnaître une ère ni un style.');return}
 const date=p.date,d=dateShort(date),cal=styleFormState.cal;
 if(date.d<1||date.m<1||date.y<1||date.y>9998||date.m>12||date.d>(date.m===2?29:dim(2000,date.m,cal)))throw Error('Date transcrite invalide.');
 if(styleFormState.style==='read'){show('Date transcrite',[['Date lue',dateText(date)]],valid(date,cal)?'Aucune correction de millésime ou de calendrier n’a été appliquée.':'Cette date n’est pas valide dans le calendrier indiqué avec ce millésime. Vérifiez le style et comparez les corrections possibles.');return}
 if(styleFormState.style==='compare'){Object.assign(styleGuideState,{date:d,cal});styleGuideResults();return}
 const values=styleCandidates(date,styleFormState.style,cal);
 if(!values.length){show('Aucune date possible',[],'Le style peut comporter un millésime où cette date n’existe pas. Vérifiez le calendrier et la convention locale.');return}
 show(values.length===2?'Deux dates possibles':'Millésime rectifié',values.flatMap((r,i)=>[['Date '+(i+1)+' (calendrier de l’acte)',dateText(r.date)],['Équivalent grégorien '+(i+1),dateText(fromJdn(r.n))]]),'Correction du millésime selon le style choisi. La convention locale doit être attestée.');
}
function readExample(raw,style='compare'){
 Object.assign(styleFormState,{date:raw,style,cal:'j'});const f=$('#style');
 if(f){f.elements.date.value=raw;f.elements.style.value=style;f.elements.cal.value='j';try{runReading()}catch(err){resultError(err.message)}f.scrollIntoView?.({behavior:'smooth',block:'center'})}
}
function selectReadingStyle(id){
 styleFormState.style=id;styleFormState.cal=styleGuideState.cal;
 const f=$('#style');if(f){Object.assign(f.elements.date,{value:styleFormState.date});f.elements.style.value=id;f.elements.cal.value=styleFormState.cal}
 try{runReading()}catch(err){resultError(err.message)}
}

function render(){result=null;conversionValue=null;convertedJdn=null;$('#nav').innerHTML=NAV.map(([p,s,l])=>'<button type="button" class="navbtn '+(page===p?'active':'')+'" data-act="nav" data-id="'+p+'" '+(page===p?'aria-current="page"':'')+'><span class="sym" aria-hidden="true">'+s+'</span>'+l+'</button>').join('');$('#crumb').textContent=[...NAV,...UTILITY].find(n=>n[0]===page)?.[2]||'Chronos';let h='';
 if(page==='conversion')h=heading('Convertir une date','')+converterView();
 if(page==='mois')h=calendarView();
 if(page==='age')h=calcView();
 if(page==='lire')h=readingView();
 if(page==='registre')h=heading('Mes calculs','Conservez vos résultats et leurs hypothèses.')+'<div class="actions" style="margin-bottom:15px">'+button('backup','Exporter JSON','',true)+button('import','Restaurer JSON')+button('csv','Exporter CSV')+button('nav','Aide et sources','aide')+'</div>'+(saved.length?'<div class="list">'+saved.slice().reverse().map(x=>'<article class="entry"><div class="entry-main"><div class="line"><span class="badge">'+esc(x.date.slice(0,10))+'</span></div><h3>'+esc(x.label||x.title)+'</h3><p style="white-space:pre-line">'+esc(x.text)+'</p></div><div class="actions">'+button('copy-saved','Copier',x.id)+button('delete','Supprimer',x.id)+'</div></article>').join('')+'</div>':'<div class="panel empty">Aucun calcul enregistré.</div>');
 if(page==='aide')h=heading('Méthode et sources','Les conventions historiques sont indiquées pour éviter les fausses certitudes.')+panel('Sources de référence','<ul class="source-list"><li><a target="_blank" rel="noopener" href="https://archives.meurthe-et-moselle.fr/sites/default/files/Contenu/Fichier/Archives_En_Ligne/Convertisseur_Calendrier_Republicain.html">Archives de Meurthe-et-Moselle — calendrier républicain</a></li><li><a target="_blank" rel="noopener" href="https://www.senat.fr/connaitre-le-senat/lhistoire-du-senat/dossiers-dhistoire/le-senat-conservateur/tableau-de-concordance-entre-les-calendriers-republicain-et-gregorien.html">Sénat — concordance des mois et des années</a></li><li><a target="_blank" rel="noopener" href="https://archives.angers.fr/aide-memoire/angers-en-dates/comprendre-les-dates-calendriers-et-debut-d-annee/index.html">Archives d’Angers — calendriers et début d’année</a></li><li><a target="_blank" rel="noopener" href="https://archives.haute-marne.fr/rechercher/aide-la-recherche/outils-generaux">AD Haute-Marne — styles de datation</a></li><li><a target="_blank" rel="noopener" href="https://cinumedpub.mmsh.fr/Provence-historique/Pdf/PH-1973-23-093-094_16.pdf">Les débuts du style de l’Annonciation en Forez — Provence historique (1973)</a></li><li><a target="_blank" rel="noopener" href="https://www.cei.lmu.de/VID/">Vocabulaire international de la diplomatique — styles et calendriers</a></li></ul>'+info('Moteur de calcul : conversion entière par numéro de jour julien, années sextiles républicaines III, VII et XI, comput de Pâques julien ou grégorien. Années civiles 1 à 9999, comput à partir de 326. Âges calculés dans le calendrier grégorien proleptique ; anniversaires du 29 février ramenés au dernier jour du mois en année commune.'))+panel('Réformes grégoriennes selon les pays',historyTable())+panel('Données et installation',info('Seuls les calculs enregistrés sont conservés dans le navigateur, sans synchronisation. Exportez régulièrement le JSON. Les liens sources nécessitent Internet.')+button('install','Installer l’application')+button('backup','Sauvegarder')+button('import','Restaurer'));
 $('#content').innerHTML=h; if(page==='lire'){const guide=$('#style-guide');guide.addEventListener('toggle',()=>guideOpen=guide.open);} if(page==='conversion'){convertLive();const details=$('#conversion-advanced');details.addEventListener('toggle',updateConversionAdvanced)} if(!storageOK)$('#content').insertAdjacentHTML('afterbegin','<div class="notice">Stockage local indisponible ou illisible. Les calculs restent utilisables ; vérifiez votre sauvegarde.</div>')}
function resolvePage(p){
 if(p==='styles'||p==='reperes'){styleFormState.style='compare';if(p==='reperes')guideOpen=true;return 'lire'}
 if(p==='fetes'||p==='mois'){calendarTool=p;return 'mois'}
 if(['age','birth','shift','overlap','reign'].includes(p)){calcTool=p;return 'age'}
 return [...NAV,...UTILITY].some(r=>r[0]===p)?p:null;
}
function go(p){const next=resolvePage(p);if(next){page=next;lastHash=p;location.hash=p;render();window.scrollTo(0,0)}}
function changePage(){const p=location.hash.slice(1);if(p===lastHash)return;lastHash=p;const next=resolvePage(p||'conversion');if(next){page=next;render()}}
window.addEventListener('hashchange',changePage);
document.addEventListener('submit',e=>{e.preventDefault();let f=e.target,d=Object.fromEntries(new FormData(f));try{
 if(f.id==='month'){monthEntries(+d.year,+d.month,d.calendar);monthState={year:+d.year,month:+d.month,calendar:d.calendar};render()}
 if(f.id==='unified-conversion'){convertLive();return}
 if(f.id==='age'){let n=civilToJdn(parseDate(d.start),d.startCal),m=civilToJdn(parseDate(d.end),d.endCal),v=elapsed(n,m);show(v.years+' an(s), '+v.months+' mois, '+v.days+' jour(s)',[['Début',dateText(fromJdn(n))],['Fin',dateText(fromJdn(m))],['Jours écoulés',String(v.total)],['Semaines écoulées',Math.floor(v.total/7)+' + '+v.total%7+' jour(s)']], 'Âge exprimé en années, mois et jours grégoriens ; jours absolus calculés entre les dates des deux actes.')}
 if(f.id==='birth'){let n=civilToJdn(parseDate(d.death),d.cal),v=birthRange(n,+d.age,+d.tolerance);show('Fenêtre de naissance estimée',[['Date la plus ancienne',dateText(fromJdn(v.earliest))],['Date la plus récente',dateText(fromJdn(v.latest))],['Âge supposé',v.min===v.max?v.min+' ans':v.min+' à '+v.max+' ans'],['Durée de la fenêtre',(v.latest-v.earliest+1)+' jours']],'Hypothèse fondée sur l’âge déclaré en années révolues, non preuve. Les bornes sont en calendrier grégorien proleptique.')}
 if(f.id==='shift'){let n=civilToJdn(parseDate(d.date),d.cal),v=relativeDay(n,d.mode,d.days,d.cal);if(fromJdn(v,d.cal==='j'?'j':'g').y<1||fromJdn(v,d.cal==='j'?'j':'g').y>9999)throw Error('Date hors des années prises en charge.');convert(v,d.cal)}
 if(f.id==='overlap'){const a=['a','b','c','d'].map(k=>civilToJdn(parseDate(d[k]),d.cal)),v=overlapDates(...a);show(v?'Périodes compatibles':'Périodes disjointes',v?[['Du',dateText(inCalendar(v.start,d.cal))],['Au',dateText(inCalendar(v.end,d.cal))],['Jours communs',String(v.days)]]:[],'Un chevauchement ne prouve pas l’identité des événements.')}
 if(f.id==='reign'){const start=parseDate(d.start);civilToJdn(start,d.cal);const yr=/^\d+$/.test(d.year.trim())?Number(d.year):romanNumber(d.year);if(!Number.isInteger(yr)||yr<1||yr>9999)throw Error('Année de règne invalide.');const ann=k=>civilToJdn(addMonths(start,12*k,d.cal==='j'?'j':d.cal==='fr'&&(start.y+k<1582||start.y+k===1582&&start.m<12)?'j':'g'),d.cal),a=ann(yr-1),b=ann(yr)-1;show('Année de règne '+yr,[['Début',dateText(inCalendar(a,d.cal))],['Fin',dateText(inCalendar(b,d.cal))]],'Estimation selon la date d’origine et la convention anniversaire indiquées. Vérifier la pratique historique.')}
 if(f.id==='style'){Object.assign(styleFormState,{date:d.date,style:d.style,cal:d.cal});runReading();return}
 if(f.id==='feast'){
  const y=+d.year,cal=d.cal==='fr'?(y<=1582?'j':'g'):d.cal,offset=+d.relative,choice=d.feast;
  if(!Number.isInteger(y)||y<1||y>9998||![-1,0,1].includes(offset))throw Error('Année ou décalage invalide.');
  const fixed=choice==='fixed'?fixedFeasts:fixedFeasts.filter(x=>'fix-'+x[0]===choice);
  const mobile=choice==='mobile'?mobileFeasts:mobileFeasts.filter(x=>'mob-'+x[0]===choice);
  let entries=fixed.map(([id,name,m,day])=>{try{return [name,dateText(inCalendar(civilToJdn({y,m,d:day},d.cal)+offset,d.cal))]}catch(e){return [name,e.message]}});
  if(mobile.length){let n=easter(y,cal);entries.push(...mobile.map(([id,name,o])=>[name,dateText(inCalendar(n+o+offset,d.cal))]))}
  show((offset===-1?'Veille · ':offset===1?'Lendemain · ':'')+(choice==='mobile'?'Fêtes mobiles':choice==='fixed'?'Fêtes fixes':entries[0]?.[0]||'Fête')+' — '+y,entries,'Dates traditionnelles dans le calendrier choisi ; fêtes locales, transferts liturgiques et style de millésime à vérifier.');
 }
 }catch(err){resultError(err.message)}});
function download(name,data,type){let url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Copié.')}catch{window.prompt('Copiez le résultat :',text)}}
document.addEventListener('click',async e=>{let b=e.target.closest('[data-act]');if(!b)return;let a=b.dataset.act,id=b.dataset.id;
 if(a==='nav')go(id);
 if(a==='style-example'||a==='style-forez'){const item=STYLE_GUIDE.find(x=>x.id===id);if(a==='style-forez'||item)readExample(a==='style-forez'?'12/04/1323':item.example)}
 if(a==='read-example')readExample(id==='abbrev'?'15 7bre MDCLII':'15/02/1500',id==='abbrev'?'read':'compare');
 if(a==='guide-to-style'&&STYLE_GUIDE.some(x=>x.id===id))selectReadingStyle(id);
 if(a==='month-date'){convert(Number(id),monthState.calendar)}
 if(a==='month-prev'||a==='month-next'){let delta=a==='month-prev'?-1:1,idx=monthState.year*12+monthState.month-1+delta;let y=Math.floor(idx/12),m=idx%12+1;if(y>=1&&y<=9999){monthState={...monthState,year:y,month:m};render()}else toast('Limite du calendrier atteinte.',true)}
 if(a==='copy'&&result)copy(result.text);
 if(a==='copy-date'&&conversionValue)copy(conversionValue);
 if(a==='invert')invertConversion();
 if(a==='example-russia'){
  Object.assign(conversion,{from:'j',to:'g',date:{d:'25',m:'10',y:'1917'},advanced:true});render();$('#content').scrollIntoView?.({behavior:'smooth',block:'start'});
 }
 if(a==='save'&&result){let name=prompt('Nom du calcul (facultatif)',result.title);if(name!==null&&persist([...saved,{...result,label:name.trim(),id:crypto.randomUUID?.()||String(Date.now()),date:new Date().toISOString()}]))toast('Calcul enregistré.')}
 if(a==='backup'){download('chronos-sauvegarde.json',JSON.stringify({version:1,calculs:saved},null,2),'application/json');toast('Sauvegarde exportée.')}
 if(a==='csv'){let q=v=>'"'+String(v??'').replace(/^[=+\-@\t]/,"'$&").replace(/"/g,'""')+'"';download('chronos-calculs.csv','\ufeff'+['Nom;Date;Résultat',...saved.map(x=>[x.label||x.title,x.date,x.text].map(q).join(';'))].join('\r\n'),'text/csv;charset=utf-8')}
 if(a==='import')$('#import').click();
 if(a==='delete'&&confirm('Supprimer ce calcul ?')&&persist(saved.filter(x=>x.id!==id)))render();
 if(a==='copy-saved'){let x=saved.find(r=>r.id===id);if(x)copy(x.text)}
 if(a==='install')install()
});
document.addEventListener('input',e=>{if(page==='conversion'&&['cDay','cMonth','cYear'].includes(e.target.name))changeConverter(e.target.name,e.target.value)});
document.addEventListener('change',e=>{
 const action=e.target.name;
 if(action==='calendar-tool'&&CALENDAR_TOOLS.some(x=>x[0]===e.target.value)){go(e.target.value);return}
 if(action==='calc-tool'&&CALC_TOOLS.some(x=>x[0]===e.target.value)){go(e.target.value);return}
 if(page==='age'&&action==='mode'){updateShiftFields();return}
 if(page!=='conversion')return;
 const t=e.target;if(['cFrom','cTo','cDay','cMonth','cYear'].includes(t.name))changeConverter(t.name,t.value);
 if(t.name==='showFrance'){conversion.fr=t.checked;conversion.advanced=true;if(!conversion.fr){if(conversion.from==='fr'){conversion.from='g';conversion.date={d:'',m:'',y:''}};if(conversion.to==='fr')conversion.to='g'}render()}
});
$('#import').addEventListener('change',async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;try{let data=restore(JSON.parse(await f.text()));if(confirm('Remplacer les calculs enregistrés par '+data.calculs.length+' calcul(s) de la sauvegarde ?')&&persist(data.calculs)){render();toast('Sauvegarde restaurée.')}}catch(err){toast(err.message,true)}});
function connection(){$('#connection').textContent=navigator.onLine?'● En ligne':'● Hors ligne'}
function install(){if(installPrompt){installPrompt.prompt();installPrompt=null;$('#install').hidden=true}else toast('Menu Chrome → Installer / Ajouter à l’écran d’accueil.')}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install').hidden=false});$('#install').addEventListener('click',install);
window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();changePage();render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(e=>console.warn(e));
