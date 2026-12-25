const fs=require('fs'),vm=require('vm'),assert=require('assert');const store={},nodes={};const el=s=>nodes[s]??=( {innerHTML:'',value:'standard',style:{}});const c={results:[],assert,crypto:require('crypto').webcrypto,URLSearchParams,location:{search:''},window:{addEventListener(){}},document:{body:{classList:{remove(){}}},querySelector:el,querySelectorAll:()=>[]},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},sessionStorage:{getItem:()=>null},setInterval(){},setTimeout(){},Date};vm.createContext(c);for(const f of ['blind-library.js','app.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../dist',f),'utf8'),c);vm.runInContext(`
signed=true;assert.equal(BlindLibrary.list().length,3);let submit;modal=(title,html,fn)=>{submit=fn};render=()=>{};createLiveTournament();const values={structureId:'standard',name:'Friday',venue:'Room',date:'2026-12-15',buy:100,fee:0,stack:20000,rebuy:100,rebuyStack:20000,rebuyFee:0,addon:50,addonStack:15000};submit({get:k=>values[k]});const first=current();assert.equal(first.levels[0].seconds,1200);assert(first.levels[5].break);values.name='Saturday';values.structureId='turbo';createLiveTournament();submit({get:k=>values[k]});const second=current();assert.equal(second.levels[0].seconds,600);assert.notEqual(first.id,second.id);const edit=BlindLibrary.get('standard');edit.levels[0].bb=999;assert.throws(()=>BlindLibrary.save(edit));edit.id=undefined;const custom=BlindLibrary.save(edit);assert.equal(custom.levels[0].bb,999);assert.equal(BlindLibrary.get('standard').levels[0].bb,200);BlindLibrary.remove(custom.id);assert.equal(first.levels[0].bb,200);BlindLibrary.remove('standard');assert.equal(BlindLibrary.list().length,3);assert.equal(first.levels.length,19);BlindLibrary.restore('standard');assert.equal(BlindLibrary.list().length,3);action('toggle');assert(second.running);action('toggle');assert(!second.running);assert.equal(second.remaining,600);second.running=true;second.ends=Date.now()-1000;sync(second);assert.equal(second.level,1);assert.equal(first.level,0);deleteLive(second.id);submit();assert.equal(db.tournaments.length,1);assert.equal(db.trash.length,1);assert(!db.trash[0].running);assert.equal(first.players.length,0);assert(tournamentList().includes('Friday'));assert(blindLibraryView().includes('Deepstack'));assert.throws(()=>BlindLibrary.validate([{sb:500,bb:200,ante:0,seconds:600}]));
rememberPlayer('Alice');rememberPlayer('alice');assert.equal(db.playerNames.filter(n=>n.toLowerCase()==='alice').length,1);const target={players:[]};registerSelectedPlayers(target,{getAll:()=>['Alice'],get:()=> 'Bob\\nAlice'});assert.equal(target.players[0].entries.length,0);assert.equal(target.players[0].chips,0);editBlindStructure('turbo',true);assert.equal(view,'structure-detail');assert(blindDetail().includes('Duration (minutes)'));assert(roomOverview().includes('Upcoming tournaments'));
const profile=playerProfiles().find(p=>p.name==='Alice');editPlayerProfile(profile.id);submit({get:k=>({name:'Alicia',style:'Tight',description:'Patient player',achievements:'Final table'})[k]});assert.equal(profile.name,'Alicia');rememberPlayer('Alice');assert(!db.playerNames.includes('Alice'));assert(playersDirectory().includes('Patient player'));assert.equal(liveTournamentDefaults.length,3);assert(liveTemplateView().includes('Clone & customize'));
db.selected=first.id;view='event';const wasRunning=first.running;action('timer');assert(!tv);assert(timerMode);assert.equal(view,'timer');const timerHtml=tournament(first);assert(timerHtml.includes('In the money'));assert(timerHtml.includes('Average stack'));assert(timerHtml.includes('Smallest stack'));assert(timerHtml.includes('Next:'));action('timer-display');assert(tv);action('timer-display');assert(!tv);action('exit-tv');assert(!tv);assert.equal(view,'event');assert.equal(first.running,wasRunning);assert(!tournament(first).includes('clockpanel'));
duplicateLive(first.id);submit({get:()=> 'Saved duplicate'});const duplicate=current();assert.equal(view,'overview');assert.equal(tournamentStatus(duplicate),'upcoming');assert(!duplicate.running);assert.notEqual(duplicate.id,first.id);assert.equal(duplicate.level,0);assert.equal(duplicate.remaining,duplicate.levels[0].seconds);assert(roomOverview().includes('Saved duplicate'));action('toggle');assert.equal(tournamentStatus(duplicate),'running');action('finish');submit();assert.equal(tournamentStatus(duplicate),'past');assert(!roomOverview().includes('Player profiles'));
const four={players:[{id:'existing',name:'One',chips:20000,out:false,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]}],buy:100,fee:0,stack:20000};const selection={getAll:()=>['One','Two','Three','Four'],get:()=>''};registerSelectedPlayers(four,selection);assert.equal(four.players.length,4);assert.equal(four.players[0].chips,20000);registerSelectedPlayers(four,selection);assert.equal(four.players.length,4);assert(players(four,true).includes('Four'));assert(players(four,true).includes('Registered · awaiting buy-in'));assert.equal(JSON.parse(JSON.stringify(four)).players.length,4);assert(playerSelection(four).includes('Already registered'));
db.playerProfiles.push({id:'directory-only',name:'Directory Only',style:'',description:'',achievements:''});const allPicker=playerSelection({players:[]});assert(allPicker.includes('Directory Only'));assert(allPicker.includes('All app players'));assert(allPicker.includes('Available'));

const live={...first,level:2,startedAt:1,remaining:900,running:false,completedAt:null};
const source=BlindLibrary.get('turbo');
source.levels.splice(1,0,{break:true,name:'Break',seconds:180});
const updated=refreshPlan(live,source);
assert.equal(updated.level,3);assert.equal(updated.remaining,300);
assert.equal(updated.levels[3].name,'Level 3');
assert.equal(live.level,2);assert.equal(live.remaining,900);
assert.throws(()=>refreshPlan({...live,completedAt:1},source));
assert.throws(()=>refreshPlan({...live,level:5},BlindLibrary.get('deepstack')));
const runningPlan=refreshPlan({...live,running:true,ends:Date.now()+900000},source);
assert(Math.abs(runningPlan.ends-Date.now()-300000)<100);
db.selected=first.id;
const roster=first.players;
first.level=0;first.remaining=1200;first.running=false;first.startedAt=null;first.completedAt=null;
BlindLibrary.restore(custom.id);
first.structureId=custom.id;
document.querySelector('#refresh-source').value=custom.id;
action('refresh-blinds');submit({get:()=>custom.id});
assert.equal(first.levels[0].bb,999);assert.equal(first.remaining,1200);assert.strictEqual(first.players,roster);

assert(players(four,true).includes('data-action="select-players"'));
assert(playerSelection(four).includes('checked disabled'));
const countBefore=first.players.length;
action('select-players');
submit({get:()=>'',getAll:()=>['New A','New B','New C','New D','new d']});
assert.equal(first.players.length,countBefore+4);
assert.equal(current().players.at(-1).entries.length,0);

const pve={...first,id:'pve',name:'PVE',running:true,startedAt:Date.now(),ends:Date.now()+450000,
  players:Array.from({length:16},(_,i)=>({id:'seat'+i,name:'Player '+i,entries:[purchase(first,'buyin',true)],chips:first.stack,out:false}))};
db.tournaments.push(pve);db.selected=pve.id;
const deadline=pve.ends;
action('draw-tables');$('#draw-count').onchange({target:{value:'2'}});submit();save();
assert.equal(tableNumbers(pve,1).live.length,8);assert.equal(tableNumbers(pve,2).live.length,8);
const p1=tableNumbers(pve,1).live[0];const vacated=p1.seatNo;p1.out=true;p1.chips=0;
registerSelectedPlayers(pve,{get:()=>'',getAll:()=>['Late']});save();
const late=pve.players.at(-1);assert.equal(late.seatNo,vacated);assert.equal(late.table,1);assert.equal(tableNumbers(pve,1).waiting,1);
quickPurchase(late.id,'buyin',true);
assert.equal(tableNumbers(pve,1).live.length,8);
quickPurchase(p1.id,'plus',true);assert.equal(stats(pve).active.length,17);
registerSelectedPlayers(pve,{get:k=>k==='seat'?'2':'',getAll:()=>['Manual']});save();
assert.equal(pve.players.at(-1).table,2);
assert(players(pve,true).includes('View players'));assert(tvLeaderboard(pve).includes('T1 ·'));
for(const p of pve.players.slice(0,9)){p.out=true;p.chips=0}
const pool=stats(pve).pool,ledger=JSON.stringify(pve.players.map(p=>[p.chips,p.entries,p.out]));
action('merge-tables');submit();save();
assert.equal(stats(pve).pool,pool);assert.equal(pve.ends,deadline);assert(pve.running);
assert.equal(tableNumbers(pve,1).live.length,8);assert.equal(tableNumbers(pve,2).live.length,0);
assert.equal(JSON.stringify(pve.players.map(p=>[p.chips,p.entries,p.out])),ledger);
assert.equal(JSON.parse(localStorage.getItem(key)).tournaments.at(-1).tableCount,1);

const pre={...pve,id:'pre',startedAt:null,running:false,completedAt:null,level:0,remaining:pve.levels[0].seconds,players:[{id:'test',name:'Test',chips:20000,out:false,entries:[purchase(pve,'buyin',true)]}]};
db.tournaments.push(pre);db.selected=pre.id;
assert(players(pre,true).includes('data-remove-registration='));
assert(players(pre,true).includes('data-roster-status='));
assert(players(pre,true).includes('Rank 1'));
confirmRegistrationRemoval(pre,pre.players[0]);
action('toggle');assert(!players(pre,true).includes('data-remove-registration='));
action('toggle');assert(!canRemoveRegistration(pre));assert.strictEqual(submit(),false);
assert.equal(pre.players.length,1);
pre.completedAt=Date.now();assert(!canRemoveRegistration(pre));
const upcoming={...pre,id:'upcoming',startedAt:null,completedAt:null,remaining:pre.levels[0].seconds};
db.tournaments.push(upcoming);db.selected=upcoming.id;
confirmRegistrationRemoval(upcoming,upcoming.players[0]);assert(submit());
assert.equal(upcoming.players.length,0);assert.equal(pre.players.length,1);

const timedSource=BlindLibrary.save({name:'Dynamic',levels:BlindLibrary.get('standard').levels,timing:[25,20,15]});
assert.throws(()=>BlindLibrary.save({...timedSource,timing:[15,12,0]}));
editBlindStructure(timedSource.id);
assert(blindDetail().includes('4–6 players'));
const clock={...pre,completedAt:null,id:'clock',startedAt:Date.now(),running:true,ends:Date.now()+900000,players:Array.from({length:7},(_,i)=>({id:'p'+i,name:'P'+i,table:i%2+1,out:false,entries:[purchase(pre,'buyin')]})),levels:BlindLibrary.get('standard').levels};
db.tournaments.push(clock);db.selected=clock.id;
document.querySelector('#refresh-source').value=timedSource.id;action('refresh-blinds');submit({get:()=>timedSource.id});save();
assert.equal(clock.minutes,25);assert.equal(remaining(clock),1200);
clock.players[0].out=true;save();assert.equal(clock.minutes,20);assert.equal(remaining(clock),900);
clock.players[1].out=clock.players[2].out=clock.players[3].out=true;save();
assert.equal(clock.minutes,15);assert.equal(remaining(clock),600);assert.equal(clock.levels[5].seconds,600);
action('toggle');clock.players[3].out=false;save();assert.equal(clock.remaining,900);assert(!clock.running);
clock.level=5;clock.remaining=222;clock.players[3].out=true;save();
assert.equal(clock.remaining,222);assert.equal(clock.levels[6].seconds,900);
clock.level=6;clock.remaining=100;
const faster=BlindLibrary.save({...timedSource,timing:[15,12,10]});
assert.equal(clock.levels[6].seconds,900);
document.querySelector('#refresh-source').value=faster.id;action('refresh-blinds');submit({get:()=>faster.id});save();
assert.equal(clock.level,7);assert.equal(clock.remaining,600);assert.equal(clock.levels[5].seconds,600);
clock.players[3].out=false;save();assert.equal(clock.remaining,720);
document.querySelector('#refresh-source').value='standard';action('refresh-blinds');submit({get:()=>'standard'});save();assert.equal(clock.timing,null);assert.equal(clock.remaining,1200);
values.structureId=faster.id;createLiveTournament();submit({get:k=>values[k]});save();
assert.equal(current().remaining,900);assert.equal(current().timing[2],10);

for(const preset of [[25,20,15],[15,12,10]]){
  const template=BlindLibrary.save({name:'Timing test',levels:BlindLibrary.get('standard').levels,timing:preset});
  values.structureId=template.id;values.tableCount='3';
  createLiveTournament();submit({get:k=>values[k],getAll:()=>Array.from({length:17},(_,i)=>'Test player '+i)});
  const event=current();assert.equal(event.tableCount,3);
  for(const p of event.players)p.entries=[purchase(event,'buyin')];
  save();action('toggle');
  const cutoff=event.ends;
  for(const n of [1,2,3]){
    action('draw-tables');$('#draw-count').onchange({target:{value:String(n)}});$('#shuffle-tables').onclick();submit();save();
    const snapshot=JSON.parse(localStorage.getItem(key)).tournaments.find(t=>t.id===event.id);
    for(const table of tableIds(n)){
      const numbers=snapshot.players.filter(p=>p.table===table).map(p=>p.seatNo).sort((a,b)=>a-b);
      assert.deepEqual(numbers,numbers.map((_,i)=>i+1));
    }
    const counts=tableIds(n).map(i=>tableNumbers(event,i).live.length);
    assert.equal(counts.reduce((a,b)=>a+b),17);
    assert(Math.max(...counts)-Math.min(...counts)<=1);assert.equal(event.ends,cutoff);
    if(preset[0]===25)results.push('Draw '+n+' -> '+counts.join('/'));
  }
  assert(tableSummary(event).includes('Table 3'));assert(tvLeaderboard(event).includes('T3 ·'));
  assert.equal(selectedTable(event,{get:()=>3}),3);
  event.ends-=120000;
  for(let n=17;n>=2;n--){
    if(n<17){event.players[n].out=true;save()}
    const expected=preset[n>6?0:n>3?1:2];
    assert.equal(event.minutes,expected);assert.equal(event.levels[0].seconds,expected*60);
    assert.equal(remaining(event),(expected-2)*60);assert(event.running);
    if([7,6,4,3].includes(n))results.push(preset.join('/')+' · '+n+' active · '+event.minutes+' min · '+time(remaining(event))+' remaining');
  }
}

const scheduled={date:'2026-12-24',startTime:'19:00',level:0,remaining:600,levels:[{seconds:600},{break:true,seconds:120},{seconds:300}]};
const beforeStart=Date.parse('2026-12-24T18:55:00');
assert.equal(tournamentCountdown(scheduled,beforeStart)[1],'00:05:00');
assert.equal(tournamentCountdown(scheduled,beforeStart+300000)[1],'Ready to start');
assert.equal(tournamentCountdown({...scheduled,startTime:''})[1],'Set start time');
assert.equal(tournamentCountdown({...scheduled,startedAt:1,remaining:60})[1],'00:08:00');
assert.equal(tournamentCountdown({...scheduled,completedAt:1})[1],'Finished');
`,c);console.log(c.results.join('\n'));console.log('PASS: default templates, independent live tournaments, structure snapshot isolation, start/pause/level advance, delete recovery, and validation.');
