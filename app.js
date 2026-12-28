'use strict';
const $=q=>document.querySelector(q),esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const NAV=[['conversion','↔','Conversions'],['mois','▦','Calendrier'],['age','⌛','Âges et écarts'],['styles','◈','Styles anciens'],['fetes','✦','Fêtes mobiles'],['registre','▤','Mes calculs'],['aide','?','Aide']];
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
function convert(n){const g=fromJdn(n),j=fromJdn(n,'j'),fr=fromFrance(n),r=toRep(n);show(weekday(n)[0].toUpperCase()+weekday(n).slice(1)+' '+dateText(fr),[['Grégorien',dateText(g)],['Julien',dateText(j)],['France (règle générale)',dateText(fr)],['Républicain',r?repText(r):'Hors période historique'],...(r?[['Décade',r.m===13?'Jour complémentaire':DEC[(r.d-1)%10]]]:[])],'Les équivalences grégoriennes antérieures à la réforme sont proleptiques. Le calendrier de l’acte dépend de la région et de l’époque.')}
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
function render(){result=null;conversionValue=null;convertedJdn=null;$('#nav').innerHTML=NAV.map(([p,s,l])=>'<button type="button" class="navbtn '+(page===p?'active':'')+'" data-act="nav" data-id="'+p+'" '+(page===p?'aria-current="page"':'')+'><span class="sym" aria-hidden="true">'+s+'</span>'+l+'</button>').join('');$('#crumb').textContent=NAV.find(n=>n[0]===page)?.[2]||'Chronos';let h='';
 if(page==='conversion')h=heading('Convertir une date','')+converterView();
 if(page==='mois')h=monthView();
 if(page==='age')h=heading('Âges, écarts et naissance estimée','Calculer un intervalle sans transformer une hypothèse en date certaine.')+panel('Âge ou écart entre deux dates',form('age',input('start','Première date','04/02/1888','','required')+select('startCal','Calendrier',CAL,'fr')+input('end','Seconde date','13/10/1919','','required')+select('endCal','Calendrier',CAL,'fr'),'Calculer l’écart'))+panel('Retrouver une fenêtre de naissance',form('birth',input('death','Date de décès / de l’acte','19/06/1935','','required')+select('cal','Calendrier de l’acte',CAL,'fr')+input('age','Âge déclaré en années révolues','45','','type="number" min="0" max="150" required')+input('tolerance','Marge d’erreur (± années)','0','0','type="number" min="0" max="20" required'),'Estimer'))+panel('Ajouter ou retirer des jours',form('shift',input('date','Date de départ','01/01/1900','','required')+select('cal','Calendrier',CAL,'fr')+input('days','Nombre de jours (négatif pour retirer)','-7','','type="number" min="-365000" max="365000" required'),'Décaler'))+'<div id="result" aria-live="polite"></div>';
 if(page==='styles')h=heading('Styles anciens de datation','Rectifier le millésime d’un acte sans confondre début d’année et réforme grégorienne.')+panel('Reconstituer l’année au 1er janvier',form('style',input('date','Date transcrite de l’acte','15/02/1500','','required')+select('style','Style attesté du document',[['janvier','1er janvier'],['paques','Pâques — dimanche'],['florence','Annonciation (style florentin)'],['pise','Annonciation (style pisan)'],['noel','Noël — 25 décembre']],'paques')+select('cal','Calendrier du document',[['j','Julien'],['g','Grégorien']],'j'),'Rectifier'))+'<div id="result" aria-live="polite"></div>'+panel('Avant de conclure',info('L’année commençait selon les époques et les lieux à Noël, à l’Annonciation, à Pâques ou au 1er janvier. Les expressions « an de grâce », « an du Seigneur » ou « de l’Incarnation » ne suffisent pas à identifier le style.')+info('Le style de Pâques peut provoquer des dates absentes ou répétées. L’outil retient toutes les dates possibles du dimanche de Pâques de l’année indiquée au dimanche suivant exclus. Certains usages commençaient la veille ou différaient localement. Vérifiez le contexte documentaire.')+info('En Forez médiéval, les archives attestent la coexistence du style florentin et de Pâques selon les juridictions. La réforme du début d’année au 1er janvier (édit de Roussillon de 1564, mise en œuvre progressive) est distincte du passage au grégorien en 1582.'));
 if(page==='fetes')h=heading('Fêtes mobiles','Comput pascal occidental et équivalences calendaires.')+panel('Année de recherche',form('feast',input('year','Année','1765','1765','type="number" min="326" max="9998" required')+select('cal','Comput',[['fr','France : julien jusqu’à 1582'],['g','Grégorien (occidental)'],['j','Julien']],'fr'),'Calculer'))+'<div id="result" aria-live="polite"></div>'+info('Les dates suivent le comput ecclésiastique choisi, non la pleine lune astronomique. Les fêtes locales et fêtes fixes ne sont pas incluses.');
 if(page==='registre')h=heading('Mes calculs','Conservez vos résultats et leurs hypothèses.')+'<div class="actions" style="margin-bottom:15px">'+button('backup','Exporter JSON','',true)+button('import','Restaurer JSON')+button('csv','Exporter CSV')+'</div>'+(saved.length?'<div class="list">'+saved.slice().reverse().map(x=>'<article class="entry"><div class="entry-main"><div class="line"><span class="badge">'+esc(x.date.slice(0,10))+'</span></div><h3>'+esc(x.label||x.title)+'</h3><p style="white-space:pre-line">'+esc(x.text)+'</p></div><div class="actions">'+button('copy-saved','Copier',x.id)+button('delete','Supprimer',x.id)+'</div></article>').join('')+'</div>':'<div class="panel empty">Aucun calcul enregistré.</div>');
 if(page==='aide')h=heading('Méthode et sources','Les conventions historiques sont indiquées pour éviter les fausses certitudes.')+panel('Sources de référence','<ul class="source-list"><li><a target="_blank" rel="noopener" href="https://archives.meurthe-et-moselle.fr/sites/default/files/Contenu/Fichier/Archives_En_Ligne/Convertisseur_Calendrier_Republicain.html">Archives de Meurthe-et-Moselle — calendrier républicain</a></li><li><a target="_blank" rel="noopener" href="https://www.senat.fr/connaitre-le-senat/lhistoire-du-senat/dossiers-dhistoire/le-senat-conservateur/tableau-de-concordance-entre-les-calendriers-republicain-et-gregorien.html">Sénat — concordance des mois et des années</a></li><li><a target="_blank" rel="noopener" href="https://archives.angers.fr/aide-memoire/angers-en-dates/comprendre-les-dates-calendriers-et-debut-d-annee/index.html">Archives d’Angers — calendriers et début d’année</a></li><li><a target="_blank" rel="noopener" href="https://archives.haute-marne.fr/rechercher/aide-la-recherche/outils-generaux">AD Haute-Marne — styles de datation</a></li><li><a target="_blank" rel="noopener" href="https://cinumedpub.mmsh.fr/Provence-historique/Pdf/PH-1973-23-093-094_16.pdf">Les débuts du style de l’Annonciation en Forez — Provence historique (1973)</a></li><li><a target="_blank" rel="noopener" href="https://www.cei.lmu.de/VID/">Vocabulaire international de la diplomatique — styles et calendriers</a></li></ul>'+info('Moteur de calcul : conversion entière par numéro de jour julien, années sextiles républicaines III, VII et XI, comput de Pâques julien ou grégorien. Années civiles 1 à 9999, comput à partir de 326. Âges calculés dans le calendrier grégorien proleptique ; anniversaires du 29 février ramenés au dernier jour du mois en année commune.'))+panel('Réformes grégoriennes selon les pays',historyTable())+panel('Données et installation',info('Seuls les calculs enregistrés sont conservés dans le navigateur, sans synchronisation. Exportez régulièrement le JSON. Les liens sources nécessitent Internet.')+button('install','Installer l’application')+button('backup','Sauvegarder')+button('import','Restaurer'));
 $('#content').innerHTML=h; if(page==='conversion'){convertLive();const details=$('#conversion-advanced');details.addEventListener('toggle',updateConversionAdvanced)} if(!storageOK)$('#content').insertAdjacentHTML('afterbegin','<div class="notice">Stockage local indisponible ou illisible. Les calculs restent utilisables ; vérifiez votre sauvegarde.</div>')}
