const assert=require('node:assert/strict'),c=require('../engine.js');
const d=(y,m,d)=>({y,m,d});
let france=c.monthEntries(1582,12,'fr');
assert.equal(france.length,21);
assert.deepEqual(france.map(x=>x.day),[1,2,3,4,5,6,7,8,9,20,21,22,23,24,25,26,27,28,29,30,31]);
for(let i=1;i<france.length;i++)assert.equal(france[i].n,france[i-1].n+1);
assert.equal(c.monthEntries(1582,12,'g').length,31);
assert.equal(c.monthEntries(1582,12,'j').length,31);
assert.equal(c.monthEntries(1900,2,'g').length,28);
assert.equal(c.monthEntries(1900,2,'j').length,29);
assert.equal(c.monthEntries(1900,2,'fr').length,28);
assert.equal(c.monthEntries(1500,2,'fr').length,29);
assert.equal(c.monthEntries(2027,1,'g')[0].weekday,4);
assert.throws(()=>c.monthEntries(1765,13,'fr'));
assert.throws(()=>c.monthEntries(0,1,'fr'));
for(let n=c.START;n<=c.STOP;n++){let r=c.toRep(n);assert.equal(c.repToJdn(r.y,r.m,r.d),n)}
for(let y=1;y<=9999;y+=19) for(let m=1;m<=12;m++) for(let cal of ['g','j']){
 let x=d(y,m,c.dim(y,m,cal));assert.deepEqual(c.fromJdn(c.jdn(x,cal),cal),x)}
console.log('PASS Chronos: historical month grid, Dec 1582 skip/continuous weekdays, leap rules and all Republican conversions');
