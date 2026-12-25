const assert=require('node:assert/strict');
const calculate=require('../dist/settlement');
const t={buy:100,stack:20000,players:[[1,1,95000],[0,1,57000],[0,0,38000],[1,0,0],[0,0,0],[0,0,0]].map(([rebuy,addon,chips],i)=>{
  const entries=[{kind:'buyin',buy:100,chips:20000}];
  if(rebuy)entries.push({kind:'rebuy',buy:100,chips:20000});
  if(addon)entries.push({kind:'addon',buy:50,chips:15000});
  return {id:String(i),entries,chips,out:!chips};
})};
const places=['0','1','2'];
const d=calculate(t,places);
assert(d.valid);assert(!calculate(t,['0','0','1']).valid);
assert.equal(d.pool,90000);assert.equal(d.sum('bought'),190000);assert.equal(d.sum('delta'),0);
assert.deepEqual(d.rows.map(r=>r.due),[20000,12000,8000,-20000,-10000,-10000]);
assert.equal(d.receive,40000);assert.equal(d.collect,40000);
t.players[0].entries[0].paid=true;t.players[0].entries[0].fee=10;
const partial=calculate(t,places);
assert.equal(partial.rows[0].due,30000);assert.equal(partial.rows[0].net,19000);
for(const p of t.players)for(const e of p.entries)e.paid=true;
const paid=calculate(t,places);
assert.equal(paid.receive,90000);assert.equal(paid.collect,0);
assert.equal(paid.sum('paid'),paid.receive+paid.sum('fees'));
assert.equal(calculate({...t,players:t.players.slice(0,2)},places.slice(0,2)).unallocated,0);
console.log('Settlement calculations passed');

const chop=calculate(t,['0','1','2','3'],{mode:'equal'});
assert.deepEqual(chop.prizes,[22500,22500,22500,22500]);
assert.deepEqual(calculate(t,places,{mode:'percent',ladder:[40,30,30]}).prizes,[36000,27000,27000]);
assert(!calculate(t,places,{mode:'percent',ladder:[40,30,20]}).valid);
const icm=calculate(t,places,{mode:'icm',ladder:[100]});
assert.deepEqual(icm.prizes,[45000,27000,18000]);
assert.equal(calculate(t,places,{mode:'icm',ladder:[50,30,20]}).unallocated,0);
assert(!calculate(t,places.slice(1),{mode:'icm',ladder:[60,40]}).valid);
assert.deepEqual(calculate({...t,players:t.players.slice(0,2)},['0','1'],{mode:'icm',ladder:[60,40]}).prizes,[21000,19000]);

const food=t.players.map(({id},i)=>({id,sharing:i<3,paid:[15000,4000][i]||0}));
for(const mode of ['standard','percent','equal','icm','amount']){
  const deal={mode,ladder:[50,30,20],amounts:[40000,35000,15000]};
  const before=calculate(t,places,deal);
  const after=calculate(t,places,{...deal,food});
  assert(after.valid);
  assert.deepEqual(after.prizes,before.prizes);
  assert.deepEqual(after.rows.map(r=>r.foodShare),[6334,6333,6333,0,0,0]);
  assert.deepEqual(after.rows.map((r,i)=>r.due-before.rows[i].due),[8666,-2333,-6333,0,0,0]);
  assert.equal(after.sum('adjustment'),0);
  assert.equal(after.sum('paid')+after.collect,after.receive+after.sum('fees'));
}
assert(!calculate(t,places,{mode:'amount',amounts:[40000,35000,14999]}).valid);
assert(!calculate(t,places,{mode:'standard',food:food.map(x=>({...x,sharing:false}))}).valid);
const buyerOnly=calculate(t,places,{mode:'standard',food:food.map(x=>({...x,sharing:x.id==='1'}))});
assert.equal(buyerOnly.rows[0].adjustment,15000);
assert.equal(buyerOnly.rows[1].adjustment,-15000);