function go(p){if(NAV.some(r=>r[0]===p)){page=p;location.hash=p;render();window.scrollTo(0,0)}}
function changePage(){let p=location.hash.slice(1);if(NAV.some(r=>r[0]===p)&&page!==p){page=p;render()}}
window.addEventListener('hashchange',changePage);
document.addEventListener('submit',e=>{e.preventDefault();let f=e.target,d=Object.fromEntries(new FormData(f));try{
 if(f.id==='month'){monthEntries(+d.year,+d.month,d.calendar);monthState={year:+d.year,month:+d.month,calendar:d.calendar};render()}
 if(f.id==='unified-conversion'){convertLive();return}
 if(f.id==='age'){let n=civilToJdn(parseDate(d.start),d.startCal),m=civilToJdn(parseDate(d.end),d.endCal),v=elapsed(n,m);show(v.years+' an(s), '+v.months+' mois, '+v.days+' jour(s)',[['Début',dateText(fromJdn(n))],['Fin',dateText(fromJdn(m))],['Jours écoulés',String(v.total)],['Semaines écoulées',Math.floor(v.total/7)+' + '+v.total%7+' jour(s)']], 'Âge exprimé en années, mois et jours grégoriens ; jours absolus calculés entre les dates des deux actes.')}
 if(f.id==='birth'){let n=civilToJdn(parseDate(d.death),d.cal),v=birthRange(n,+d.age,+d.tolerance);show('Fenêtre de naissance estimée',[['Date la plus ancienne',dateText(fromJdn(v.earliest))],['Date la plus récente',dateText(fromJdn(v.latest))],['Âge supposé',v.min===v.max?v.min+' ans':v.min+' à '+v.max+' ans'],['Durée de la fenêtre',(v.latest-v.earliest+1)+' jours']],'Hypothèse fondée sur l’âge déclaré en années révolues, non preuve. Les bornes sont en calendrier grégorien proleptique.')}
 if(f.id==='shift'){let n=civilToJdn(parseDate(d.date),d.cal);convert(n+Number(d.days))}
 if(f.id==='style'){let x=parseDate(d.date),v=styleCandidates(x,d.style,d.cal);if(!v.length){show('Aucune date possible',[], 'La date peut être absente dans ce millésime (style de Pâques), ou le style/le calendrier n’est pas celui de l’acte.');return}show(v.length===2?'Deux dates possibles':'Millésime rectifié',v.flatMap((r,i)=>[['Date '+(i+1)+' (calendrier de l’acte)',dateText(r.date)],['Équivalent grégorien '+(i+1),dateText(fromJdn(r.n))]]),'Correction du millésime uniquement : le calendrier de l’acte reste celui choisi. La convention locale doit être attestée.')}
 if(f.id==='feast'){let y=+d.year,cal=d.cal==='fr'?(y<=1582?'j':'g'):d.cal,n=easter(y,cal),items=[['Mercredi des Cendres',-46],['Rameaux',-7],['Vendredi saint',-2],['Pâques',0],['Ascension',39],['Pentecôte',49],['Trinité',56],['Fête-Dieu',60]];show('Pâques : '+dateText(fromJdn(n,cal)),items.map(([t,o])=>[t,dateText(fromJdn(n+o,cal))]),'Comput '+(cal==='j'?'julien':'grégorien')+'. Les dates sont indiquées dans le calendrier choisi ; Pâques équivaut au '+dateText(fromJdn(n))+' grégorien.')}
 }catch(err){resultError(err.message)}});
