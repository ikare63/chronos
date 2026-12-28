/* Calculs civils par jours juliens entiers (JDN, midi conventionnel). Aucun fuseau / Date JS. */
'use strict';
const MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const REP=['vendémiaire','brumaire','frimaire','nivôse','pluviôse','ventôse','germinal','floréal','prairial','messidor','thermidor','fructidor','jours complémentaires'];
const ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV'];
const DAYS=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const DEC=['primidi','duodi','tridi','quartidi','quintidi','sextidi','septidi','octidi','nonidi','décadi'];
const COMP=['Vertu','Génie','Travail','Opinion','Récompenses','Révolution'];
const floor=Math.floor, mod=(a,b)=>((a%b)+b)%b;
const leap=(y,cal)=>cal==='j'?y%4===0:y%4===0&&(y%100!==0||y%400===0);
function dim(y,m,cal='g'){return m===2?28+Number(leap(y,cal)):([4,6,9,11].includes(m)?30:31)}
function valid(d,cal='g'){return Number.isInteger(d.y)&&d.y>=1&&d.y<=9999&&Number.isInteger(d.m)&&d.m>=1&&d.m<=12&&Number.isInteger(d.d)&&d.d>=1&&d.d<=dim(d.y,d.m,cal)}
function jdn(d,cal='g'){let a=floor((14-d.m)/12),y=d.y+4800-a,m=d.m+12*a-3;return d.d+floor((153*m+2)/5)+365*y+floor(y/4)+(cal==='g'?-floor(y/100)+floor(y/400)-32045:-32083)}
function fromJdn(n,cal='g'){let c, b=0;if(cal==='g'){let a=n+32044;b=floor((4*a+3)/146097);c=a-floor(146097*b/4)}else c=n+32082;let yr=floor((4*c+3)/1461),e=c-floor(1461*yr/4),m=floor((5*e+2)/153);return {y:100*b+yr-4800+floor(m/10),m:m+3-12*floor(m/10),d:e-floor((153*m+2)/5)+1}}
function parseDate(s){let m=String(s).trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{1,4})$/);if(m)return {d:+m[1],m:+m[2],y:+m[3]};m=String(s).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m)return {y:+m[1],m:+m[2],d:+m[3]};throw Error('Saisissez une date au format JJ/MM/AAAA.')}
const dateText=d=>d.d+(d.d===1?'er':'')+' '+MONTHS[d.m-1]+' '+(d.y>0?d.y:(1-d.y)+' av. J.-C.');
const dateShort=d=>String(d.d).padStart(2,'0')+'/'+String(d.m).padStart(2,'0')+'/'+String(d.y).padStart(4,'0');
const after=(a,b)=>a.y>b.y||a.y===b.y&&(a.m>b.m||a.m===b.m&&a.d>b.d);
function civilToJdn(d,cal){if(cal==='fr'){if(d.y===1582&&d.m===12&&d.d>=10&&d.d<=19)throw Error('En France métropolitaine (règle générale), ces dates ont été sautées en décembre 1582.');cal=after(d,{y:1582,m:12,d:9})?'g':'j'}if(!valid(d,cal))throw Error('Date invalide dans ce calendrier.');return jdn(d,cal)}
function fromFrance(n){return fromJdn(n,n>=jdn({y:1582,m:12,d:20},'g')?'g':'j')}
const START=jdn({y:1792,m:9,d:22});const STOP=jdn({y:1805,m:12,d:31});
const sextile=y=>[3,7,11].includes(y);
const repStart=y=>START+365*(y-1)+[3,7,11].filter(n=>n<y).length;
function repToJdn(y,m,d){if(![y,m,d].every(Number.isInteger)||y<1||y>14||m<1||m>13||d<1||d>(m===13?5+Number(sextile(y)):30))throw Error('Date républicaine invalide : seuls les ans I à XIV historiques sont acceptés.');const n=repStart(y)+(m-1)*30+d-1;if(n>STOP)throw Error('Le calendrier républicain a pris fin le 10 nivôse an XIV (31 décembre 1805).');return n}
function toRep(n){if(n<START||n>STOP)return null;let y=1;while(y<14&&n>=repStart(y+1))y++;let k=n-repStart(y);return {y,m:floor(k/30)+1,d:k%30+1}}
function repText(r){return r.m===13?r.d+'e jour complémentaire an '+ROMAN[r.y]+' — '+COMP[r.d-1]:r.d+(r.d===1?'er':'')+' '+REP[r.m-1]+' an '+ROMAN[r.y]}
function weekday(n){return DAYS[mod(n,7)]}
function addMonths(d,k,cal='g'){let y=d.y+floor((d.m-1+k)/12),m=mod(d.m-1+k,12)+1;return{y,m,d:Math.min(d.d,dim(y,m,cal))}}
function elapsed(start,end){if(end<start)throw Error('La seconde date doit être postérieure ou égale à la première.');let a=fromJdn(start),b=fromJdn(end),months=(b.y-a.y)*12+b.m-a.m;while(jdn(addMonths(a,months))>end)months--;let pivot=jdn(addMonths(a,months));return {years:floor(months/12),months:months%12,days:end-pivot,total:end-start}}
function birthRange(death,age,tolerance=0){if(!Number.isInteger(age)||age<0||age>150||!Number.isInteger(tolerance)||tolerance<0||tolerance>20)throw Error('Âge entre 0 et 150 ans ; marge entre 0 et 20 ans.');let d=fromJdn(death),min=Math.max(0,age-tolerance),max=age+tolerance;/* Anniversaire ramené au dernier jour pour les 29 février en année commune. */
function latest(a){let y=d.y-a,m=d.m,day=Math.min(d.d,dim(y,m));if(d.d===dim(d.y,m)&&m===2)day=dim(y,m);return jdn({y,m,d:day})}
return {earliest:latest(max+1)+1,latest:latest(min),min,max}}
function easter(y,cal){if(!Number.isInteger(y)||y<326||y>9999)throw Error('Année entre 326 et 9999 pour le comput pascal.');if(cal==='j'){let a=y%4,b=y%7,c=y%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7;return jdn({y,m:floor((d+e+114)/31),d:(d+e+114)%31+1},'j')}let a=y%19,b=floor(y/100),c=y%100,d=floor(b/4),e=b%4,f=floor((b+8)/25),g=floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=floor((a+11*h+22*l)/451),v=h+l-7*m+114;return jdn({y,m:floor(v/31),d:v%31+1})}
function styleCandidates(d,style,cal){if(cal==='fr')throw Error('Choisissez explicitement le calendrier de l’acte.');if(d.y<1||d.y>9998)throw Error('Année entre 1 et 9998.');if(style==='paques'){let years=[d.y,d.y+1],start=easter(d.y,cal),end=easter(d.y+1,cal);return years.map(y=>({...d,y})).filter(x=>valid(x,cal)).map(x=>({date:x,n:jdn(x,cal)})).filter(x=>x.n>=start&&x.n<end)}let y=d.y;if(style==='noel'&&d.m===12&&d.d>=25)y--;if(style==='florence'&&(d.m<3||d.m===3&&d.d<25))y++;if(style==='pise'&&(d.m>3||d.m===3&&d.d>=25))y--;if(style==='venise'&&d.m<3)y++;if(style==='avril'&&d.m<4)y++;let x={...d,y};if(!valid(x,cal))throw Error('Date non valide après correction du millésime.');return [{date:x,n:jdn(x,cal)}]}
/* Valeurs du mois dans le calendrier choisi ; le saut français de 1582 est réel. */
function monthEntries(y,m,cal='fr'){
 if(!Number.isInteger(y)||y<1||y>9999||!Number.isInteger(m)||m<1||m>12||!['fr','g','j'].includes(cal))throw Error('Mois ou année invalide.');
 const system=cal==='fr'?(y<1582||y===1582&&m<12?'j':'g'):cal;
 const a=[];
 for(let day=1;day<=dim(y,m,system);day++){
  if(cal==='fr'&&y===1582&&m===12&&day>=10&&day<=19)continue;
  const n=civilToJdn({y,m,d:day},cal);
  a.push({day,n,weekday:mod(n,7)});
 }
 return a;
}
/* Aides à la lecture : transcription explicite, sans deviner le contexte historique. */
function romanNumber(raw){
 const s=String(raw).trim().toUpperCase();
 if(!/^[MDCLXVI]+$/.test(s)||!/^M{0,3}(CM|CD|D?C{0,4})(XC|XL|L?X{0,4})(IX|IV|V?I{0,4})$/.test(s))throw Error('Nombre romain non reconnu. Utilisez une transcription comme MDCLII ou MDCLIIII.');
 const values={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
 return [...s].reduce((n,c,i)=>n+(values[c]<(values[s[i+1]]||0)?-values[c]:values[c]),0);
}
function historicDate(raw){
 const s=String(raw).trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\./g,' ').replace(/\s+/g,' ').trim();
 if(/^[mdclxvi]+$/.test(s))return {number:romanNumber(s)};
 if(/^\d{1,4}$/.test(s))return {number:+s};
 try{return {date:parseDate(raw)}}catch{}
 const m=s.match(/^(\d{1,2})(?:er|e)?[\s\/\-]+(\d{1,2}|[a-z0-9]+)[\s\/\-]+(?:de l['’]an |an )?(\d{1,4}|[mdclxvi]+)$/);
 if(!m)throw Error('Saisissez par exemple 15 7bre MDCLII, 15/09/1652 ou MDCLII seul.');
 const monthAliases={'7bre':9,'8bre':10,'9bre':11,'10bre':12,xbre:12,jvier:1,fvrier:2,janv:1,fevr:2,sept:9,oct:10,nov:11,dec:12};
 const months=MONTHS.map(v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,''));
 const month=monthAliases[m[2]]??(/^\d+$/.test(m[2])?+m[2]:months.indexOf(m[2])+1);
 if(month<1||month>12)throw Error('Mois non reconnu.');
 const year=/^\d+$/.test(m[3])?+m[3]:romanNumber(m[3]);
 return {date:{d:+m[1],m:month,y:year}};
}
function relativeDay(n,mode,value,cal){
 if(mode==='days'){const v=Number(value);if(!String(value).trim()||!Number.isInteger(v)||Math.abs(v)>365000)throw Error('Indiquez un nombre entier de jours (±365 000).');return n+v}
 if(/^(prev|next)-[0-6]$/.test(mode)){
  const [dir,k]=mode.split('-');const current=mod(n,7);
  return dir==='prev'?n-(mod(current-Number(k),7)||7):n+(mod(Number(k)-current,7)||7);
 }
 if(mode==='previous-month'||mode==='next-month'){
  const d=cal==='fr'?fromFrance(n):fromJdn(n,cal),next=addMonths(d,mode==='previous-month'?-1:1,cal==='j'?'j':'g');
  const day=Number(value);if(!String(value).trim()||!Number.isInteger(day))throw Error('Indiquez le jour du mois.');
  return civilToJdn({...next,d:day},cal);
 }
 throw Error('Décalage non reconnu.');
}
function overlapDates(a,b,c,d){
 if(a>b||c>d)throw Error('Chaque période doit être saisie dans l’ordre chronologique.');
 const start=Math.max(a,c),end=Math.min(b,d);
 return start<=end?{start,end,days:end-start+1}:null;
}

if(typeof module!=='undefined')module.exports={MONTHS,REP,ROMAN,DAYS,DEC,COMP,leap,dim,valid,jdn,fromJdn,parseDate,dateText,dateShort,civilToJdn,fromFrance,repStart,repToJdn,toRep,repText,weekday,addMonths,elapsed,birthRange,easter,styleCandidates,monthEntries,romanNumber,historicDate,relativeDay,overlapDates,START,STOP};
