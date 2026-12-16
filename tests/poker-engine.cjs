const assert=require('assert'),{Engine,evaluate,compare}=require('../dist/poker-engine.js');
const card=(rank,suit=0)=>suit*13+rank-2;
assert.deepEqual(evaluate([14,13,12,11,10].map(r=>card(r))),[8,14]);
assert.deepEqual(evaluate([14,2,3,4,5].map(r=>card(r))),[8,5]);
assert(compare(evaluate([card(9),card(9,1),card(9,2),card(9,3),card(2)]),evaluate([card(14),card(14,1),card(14,2),card(13),card(13,1)]))>0);
const heads=new Engine(2,20000);heads.start({sb:100,bb:200,ante:0});assert.equal(heads.dealer,heads.sbSeat);assert.equal(heads.actor,heads.sbSeat);heads.act('call');assert.equal(heads.actor,heads.bbSeat);heads.act('call');assert.equal(heads.phase,'flop');assert.equal(heads.actor,heads.bbSeat);
// Three-way all-in, unequal contributions, all players tie with board straight.
const side=new Engine(3,1000);side.dealer=0;side.board=[card(10),card(11,1),card(12,2),card(13,3),card(14)];side.players.forEach((p,i)=>{p.cards=[card(2+i,1),card(6+i,2)];p.total=[100,200,300][i];p.chips=0;p.out=false;p.folded=false;p.startChips=p.total});side.showdown();assert.deepEqual(side.players.map(p=>p.chips),[100,200,300]);
// A short all-in must not reopen a previous caller's raise rights.
const short=new Engine(3,1000);short.start({sb:10,bb:20,ante:0});short.act('raise',100);const b=short.actor;short.act('call');const c=short.actor;short.players[c].chips=150-short.players[c].bet;short.act('raise',150);assert.equal(short.options().canRaise,false);
// Fixed seed makes any simulated failure reproducible in CI.
let seed=20261215;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
let hands=0,actions=0;
for(let trial=0;trial<40;trial++){const e=new Engine(2+trial%8,2000);let num=0;while(e.phase!=='complete'&&num<3000){if(e.phase==='idle'||e.phase==='finished'){num++;hands++;const bb=Math.min(1600,20*2**Math.floor(num/10));e.start({sb:bb/2,bb,ante:trial%2?bb:0})}let guard=0;while(!['finished','complete'].includes(e.phase)){assert(e.actor>=0);const o=e.options(),a=e.botAction();assert(o.call>=0);e.act(a.type,a.target);actions++;guard++;assert(guard<300);for(const p of e.players){assert(p.chips>=0);assert(Number.isInteger(p.chips))}const all=e.players.reduce((s,p)=>s+p.chips+(!['finished','complete'].includes(e.phase)?p.total:0),0);assert.equal(all,e.totalChips)}assert.equal(e.players.reduce((s,p)=>s+p.chips,0),e.totalChips)}assert.equal(e.phase,'complete');assert.equal(e.players.filter(p=>!p.out).length,1);const restored=Engine.restore(JSON.parse(JSON.stringify(e)));assert.equal(restored.players.reduce((s,p)=>s+p.chips,0),e.totalChips)}
console.log(`PASS: hand ranking, heads-up order, split/side pots, short all-in raise restrictions, ${hands} hands and ${actions} actions across 40 completed tournaments with chip conservation.`);