function download(name,data,type){let url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Copié.')}catch{window.prompt('Copiez le résultat :',text)}}
document.addEventListener('click',async e=>{let b=e.target.closest('[data-act]');if(!b)return;let a=b.dataset.act,id=b.dataset.id;
 if(a==='nav')go(id);
 if(a==='month-date'){convert(Number(id))}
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
document.addEventListener('change',e=>{if(page!=='conversion')return;
 const t=e.target;if(['cFrom','cTo','cDay','cMonth','cYear'].includes(t.name))changeConverter(t.name,t.value);
 if(t.name==='showFrance'){conversion.fr=t.checked;conversion.advanced=true;if(!conversion.fr){if(conversion.from==='fr'){conversion.from='g';conversion.date={d:'',m:'',y:''}};if(conversion.to==='fr')conversion.to='g'}render()}
});
$('#import').addEventListener('change',async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;try{let data=restore(JSON.parse(await f.text()));if(confirm('Remplacer les calculs enregistrés par '+data.calculs.length+' calcul(s) de la sauvegarde ?')&&persist(data.calculs)){render();toast('Sauvegarde restaurée.')}}catch(err){toast(err.message,true)}});
function connection(){$('#connection').textContent=navigator.onLine?'● En ligne':'● Hors ligne'}
function install(){if(installPrompt){installPrompt.prompt();installPrompt=null;$('#install').hidden=true}else toast('Menu Chrome → Installer / Ajouter à l’écran d’accueil.')}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install').hidden=false});$('#install').addEventListener('click',install);
window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();changePage();render();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(e=>console.warn(e));
