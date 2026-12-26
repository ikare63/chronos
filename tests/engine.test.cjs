const assert=require('node:assert/strict'),c=require('../engine.js');
const d=(y,m,d)=>({y,m,d});
assert.equal(c.jdn(d(1970,1,1)),2440588);
assert.equal(c.weekday(c.jdn(d(1970,1,1))),'jeudi');
for(let y=1;y<=9999;y+=19) for(let m=1;m<=12;m++) for(let cal of ['g','j']){
 let x=d(y,m,c.dim(y,m,cal));assert.deepEqual(c.fromJdn(c.jdn(x,cal),cal),x)}
let expected=[[1792,9,22],[1793,9,22],[1794,9,22],[1795,9,23],[1796,9,22],[1797,9,22],[1798,9,22],[1799,9,23],[1800,9,23],[1801,9,23],[1802,9,23],[1803,9,24],[1804,9,23],[1805,9,23]];
expected.forEach(([y,m,day],i)=>assert.deepEqual(c.fromJdn(c.repStart(i+1)),d(y,m,day)));
for(let n=c.START;n<=c.STOP;n++){let r=c.toRep(n);assert.equal(c.repToJdn(r.y,r.m,r.d),n)}
assert.deepEqual(c.toRep(c.STOP),{y:14,m:4,d:10});assert.throws(()=>c.repToJdn(14,4,11));assert.throws(()=>c.repToJdn(2,13,6));assert.doesNotThrow(()=>c.repToJdn(3,13,6));
assert.equal(c.civilToJdn(d(1582,12,20),'fr')-c.civilToJdn(d(1582,12,9),'fr'),1);
assert.throws(()=>c.civilToJdn(d(1582,12,15),'fr'));assert.throws(()=>c.civilToJdn(d(1900,2,29),'g'));assert.doesNotThrow(()=>c.civilToJdn(d(1900,2,29),'j'));
assert.deepEqual(c.fromJdn(c.easter(2024,'g')),d(2024,3,31));assert.deepEqual(c.fromJdn(c.easter(2024,'j')),d(2024,5,5));assert.deepEqual(c.fromJdn(c.easter(2026,'g')),d(2026,4,5));assert.deepEqual(c.fromJdn(c.easter(1919,'g')),d(1919,4,20));
assert.deepEqual(c.elapsed(c.jdn(d(1888,2,4)),c.jdn(d(1919,10,13))),{years:31,months:8,days:9,total:c.jdn(d(1919,10,13))-c.jdn(d(1888,2,4))});
let b=c.birthRange(c.jdn(d(1935,6,19)),45);assert.deepEqual(c.fromJdn(b.earliest),d(1889,6,20));assert.deepEqual(c.fromJdn(b.latest),d(1890,6,19));let feb=c.birthRange(c.jdn(d(2025,2,28)),1);assert.deepEqual(c.fromJdn(feb.latest),d(2024,2,29));
assert.equal(c.styleCandidates(d(1500,2,15),'florence','j')[0].date.y,1501);assert.equal(c.styleCandidates(d(1500,3,25),'pise','j')[0].date.y,1499);assert.equal(c.styleCandidates(d(1500,12,25),'noel','j')[0].date.y,1499);
let repeated=false,absent=false;for(let y=1300;y<1500;y++)for(let day=22;day<=30;day++){let v=c.styleCandidates(d(y,3,day),'paques','j');if(v.length===2)repeated=true;if(v.length===0)absent=true}assert(repeated&&absent);
assert.deepEqual(c.parseDate('13/10/1919'),d(1919,10,13));assert.deepEqual(c.parseDate('1919-10-13'),d(1919,10,13));
console.log('PASS Calendarium: 12,648 Gregorian/Julian round-trip dates; '+(c.STOP-c.START+1)+' consecutive Republican dates; official starts, end limit, leap rules and French reform; Easter, years/months/days, birth interval, old styles and ambiguity.');
