const assert=require('node:assert/strict');const C=require(process.cwd()+'/dist/study-poker/coach-core.js');
assert.equal(C.hands.length,169);assert.equal(new Set(C.hands).size,169);assert.equal(C.hands.reduce((n,h)=>n+C.combos(h).length,0),1326);
const all=C.hands.flatMap(C.combos);assert.equal(new Set(all.map(c=>c.slice().sort((a,b)=>a-b).join(','))).size,1326);for(const c of all){assert.notEqual(c[0],c[1]);assert(c.every(n=>n>=0&&n<52))}
assert.equal(C.combos('AA').length,6);assert.equal(C.combos('AKs').length,4);assert.equal(C.combos('AKo').length,12);
const dist=C.distribution('AA',C.rangeWeights(100));assert.equal(dist.opponents.length,1225);assert(dist.opponents.every(o=>!o.cards.some(c=>dist.hero.includes(c))));
for(const p of [1,10,25,50,100])assert(Math.abs(Object.entries(C.rangeWeights(p)).reduce((n,[h,w])=>n+C.combos(h).length*w,0)-1326*p/100)<1e-8);
assert.equal(C.parseRange('AA, AQs:50').AQs,.5);for(const v of ['QQ+','XX','AA:0','AA:101','AA:NaN',''])assert.throws(()=>C.parseRange(v));
let z=C.spot(C.defaults);assert.equal(z.pot,4);assert.equal(z.call,2.5);assert.equal(z.odds,2.5/6.5);
z=C.spot({...C.defaults,hero:8,villain:5});assert.equal(z.pot,4);assert.equal(z.call,1.5);assert.equal(z.odds,1.5/5.5);
z=C.spot({...C.defaults,action:'allin',stack:10});assert.equal(z.canRaise,false);assert.equal(z.call,10);
z=C.spot({...C.defaults,action:'3bet',size:8});assert.equal(z.hero,2.5);assert.equal(z.villain,8);assert.equal(z.call,5.5);assert.equal(z.minRaise,13.5);
z=C.spot({...C.defaults,action:'4bet',size:20,stack:30});assert.equal(z.hero,8);assert.equal(z.call,12);assert.equal(z.minRaise,30);
for(const hand of C.hands)for(const hero of [0,6,8])for(const stack of [10,30,100])for(const action of ['open','limp','raise','3bet','4bet','allin']){const s=C.normalize({hand,hero,stack,action});const z=C.spot(s),g=C.guidance(s);assert(g.explanation.includes(String(stack)));assert(g.features.includes(hand));assert(z.call>=0&&z.call<=stack);assert(z.odds>=0&&z.odds<1);assert.notEqual(s.hero,s.villain)}
console.log('Poker coach: 169-hand coverage, combinations, blockers, weighted ranges, pot odds, sizing and explanations passed.');

const vm=require('node:vm'),fs=require('node:fs'),Poker=require('../dist/poker-engine.js');
let seed=12345,last;const math=Object.create(Math);math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);const context=vm.createContext({CoachCore:C,Poker,Math:math,importScripts:()=>{},postMessage:r=>last=r});
vm.runInContext(fs.readFileSync('dist/study-poker/coach-worker.js','utf8'),context);
context.onmessage({data:{id:1,hand:'AA',weights:{KK:1}}});assert.equal(last.id,1);assert.equal(last.combos,6);assert(last.equity>.75&&last.equity<.88);
context.onmessage({data:{id:2,hand:'72o',weights:{AA:1}}});assert(last.equity>.07&&last.equity<.18);
context.onmessage({data:{id:3,hand:'AA',weights:{AA:1}}});assert.equal(last.combos,1);assert(last.equity>.46&&last.equity<.54);
for(const action of ['3bet','4bet']){const s={...C.defaults,hand:'AA',action,stack:10,size:10};assert.equal(C.guidance(s).action,'Call')}
console.log('PASS: equity worker sampling, premium/weak hands, symmetric matchups and all-in response legality.');
