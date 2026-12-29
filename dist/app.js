const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='gspr.room.v1';let db;try{db=JSON.parse(localStorage.getItem(key))}catch{}db=db||{tournaments:[],selected:null};let view='overview',tv=new URLSearchParams(location.search).has('tv');let signed=sessionStorage.getItem('gspr.admin')==='yes';
const fmt=n=>Number(n).toLocaleString('en-US'), money=n=>'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:2}), time=n=>`${String(Math.floor(Math.max(0,n)/60)).padStart(2,'0')}:${String(Math.floor(Math.max(0,n)%60)).padStart(2,'0')}`;
const current=()=>db.tournaments.find(t=>t.id===db.selected);function save(){assignTables(current());updateTiming(current());if(globalThis.GSPRCloud?.active)GSPRCloud.save(db);else localStorage.setItem(key,JSON.stringify(db))}function toast(s){$('#toast').textContent=s;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',3000)}
function structure(minutes,every,breakmin){const blinds=[[100,200],[100,300],[200,400],[300,600],[400,800],[500,1000],[600,1200],[800,1600],[1000,2000],[1500,3000],[2000,4000],[3000,6000],[4000,8000],[5000,10000],[6000,12000],[8000,16000],[10000,20000],[15000,30000],[20000,40000],[30000,60000]];let rows=[];blinds.forEach(([sb,bb],i)=>{rows.push({name:'Level '+(i+1),sb,bb,ante:bb,seconds:minutes*60});if((i+1)%every===0&&i<blinds.length-1)rows.push({name:'Break',break:true,seconds:breakmin*60})});return rows}
function remaining(t){return t.running?Math.max(0,Math.ceil((t.ends-Date.now())/1000)):t.remaining}function sync(t){let changed=false;
const audible=t.running&&signed&&!t.voiceOff&&t===current()&&Date.now()-t.ends<4000;
while(t.running&&Date.now()>=t.ends){if(t.level+1>=t.levels.length){t.running=false;t.completedAt=t.ends;t.remaining=0;changed=true;break}t.level++;t.ends+=t.levels[t.level].seconds*1000;t.remaining=t.levels[t.level].seconds;changed=true}if(changed){save();if(audible)buzz()}}
function normalizeTournament(t){
  t.rebuy??=t.buy;t.rebuyStack??=t.stack;t.rebuyFee??=t.fee;t.addon??=50;t.addonStack??=15000;
  for(const p of t.players) p.entries.forEach((e,i)=>{e.kind??=i===0?'buyin':'rebuy';e.chips??=t.stack;});
  return t;
}
function purchase(t,kind,paid=false){return{kind,buy:kind==='addon'?t.addon:kind==='rebuy'?t.rebuy:t.buy,fee:kind==='addon'?0:kind==='rebuy'?t.rebuyFee:t.fee,chips:kind==='addon'?t.addonStack:kind==='rebuy'?t.rebuyStack:t.stack,paid,at:Date.now()};}
function addonAvailable(t){return true;}
let refreshPurchaseDialog=null;let timerMode=false,timerReturnView='event';
function refreshAddonControls(t){
  document.querySelectorAll('[data-intent="addon"]').forEach(button=>{
    const p=t.players.find(p=>p.id===button.dataset.player);if(!p)return;
    const owned=p.entries.some(e=>e.kind==='addon');
    button.disabled=!owned&&(!addonAvailable(t)||p.out||!p.entries.length);
  });
  document.querySelectorAll('[data-addon-status]').forEach(label=>{
    const p=t.players.find(p=>p.id===label.dataset.addonStatus);if(!p)return;
    label.textContent=p.entries.some(e=>e.kind==='addon')?'1 / 1 used':p.out?'Eliminated':!p.entries.length?'Select buy-in':addonAvailable(t)?'Available':'After level 5 completes';
  });
  if($('#modal')?.open&&refreshPurchaseDialog)refreshPurchaseDialog();
}
function stats(t){normalizeTournament(t);const all=t.players.flatMap(p=>p.entries),entries=all.filter(e=>e.kind!=='addon').length,pool=all.reduce((s,e)=>s+e.buy,0),fees=all.reduce((s,e)=>s+e.fee,0),active=t.players.filter(p=>!p.out&&p.entries.length>0),chips=all.reduce((s,e)=>s+e.chips,0),stacks=active.map(p=>p.chips);return{entries,pool,fees,active,chips,avg:active.length?Math.round(chips/active.length):0,high:stacks.length?Math.max(...stacks):0,low:stacks.length?Math.min(...stacks):0,addons:all.filter(e=>e.kind==='addon').length,rebuys:all.filter(e=>e.kind==='rebuy').length};}
function purchaseSettings(t){normalizeTournament(t);modal('Buy-in & chip setup',`<div class="formgrid">${field('Buy-in ($) · prize pool','buy',t.buy,'number','min="0" step="0.01"')}${field('Buy-in chips','stack',t.stack,'number','min="1"')}${field('Buy-in fee ($) · separate','fee',t.fee,'number','min="0" step="0.01"')}${field('Rebuy ($) · prize pool','rebuy',t.rebuy,'number','min="0" step="0.01"')}${field('Rebuy chips','rebuyStack',t.rebuyStack,'number','min="1"')}${field('Rebuy fee ($) · separate','rebuyFee',t.rebuyFee,'number','min="0" step="0.01"')}${field('One add-on ($)','addon',t.addon,'number','min="0" step="0.01"')}${field('Add-on chips','addonStack',t.addonStack,'number','min="1"')}</div><p class="muted">One add-on per player; select at the add-on break. These settings apply to future purchases; recorded entries keep their original amounts and chips.</p>`,d=>{for(const k of ['buy','stack','fee','rebuy','rebuyStack','rebuyFee','addon','addonStack'])t[k]=+d.get(k)});}
function chipCounts(t,confirmed=false){const active=t.players.filter(p=>!p.out&&p.entries.length>0);if(!active.length)return toast('No active players to update.');modal('Update stacks after break',`<p class="muted">Enter the current count for each remaining player. These counts update the chip report and leaderboard.</p>${active.sort((a,b)=>(a.table||0)-(b.table||0)||a.seatNo-b.seatNo).map(p=>field((t.tableCount?'T'+p.table+' · S'+p.seatNo+' · ':'')+esc(p.name),'chip-'+p.id,p.chips,'number','min="0"')).join('')}<p id="chip-total" class="demo" role="status"></p>`,d=>{for(const p of active){p.chips=Number(d.get('chip-'+p.id));p.counted=Date.now()}t.counted=Date.now();});const update=()=>{const total=active.reduce((s,p)=>s+Number($('#modal input[name="chip-'+p.id+'"]').value||0),0),issued=stats(t).chips;$('#chip-total').textContent=`Entered: ${fmt(total)} / ${fmt(issued)} chips in play.${total!==issued?' Difference: '+fmt(total-issued)+'. Check counts before saving.':' Counts match.'}`};for(const p of active)$('#modal input[name="chip-'+p.id+'"]').oninput=update;update();}
function leaderboard(t){if(!t.showStacks||tv||(timerMode&&t.hiddenStacks?.players))return '';const active=t.players.filter(p=>!p.out&&p.entries.length>0).sort((a,b)=>b.chips-a.chips);return `<section class="panel stackboard"><div class="panelhead row between"><h2>Remaining player stacks</h2><small>${t.counted?'Updated '+esc(new Date(t.counted).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})):'Latest entered counts'}</small></div><div class="stackcards">${active.map((p,i)=>`<div class="stackcard"><span>${i+1}. ${esc(p.name)}</span><strong>${fmt(p.chips)}</strong></div>`).join('')||'<p class="muted">No remaining players.</p>'}</div></section>`;}
function login(){document.body.classList.remove('tv');$('#app').innerHTML=`<div class="login"><section class="loginart"><div class="brand"><span class="mark">♠</span><div>GSPR<small>GEORGIA STUDY POKER ROOM</small></div></div><span class="suit">♠</span><div><div class="eyebrow">YOUR ROOM. YOUR GAME.</div><h1>Great tournaments.<br>Down to the<br><span style="color:var(--green)">last chip.</span></h1><p>A little less administration. A lot more poker. Welcome to your tournament control room.</p></div><small>BUILT FOR THE FELT · READY FOR THE BIG SCREEN</small></section><section class="loginform"><form id="login"><div><div class="eyebrow" style="margin-bottom:16px">TOURNAMENT CONTROL</div><h1>Welcome back.</h1><p class="muted intro">Sign in to get your next game going.</p></div><label>Username<input name="username" autocomplete="username" placeholder="Enter your username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required></label><div class="error" id="loginerror"></div><button class="primary">Sign in</button><button type="button" onclick="GSPRCloud.login()">Open shared room</button><div class="demo">Prototype access: <strong>admin / admin</strong><br>Saved on this browser. Demo login only.</div></form></section></div>`;$('#login').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);if(d.get('username')==='admin'&&d.get('password')==='admin'){signed=true;sessionStorage.setItem('gspr.admin','yes');render()}else $('#loginerror').textContent='Username or password is incorrect.'}}
function tournamentStatus(t){if(t.completedAt||(!t.running&&t.remaining===0&&t.level===t.levels.length-1))return 'past';if(t.running||t.startedAt||t.level>0||t.remaining<t.levels[0].seconds)return 'running';return 'upcoming'}
function tournamentList(forPlayers=false,items=db.tournaments){return `<div class="manager-cards">${items.map(t=>{sync(t);const status=tournamentStatus(t);return `<section class="panel manager-card"><span class="pill">${status==='past'?'Completed':t.running?'Running':status==='running'?'Paused':'Saved · Upcoming'}</span><h2>${esc(t.name)}</h2><p class="muted">${esc(t.date)}${t.startTime?' · '+esc(t.startTime):''} · ${esc(t.venue)}</p><p>${t.players.length} players · ${esc(t.structureName||'Custom structure')}<br>${esc(t.levels[t.level].name)} · ${time(remaining(t))}</p><div class="row"><button class="primary" data-open-live="${t.id}" data-destination="event">Open tournament</button><button data-settle="${esc(t.id)}">Settlement</button><button data-edit-live="${esc(t.id)}">Edit tournament</button><button data-duplicate-live="${t.id}">Duplicate & save</button><button data-delete-live="${t.id}">Delete</button></div></section>`}).join('')||'<p class="muted">No tournaments in this section.</p>'}</div>`}
function eventArt(index){
  const [color,light]=[['#127d64','#6bf4b6'],['#3659ae','#92bdff'],['#a34526','#ffb979']][index%3];
  const chip=(x,y,n)=>Array.from({length:n},(_,i)=>`<g transform="translate(${x} ${y-i*5}) scale(1 .48)">
    <circle r="28" cy="6" fill="#0a1920"/><circle r="28" fill="${color}" stroke="#0b2432" stroke-width="2"/>
    <circle r="24" fill="none" stroke="#fff3db" stroke-width="7" stroke-dasharray="8 10.85"/>
    <circle r="17" fill="none" stroke="${light}" stroke-width="2"/></g>`).join('');
  return `<svg class="event-art" aria-hidden="true" viewBox="0 0 176 140">
  <g transform="translate(38 22) rotate(-17 30 45)">
    <rect x="-2" y="3" rx="7" width="60" height="90" fill="#102426" opacity=".5"/>
    <rect rx="7" width="60" height="90" fill="#fff4dc"/><text x="8" y="22" font-size="19" font-weight="bold" fill="#bd3b3b">A</text>
    <path fill="#bd3b3b" d="M15 29C6 20 2 34 15 41C28 34 24 20 15 29"/></g>
  <g transform="translate(73 13) rotate(10 30 45)">
    <rect x="-2" y="3" rx="7" width="60" height="90" fill="#102426" opacity=".4"/>
    <rect rx="7" width="60" height="90" fill="#fcfbf1"/>
    <text x="7" y="22" font-size="19" font-weight="bold" fill="#14252c">A</text>
    <path fill="#14252c" d="M30 26 C25 34 10 42 13 52 Q17 64 28 57 L24 67 H36 L32 57 Q43 64 47 52 C50 42 35 34 30 26"/></g>
  ${chip(138,114,7)}${chip(85,122,4)}</svg>`;
}
const dashboard={filter:'all',search:'',sort:'date',layout:'grid'};
function eventPhase(t){
  const status=tournamentStatus(t);
  return status==='running'?(t.running?'live':'paused'):status;
}
function roomTotals(items){
  const labels=[['live','Live'],['paused','Paused'],['upcoming','Upcoming'],['past','Completed']];
  return '<div class="room-totals">'+labels.map(([phase,name])=>{
    const events=items.filter(t=>eventPhase(t)===phase);
    const people=events.reduce((n,t)=>n+(phase==='upcoming'?t.players.length:stats(t).active.length),0);
    const prizes=events.reduce((n,t)=>n+stats(t).pool,0);
    const desc=phase==='past'?money(prizes)+' in prize pools':people+(phase==='upcoming'?' registered':' in play');
    return `<button data-event-filter="${phase}" aria-pressed="false" aria-label="${name} tournaments, ${events.length}"><span>${name} </span><strong>${events.length}</strong><small>${desc}</small></button>`;
  }).join('')+'</div>';
}
function eventClock(t,rem){
  const level=t.levels[t.level],next=t.levels.slice(t.level+1).find(l=>!l.break);
  const currentBB=level.break?next?.bb:level.bb;
  const all=t.levels.filter(l=>!l.break);
  const avg=stats(t).avg;
  const splits=breakClock(t,rem);
  const blinds=l=>l?fmt(l.sb)+' / '+fmt(l.bb):'—';
  return `<div class="event-live">
    <div class="dash-line"><span>${level.break?'Break':esc(level.name)+' of '+all.length}</span><strong data-left>${time(rem)}</strong></div>
    <progress aria-label="Level elapsed" value="${Math.max(0,level.seconds-rem)}" max="${level.seconds}"></progress>
    <div class="dash-line"><span>Blinds</span><b>${level.break?'On break':blinds(level)}</b></div>
    <div class="dash-line"><span>Next blinds</span><b>${blinds(next)}</b></div>
    <div class="dash-line"><span>${level.break?'Play resumes in':'Next break in'}</span><b data-break-left>${splits}</b></div>
    <div class="dash-line"><span>Average stack</span><b>${fmt(avg)}${currentBB?' · '+(avg/currentBB).toFixed(1)+' BB':''}</b></div>
  </div>`;
}
function breakClock(t,seconds){
  if(t.levels[t.level].break)return breakDuration(seconds);
  for(const row of t.levels.slice(t.level+1)){
    if(row.break)return breakDuration(seconds);
    seconds+=row.seconds;
  }
  return '—';
}
function registrationCard(t){
  const n=t.players.length,bought=t.players.filter(p=>p.entries.length).length;
  const [label,value]=tournamentCountdown(t);
  const capacity=t.capacity||0;
  const note=capacity?(capacity<n?(n-capacity)+' over target':(capacity-n)+(capacity-n===1?' seat open':' seats open')):'Open registration';
  const invitation=[t.name,[t.date,t.startTime].filter(Boolean).join(' · '),t.venue,
    'Buy-in '+money(t.buy)+(t.fee?' + '+money(t.fee)+' fee':'')+' · '+fmt(t.stack)+' starting chips',
    'Reply to the organizer to register.'].filter(Boolean).join('\n');
  return `<div class="event-registration">
    <div class="dash-line"><span>${label}</span><strong data-start>${value}</strong></div>
    <div class="dash-line"><span>${capacity?n+' / '+capacity+' registered':bought+' / '+n+' bought in'}</span><b>${note}</b></div>
    <progress aria-label="${capacity?'Seats reserved':'Registered players bought in'}" max="${capacity||n||1}" value="${capacity?Math.min(capacity,n):bought}"></progress>
    <div class="dash-line"><span>Starting stack</span><b>${fmt(t.stack)} chips</b></div>
    <details><summary>Registered players (${n})</summary>
      ${t.players.map(p=>`<div class="dash-player"><i>${esc(p.name[0])}</i><b>${esc(p.name)}</b><span>${p.entries.length?'Bought in':'Waiting'}</span></div>`).join('')||'No registrations yet.'}
    </details>
    <a href="https://wa.me/?text=${encodeURIComponent(invitation)}" target="_blank" rel="noopener noreferrer">Invite on WhatsApp ↗</a>
  </div>`;
}
function settlementKey(result){
  return JSON.stringify(result.rows.map(r=>[r.id,r.due,r.prize,r.paid]));
}
function receiptKey(r){
  return JSON.stringify([r.id,r.due,r.prize,r.paid,r.cost,r.foodPaid,r.foodShare]);
}
function rowSettled(t,result,r){
  if(!result.valid)return !!t.payment?.receipts?.includes(receiptKey(r));
  if(!r.due)return true;
  if(t.payment?.receipts)return t.payment.receipts.includes(receiptKey(r));
  return t.payment?.state==='Settled'&&t.payment.key===settlementKey(result);
}
function paymentState(t,result){
 if(!result?.valid||result.unallocated)return 'Pending';
 if(result.rows.length&&result.rows.every(r=>rowSettled(t,result,r)))return 'Settled';
  if(t.payment?.receipts){
    const balances=result.rows.filter(r=>r.due);
    const done=balances.filter(r=>rowSettled(t,result,r)).length;
    return done===balances.length?'Settled':done||result.rows.some(r=>r.received||r.sent)?'Partially settled':'Pending';
  }
  return t.payment?.key===settlementKey(result)&&['Partially settled','Settled'].includes(t.payment.state)?t.payment.state:'Pending';
}
function eventResults(t,result,s){
  const rows=result?.valid?result.rows.slice().sort((a,b)=>(a.place||Infinity)-(b.place||Infinity)||b.end-a.end):[];
  const winners=rows.filter(r=>r.place);
  const duration=t.completedAt&&t.startedAt&&t.completedAt>=t.startedAt?breakDuration(Math.floor((t.completedAt-t.startedAt)/1000)):'—';
  const ranking=rows.length?rows:t.players.map(p=>({name:p.name,end:p.out?0:p.chips}));
  return `<div class="event-final">
    <div class="dash-line"><span>Duration incl. pauses</span><b>${duration}</b></div>
    <p>${s.entries} entries · ${s.rebuys} rebuys · ${s.addons} add-ons</p>
    ${winners.length?`<div class="event-results${winners.length===3&&result.mode==='percent'?' podium':''}"><h4>In the money <span>${result.mode==='equal'?'Equal chop':result.mode==='icm'?'ICM':'Prize split'}</span></h4>
      ${winners.map(r=>`<div><b><i class="award prize-${result.mode==='percent'?r.place:'share'}">${result.mode==='percent'?r.place:'★'}</i>${esc(r.name)}</b><span>${+result.shares[r.place-1].toFixed(2)}%</span><strong>${money(r.prize/100)}</strong></div>`).join('')}</div>
      <div class="dash-line"><span>Payment status</span><b>${esc(paymentState(t,result))}</b></div>`:'<p>Choose payouts in Settlement.</p>'}
    <details><summary>Final leaderboard · ${ranking.length} players</summary>
    ${ranking.map(r=>`<div class="dash-line"><span>${r.place&&result.mode==='percent'?'#'+r.place+' · ':''}${esc(r.name)}</span><b>${fmt(r.end)} chips</b></div>`).join('')}
    <small>Recorded stacks. Only confirmed places are ranked.</small></details>
  </div>`;
}
function overviewCard(t,index){
  const status=tournamentStatus(t),past=status==='past',live=status==='running';
  const id=esc(t.id),s=stats(t);
  const result=past&&t.podium&&typeof settlementData==='function'?settlementData(t,t.podium):null;
  const date=/^\d{4}-\d{2}-\d{2}$/.test(t.date)?new Date(t.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):t.date;
  const text=past?(result?.valid&&paymentState(t,result)==='Settled'?'Completed · Settled':'Completed'):t.running?'Live':live?'Paused':'Upcoming';
  const quick=(command,label,primary=false)=>`<button data-quick="${command}" class="${primary?'primary':''}">${label}</button>`;
  return `<article class="event-card event-tone-${index%3}" data-event-id="${id}" data-phase="${eventPhase(t)}" data-event-status="${status}" data-event-search="${esc([t.name,t.venue,t.structureName,t.date].join(' '))}">
    <div class="event-cover">${eventArt(index)}<span class="event-badge">${text}</span>
    <h3>${esc(t.name)}</h3><p>${esc(date||'Date pending')}${t.startTime?' · '+esc(t.startTime):''}</p><p>${esc(t.venue||'Venue pending')}</p></div>
    <div class="event-body">
    <div class="event-stats"><div><small>Prize pool</small><strong>${money(s.pool)}</strong></div><div><small>${live?'In play':'Players'}</small><strong>${live?s.active.length+' / ':''}${t.players.length}</strong></div><div><small>Buy-in</small><strong>${money(t.buy)}</strong></div></div>
    <div class="event-blinds"><span>${esc(t.structureName||'Custom blinds')}</span><b>${t.tableCount||1} table${t.tableCount>1?'s':''}</b></div>
    <div class="event-detail" data-level="${t.level}">${live?eventClock(t,remaining(t)):past?eventResults(t,result,s):registrationCard(t)}</div>
    <div class="event-actions"><button data-open-live="${id}" data-destination="event">Open tournament</button>
    ${past?`<button class="primary" data-settle="${id}">Settlement</button>`:quick('toggle',live?t.running?'Pause':'Resume':'Start tournament',true)}</div>
    <div class="card-shortcuts">${past?(result?.valid?quick('pdf','Print / PDF')+quick('payment','Payment status'):''):quick('tv','TV view')+quick('select-players','Register players')+quick('draw-tables','Draw tables')+quick('move-player','Move player')}</div>
    <details class="card-menu"><summary>More actions</summary><div class="event-tools">
    ${live?(t.level+1<t.levels.length?quick('next','Next / skip level'):'')+quick('finish','Finish tournament'):''}
    <button data-edit-live="${id}">Edit tournament</button><button data-duplicate-live="${id}">Duplicate &amp; save</button>
    ${!past?`<button data-settle="${id}">Settlement</button>`:''}
    <button data-delete-live="${id}">Delete</button></div></details>
    </div></article>`;
}
function sampleEvents(){
  const now=Date.now();
  const names=['Avery Chen','Jordan Wells','Maya Patel','Noah Reyes','Nina Brooks','Theo Park',
    'Sam Rivera','Riley James','Aria Shah','Kai Morgan','Zoe Ellis','Leo Kim'];
  return [
    ['Peachtree Open','standard',3,12,100,20000],
    ['Midtown Turbo','turbo',2,8,60,15000],
    ['Sunday Deepstack','deepstack',0,9,150,40000]
  ].map(([title,format,level,size,buy,stack],index)=>{
    const date=new Date(now);
    if(!level)date.setDate(date.getDate()+7-date.getDay());
    const source=BlindLibrary.get(format);
    const levels=JSON.parse(JSON.stringify(source.levels));
    const every=levels.findIndex(l=>l.break);
    const running=index===0;
    const remaining=level?levels[level].seconds-(running?213:127):levels[0].seconds;
    const game=normalizeTournament({
      id:crypto.randomUUID(),sample:true,name:'Sample · '+title,venue:'Practice room',
      date:date.toLocaleDateString('en-CA'),startTime:level?'':'18:00',createdAt:now,
      capacity:level?null:10,tableCount:size>9?2:1,finalTable:false,buy,fee:0,stack,structureId:format,structureName:source.name,
      levels,level,remaining,running,ends:running?now+remaining*1000:null,
      startedAt:level?now-(levels.slice(0,level+1).reduce((sum,l)=>sum+l.seconds,0)-remaining)*1000:null,
      minutes:levels[0].seconds/60,every,breakmin:levels[every].seconds/60,players:[]
    });
    for(let i=0;i<size;i++){
      const entries=[];
      if(level||i<6)entries.push(purchase(game,'buyin',i%4!==3));
      if(level&&i===1)entries.push(purchase(game,'rebuy',true));
      const out=!!level&&i===size-1;
      // Transfer chips from the eliminated player and balance each pair of stacks.
      const delta=level&&i<6?(i%2?-1:1)*Math.ceil((i+1)/2)*1000:0;
      const chips=out?0:entries.length*stack+(level&&i===0?stack:0)+delta;
      game.players.push({id:crypto.randomUUID(),name:names[(i+index*3)%names.length],entries,chips,out,
        table:1+i%game.tableCount});
    }
    assignTables(game);
    return game;
  });
}
function toggleSamples(){
  const samples=db.tournaments.filter(t=>t.sample);
  if(!samples.length){
    db.tournaments.push(...sampleEvents());
    save();render();
    return;
  }
  modal('Remove sample tournaments?', '<p>Move all sample tournaments to Deleted tournaments. You can restore them there. Your other tournaments stay in place.</p>',()=>{
    db.trash??=[];
    for(const t of samples){
      t.remaining=remaining(t);t.running=false;t.ends=null;
      db.trash.push(t);
      if(db.selected===t.id)db.selected=null;
    }
    db.tournaments=db.tournaments.filter(t=>!t.sample);
  },'Remove samples');
}
function tournamentPoints(events){
  const totals=new Map();
  let count=0;
  for(const t of events){
    if(t.sample||tournamentStatus(t)!=='past')continue;
    const result=settlementData(t,t.podium||[]);
    if(!result.rows.some(r=>r.entered))continue;
    count++;
    const scored=t.podium?.length&&result.valid&&!result.unallocated;
    const played=new Set(),awarded=new Set();
    for(const r of result.rows){
      if(!r.entered)continue;
      const name=r.name.trim().replace(/\s+/g,' '),key=name.toLowerCase();
      const player=totals.get(key)||{name,played:0,inPoints:0,points:0,buyIns:0,buyInCount:0,rebuyCount:0,addonCount:0,pending:false};
      player.buyIns+=r.cost;
      player.buyInCount+=r.buyInCount;
      player.rebuyCount+=r.rebuys;
      player.addonCount+=r.addonCount;
      if(!scored)player.pending=true;
      if(!played.has(key)){
        player.played++;
        played.add(key);
      }
      if(scored&&r.prize>0){
        player.points+=r.prize*2;
        if(!awarded.has(key)){
          player.inPoints++;
          awarded.add(key);
        }
      }
      totals.set(key,player);
    }
  }
  const rows=[...totals.values()].sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
  rows.forEach((r,i)=>r.rank=i&&rows[i-1].points===r.points?rows[i-1].rank:i+1);
  return {count,rows};
}
// Local display lock only. Neither the password nor unlock state is persisted.
async function checkEarningsPassword(value){
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',encoder.encode(value),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode('1c12b8dce5b08c2f2a60d67df1106994'),iterations:600000,hash:'SHA-256'},key,256);
  return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('')==='fd3eb5bf82badbf7a914bb53d25856165a183bed2eff8d8ca3d9ea5a581bcb34';
}
let leaderboardVisible=false;
function leaderboardAccess(){
  if(!signed)return;
  const dialog=$('#modal');
  refreshPurchaseDialog=null;
  dialog.innerHTML=`<form autocomplete="off">
    <h2>All-Time Leaderboard</h2>
    <p class="muted">This setting lasts until you refresh or sign out.</p>
    <label>Passcode<input name="pin" type="password" inputmode="numeric" autocomplete="off" required></label>
    <div class="row">
      <label class="choice"><input type="checkbox" name="show">Show</label>
      <label class="choice"><input type="checkbox" name="hide">Hide</label>
    </div>
    <p role="alert"></p>
    <div class="actions"><button type="button">Cancel</button><button class="primary" type="submit" disabled>Apply</button></div>
  </form>`;
  const form=dialog.querySelector('form'),{show,hide,pin}=form.elements;
  const apply=form.querySelector('.primary'),error=form.querySelector('[role=alert]');
  form.querySelector('[type=button]').onclick=()=>dialog.close();
  for(const choice of [show,hide])choice.onchange=()=>{
    if(choice.checked)(choice===show?hide:show).checked=false;
    apply.disabled=show.checked===hide.checked;
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    if(apply.disabled||show.checked===hide.checked)return;
    const visible=show.checked;
    apply.disabled=show.disabled=hide.disabled=pin.disabled=true;
    try{
      const valid=await checkEarningsPassword(pin.value);
      if(!signed||!dialog.open||!form.isConnected)return;
      if(!valid){error.textContent='Incorrect passcode. Try again.';return}
      leaderboardVisible=visible;
      dialog.close();
      render();
      toast(visible?'Leaderboard shown in navigation':'Leaderboard hidden');
    }catch{error.textContent='Unable to verify the passcode.'}
    finally{
      pin.value='';
      apply.disabled=show.disabled=hide.disabled=pin.disabled=false;
      if(dialog.open&&form.isConnected)pin.focus();
    }
  };
  dialog.showModal();
  pin.focus();
}
function toggleEarnings(button){
  const table=button.closest('.points-panel').querySelector('table');
  if(table.classList.contains('revealed')){
    button.closest('.points-panel').querySelectorAll('.prize-total').forEach(cell=>cell.remove());
    table.classList.remove('revealed');
    button.textContent='Show earnings';
    button.setAttribute('aria-expanded','false');
    return;
  }
  const dialog=document.createElement('dialog');
  dialog.innerHTML=`<form autocomplete="off"><h2>Show total earnings</h2>
    <p>View cumulative tournament prizes until you hide them or leave this page. The PNG stays points-only.</p>
    <label>Leaderboard password<input type="password" inputmode="numeric" required autofocus autocomplete="off"></label>
    <p role="alert"></p><div class="actions"><button type="button">Cancel</button><button class="primary" type="submit">Show earnings</button></div></form>`;
  document.body.append(dialog);
  const field=dialog.querySelector('input'),submit=dialog.querySelector('[type=submit]');
  dialog.onclose=()=>dialog.remove();
  dialog.querySelector('[type=button]').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    try{
      const valid=await checkEarningsPassword(field.value);
      if(!dialog.open||!button.isConnected)return;
      if(!valid){
        dialog.querySelector('[role=alert]').textContent='Incorrect password. Try again.';
        field.value='';field.focus();return;
      }
      const scores=tournamentPoints(db.tournaments).rows;
      const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
      const headings=['Total buy-ins','Total earnings','Net profit / loss'];
      Array.from(table.rows).forEach((row,i)=>{
        const player=scores[i-1];
        const earnings=player?.points/2;
        const values=i?[player.buyIns,earnings,earnings-player.buyIns]:headings;
        values.forEach((value,index)=>{
          const cell=document.createElement(i?'td':'th');
          cell.className='prize-total';
          cell.textContent=i?currency.format(value/100):value;
          if(i&&index===2){
            cell.classList.add(value<0?'loss':value>0?'gain':'even');
            if(value>0)cell.textContent='+'+cell.textContent;
            if(player.pending)cell.textContent+='*';
          }
          row.append(cell);
        });
      });
      const note=document.createElement('p');
      note.className='prize-total muted';
      note.textContent='Buy-ins include rebuys, add-ons and entry fees. Food is excluded.'+
        (scores.some(p=>p.pending)?' * Provisional until all prizes are confirmed.':'');
      table.parentElement.after(note);
      table.classList.add('revealed');
      button.textContent='Hide earnings';
      button.setAttribute('aria-expanded','true');
      dialog.close();
    }catch{
      dialog.querySelector('[role=alert]').textContent='Unable to verify. Open GSPR over HTTPS or localhost.';
    }finally{submit.disabled=false}
  };
  dialog.showModal();
}
function boardIcon(kind){
 const paths={
  rank:'M3 20v-9h6v9 M9 20V4h6v16 M15 20v-6h6v6 M2 20h20',
  player:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
  games:'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4',
  trophy:'M7 3h10v6a5 5 0 0 1-10 0z M7 5H3q0 6 5 6 M17 5h4q0 6-5 6 M12 14v6 M8 21h8',
  points:'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z'
 };
 return `<svg aria-hidden="true" class="board-icon icon-${kind}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[kind]}"/></svg>`;
}
function allTimeBoard(){
  const {count,rows}=tournamentPoints(db.tournaments);
  if(!count)return '<section class="panel empty">Rankings appear after a tournament finishes.</section>';
  return `<section class="points-panel panel">
    <div class="panelhead row between"><strong>${count} tournament${count===1?'':'s'} · ${rows.length} players</strong>
      <div class="row"><button id="toggle-earnings" aria-expanded="false">Show earnings</button>
      <button class="primary" id="points-download">Download PNG</button></div></div>
    <div class="points-scroll"><table aria-label="All-time tournament points"><thead><tr><th>${boardIcon('rank')}Rank</th><th>${boardIcon('player')}Player</th><th>${boardIcon('games')}Tournaments played</th><th>Buy-ins</th><th>Rebuys</th><th>Add-ons</th><th>${boardIcon('trophy')}In the points</th><th>${boardIcon('points')}Total points</th></tr></thead>
    <tbody>${rows.map(r=>`<tr><td><b class="medal-${r.rank}">${r.rank}</b></td><td>${esc(r.name)}</td><td>${r.played}</td><td>${r.buyInCount}</td><td>${r.rebuyCount}</td><td>${r.addonCount}</td><td>${r.inPoints}</td><td>${fmt(r.points)}</td></tr>`).join('')}</tbody></table></div>
    </section>`;
}
function pointsPNG({count,rows}){
  const cv=document.createElement('canvas'),c=cv.getContext('2d');
  cv.width=1830;cv.height=400+rows.length*96;
  const ink='#102f39',mint='#92ebcd';
  function label(s,x,y,size,color=ink,align='left',max=1200){
    c.fillStyle=color;c.textAlign=align;c.font='bold '+size+'px Arial';c.fillText(s,x,y,max);
  }
  c.fillStyle='#fafbf9';c.fillRect(0,0,cv.width,cv.height);
  c.fillStyle=ink;c.fillRect(0,0,1830,245);
  label('GSPR    /    ALL-TIME LEADERBOARD',58,86,54,mint);
  label(count+' tournaments   ·   '+rows.length+' players',58,184,64,'white');
  c.fillStyle='#006956';c.fillRect(40,276,1750,84);
  label('Rank',125,332,36,'white','center');label('Player',195,332,36,'white');
  label('Tournaments played',620,332,30,'white','center');label('Buy-ins',850,332,30,'white','center');label('Rebuys',1010,332,30,'white','center');label('Add-ons',1170,332,30,'white','center');label('In the points',1375,332,30,'white','center');label('Total points',1750,332,36,'white','right');
  rows.forEach((r,i)=>{
    const y=360+i*96;
    c.fillStyle=i%2?'#fff':'#eaf2f2';c.fillRect(40,y,1750,96);
    if(r.rank<=3){c.fillStyle=['','#ffda80','#ccd9e3','#edb68a'][r.rank];c.beginPath();c.arc(125,y+48,34,0,Math.PI*2);c.fill()}
    label(r.rank,125,y+63,42,ink,'center');label(r.name,195,y+64,44,ink,'left',260);
    label(r.played,620,y+64,44,ink,'center');label(r.buyInCount,850,y+64,44,ink,'center');label(r.rebuyCount,1010,y+64,44,ink,'center');label(r.addonCount,1170,y+64,44,ink,'center');label(r.inPoints,1375,y+64,44,ink,'center');label(fmt(r.points),1750,y+64,47,'#006956','right',255);
  });
  return cv.toDataURL('image/png');
}
function roomOverview(){
  db.tournaments.forEach(sync);
  const groups=[['running','Running tournaments','Live & paused'],['upcoming','Upcoming tournaments','Upcoming'],['past','Past tournaments','Past']];
  const list=db.tournaments.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const filter=(id,name,n)=>`<button data-event-filter="${id}" aria-pressed="${id==='all'}">${name} <span>${n}</span></button>`;
  const controls=filter('all','All',list.length)+filter('running','Live & paused',list.filter(t=>tournamentStatus(t)==='running').length)+filter('past','Past',list.filter(t=>tournamentStatus(t)==='past').length);
  return `<section class="event-room">
    ${roomTotals(list)}
    <div class="event-filters"><div>${controls}</div>
      <div class="room-options"><input type="search" aria-label="Search tournaments" placeholder="Search tournaments">
      <select data-sort-events aria-label="Sort tournaments"><option value="date">Date</option><option value="pool">Prize pool</option><option value="players">Player count</option></select>
      <button data-layout="grid">Grid</button><button data-layout="list">List</button></div></div>
    ${groups.map(([id,title])=>{
      const items=list.filter(t=>tournamentStatus(t)===id);
      if(id==='upcoming')items.reverse();
      return `<section data-event-group="${id}" ${items.length?'':'hidden'}><h2>${title}</h2><div class="event-grid">${items.map(overviewCard).join('')}</div></section>`;
    }).join('')}
    <div class="event-empty" ${list.length?'hidden':''}>${list.length?'No matching tournaments. Try another filter or search.':'Create your first tournament to see it here.'}</div>
    <div class="sample-tools">${globalThis.GSPRCloud?.active?'<button onclick="GSPRCloud.download()">Download shared backup</button>':'<button onclick="GSPRCloud.login()">Open shared room</button><a href="transfer.html">Backup &amp; transfer →</a>'}<button type="button" data-samples>${list.some(t=>t.sample)?'Remove sample tournaments':'Add sample tournaments'}</button></div></section>`+((db.trash||[]).length?`<details class="panel manager-card"><summary>Deleted tournaments · restore</summary>${db.trash.map(t=>`<div class="row between"><span>${esc(t.name)}</span><button data-restore-live="${esc(t.id)}">Restore</button></div>`).join('')}</details>`:'');
}
function bindEventFilters(){
  const room=$('.event-room');
  if(!room?.querySelector)return;
  room.querySelector('[data-samples]').onclick=()=>{dashboard.filter='all';dashboard.search='';toggleSamples()};
  const search=room.querySelector('input[type=search]'),buttons=room.querySelectorAll('[data-event-filter]');
  const sort=room.querySelector('[data-sort-events]');
  const layouts=room.querySelectorAll('[data-layout]');
  search.value=dashboard.search;
  sort.value=dashboard.sort;
  function update(){
    const id=dashboard.filter;
    const term=dashboard.search.trim().toLowerCase();
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.eventFilter===id));
    for(const btn of layouts)btn.setAttribute('aria-pressed',String(btn.dataset.layout===dashboard.layout));
    room.classList.toggle('list-mode',dashboard.layout==='list');
    for(const card of room.querySelectorAll('article')){
      card.hidden=(id!=='all'&&card.dataset.eventStatus!==id&&card.dataset.phase!==id)||!card.dataset.eventSearch.toLowerCase().includes(term);
    }
    for(const group of room.querySelectorAll('[data-event-group]'))group.hidden=!group.querySelector('article:not([hidden])');
    room.querySelector('.event-empty').hidden=!!room.querySelector('article:not([hidden])');
  }
  function order(){
    const values=new Map(db.tournaments.map(t=>[t.id,dashboard.sort==='pool'?stats(t).pool:dashboard.sort==='players'?t.players.length:
      Date.parse(t.date+'T'+(t.startTime||'00:00'))||0]));
    for(const grid of room.querySelectorAll('.event-grid')){
      const sign=dashboard.sort==='date'&&grid.parentElement.dataset.eventGroup==='upcoming'?1:-1;
      const cards=[...grid.children].sort((a,b)=>sign*(values.get(a.dataset.eventId)-values.get(b.dataset.eventId)));
      grid.append(...cards);
    }
  }
  sort.onchange=()=>{dashboard.sort=sort.value;order()};
  search.oninput=()=>{dashboard.search=search.value;update()};
  buttons.forEach(b=>b.onclick=()=>{dashboard.filter=dashboard.filter===b.dataset.eventFilter?'all':b.dataset.eventFilter;update()});
  layouts.forEach(b=>b.onclick=()=>{dashboard.layout=b.dataset.layout;update()});
  room.querySelectorAll('[data-quick]').forEach(b=>b.onclick=()=>quickEvent(b.closest('article').dataset.eventId,b.dataset.quick));
  order();update();
}
function quickEvent(id,command){
  const t=db.tournaments.find(item=>item.id===id);
  if(!t||!signed)return;
  sync(t);
  if(command==='payment'){
    const result=settlementData(t,t.podium);
    if(!result.valid)return;
    const status=paymentState(t,result);
    modal('Payment status · '+esc(t.name),`<p>Record the payments made outside GSPR. This label does not transfer money or change balances.</p>
      <label>Payment status<select name="state">${['Pending','Partially settled','Settled'].map(v=>`<option ${v===status?'selected':''}>${v}</option>`).join('')}</select></label>`,d=>{
        if(!db.tournaments.includes(t))return false;
        if(d.get('state')!==status)t.payment={state:d.get('state'),key:settlementKey(result)};
      },'Save status');
    return;
  }
  if(command==='pdf'){
    openSettlement(t);
    document.querySelector('dialog.settlement[open] [data-print]')?.click();
    return;
  }
  if(tournamentStatus(t)==='past')return render();
  db.selected=id;
  if(command==='toggle'){
    if(['paused','live','upcoming'].includes(dashboard.filter))dashboard.filter='all';
    return action('toggle');
  }
  const picker=$('#tournament-select');
  if(picker)picker.value=id;
  if(command==='tv')save();
  action(command);
}
function updateOverviewClocks(){
  if(view!=='overview'||tv||!signed)return;
  for(const card of document.querySelectorAll('.event-card:not([data-phase=past])')){
    const t=db.tournaments.find(v=>v.id===card.dataset.eventId);
    if(!t)continue;
    sync(t);
    if(eventPhase(t)!==card.dataset.phase){render();return}
    const detail=card.querySelector('.event-detail');
    if(card.dataset.phase==='upcoming'){
      const [label,value]=tournamentCountdown(t);
      const clock=detail.querySelector('[data-start]');
      clock.previousElementSibling.textContent=label;
      clock.textContent=value;
    }else if(+detail.dataset.level!==t.level){
      detail.dataset.level=t.level;
      detail.innerHTML=eventClock(t,remaining(t));
    }else if(t.running){
      const rem=remaining(t);
      detail.querySelector('[data-left]').textContent=time(rem);
      detail.querySelector('[data-break-left]').textContent=breakClock(t,rem);
      detail.querySelector('progress').value=Math.max(0,t.levels[t.level].seconds-rem);
    }
  }
}
function duplicateLive(id){const original=db.tournaments.find(t=>t.id===id);if(!original)return;modal('Save a tournament copy',`${field('Tournament name','name',original.name.replace(/^Sample · /,'')+' copy')}<p class="muted">Copies the blind schedule and purchase settings. Sample players are excluded from copies. Starts with a fresh clock and no recorded buy-ins or results.</p>`,d=>{const name=d.get('name').trim();if(!name)return false;const copy=JSON.parse(JSON.stringify(original));delete copy.podium;delete copy.deal;delete copy.foodBill;delete copy.payment;delete copy.transfers;delete copy.sample;Object.assign(copy,{id:crypto.randomUUID(),name,appliedMinutes:null,tableCount:original.tableCount,finalTable:false,level:0,remaining:copy.levels[0].seconds,running:false,startedAt:null,completedAt:null,finishReason:null,warnedLevel:null,twoMinuteLevel:null,welcomed:false,ends:null,counted:null,createdAt:Date.now(),players:(original.sample?[]:original.players).map(p=>({id:crypto.randomUUID(),name:p.name,chips:0,out:false,entries:[]}))});db.tournaments.push(copy);db.selected=copy.id;dashboard.filter='all';dashboard.search='';view='overview'},'Save tournament')}
function deleteLive(id){const t=db.tournaments.find(t=>t.id===id);if(!t)return;modal('Delete '+esc(t.name)+'?', '<p>This removes the tournament from the list. You can restore it from Deleted tournaments.</p>',()=>{if(t.running){t.remaining=remaining(t);t.running=false}db.trash??=[];db.trash.push(t);db.tournaments=db.tournaments.filter(x=>x.id!==id);if(db.selected===id)db.selected=null;if(view!=='overview')view='tournaments'},'Delete tournament')}
function structureRows(rows){return `<div class="tablewrap"><table><thead><tr><th>Level</th><th>Small</th><th>Big</th><th>Ante</th><th>Minutes</th></tr></thead><tbody>${rows.map(l=>`<tr><td>${esc(l.name)}</td><td>${l.break?'—':fmt(l.sb)}</td><td>${l.break?'—':fmt(l.bb)}</td><td>${l.break?'—':fmt(l.ante)}</td><td>${l.seconds/60}</td></tr>`).join('')}</tbody></table></div>`}
function blindLibraryView(){return `<div class="row between"><h2>Saved blind structures</h2><button class="primary" data-new-structure>+ Create structure</button></div><p class="muted">Select a structure to view or edit its levels. Open an existing tournament and choose Refresh blinds to apply saved changes.</p><div class="manager-cards">${BlindLibrary.list().map(s=>`<section class="panel manager-card"><h2>${esc(s.name)}</h2><p>${s.levels.filter(l=>!l.break).length} levels · ${s.levels.filter(l=>l.break).length} breaks<br>${timingLabel(s.timing)}</p><div class="row"><button class="primary" data-edit-structure="${s.id}">View / edit levels</button><button data-copy-structure="${s.id}">Clone & customize</button><button data-delete-structure="${s.id}" ${s.protected?'disabled title="Default templates cannot be deleted"':''}>Delete</button></div></section>`).join('')}</div>${BlindLibrary.all().some(s=>s.deleted)?`<details class="panel manager-card"><summary>Deleted structures · restore</summary>${BlindLibrary.all().filter(s=>s.deleted).map(s=>`<div class="row between"><span>${esc(s.name)}</span><button data-restore-structure="${s.id}">Restore</button></div>`).join('')}</details>`:''}`}
function timingLabel(rules){
  return rules?'7+ players · '+rules[0]+' min | 4–6 · '+rules[1]+' min | 1–3 · '+rules[2]+' min':'Fixed durations by level';
}
function timingEditor(){
  const values=blindEditor.timing;
  const mode=!values?'fixed':values.join()==='25,20,15'?'slow':values.join()==='15,12,10'?'fast':'custom';
  return `<section class="selection-box"><label>Level timing<select id="level-timing">
    ${[['fixed','Fixed durations by level'],['slow','Standard · 25 / 20 / 15 minutes'],['fast','Turbo · 15 / 12 / 10 minutes'],['custom','Custom by player count']].map(([key,label])=>`<option value="${key}" ${mode===key?'selected':''}>${label}</option>`).join('')}
    </select></label>
    ${values?`<div class="formgrid">${['7+ players','4–6 players','1–3 players'].map((label,i)=>`<label>${label} · minutes<input data-tier="${i}" type="number" min="1" max="120" step="1" required value="${values[i]}"></label>`).join('')}</div>
    <p class="muted">Counts players in play across all tables. The clock keeps elapsed time and advances if the new duration has passed. Breaks stay fixed. Before the first buy-in, the longest-field setting applies.</p>`:''}</section>`;
}
function bindTiming(){
  $('#level-timing').onchange=e=>{
    const mode=e.target.value;
    blindEditor.timing=mode==='fixed'?null:mode==='fast'?[15,12,10]:mode==='slow'?[25,20,15]:blindEditor.timing||[20,15,10];
    render();
    if(mode==='custom')$('#level-timing').value='custom';
  };
  document.querySelectorAll('[data-tier]').forEach(input=>input.oninput=()=>{
    blindEditor.timing[Number(input.dataset.tier)]=Number(input.value);
    $('#level-timing').value='custom';
  });
}
function fieldMinutes(t,rules){
  const n=t.players.filter(p=>!p.out&&p.entries.length).length;
  return rules[n===0||n>6?0:n>3?1:2];
}
function updateTiming(t){
  if(!t?.timing||tournamentStatus(t)==='past')return;
  const minutes=fieldMinutes(t,t.timing);
  if(minutes===t.appliedMinutes)return;
  const now=Date.now(),row=t.levels[t.level];
  const left=t.running?t.ends-now:t.remaining*1000;
  const elapsed=Math.max(0,row.seconds*1000-left);
  t.appliedMinutes=t.minutes=minutes;
  for(const l of t.levels.slice(t.level))if(!l.break&&!l.localTime)l.seconds=minutes*60;
  if(row.break||row.localTime)return;
  let ms=Math.max(0,row.seconds*1000-elapsed);
  if(!ms&&t.level+1<t.levels.length)ms=t.levels[++t.level].seconds*1000;
  t.remaining=Math.ceil(ms/1000);
  if(t.running)t.ends=now+ms;
  if(!ms)t.running=false;
}
let blindEditor=null;
function editBlindStructure(id,copy=false,source=null){const saved=source||BlindLibrary.get(id);if(saved?.protected&&!copy&&!source){modal('Default blind template',structureRows(saved.levels),()=>{setTimeout(()=>editBlindStructure(id,true),0)},'Clone & customize');return}blindEditor={timing:saved?.timing?[...saved.timing]:null,id:copy||source?undefined:id,name:saved?(copy?saved.name+' copy':saved.name):'My blind structure',levels:JSON.parse(JSON.stringify(saved?.levels||[{name:'Level 1',sb:100,bb:200,ante:200,seconds:1200}]))};view='structure-detail';render()}
function blindDetail(){return `<button data-view="structure">← All blind templates</button><form id="blind-detail-form" class="panel manager-card">${field('Template name','structureName',blindEditor.name)}${timingEditor()}<p class="muted">Edit blinds and antes below. Player-count timing overrides playing durations. Add breaks wherever you need them.</p>${blindEditor.levels.map((l,i)=>`<div class="structure-edit-row"><strong>${l.break?'Break':'Level '+blindEditor.levels.slice(0,i+1).filter(x=>!x.break).length}</strong><div class="formgrid">${l.break?'':[['sb','Small blind'],['bb','Big blind'],['ante','Ante']].map(([k,label])=>`<label>${label}<input type="number" min="${k==='ante'?0:1}" step="1" data-level-index="${i}" data-level-field="${k}" value="${l[k]}" required></label>`).join('')}<label>${blindEditor.timing&&!l.break?'Fixed mode only':'Duration (minutes)'}<input ${blindEditor.timing&&!l.break?'disabled':''} type="number" min="1" max="120" step="1" data-level-index="${i}" data-level-field="seconds" value="${l.seconds/60}" required></label></div><button type="button" data-move-level="${i}" data-direction="-1" ${i===0?'disabled':''}>↑ Move up</button><button type="button" data-move-level="${i}" data-direction="1" ${i===blindEditor.levels.length-1?'disabled':''}>↓ Move down</button><button type="button" data-remove-level="${i}">Remove ${l.break?'break':'level'}</button></div>`).join('')}<div class="row"><button type="button" id="append-playing">+ Blind level</button><button type="button" id="append-break">+ Break</button><button class="primary">Save template</button></div><p id="structure-error" class="error" role="alert"></p></form>`}
function bindBlindDetail(){if(view!=='structure-detail'||!blindEditor)return;bindTiming();$('#blind-detail-form [name="structureName"]').oninput=e=>blindEditor.name=e.target.value;document.querySelectorAll('[data-level-index]').forEach(input=>input.oninput=()=>blindEditor.levels[+input.dataset.levelIndex][input.dataset.levelField]=Number(input.value)*(input.dataset.levelField==='seconds'?60:1));document.querySelectorAll('[data-move-level]').forEach(b=>b.onclick=()=>{const i=+b.dataset.moveLevel,j=i+(+b.dataset.direction);if(j<0||j>=blindEditor.levels.length)return;[blindEditor.levels[i],blindEditor.levels[j]]=[blindEditor.levels[j],blindEditor.levels[i]];render()});document.querySelectorAll('[data-remove-level]').forEach(b=>b.onclick=()=>{blindEditor.levels.splice(+b.dataset.removeLevel,1);render()});$('#append-playing').onclick=()=>{const last=[...blindEditor.levels].reverse().find(l=>!l.break);blindEditor.levels.push({sb:(last?.sb||50)*2,bb:(last?.bb||100)*2,ante:(last?.ante||0)*2,seconds:last?.seconds||1200});render()};$('#append-break').onclick=()=>{blindEditor.levels.push({break:true,seconds:600});render()};$('#blind-detail-form').onsubmit=e=>{e.preventDefault();try{BlindLibrary.save(blindEditor);view='structure';render();toast('Blind template saved.')}catch(err){$('#structure-error').textContent=err.message}}}
function savedPlayers(){db.playerNames??=[];for(const p of db.playerProfiles||[])rememberPlayer(p.name);for(const t of db.tournaments)if(!t.sample)for(const p of t.players)if(!db.deletedPlayerNames?.includes(p.name.trim().toLowerCase()))rememberPlayer(p.name);return [...db.playerNames].sort((a,b)=>a.localeCompare(b))}
function rememberPlayer(name){name=name.trim();if((db.playerProfiles||[]).some(p=>(p.aliases||[]).some(n=>n.toLowerCase()===name.toLowerCase())))return;db.playerNames??=[];if(name&&!db.playerNames.some(n=>n.toLowerCase()===name.toLowerCase()))db.playerNames.push(name)}
function playerProfiles(){savedPlayers();db.playerProfiles??=[];for(const name of db.playerNames)if(!db.playerProfiles.some(p=>p.name.toLowerCase()===name.toLowerCase()))db.playerProfiles.push({id:crypto.randomUUID(),name,style:'',description:'',achievements:''});return db.playerProfiles}
function deletePlayerProfile(id){
 const profile=playerProfiles().find(p=>p.id===id);
 if(!profile)return;
 modal('Delete player?',`<p>Remove <strong>${esc(profile.name)}</strong> from Players and saved player lists? Existing tournament entries, chips and buy-ins will stay intact.</p>`,()=>{
  const names=[profile.name,...(profile.aliases||[])].map(n=>n.trim().toLowerCase());
  const keep=n=>!names.includes(n.trim().toLowerCase());
  db.deletedPlayerNames=[...new Set([...(db.deletedPlayerNames||[]),...names])];
  db.playerProfiles=db.playerProfiles.filter(p=>p.id!==id);
  db.playerNames=db.playerNames.filter(keep);
  for(const roster of db.playerTemplates||[])roster.names=roster.names.filter(keep);
 },'Delete player');
}
function editPlayerProfile(id){const p=playerProfiles().find(p=>p.id===id);modal(p?'Edit player profile':'Create player profile',`${field('Player name','name',p?.name||'')}${field('Playing style (optional)','style',p?.style||'','text','placeholder="Tight, aggressive, calling station…"',false)}<label>Description<textarea name="description" rows="3">${esc(p?.description||'')}</textarea></label><label>Achievements<textarea name="achievements" rows="3">${esc(p?.achievements||'')}</textarea></label><p class="error" id="profile-error"></p>`,d=>{const name=d.get('name').trim();if(!name)return false;if(playerProfiles().some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase())){$('#profile-error').textContent='A player with this name already exists.';return false}const item={id:p?.id||crypto.randomUUID(),name,style:d.get('style').trim(),description:d.get('description').trim(),achievements:d.get('achievements').trim()};if(p){if(p.name.toLowerCase()!==name.toLowerCase()){p.aliases??=[];p.aliases.push(p.name)}db.playerNames=db.playerNames.map(n=>n.toLowerCase()===p.name.toLowerCase()?name:n);for(const r of db.playerTemplates||[])r.names=r.names.map(n=>n.toLowerCase()===p.name.toLowerCase()?name:n);Object.assign(p,item)}else{db.playerProfiles.push(item);rememberPlayer(name)}},'Save player')}
const profileColumns={name:'Player name',style:'Playing style',description:'Description',achievements:'Achievements'};
let profileSortKey='',profileDirection=1;
function sortProfiles(key){
 profileDirection=profileSortKey===key?-profileDirection:1;
 profileSortKey=key;
 render();
 document.querySelector('[data-profile-sort="'+key+'"]')?.focus({preventScroll:true});
}
function playersDirectory(){
 const profiles=[...playerProfiles()];
 if(profileSortKey){
  const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
  profiles.sort((a,b)=>{
   const x=(a[profileSortKey]||'').trim(),y=(b[profileSortKey]||'').trim();
   if(!x!==!y)return x?-1:1;
   return profileDirection*collator.compare(x,y)||collator.compare(a.name,b.name);
  });
 }
 const headers=Object.entries(profileColumns).map(([key,label])=>{
  const active=profileSortKey===key;
  return `<th scope="col" aria-sort="${active?(profileDirection===1?'ascending':'descending'):'none'}"><button class="ghost" data-profile-sort="${key}">${label} <span aria-hidden="true">${active?(profileDirection===1?'↑':'↓'):'↕'}</span></button></th>`;
 }).join('');
 return `<section class="panel manager-card"><div class="row between"><h2>Players · ${profiles.length}</h2><div class="row"><button data-room-action="add-player">+ Add player</button><button data-room-action="save-roster">Save player template</button></div></div><div class="tablewrap profile-table-wrap"><table class="profile-table" aria-label="Player profiles"><thead><tr>${headers}<th scope="col">Actions</th></tr></thead><tbody>${profiles.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td>${esc(p.style||'Not entered')}</td><td>${esc(p.description||'Not entered')}</td><td>${esc(p.achievements||'Not entered')}</td><td><button data-edit-profile="${p.id}" aria-label="Edit ${esc(p.name)}">Edit</button> <button data-delete-profile="${p.id}" aria-label="Delete ${esc(p.name)}">Delete</button></td></tr>`).join('')||'<tr><td colspan="5" class="muted">Add your regular players, then select them when creating a tournament.</td></tr>'}</tbody></table></div><h3>Player templates</h3><div class="row">${(db.playerTemplates||[]).map(r=>`<button data-edit-roster="${r.id}">${esc(r.name)} · ${r.names.length} players</button>`).join('')||'<p class="muted">Save a reusable list for your usual table.</p>'}</div></section>`}
const liveTournamentDefaults=[{id:'standard',name:'Classic home game',stack:20000,buy:100},{id:'turbo',name:'Turbo night',stack:20000,buy:100},{id:'deepstack',name:'Deepstack championship',stack:30000,buy:100}];
function liveTemplateView(){return `<p class="muted">Protected starter tournaments. Clone one, customize the settings and players, then create your tournament.</p><div class="manager-cards">${liveTournamentDefaults.map(t=>`<section class="panel manager-card"><span class="pill">Default · protected</span><h2>${t.name}</h2><p>${esc(BlindLibrary.get(t.id).name)}<br>${fmt(t.stack)} chips · ${money(t.buy)} buy-in</p><div class="row"><button class="primary" data-clone-live="${t.id}">Clone & customize</button><button disabled title="Default tournaments cannot be deleted">Delete</button></div></section>`).join('')}</div><button data-action="custom-create">Create custom tournament</button>`}
function editPlayerTemplate(id){const existing=(db.playerTemplates||[]).find(r=>r.id===id);modal(existing?'Edit player template':'Save player template',`${field('Template name','name',existing?.name||'My regular table')}<label>Player names · one per line<textarea name="names" rows="8" required>${esc((existing?.names||savedPlayers()).join('\n'))}</textarea></label>`,d=>{const name=d.get('name').trim(),names=[...new Map(d.get('names').split('\n').map(n=>n.trim()).filter(Boolean).map(n=>[n.toLowerCase(),n])).values()];if(!name||!names.length)return false;db.playerTemplates??=[];const roster={id:existing?.id||crypto.randomUUID(),name,names};const i=db.playerTemplates.findIndex(r=>r.id===roster.id);if(i<0)db.playerTemplates.push(roster);else db.playerTemplates[i]=roster;names.forEach(rememberPlayer)})}
function playerSelection(t=null){const available=[...new Map(playerProfiles().map(p=>[p.name.trim().toLowerCase(),p.name.trim()])).values()].sort((a,b)=>a.localeCompare(b));return `<section class="selection-box"><h3>All app players · ${available.length}</h3><p class="muted">Everyone in the Players tab is listed here. Check anyone you want to register for this tournament.</p>${tablePicker(t)}<label>Which player are you?<select name="humanPlayer"><option value="">Organizer only / select later</option>${available.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label><label>Use a player template<select id="roster-select"><option value="">Choose individually</option>${(db.playerTemplates||[]).map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></label><div class="row"><button type="button" id="pick-all">Select all available</button><button type="button" id="clear-picks">Clear selection</button></div><div class="saved-player-list roster-picks">${available.map(n=>`<label class="choice"><input type="checkbox" name="selectedPlayer" value="${esc(n)}" ${t?.players.some(p=>p.name.toLowerCase()===n.toLowerCase())?'checked disabled':''}>${esc(n)}${t?.players.some(p=>p.name.toLowerCase()===n.toLowerCase())?' · Already registered':' · Available'}</label>`).join('')}</div><label>Add other players · one per line<textarea name="newPlayers" rows="3" placeholder="Player names"></textarea></label><p id="player-selection-count" role="status"></p><p class="muted">Existing registrations are kept. Selected players are registered without a buy-in. Select their buy-in when they enter.</p></section>`}
function registerSelectedPlayers(t,d){const human=d.get('humanPlayer');if(human)t.humanPlayer=human;const names=[...(human?[human]:[]),...(d.getAll?.('selectedPlayer')||[]),...(d.get('newPlayers')||'').split('\n')];for(let name of names){name=name.trim();if(!name||t.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))continue;if(!t.sample)rememberPlayer(name);t.players.push({id:crypto.randomUUID(),name,table:selectedTable(t,d),chips:0,out:false,entries:[]})}}
function bindPlayerSelection(){
  const inputs=[...document.querySelectorAll('#modal [name="selectedPlayer"]')].filter(i=>!i.disabled);
  const update=()=>{
    const count=inputs.filter(i=>i.checked).length;
    $('#player-selection-count').textContent=count+' of '+inputs.length+' available players selected';
  };
  function select(matches){
    inputs.forEach(i=>i.checked=matches(i.value));
    update();
  }
  inputs.forEach(i=>i.onchange=update);
  $('#pick-all').onclick=()=>select(()=>true);
  $('#clear-picks').onclick=()=>{$('#roster-select').value='';select(()=>false)};
  $('#roster-select').onchange=e=>{
    const roster=(db.playerTemplates||[]).find(r=>r.id===e.target.value);
    select(value=>!!roster?.names.some(n=>n.toLowerCase()===value.toLowerCase()));
  };
  update();
}
function createLiveTournament(templateId){const saved=BlindLibrary.list();if(!saved.length){view='structure';render();toast('Create or restore a blind structure first.');return}modal('Create a tournament',`${field('Tournament name','name','','text','maxlength="70"')}${field('Venue','venue','Georgia Study Poker Room')}<label>Tables<select name="tableCount">${tableOptions(1)}</select></label><label>Saved blind structure<select name="structureId" id="new-tournament-structure">${saved.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><details><summary>Preview selected blind levels</summary><div id="selected-structure-preview"></div></details><div class="formgrid">${scheduleFields(new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10))}${field('Buy-in ($)','buy',100,'number','min="0" step="0.01"')}${field('Buy-in fee ($)','fee',0,'number','min="0" step="0.01"')}${field('Starting stack','stack',20000,'number','min="1"')}${field('Rebuys through level (blank for unlimited)','rebuyThrough','','number','min="1"',false)}${field('Rebuy ($)','rebuy',100,'number','min="0" step="0.01"')}${field('Rebuy chips','rebuyStack',20000,'number','min="1"')}${field('Rebuy fee ($)','rebuyFee',0,'number','min="0" step="0.01"')}${field('Add-on ($)','addon',50,'number','min="0" step="0.01"')}${field('Add-on chips','addonStack',15000,'number','min="1"')}</div>${playerSelection()}`,d=>{const structure=BlindLibrary.get(d.get('structureId'));if(!structure||!d.get('name').trim())return false;const levels=JSON.parse(JSON.stringify(structure.levels)),firstBreak=levels.findIndex(l=>l.break),x={id:crypto.randomUUID(),name:d.get('name').trim(),venue:d.get('venue'),date:d.get('date'),startTime:d.get('startTime')||'',capacity:Number(d.get('capacity'))||null,rebuyThrough:+d.get("rebuyThrough")||null,structureId:structure.id,structureName:structure.name,levels,players:[],level:0,running:false,remaining:levels[0].seconds,minutes:levels[0].seconds/60,every:firstBreak<0?levels.length:firstBreak,breakmin:firstBreak<0?0:levels[firstBreak].seconds/60};for(const k of ['buy','fee','stack','rebuy','rebuyStack','rebuyFee','addon','addonStack'])x[k]=+d.get(k);registerSelectedPlayers(x,d);x.timing=structure.timing?[...structure.timing]:null;updateTiming(x);x.tableCount=[2,3].includes(+d.get('tableCount'))?+d.get('tableCount'):1;x.finalTable=false;const seats=drawTables(x);for(const p of x.players)Object.assign(p,seats.get(p.id));db.tournaments.push(x);db.selected=x.id;dashboard.filter='all';dashboard.search='';view='overview'},'Save tournament');const preview=()=>{const source=BlindLibrary.get($('#new-tournament-structure').value);$('#modal [name=rebuyThrough]').value=source.id==='kupozi25'?6:'';$('#selected-structure-preview').innerHTML='<p>'+timingLabel(source.timing)+'</p>'+structureRows(source.levels.map(l=>l.break||!source.timing?l:{...l,seconds:source.timing[0]*60}))};$('#new-tournament-structure').onchange=preview;const preset=liveTournamentDefaults.find(t=>t.id===templateId);if(preset){$('#new-tournament-structure').value=preset.id;$('#modal [name="name"]').value=preset.name+' copy';$('#modal [name="stack"]').value=preset.stack;$('#modal [name="rebuyStack"]').value=preset.stack}preview();bindPlayerSelection()}
function bindManagement(){
  document.querySelectorAll('[data-settle]').forEach(b=>b.onclick=()=>openSettlement(db.tournaments.find(t=>t.id===b.dataset.settle)));

  document.querySelectorAll('[data-edit-live]').forEach(button=>button.onclick=()=>{
    const t=db.tournaments.find(item=>item.id===button.dataset.editLive);
    if(t)scheduleTournament(t,true);
  });
document.querySelectorAll('[data-duplicate-live]').forEach(b=>b.onclick=()=>duplicateLive(b.dataset.duplicateLive));document.querySelectorAll('[data-open-live]').forEach(b=>b.onclick=()=>{db.selected=b.dataset.openLive;view=b.dataset.destination;save();render()});document.querySelectorAll('[data-delete-live]').forEach(b=>b.onclick=()=>deleteLive(b.dataset.deleteLive));document.querySelectorAll('[data-restore-live]').forEach(b=>b.onclick=()=>{const t=db.trash.find(t=>t.id===b.dataset.restoreLive);if(t){db.tournaments.push(t);db.trash=db.trash.filter(x=>x.id!==t.id);save();render()}});document.querySelectorAll('[data-new-structure]').forEach(b=>b.onclick=()=>editBlindStructure());document.querySelectorAll('[data-edit-structure]').forEach(b=>b.onclick=()=>editBlindStructure(b.dataset.editStructure));document.querySelectorAll('[data-copy-structure]').forEach(b=>b.onclick=()=>editBlindStructure(b.dataset.copyStructure,true));document.querySelectorAll('[data-delete-structure]').forEach(b=>b.onclick=()=>modal('Delete blind structure?','<p>Existing tournaments keep their blind levels. You can restore this structure later.</p>',()=>BlindLibrary.remove(b.dataset.deleteStructure),'Delete'));document.querySelectorAll('[data-restore-structure]').forEach(b=>b.onclick=()=>{BlindLibrary.restore(b.dataset.restoreStructure);render()})}
function studyPokerView(){return `<section class="study-container"><iframe class="study-frame" src="study-poker/index.html?v=terms1" title="Study Poker — practice, notebook, replay and stack drills" allow="fullscreen"></iframe><p class="muted">Study Poker keeps its own study account and progress. <a href="study-poker/index.html" target="_blank" rel="noopener">Open study room in a separate tab</a></p></section>`}
function render(){if(view==='earnings'&&!leaderboardVisible)view='overview';if(!signed&&!tv)return login();let t=current();if(t){assignTables(t);sync(t)}const listing=['overview','earnings','directory','tournaments','structure','structure-detail','create','study'].includes(view)&&!tv;document.body.classList.toggle('study-mode',view==='study');document.body.classList.toggle('tv',tv);document.body.classList.toggle('timer-mode',timerMode);$('#app').innerHTML=`<div class="shell"><aside class="sidebar"><div class="brand"><span class="mark">♠</span><div>GSPR<small>TOURNAMENT ROOM</small></div></div><nav class="nav">${[['overview','◫','Overview'],...(leaderboardVisible?[['earnings','🏆','All-Time Leaderboard']]:[]),['directory','♧','Players'],['create','＋','Create tournament'],['structure','≡','Blind templates'],['bots','♠','Play with bots'],['study','▤','Study Poker'],['assistant','✦','AI assistant']].map(([id,icon,title])=>`<button data-view="${id}" class="${view===id?'active':''}"><span>${icon}</span>${title}</button>`).join('')}</nav><div class="sidebottom"><div class="demo">THE FLOOR IS YOURS<br><span>One room. Every detail.</span></div><div class="row"><span class="avatar">A</span><div>Administrator<br><small>Room manager</small></div></div><button class="ghost" data-action="logout">Sign out</button></div></aside><main><header class="topbar"><div class="row"><span class="muted">Workspace /</span> <strong>${view==='earnings'?'Leaderboard':'Tournaments'}</strong></div><select aria-label="Select tournament" id="tournament-select"><option value="">Select tournament</option>${db.tournaments.map(x=>`<option value="${x.id}" ${t?.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></header><div class="content"><div class="row between heading"><div><div class="eyebrow" style="margin-bottom:10px">GEORGIA STUDY POKER ROOM</div><h1>${listing?view==='structure'?'Blind structures':view==='structure-detail'?'Blind template details':view==='study'?'Study Poker':view==='directory'?'Players':view==='earnings'?'All-Time Leaderboard':view==='overview'?'Room overview':view==='create'?'Create tournament':'Tournaments':t?esc(t.name):'Your next great game.'}</h1><p>${listing?view==='earnings'?'Ranked by total points across completed tournaments. Equal scores share a rank.':view==='overview'?'Tournaments, live clocks and results':'Create, select, and manage your room.':t?esc(t.venue)+' · '+esc(t.date)+' · No-limit hold’em':'Select a tournament to begin.'}</p></div>${tv&&t?countdownHeader(t):''}<div class="row adminonly"><button data-action="tv">▣ TV view</button><button id="board-passcode" aria-haspopup="dialog">Passcode</button>${t&&!listing?'<button class="primary" data-action="timer">◷ Timer</button><button data-action="duplicate">Duplicate & save</button><button data-action="finish">Finish tournament</button><button data-action="refresh-blinds">↻ Refresh blinds</button><button data-action="edit-tournament">Edit tournament</button>'+blindToggle()+'<button data-action="add">+ Add player</button><button data-action="select-players">Select players</button>':''}<button class="primary" data-action="create">+ Tournament</button></div></div>${listing?(view==='structure'?blindLibraryView():view==='structure-detail'?blindDetail():view==='study'?studyPokerView():view==='directory'?playersDirectory():view==='earnings'?allTimeBoard():view==='overview'?roomOverview():view==='create'?liveTemplateView():tournamentList()):t?tournament(t):`<div class="panel empty"><div style="font-size:64px;color:var(--green)">♠</div><h2>The room is ready.</h2><p>Set your buy-in, starting stack, and blind levels.<br>Then add players and bring your tournament to life.</p><button class="primary" data-action="create">Create your first tournament</button><br><button class="ghost" data-action="demo">Explore a sample tournament</button></div>`}<div class="footer">GSPR &nbsp; / &nbsp; BUILT FOR THE LOVE OF THE GAME</div></div></main></div>${tv||timerMode?`<div class="timer-toolbar">${signed&&t?`<button data-action="select-players">Select players</button><button data-action="next" ${t.level>=t.levels.length-1?"disabled":""}>Next / skip level</button><button data-action="edit-level">Edit clock & voice</button><button data-action="stack-visibility">Stack visibility</button><button data-action="live-entry" ${t.players.length?'':'disabled'} class="primary">Buy-in / rebuy</button><button data-action="live-addons" ${tournamentStatus(t)==='past'||!t.players.some(p=>!p.out)?'disabled':''}>Add-ons</button><button data-action="live-eliminate" ${tournamentStatus(t)==='past'||!t.players.some(isPlaying)?'disabled':''}>Eliminate player</button><button data-action="refresh-blinds">↻ Refresh blinds</button>${tv&&!timerMode?`<button data-action="toggle">${t.running?'Pause':'Start'}</button><button data-action="finish">Finish tournament</button>`:''}`:''}${timerMode?`<button data-action="toggle">${t?.running?'Ⅱ Pause':'▶ Start'}</button>${signed?'<button data-action="finish">Finish tournament</button>':''}<button data-action="timer-display">${tv?'Regular view':'TV view'}</button><button data-action="timer-structure">Blind schedule</button>`:''}<button data-action="exit-tv">${timerMode?'✕ Close timer':'Exit TV view'}</button></div>`:''}`;globalThis.GSPRCloud?.placeStatus?.();bind();scrollStandings();tick()}
function scheduleFields(date,startTime='',capacity=''){
  return field('Date','date',date,'date')+field('Start time (local, optional)','startTime',startTime,'time','',false)+field('Seat target (optional)','capacity',capacity||'','number','min="1" step="1" placeholder="Open registration"',false);
}
function scheduleTournament(t,edit=false){
  const details=edit?field('Tournament name','name',t.name,'text','maxlength="70"')+field('Venue','venue',t.venue||'','text','',false):'';
  modal(edit?'Edit tournament':'Tournament start',details+scheduleFields(t.date,t.startTime,t.capacity)+
    '<p class="muted">The TV countdown uses local time on this device. Start the blind clock manually. Editing the schedule keeps any running clock unchanged.</p>',d=>{
      if(!db.tournaments.includes(t)){toast('Reopen this tournament to edit it.');return false}
      if(edit){
        const name=d.get('name').trim();
        if(!name){toast('Enter a tournament name.');return false}
        t.name=name;
        t.venue=d.get('venue').trim();
      }
      t.capacity=Number(d.get('capacity'))||null;t.date=d.get('date');
      t.startTime=d.get('startTime')||'';
    },edit?'Save changes':'Save schedule');
}
function tournamentCountdown(t,now=Date.now()){
  const status=tournamentStatus(t);
  if(status==='past')return ['Tournament','Finished'];
  let label,seconds;
  if(status==='upcoming'){
    const target=Date.parse(t.date+'T'+(t.startTime||''));
    if(!Number.isFinite(target))return ['Tournament','Set start time'];
    seconds=Math.ceil((target-now)/1000);
    if(seconds<=0)return ['Tournament','Ready to start'];
    label='Starts in';
  }else{
    label=t.running?'Schedule remaining':'Schedule paused';
    seconds=remaining(t)+t.levels.slice(t.level+1).reduce((s,l)=>s+l.seconds,0);
  }
  const days=Math.floor(seconds/86400);
  const clock=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  return [label,(days?days+'d ':'')+clock];
}
function countdownHeader(t){
  const editable=signed&&tournamentStatus(t)==='upcoming';
  const tag=editable?'button':'div';
  return `<${tag} class="event-countdown" ${editable?'data-action="schedule" title="Edit tournament start"':''}><span id="event-label"></span><strong id="event-time"></strong></${tag}>`;
}
function nextBlindDetails(t){
  const next=t.levels.slice(t.level+1).find(level=>!level.break);
  return `<div class="next-blind-line">${next?'Next: '+esc(next.name)+' · <strong>'+fmt(next.sb)+' / '+fmt(next.bb)+'</strong>':'Final blind level'}</div>`;
}
function hideSeatStacks(t){return t.hiddenStacks?.players??true}
function stackVisibility(t){
 const options=[['high','Highest stack'],['low','Smallest stack'],['players','Player stacks and BB in seat list']];
 modal('Stack visibility',`<p class="muted">Choose what to show on this tournament’s timer and TV. Average stack and total chips in play stay visible. Recorded counts are unchanged.</p>
 ${options.map(([key,label])=>`<label style="display:flex;align-items:center;gap:12px;padding:10px 0"><input type="checkbox" style="width:20px;height:20px" name="${key}" ${(key==='players'?hideSeatStacks(t):t.hiddenStacks?.[key])?'':'checked'}>${label}</label>`).join('')}`,data=>{
   t.hiddenStacks=Object.fromEntries(options.map(([key])=>[key,!data.has(key)]));
 },'Save visibility');
}
function clockStacks(t,s){
  const hidden=t.hiddenStacks||{};
  const items=[['Average stack',s.avg],['Total chips in play',s.chips]];
  if(!hidden.high)items.push(['Highest stack',s.high]);
  if(!hidden.low)items.push(['Smallest stack',s.low]);
  const level=t.levels[t.level],blindLevel=level.break?t.levels.slice(t.level+1).find(l=>!l.break):level;
  const bb=blindLevel?.bb;
  return `<section class="clock-stacks" aria-label="Player stack statistics"><div class="clock-stack-grid" style="--stack-count:${items.length}">${items.map(([label,value])=>`<div class="clock-stack"><span>${label}</span><strong>${fmt(value)} <small>(${bb?(value/bb).toFixed(1)+' BB':'— BB'})</small></strong></div>`).join('')}</div><p class="stack-context">${level.break&&bb?'BB values use '+esc(blindLevel.name)+' · '+fmt(bb)+' big blind.':bb?'Current big blind: '+fmt(bb)+'.':''} Average is live.${items.length>1?' Other stacks reflect the last recorded counts.':''}</p></section>`;
}
// One tournament clock and ledger. Seating only changes the player grouping.
function tableIds(count){return [1,2,3].slice(0,count)}
function singleLabel(t){return t.finalTable===false?'Single table':'Final table'}
function tableOptions(count){
  return ['Single table','Two tables','Three tables'].map((label,i)=>`<option value="${i+1}" ${i+1===count?'selected':''}>${label}</option>`).join('');
}
function assignTables(t){
  if(!t?.tableCount)return;
  const ids=tableIds(t.tableCount),counts=[0,0,0,0];
  for(const p of t.players)if(!p.out&&ids.includes(p.table))counts[p.table]++;
  for(const p of t.players){
    if(p.out||ids.includes(p.table))continue;
    p.table=ids.reduce((a,b)=>counts[a]<=counts[b]?a:b);
    counts[p.table]++;
  }
  // Reserve existing seats first so an arrival never displaces another player.
  const used=new Map(ids.map(n=>[n,new Set()]));
  const waiting=[];
  for(const p of t.players){
    if(p.out){delete p.seatNo;delete p.seatLocked;continue}
    const occupied=used.get(p.table);
    if(Number.isInteger(p.seatNo)&&p.seatNo>0&&!occupied.has(p.seatNo))occupied.add(p.seatNo);
    else waiting.push(p);
  }
  for(const p of waiting){
    const occupied=used.get(p.table);
    let seat=1;
    while(occupied.has(seat))seat++;
    p.seatNo=seat;
    occupied.add(seat);
  }
}
function drawTables(t,count=t.tableCount||2,locks){
  const eligible=t.players.filter(p=>!p.out);
  const assignments=new Map(),tables=tableIds(count);
  const occupied=new Map(tables.map(n=>[n,new Set()]));
  const playing=new Map(tables.map(n=>[n,0]));
  function reserve(p,table,seatNo){
    if(!occupied.has(table))throw Error('Unlock or move '+p.name+' before removing Table '+table+'.');
    if(!Number.isSafeInteger(seatNo)||seatNo<1)throw Error('Enter a positive whole seat number.');
    if(occupied.get(table).has(seatNo))throw Error('Table '+table+' · Seat '+seatNo+' is already locked.');
    occupied.get(table).add(seatNo);
    if(p.entries.length)playing.set(table,playing.get(table)+1);
    assignments.set(p.id,{table,seatNo});
  }
  for(const p of eligible){
    const lock=locks?locks.get(p.id):p.seatLocked&&p;
    if(lock)reserve(p,lock.table,lock.seatNo);
  }
  const free=eligible.filter(p=>!assignments.has(p.id));
  for(let i=free.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [free[i],free[j]]=[free[j],free[i]];
  }
  // Seat paid players first, then fill remaining seats with waiting registrations.
  for(const p of free.sort((a,b)=>Number(!!b.entries.length)-Number(!!a.entries.length))){
    const score=n=>(p.entries.length?playing.get(n)*(eligible.length+1):0)+occupied.get(n).size;
    const minimum=Math.min(...tables.map(score));
    const choices=tables.filter(n=>score(n)===minimum);
    const table=choices[Math.floor(Math.random()*choices.length)];
    let seat=1;
    while(occupied.get(table).has(seat))seat++;
    reserve(p,table,seat);
  }
  return assignments;
}
function tableNumbers(t,n){
  const registered=t.players.filter(p=>!p.out&&(!n||p.table===n));
  const live=registered.filter(p=>p.entries.length);
  const chips=live.reduce((sum,p)=>sum+p.chips,0);
  return {live,waiting:registered.length-live.length,chips,avg:live.length?Math.round(chips/live.length):0,
    high:live.reduce((best,p)=>Math.max(best,p.chips),0)};
}
function tableSummary(t){
  if(!t.tableCount)return '';
  const multi=t.tableCount>1;
  const groups=multi?[...tableIds(t.tableCount),0]:[0];
  return `<section class="panel seating"><div class="row between"><h2>${multi?'Table assignments':singleLabel(t)}</h2>
  <div class="row">${t.completedAt?'':'<button data-action="move-player">Move player</button><button data-action="draw-tables">Draw tables</button>'}
  ${multi&&!t.completedAt?'<button class="primary" data-action="merge-tables">Combine to final table</button>':''}</div></div>
  <div class="seat-stats">${groups.map(n=>{
    const s=tableNumbers(t,n);
    return `<div><strong>${n?'Table '+n:multi?'Combined':singleLabel(t)}</strong>
    <p>${s.live.length} playing · ${s.waiting} waiting</p>
    <b>${fmt(s.chips)} chips</b><br><small>Avg ${fmt(s.avg)} · High ${fmt(s.high)}</small>${n||!multi?`<details><summary>View players</summary>${t.players.filter(p=>!p.out&&(!n||p.table===n)).sort((a,b)=>a.seatNo-b.seatNo).map(p=>`<p><b class="seat-tag">Seat ${p.seatNo}</b> ${esc(p.name)}${p.seatLocked?' · Locked':''} · ${p.entries.length?fmt(p.chips):'Waiting'}</p>`).join('')}</details>`:''}</div>`;
  }).join('')}</div><small class="muted">Based on recorded stacks. Update stacks after chip transfers or eliminations. Waiting players have no buy-in yet.</small></section>`;
}
function tablePicker(t){
  return t?.tableCount>1?`<label>Table for new players<select name="seat"><option value="">Auto · smallest table</option>${tableIds(t.tableCount).map(n=>`<option value="${n}">Table ${n}</option>`).join('')}</select></label>`:'';
}
function selectedTable(t,d){
  const n=Number(d.get('seat'));
  return t.tableCount>1&&tableIds(t.tableCount).includes(n)?n:undefined;
}
function speakEvent(t,message){
  const voice=window.speechSynthesis;
  if(!voice||!window.SpeechSynthesisUtterance||t.voiceOff||!signed)return;
  const line=new SpeechSynthesisUtterance(message);
  const choices=voice.getVoices().filter(v=>/^en/i.test(v.lang));
  line.lang='en-US';
  const preferred=choices.find(v=>v.name===t.voiceName)||choices.find(v=>/Samantha|Karen|Victoria|Serena|Moira|Zira|Aria|Jenny|female|Google UK English Female/i.test(v.name));
  if(preferred)line.voice=preferred;
  try{voice.speak(line)}catch{toast('Voice unavailable on this device.')}
}
function welcomeText(t){
  const date=new Date(t.date+'T12:00:00');
  const day=date.getDate();
  const suffix=day>=11&&day<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10]||'th');
  const when=day?' on '+date.toLocaleString('en-US',{month:'long'})+' '+day+suffix:'';
  const venue=t.venue?.trim();
  const first=t.levels.find(l=>!l.break);
  // Announced house rules only. Entry eligibility stays independent.
  const cutoff=t.rebuyThrough||5;
  return [
    'Welcome to the Georgia Poker Room tournament'+when+(venue?' at '+venue:'')+'!',
    'Maximum five buy-ins through the end of Level '+cutoff+'.',
    'One add-on at Level 6. '+(t.addon??50)+' dollars for '+fmt(t.addonStack??15000)+' chips.',
    'Good luck, everyone!',
    first?'Level 1. Small blind '+first.sb+', big blind '+first.bb+'.':'',
    'Shuffle up and deal!'
  ].filter(Boolean).join(' ');
}
let bellContext;
function enableBell(){
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    bellContext??=new Audio();
    if(bellContext.state==='suspended')bellContext.resume().catch(()=>{});
  }catch{}
}
function buzz(){
  if(!bellContext||bellContext.state!=='running')return;
  const ctx=bellContext;
  for(const offset of [0,1.1]){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+offset;
    osc.type='square';osc.frequency.value=520;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(.07,at+.01);
    gain.gain.linearRampToValueAtTime(0,at+.89);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);osc.stop(at+.9);
  }
}
function welcome(t){
  if(t.welcomed||t.level!==0||!t.running)return;
  t.welcomed=true;
  speakEvent(t,welcomeText(t));
}
function warningText(t,left){
  const next=t.levels.slice(t.level+1).find(l=>!l.break);
  const timeLeft=left===120?'Two minutes':left===60?'One minute':left+' seconds';
  return timeLeft+' remaining in '+t.levels[t.level].name+'. '+(next?
    (t.levels[t.level+1].break?'After the break, ':'Next, ')+next.name+'. Small blind '+next.sb+'. Big blind '+next.bb+'.':'This is the final level.');
}
function announceMinute(t){
  if(!signed||!t.running||t.voiceOff||t.levels[t.level].break)return;
  const left=remaining(t);
  if(left>120||left<=0)return;
  const key=left>60?'twoMinuteLevel':'warnedLevel';
  if(t[key]===t.level)return;
  t[key]=t.level;
  save();
  speakEvent(t,warningText(t,left));
}
function rebuyClosed(t){
  return t.rebuyThrough && t.levels.slice(0,t.level+1).filter(l=>!l.break).length+(t.levels[t.level].break?1:0)>t.rebuyThrough;
}
function editClock(t){
  if(!signed||!t)return;
  sync(t);
  if(tournamentStatus(t)==='past')return toast('Tournament completed.');
  const l=t.levels[t.level],left=remaining(t);
  const voices=window.speechSynthesis?.getVoices().filter(v=>/^en/i.test(v.lang))||[];
  modal('Edit '+esc(l.name)+' · '+esc(t.name),`
    <p class="muted">Only this round changes. Leave time untouched to keep the countdown running.</p>
    <div class="formgrid">${l.break?'':field('Small blind','sb',l.sb,'number','min="1"')+field('Big blind','bb',l.bb,'number','min="1"')+field('Ante','ante',l.ante||0,'number','min="0"')}
    ${field('Minutes left','duration',Math.floor(left/60),'number','min="0" max="120"')}
    ${field('Seconds left','seconds',left%60,'number','min="0" max="59"')}</div>
    <h3>Tournament settings</h3>
    ${field('Rebuys through level (blank for unlimited)','rebuyThrough',t.rebuyThrough||'','number','min="1"',false)}
    <label>Announcements<select name="announcer"><option value="">Automatic · prefer female voice</option><option value="off" ${t.voiceOff?'selected':''}>Off</option>${voices.map(v=>'<option '+(!t.voiceOff&&v.name===t.voiceName?'selected':'')+'>'+esc(v.name)+'</option>').join('')}</select></label>
    <button type="button" id="test-voice">Preview welcome</button> <button type="button" id="test-bell">Test buzzer</button><p class="muted">Warnings at 2 and 1 minutes. Off mutes announcements and buzzer.</p>`,d=>{
    sync(t);
    if(current()!==t||l!==t.levels[t.level]||tournamentStatus(t)==='past'){toast('Clock changed. Reopen the editor.');return}
    const seconds=60*Number(d.get('duration'))+Number(d.get('seconds'));
    if(seconds<1||seconds>7200){toast('Set 1 second to 120 minutes.');return false}
    if(!l.break){
      if(+d.get('sb')>+d.get('bb')){toast('Check blind amounts.');return false}
      for(const k of ['sb','bb','ante'])l[k]=+d.get(k);
    }
    if(seconds!==left){
      l.seconds=Math.max(l.seconds,seconds);l.localTime=true;t.remaining=seconds;
      t.ends=t.running?Date.now()+seconds*1000:null;
      if(seconds>120)delete t.twoMinuteLevel;
      if(seconds>60)delete t.warnedLevel;
    }
    t.rebuyThrough=+d.get('rebuyThrough')||null;
    t.voiceName=d.get('announcer');t.voiceOff=t.voiceName==='off';
    if(t.voiceOff)window.speechSynthesis?.cancel();
  },'Save changes');
  $('#test-bell').onclick=()=>{enableBell();setTimeout(buzz,120)};
  $('#test-voice').onclick=()=>{
    const voiceName=$('#modal [name=announcer]').value;
    if(!window.speechSynthesis||voiceName==='off')return toast('Voice unavailable or off.');
    window.speechSynthesis.cancel();
    speakEvent({voiceName},welcomeText({...t,levels:t.levels.map((l,i)=>i===0&&!l.break?{...l,sb:+$('#modal [name=sb]').value||l.sb,bb:+$('#modal [name=bb]').value||l.bb}:l),rebuyThrough:+$('#modal [name=rebuyThrough]').value||null}));
  };
}
function finishEvent(t){
  if(!signed||tournamentStatus(t)==='past')return;
  modal('Finish tournament?','<p>Stop the clock and move this tournament to Past tournaments. You can review the results and select a payout method next.</p><label>Finish reason<select name="reason"><option>Play completed</option><option>Agreed chop</option><option>Time limit</option><option>Other</option></select></label><label>Notes<input name="note" maxlength="240"></label><label class="choice"><input type="checkbox" name="settle"> Open settlement after finishing</label>',d=>{
    const live=current();
    if(!live||live.id!==t.id){toast('Tournament changed. Reopen it first.');return}
    live.remaining=remaining(live);
    live.running=false;
    live.ends=null;
    live.finishReason=[d?.get('reason')||'Play completed',d?.get('note')?.trim()].filter(Boolean).join(' — ');
    live.completedAt=Date.now();
    dashboard.filter="all";
    tv=timerMode=false;
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    view=d?.get('settle')?'event-settlement':'event';
    if(d?.get('settle'))queueMicrotask(()=>openSettlement(live));
    else toast('Tournament completed. Open Settlement to choose payouts.');
  },'Finish tournament');
}
function levelDialog(t){
  if(!signed||tournamentStatus(t)==='past'||t.level+1>=t.levels.length)return;
  sync(t);
  if(t.level+1>=t.levels.length)return toast('No further levels.');
  const start=t.level;
  const nextPlay=t.levels.findIndex((row,i)=>i>start&&!row.break);
  const shortcut=t.levels[start+1].break&&nextPlay>start?'<button type="button" id="skip-break">Skip break · '+esc(t.levels[nextPlay].name)+'</button>':'';
  const targets=t.levels.map((l,i)=>i<=start?'':'<option value="'+i+'">'+esc(l.name)+(l.break?'':' · '+fmt(l.sb)+' / '+fmt(l.bb))+' · '+l.seconds/60+' min</option>').join('');
  modal('Next level or skip ahead','<p>The current countdown and all intervening levels or breaks will be skipped.</p>'+shortcut+'<label>Go to<select name="target">'+targets+'</select></label><label>Clock<select name="clock"><option value="run">Start immediately</option><option value="pause" '+(!t.running?'selected':'')+'>Keep paused</option></select></label>',d=>{
    sync(t);
    const n=Number(d.get('target'));
    if(current()!==t||t.level!==start||tournamentStatus(t)==='past'||!Number.isInteger(n)||n<=start||!t.levels[n]){
      toast('Clock changed. Reopen the level picker.');return;
    }
    t.level=n;t.remaining=t.levels[n].seconds;
    t.running=d.get('clock')==='run';
    t.startedAt??=Date.now();
    t.ends=t.running?Date.now()+1000*t.remaining:null;
  },'Apply level');
  if(shortcut)$('#skip-break').onclick=()=>{$('#modal [name=target]').value=String(nextPlay)};

}
function seatDialog(t,id){
  if(!signed||tournamentStatus(t)==='past')return;
  const count=t.tableCount||1;
  const players=t.players.filter(q=>!q.out).sort((a,b)=>a.name.localeCompare(b.name));
  if(!players.length)return toast('Register a player first.');
  // For older events without tables, do not change any assignments until Save.
  const initial={tableCount:count,players:players.map(q=>({...q}))};
  assignTables(initial);
  const seats=initial.players;
  const find=key=>seats.find(q=>q.id===key);
  let p=find(id)||seats[0];
  const label=q=>esc(q.name)+' · T'+q.table+' / S'+q.seatNo+(q.seatLocked?' · Locked':'');
  const other=(table,seat)=>seats.find(q=>q!==p&&q.table===table&&q.seatNo===seat);
  modal('Move player or swap seats',`
    <label>Player to move<select name="player" id="move-person">${seats.map(q=>`<option value="${esc(q.id)}" ${p===q?'selected':''}>${label(q)}</option>`).join('')}</select></label>
    <label>Swap with<select id="swap-person"></select></label>
    <div class="lock-pair"><label>Table<select id="seat-table" name="table">${tableIds(count).map(n=>'<option value="'+n+'">Table '+n+'</option>').join('')}</select></label>
    ${field('Seat number','seat',p.seatNo,'number','id="seat-number" min="1" step="1"')}</div>
    <label class="choice"><input type="checkbox" name="keep" id="seat-lock"> Lock this seat for future draws</label>
    <p id="seat-note" aria-live="polite"></p>
    <small>Only seating changes. Stacks, purchases, player status and the tournament clock stay unchanged.</small>`,d=>{
    const table=Number(d.get('table')),seat=Number(d.get('seat'));
    if(current()!==t||tournamentStatus(t)==='past'||!tableIds(count).includes(table)||!Number.isSafeInteger(seat)||seat<1){
      $('#seat-note').textContent='The event changed. Reopen the seat editor.';return false;
    }
    const q=other(table,seat);
    if(q?.seatLocked||q&&!confirm('Swap seats with '+q.name+'?'))return false;
    if(q){q.table=p.table;q.seatNo=p.seatNo}
    p.table=table;p.seatNo=seat;p.seatLocked=d.has('keep');
    t.tableCount=count;
    for(const live of players){
      const target=find(live.id);
      live.table=target.table;live.seatNo=target.seatNo;live.seatLocked=!!target.seatLocked;
    }
    toast(p.name+' · Table '+table+' · Seat '+seat+(p.seatLocked?' · Locked':''));
  },'Save seat');
  const table=$('#seat-table'),seat=$('#seat-number'),swap=$('#swap-person'),keep=$('#seat-lock');
  function notice(){
    const q=other(+table.value,+seat.value);
    swap.value=q?.id||'';
    $('#modal .primary').disabled=!!q?.seatLocked;
    $('#seat-note').textContent=q?.seatLocked?'Locked for '+q.name+'. Unlock that seat before swapping.':
      q?'Swap '+p.name+' with '+q.name+' at Table '+q.table+', Seat '+q.seatNo+'.':
      'Table '+table.value+' · Seat '+seat.value+' for '+p.name+(keep.checked?' · Locked':' · Unlocked');
  }
  function choose(){
    p=find($('#move-person').value);
    table.value=String(p.table);seat.value=String(p.seatNo);keep.checked=!!p.seatLocked||!t.tableCount;
    swap.innerHTML='<option value="">Select a seat manually</option>'+seats.filter(q=>q!==p).map(q=>
      `<option value="${esc(q.id)}" ${q.seatLocked?'disabled':''}>${label(q)}</option>`).join('');
    notice();
  }
  $('#move-person').onchange=choose;
  swap.onchange=()=>{
    const q=find(swap.value)||p;
    table.value=String(q.table);seat.value=String(q.seatNo);notice();
  };
  table.onchange=seat.oninput=keep.onchange=notice;
  choose();
}
function seatControl(t,p){
  const done=t.levels?.length&&tournamentStatus(t)==='past';const edit=signed&&!p.out&&!done?'<button type="button" class="seat-edit" data-edit-seat="'+esc(p.id)+'">'+(t.tableCount?'Change seat':'Assign seat')+'</button>':'';
  if(!t.tableCount)return edit;
  if(p.out)return '<small> · Out</small>';
  const tag=`<small class="seat-tag">Seat ${p.seatNo}${p.seatLocked?' · Locked':''}</small>${edit}${edit?`<button type="button" class="seat-edit" data-lock-seat="${esc(p.id)}" aria-label="${p.seatLocked?'Unlock':'Lock'} seat for ${esc(p.name)}">${p.seatLocked?'Unlock seat':'Lock seat'}</button>`:''}`;
  if(done)return ' · Table '+p.table+' '+tag;
  if(t.tableCount===1)return '<small> · '+singleLabel(t)+'</small> '+tag;
  return ` ${tag}<select class="seat-choice" ${p.seatLocked?'disabled':''} data-seat-player="${esc(p.id)}" aria-label="Table for ${esc(p.name)}">${tableIds(t.tableCount).map(n=>`<option value="${n}" ${p.table===n?'selected':''}>Table ${n}</option>`).join('')}</select>`;
}
function tableDialog(t,merge){
  if(!signed||tournamentStatus(t)==='past')return;
  let count=merge?1:t.tableCount||2;
  const eligible=t.players.filter(p=>!p.out);
  const locks=new Map(eligible.filter(p=>p.seatLocked).map(p=>[p.id,{table:p.table,seatNo:p.seatNo}]));
  let seats;
  function preview(){
    try{seats=drawTables(t,count,locks)}
    catch(e){seats=null;return '<p role="alert" class="draw-warning">'+esc(e.message)+'</p>'}
    return tableIds(count).map(n=>{
      const group=eligible.filter(p=>seats.get(p.id).table===n).sort((a,b)=>seats.get(a.id).seatNo-seats.get(b.id).seatNo);
      return `<div><h3>Table ${n} · ${group.length}</h3>${group.map(p=>`<p><b class="seat-tag">Seat ${seats.get(p.id).seatNo}</b> ${esc(p.name)}${locks.has(p.id)?' · Locked':''}${p.entries.length?'':' · Waiting'}</p>`).join('')}</div>`;
    }).join('');
  }
  function lockedList(){
    return eligible.filter(p=>locks.has(p.id)).map(p=>{
      const lock=locks.get(p.id);
      return `<div class="row between"><b>${esc(p.name)} · T${lock.table} / S${lock.seatNo}</b><button type="button" data-release="${esc(p.id)}">Unlock</button></div>`;
    }).join('');
  }
  function tableOptionsForLocks(){
    return tableIds(count).map(n=>'<option value="'+n+'">Table '+n+'</option>').join('');
  }
  modal(merge?'Combine to final table?':'Draw tables',`
    ${merge?'<p>Combine at Table 1. Move or unlock seats from other tables first.</p>':'<label>Number of tables<select id="draw-count">'+tableOptions(count)+'</select></label>'}
    <div class="lock-editor"><strong>Reserve specific seats</strong>
      <p class="muted">Lock a player first. Only unlocked players shuffle. Apply the draw to save.</p>
      <div id="locked-list">${lockedList()}</div>
      <label>Player<select id="lock-player"><option value="">Choose a player</option>${eligible.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')}</select></label>
      <div class="lock-pair"><label>Table<select id="lock-table">${tableOptionsForLocks()}</select></label>
      <label>Seat<input type="number" id="lock-number" min="1" step="1" value="1"></label></div>
      <button type="button" id="lock-add">Lock seat</button>
      <div class="draw-warning" role="alert" id="lock-error"></div>
    </div>
    <button type="button" id="shuffle-tables">Shuffle again</button>
    <div id="seat-preview" class="seat-stats" aria-live="polite">${preview()}</div>
    <p class="muted">The clock continues. Payments and stacks stay unchanged.</p>`,()=>{
      if(current()!==t||t.completedAt||!seats)return false;
      if($('#lock-player').value&&eligible.some(p=>p.id===$('#lock-player').value)){
        $('#lock-error').textContent='Click Lock seat or clear the selected player before applying.';return false;
      }
      t.tableCount=count;t.finalTable=merge;
      for(const p of eligible){
        Object.assign(p,seats.get(p.id));
        p.seatLocked=locks.has(p.id);
      }
      assignTables(t);
    },merge?'Combine tables':'Apply draw');
  function redraw(){
    $('#lock-error').textContent='';
    $('#locked-list').innerHTML=lockedList();
    $('#seat-preview').innerHTML=preview();
    $('#modal .primary').disabled=!seats;
  }
  if(!merge)$('#draw-count').onchange=e=>{
    count=Number(e.target.value);
    $('#lock-table').innerHTML=tableOptionsForLocks();
    redraw();
  };
  $('#lock-add').onclick=()=>{
    const id=$('#lock-player').value,table=+$('#lock-table').value,seatNo=+$('#lock-number').value;
    const conflict=eligible.find(p=>p.id!==id&&locks.get(p.id)?.table===table&&locks.get(p.id).seatNo===seatNo);
    if(!id||!Number.isSafeInteger(seatNo)||seatNo<1||conflict){
      $('#lock-error').textContent=conflict?'Already locked for '+conflict.name+'.':!id?'Select a player.':'Enter a positive whole seat number.';
      return;
    }
    locks.set(id,{table,seatNo});
    $('#lock-player').value='';
    redraw();
  };
  $('#locked-list').onclick=e=>{
    const id=e.target.dataset.release;
    if(id){locks.delete(id);redraw()}
  };
  $('#modal .primary').disabled=!seats;
  $('#shuffle-tables').onclick=redraw;
}
function tableCaption(t){
  if(t.tableCount>1)return tableIds(t.tableCount).map(n=>'T'+n+' · '+tableNumbers(t,n).live.length).join(' / ');
  return t.tableCount===1?singleLabel(t):t.players.length+' players';
}
function entryTotals(p){
 const addons=p.entries.filter(e=>e.kind==='addon').length;
 const buys=p.entries.length-addons;
 const rebuys=p.entries.filter(e=>e.kind==='rebuy').length;
 const total=p.entries.reduce((sum,e)=>sum+e.buy+(e.fee||0),0);
 return {buys,rebuys,addons,total};
}
function tvSeats(t){
 const hide=hideSeatStacks(t);
 const l=t.levels[t.level],bb=(l.break?t.levels.slice(t.level+1).find(x=>!x.break):l)?.bb;
 const status=p=>!p.entries.length?'Waiting':p.out?'Eliminated':'Playing';
 const seated=p=>!p.out&&Number.isInteger(p.seatNo)&&p.seatNo>0;
 const rows=[...t.players].sort((a,b)=>Number(seated(b))-Number(seated(a))||
   (seated(a)?(a.table||1)-(b.table||1)||a.seatNo-b.seatNo:Number(!!a.out)-Number(!!b.out)));
 return `<section class="panel air-board"><div class="panelhead row between"><h2>${tableCaption(t)}</h2></div><div class="air-scroll" data-count="${rows.length}" tabindex="0" aria-label="Tournament seats"><table class="${hide?'no-stacks':''}"><thead><tr><th scope="col">Seat</th><th scope="col"><span class="air-label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/></svg>Player</span></th>${hide?'':`<th scope="col"><span class="air-label"><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="6" rx="9" ry="3.5"/><path d="M3 6v12c0 4.7 18 4.7 18 0V6M3 10c0 4.7 18 4.7 18 0M3 14c0 4.7 18 4.7 18 0M8 9.2v3.6m8.2.1v4M8 17v3.5"/></svg>Stack</span></th><th scope="col">BB</th>`}<th scope="col">Status</th></tr></thead><tbody>${rows.map(p=>{
 const chips=status(p)==='Playing'?p.chips:0;
 const {buys,addons}=entryTotals(p);
 const seat=t.tableCount>1&&seated(p)?'<small>Table '+esc(String(p.table))+'</small>':'';
 return `<tr><td class="air-rank">${seated(p)?p.seatNo:'—'}</td><td class="air-player"><span>${esc(p.name)}</span>${seat}</td>${hide?'':`<td>${fmt(chips)}</td><td>${bb?(chips/bb).toFixed(1):'—'}</td>`}<td class="air-${status(p)}">${status(p)}<small>${buys} buy-in${buys===1?'':'s'} · ${addons} add-on${addons===1?'':'s'}</small></td></tr>`}).join('')||'<tr><td colspan="${hide?3:5}">No players registered</td></tr>'}</tbody></table></div></section>`;
}
let boardFrame;
function scrollStandings(){
 if(boardFrame)cancelAnimationFrame(boardFrame);
 const box=$('.air-scroll');
 if(!box)return;
 let last=0,until=performance.now()+3000,atEnd=false;
 const hold=()=>{until=performance.now()+5000;atEnd=false};
 for(const type of ['wheel','pointerdown','touchmove','keydown'])box.addEventListener(type,hold,{passive:true});
 let offset=0;
 function move(now){
  if(!box.isConnected)return;
  const elapsed=Math.min(100,now-last);last=now;
  const limit=box.scrollHeight-box.clientHeight;
  if(now<until)offset=box.scrollTop;
  else if(limit>0){
   if(atEnd){offset=box.scrollTop=0;atEnd=false;until=now+3000}
   else{
    offset+=elapsed*box.clientHeight/25000;
    box.scrollTop=offset;
    if(offset>=limit){atEnd=true;until=now+3000}
   }
  }
  boardFrame=requestAnimationFrame(move);
 }
 boardFrame=requestAnimationFrame(move);
}
function isPlaying(p){return !p.out&&p.entries.length>0}
function livePlayerLabel(p){
  return esc(p.name)+(p.seatNo?' · T'+p.table+' / Seat '+p.seatNo:'');
}
function liveAddons(t){
  normalizeTournament(t);
  const eligible=p=>isPlaying(p)&&!p.entries.some(e=>e.kind==='addon')&&addonAvailable(t);
  const rows=t.players.filter(p=>!p.out).map(p=>{
    const reason=!p.entries.length?'Buy-in required':p.entries.some(e=>e.kind==='addon')?'Already added':'';
    return `<label class="choice"><input type="checkbox" name="addon-player" value="${esc(p.id)}" ${eligible(p)?'':'disabled'}>${livePlayerLabel(p)}${reason?' · '+reason:''}</label>`;
  });
  modal('Add-ons',`<p>One per player · ${money(t.addon)} for ${fmt(t.addonStack)} chips</p>
    <label class="choice"><input type="checkbox" id="all-addons">Select all eligible players</label>
    <div class="saved-player-list roster-picks" id="addon-list">${rows.join('')}</div>
    <strong id="addon-total" aria-live="polite"></strong>`,d=>{
      const ids=new Set(d.getAll('addon-player'));
      const players=t.players.filter(p=>ids.has(p.id)&&eligible(p));
      if(!signed||current()!==t||tournamentStatus(t)==='past'||!ids.size||players.length!==ids.size){
        $('#addon-total').textContent='Selection unavailable. Close and reopen Add-ons.';return false;
      }
      for(const p of players){
        const entry=purchase(t,'addon');
        p.entries.push(entry);
        p.chips+=entry.chips;
        p.counted=t.counted=entry.at;
      }
    },'Apply add-ons');
  const all=$('#all-addons'),boxes=[...document.querySelectorAll('#addon-list input:enabled')];
  function review(){
    const n=boxes.filter(b=>b.checked).length;
    all.disabled=!boxes.length;
    all.checked=n>0&&n===boxes.length;
    all.indeterminate=n>0&&n<boxes.length;
    $('#modal .primary').disabled=!n;
    $('#addon-total').textContent=boxes.length?n+' selected · '+money(n*t.addon)+' · +'+fmt(n*t.addonStack)+' chips':'No eligible players';
  }
  all.onchange=()=>{boxes.forEach(b=>b.checked=all.checked);review()};
  $('#addon-list').onchange=review;
  review();
}
function liveEliminate(t){
  modal('Eliminate player',`<label>Player<select required name="eliminate-player">
    <option value="">Choose a player</option>
    ${t.players.filter(isPlaying).map(p=>`<option value="${esc(p.id)}">${livePlayerLabel(p)}</option>`).join('')}
    </select></label><p class="muted">This clears the player’s seat and stack. Purchases stay on record.</p>`,d=>{
      const p=t.players.find(p=>p.id===d.get('eliminate-player'));
      if(!signed||current()!==t||tournamentStatus(t)==='past'||!p||!isPlaying(p))return false;
      delete p.inMoney;
      p.out=true;
      p.chips=0;
      p.counted=t.counted=Date.now();
      speakEvent(t,p.name+' has been eliminated. Thank you for playing.');
    },'Eliminate player');
}
function liveEntry(t){
 if(!signed||!t.players.length||tournamentStatus(t)==='past')return;
 const closed=rebuyClosed(t);
 const available=t.players.filter(p=>!closed||!p.entries.some(e=>e.kind==='buyin'));
 if(!available.length)return toast('Rebuys closed after level '+t.rebuyThrough);
 modal('Buy-in or rebuy',`<p class="muted">${closed?'Rebuys closed. Only initial buy-ins are shown.':t.rebuyThrough?'Rebuys through level '+t.rebuyThrough:'Choose a player to add chips.'}</p><label>Player<select name="player">${available.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label><div id="entry-review" aria-live="polite"></div><label class="choice"><input type="checkbox" name="paid"> Payment received</label>`,d=>{
 if(current()!==t||tournamentStatus(t)==='past')return;
 const p=t.players.find(x=>x.id===d.get('player'));if(!p)return false;
 return quickPurchase(p.id,p.entries.some(x=>x.kind==='buyin')?'plus':'buyin',!!d.get('paid'));
 },'Add chips');
 const picker=$('#modal [name=player]');
 function review(){
   const p=available[picker.selectedIndex];
   const {buys,rebuys,addons,total}=entryTotals(p);
   const rebuy=p.entries.some(e=>e.kind==='buyin');
   const e=purchase(t,rebuy?'rebuy':'buyin');
   const cost=e.buy+e.fee;
   $('#entry-review').innerHTML=`
     <strong>${esc(p.name)} · ${fmt(p.chips)} chips</strong>
     <div>Buy-ins including rebuys <b>${buys}</b></div>
     <div>Rebuys <b>${rebuys}</b></div>
     <div>Add-ons <b>${addons} / 1</b></div>
     <div>Total so far including fees <b>${money(total)}</b></div>
     <strong>${rebuy?'Rebuy':'Buy-in'} · ${money(cost)} · +${fmt(e.chips)} chips</strong>
     <div>After purchase <b>${money(total+cost)} · ${fmt((p.out?0:p.chips)+e.chips)} chips</b></div>`;
 }
 picker.onchange=()=>{$('#modal [name=paid]').checked=false;review()};
 review();
}
function tournament(t){
 const s=stats(t),payments=view==='event-settlement';
 const tabs=!tv&&!timerMode?`<div class="row tournament-tabs" role="group" aria-label="Tournament screens">
   <button data-view="event" aria-pressed="${!payments&&view!=='tournament-structure'}">Players &amp; buy-ins</button>
   <button data-view="event-settlement" aria-pressed="${payments}">Settlement</button>
 </div>`:'';
 if(payments&&!tv&&!timerMode)return tabs+settlementScreen(t);
 return `${tabs}<div class="metrics room-metrics"><div class="metric field-summary">
  ${[['Registered players',t.players.length],['Players in play',s.active.length],['Buy-ins',s.entries-s.rebuys],['Rebuys',s.rebuys],['Add-ons',s.addons]].map(([label,n])=>`<div><small>${label}</small><strong>${fmt(n)}</strong></div>`).join('')}
 </div><div class="metric"><span class="icon">◈</span><small>Prize pool</small><div class="number">${money(s.pool)}</div><small>${money(t.buy)} per buy-in · fees excluded</small></div><div class="metric"><span class="icon">◷</span><small id="breaklabel">Next break in</small><div class="number" id="breaktime">—</div><small id="breakcaption">${t.breakmin}-minute break</small></div></div>${view==='tournament-structure'&&!tv?structureTable(t):(view==='players'||view==='event')&&!tv?`<div class="panel manager-card row between"><div><strong>${esc(t.levels[t.level].name)} · <span id="timer">${time(remaining(t))}</span></strong><p class="muted">${esc(t.structureName||'Custom blind structure')}${t.timing?' · Auto · '+t.appliedMinutes+' min':''}</p></div><div class="row"><button data-action="toggle">${t.running?'Ⅱ Pause clock':'▶ Start clock'}</button><button data-action="next" ${t.level>=t.levels.length-1?"disabled":""}>Next / skip level</button><button data-action="edit-level">Edit clock & voice</button><button data-action="stack-visibility">Stack visibility</button><button class="primary" data-action="timer">◷ Timer</button></div></div>${players(t,true)}${leaderboard(t)}`:`<div class="grid"><section class="panel clockpanel"><div class="row between clocktop"><span class="pill" id="runstatus">${t.running?'● LIVE':'PAUSED'}</span><span class="eyebrow">${t.levels[t.level].name} <span class="muted">/ ${t.levels.filter(l=>!l.break).length} levels</span></span><small id="wallclock"></small></div><div class="blinds"><div><div class="eyebrow">SMALL / BIG BLIND</div><div class="number">${t.levels[t.level].break?'—':fmt(t.levels[t.level].sb)+' / '+fmt(t.levels[t.level].bb)}</div></div><div><div class="eyebrow">BIG BLIND ANTE</div><div class="number">${t.levels[t.level].break?'—':fmt(t.levels[t.level].ante)}</div></div></div><div class="timer" id="timer">${time(remaining(t))}</div><div class="eyebrow">${t.levels[t.level].break?'BREAK TIME REMAINING':'TIME REMAINING'}</div>${nextBlindDetails(t)}<div class="progress"><div id="progress"></div></div>${clockStacks(t,s)}<div class="clockcontrols"><button class="primary" data-action="toggle">${t.running?'Ⅱ Pause clock':'▶ Start clock'}</button><button data-action="next" ${t.level>=t.levels.length-1?'disabled':''}>Next level</button><button data-action="edit-level">Edit clock & voice</button></div></section><div class="rightcol"><section class="panel"><div class="panelhead row between"><h2>In the money</h2><span style="color:#e8c58a">♜</span></div>${[.5,.3,.2].map((pct,i)=>`<div class="payout"><span class="place ${i===0?'gold':''}">${i+1}</span><div>${['1st place','2nd place','3rd place'][i]}<br><small>${pct*100}% of prize pool</small></div><div class="amount">${money(i===0?Math.round(s.pool*50)/100:i===1?Math.round(s.pool*30)/100:s.pool-Math.round(s.pool*50)/100-Math.round(s.pool*30)/100)}</div></div>`).join('')}<div class="note">Fixed payouts · 50 / 30 / 20<br>Prize allocation, not an ICM equity calculation.</div></section>${tv?tvSeats(t):''}</div></div>${timerMode&&!tv?tableSummary(t):tv?'':players(t,false)}${leaderboard(t)}`}`}
function canRemoveRegistration(t){
  return !!t.levels?.length && t.startedAt==null && tournamentStatus(t)==='upcoming';
}
function removeRegistration(t,p){
  if(current()!==t||!canRemoveRegistration(t)||!t.players.includes(p)){
    toast('Roster changed or play has started. Reopen the tournament.');
    return false;
  }
  t.players=t.players.filter(x=>x!==p);
  if(t.humanPlayer===p.name)delete t.humanPlayer;
  return true;
}
function confirmRegistrationRemoval(t,p){
  if(!p||!canRemoveRegistration(t))return;
  const total=p.entries.reduce((sum,e)=>sum+e.buy+e.fee,0);
  modal('Delete tournament registration?',`<p>Remove <strong>${esc(p.name)}</strong> from ${esc(t.name)}?</p>
    <p>This removes ${p.entries.length} purchases totaling ${money(total)} including fees, and ${fmt(p.chips)} chips. The saved player profile stays in Players.</p>`,
    ()=>removeRegistration(t,p),'Delete registration');
}
function rosterStatus(p,itm=false){
  if(!p.entries.length)return 'Registered · awaiting buy-in';
  return `<select class="seat-choice" data-roster-status="${esc(p.id)}" data-original="${itm?'itm':p.out?'out':'active'}" aria-label="Status for ${esc(p.name)}">
    <option value="active" ${!itm&&!p.out?'selected':''}>Playing</option>
    <option value="out" ${!itm&&p.out?'selected':''}>Eliminated</option>
    <option value="itm" ${itm?'selected':''}>In the money</option>
  </select>`;
}
function rosterStack(t,p,s){
  if(p.out||!p.entries.length||!t.levels)return fmt(p.chips);
  const blind=t.levels.slice(t.level).find(l=>!l.break)?.bb;
  const rank=1+s.active.filter(other=>other.chips>p.chips).length;
  return `${fmt(p.chips)}<br><small>Rank ${rank}${blind?' · '+(p.chips/blind).toFixed(1)+' BB':''}</small>`;
}
function balanceImage(name,rows,valid){
 const money=n=>(Math.abs(n)/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
 const signed=n=>(n>0?'+':n<0?'-':'')+money(n);
 const sum=(items,key)=>items.reduce((s,r)=>s+(r[key]||0),0);
 const groups=[['Receive',1,'#006956'],['Pay',-1,'#ab361e'],['Settled',0,'#436172']];
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),ink='#102f39';
 canvas.width=1350;
 const notes=[];
 let expected=-sum(rows,'fees');
 for(const r of rows){
   const paid=r.paid+r.foodCollected+r.sent;
   expected+=paid-r.received;
   if(r.covered||r.foodPaid){
     notes.push(r.name+' · Total purchase '+money(r.totalCost)+'   /   Total purchase paid '+money(r.covered));
     if(r.foodPaid)notes.push('Food bill paid '+money(r.foodPaid)+' · Own share covered '+money(Math.min(r.foodPaid,r.foodShare))+' · Reimbursement '+money(r.foodReimbursement));
   }
   if(paid||r.received){
     notes.push(r.name+' paid '+money(paid)+' and received '+money(r.received)+'.');
     notes.push('Net collected '+signed(paid-r.received)+'   /   '+(r.amount?'Still to '+(r.amount>0?'receive ':'pay ')+money(r.amount):'Settled'));
   }
   if(!r.amount&&r.due){
     expected-=r.due;
     notes.push(r.name+' marked settled for '+signed(r.due)+' (manual).');
   }
 }
 const diff=sum(rows,'amount');
 const checked=valid&&expected===diff&&sum(rows,'foodPaid')===sum(rows,'foodShare')&&
   rows.every(r=>r.due===r.prize-r.cost-r.foodShare+r.foodPaid+r.paid+r.foodCollected+r.sent-r.received);
 if(sum(rows,'fees'))notes.push('Fees deducted   '+money(sum(rows,'fees')));
 const check=!valid?'Provisional · Confirm prizes before paying.':!checked?'Mismatch · Review payments before settling.':
   diff?'Verified difference   '+signed(diff):'Verified · Payments and receipts balance.';
 canvas.height=1100+rows.length*108+notes.length*62;
 let y=0;
 const lines=[];
 function rect(color,x,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function text(value,x,dy,size,color=ink,right=false,width=1170,bold=true){
   c.font=(bold?'bold ':'')+size+'px Arial';c.fillStyle=color;c.textAlign=right?'right':'left';
   c.fillText(value,x,y+dy,width);
 }
 rect('#fafbf9',0,1350,canvas.height);
 rect(ink,0,1350,310);
 text('GSPR    /    '+name.toUpperCase(),60,80,42,'#90e9c9');
 text(valid?'Final player balances':'Provisional balances',60,184,82,'white');
 text(rows.length+' players    /    '+money(sum(rows,'prize'))+' in prizes    /    '+money(sum(rows,'foodShare'))+' food bill',60,258,47,'white',false,1230,false);
 y=312;
 for(const [title,sign,color] of groups){
   const items=rows.filter(r=>Math.sign(r.amount)===sign).sort((a,b)=>b.amount-a.amount);
   if(!items.length)continue;
   y+=40;
   rect(color,48,1254,108);
   const total=signed(sum(items,'amount'));
   text(title,84,72,55,'white');text(total,1260,72,55,'white',true,720);
   lines.push(title+' · '+items.length+'  '+total);
   y+=108;
   items.forEach((r,i)=>{
     rect(i%2?'white':'#eaf2f2',48,1254,108);
     text(r.name,84,72,53,ink,false,660);text(signed(r.amount),1260,72,53,color,true,490);
     lines.push(r.name+' '+signed(r.amount));y+=108;
   });
 }
 text('Food and recorded payments are included.',60,94,48);
 text(check,60,166,45,checked?'#006956':'#ab361e');
 lines.push(check,...notes);
 for(const note of notes){
   y+=62;
   text(note,60,174,42,ink,false,1230,false);
 }
 const out=document.createElement('canvas');
 out.width=1350;out.height=y+220;
 out.getContext('2d').drawImage(canvas,0,0);
 return {src:out.toDataURL(),lines,check};
}
function settlementReport(t){
 const result=settlementData(t,t.podium),dialog=$('#modal');
 const names=new Map(t.players.map(p=>[p.id,p.name]));
 const rows=result.rows.map(r=>({...r,name:names.get(r.id),amount:rowSettled(t,result,r)?0:r.due}));
 const report=balanceImage(t.name,rows,result.valid);
 dialog.innerHTML=`<article id="balance-report"><div class="row between" style="padding:10px">
 <a class="primary" download="GSPR-${esc(t.name.replace(/[^a-z0-9]+/gi,'-'))}.png">Download PNG</a>
 <button aria-label="Close report">✕</button></div>
 <p role="status" style="padding:10px">${esc(report.check)}</p>
 <img style="width:100%;display:block" alt="Player balances for ${esc(t.name)}">
 <details style="padding:10px"><summary>Text version</summary>${report.lines.map(line=>'<div>'+esc(line)+'</div>').join('')}</details></article>`;
 dialog.querySelector('img').src=dialog.querySelector('a').href=report.src;
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.showModal();
 dialog.scrollTop=0;
}
function confirmAllPaid(t){
 if(!signed||tournamentStatus(t)!=='past')return;
 const data=settlementData(t,t.podium);
 if(!data.valid||data.unallocated)return;
 const pending=data.rows.filter(r=>!rowSettled(t,data,r));
 if(!pending.length)return;
 const snapshot=d=>JSON.stringify([d.rows.map(receiptKey),t.payment]);
 const before=snapshot(data);
 modal('Confirm final payments',`<p>Confirm only if these payments have already happened. This records settlement without moving money.</p>
 ${pending.map(r=>`<p>${esc(r.name)} · ${r.due>0?'Received':'Paid'} $${(Math.abs(r.due)/100).toFixed(2)}</p>`).join('')}`,()=>{
   const fresh=settlementData(t,t.podium);
   if(current()!==t||tournamentStatus(t)!=='past'||!fresh.valid||fresh.unallocated||snapshot(fresh)!==before){toast('Balances changed. Reopen settlement.');return false}
   t.payment={state:'Settled',key:settlementKey(fresh),receipts:fresh.rows.filter(r=>r.due).map(receiptKey)};
 },'Confirm all paid');
}
function settlementScreen(t){
 const s=stats(t),finished=!!t.completedAt||!!t.levels?.length&&tournamentStatus(t)==='past';
 const balances=settlementData(t,t.podium);
 const byPlayer=new Map(balances.rows.map(r=>[r.id,r]));
 const food=balances?.bill?balances:null;
 const confirmed=finished&&balances?.valid;
 const settled=new Set(finished&&balances?balances.rows.filter(r=>rowSettled(t,balances,r)).map(r=>r.id):[]);
 function balanceCell(p){
   if(!finished||!balances)return '';
   const r=byPlayer.get(p.id);
   const label=r.due>0?'Receive':r.due<0?'Pay':'Even';
   const amount=dollars(r.due);
   const done=settled.has(p.id);
   const status=confirmed&&!r.due?'<small>No payment due</small>':`<select class="seat-choice" aria-label="Settlement status for ${esc(p.name)}" data-receipt="${esc(p.id)}">
     <option value="pending" ${done?'':'selected'}>Pending</option>
     <option value="settled" ${done?'selected':''}>Settled</option>
   </select>`;
   return `     <td class="balance-cell"><small>Received ${dollars(r.received)}<br>Paid ${dollars(r.sent)}</small><br><button data-transfer="${esc(p.id)}" aria-label="Edit settled amounts for ${esc(p.name)}">Edit amounts</button><br>
     ${confirmed?'':'<small>Provisional</small><br>'}<strong style="color:${r.due<0?'#ffcc8c':'var(--green)'}">${done&&r.due?'Marked settled':label+' '+amount}</strong>${status}</td>`;
 }
 const paymentSummary=finished&&balances?(confirmed?`<p>Settled · ${settled.size} / ${t.players.length} · Outstanding to collect ${dollars(balances.rows.reduce((n,r)=>n+(settled.has(r.id)?0:Math.max(0,-r.due)),0))} · Outstanding to pay ${dollars(balances.rows.reduce((n,r)=>n+(settled.has(r.id)?0:Math.max(0,r.due)),0))}</p>`:'<p>Provisional balances include payments and food, before prizes. Mark payments made outside GSPR. Changed balances return to Pending.</p>'):'';

 function dollars(n){return '$'+(Math.abs(n)/100).toFixed(2)}
 function purchaseControl(p){
   const r=byPlayer.get(p.id);
   if(!r||(!r.totalCost&&!r.foodCollected))return '';
   return `<small style="color:${r.purchasePending?'#ffcc8c':'var(--green)'}">${r.purchasePending?'Pending '+dollars(r.purchasePending):'Paid'}</small>
     <button class="edit-count" data-edit-paid="${esc(p.id)}" aria-label="Edit total purchase paid for ${esc(p.name)}">Edit</button>`;
 }
 function financialCells(p){
   const r=byPlayer.get(p.id);
   const net=r.purchaseNet;
   const signed=n=>(n<0?'−':n>0?'+':'')+dollars(n);
   return `<td class="food-cell"><strong>${dollars(r.foodShare)}</strong>${r.foodPaid?`<br><small>Paid ${dollars(r.foodPaid)}<br>Credit ${signed(r.adjustment)}</small>`:''}</td>
     <td class="total-purchase"><strong>${dollars(r.totalCost)}</strong></td>
     <td class="purchase-paid"><strong>${dollars(r.covered)}</strong>${purchaseControl(p)}</td>
     <td>${confirmed?dollars(r.prize):'Pending'}</td>
     <td class="purchase-net"><strong style="color:${net<0?'#ffcc8c':'var(--green)'}">${confirmed?signed(net):'Pending'}</strong></td>
     ${balanceCell(p)}`;
 }
 const buyers=balances?.rows.filter(r=>r.foodPaid)||[];
 const buyer=buyers.length===1?buyers[0]:null;
 const mealBar=`<form class="meal-bar" id="roster-food">
   <label>Who purchased the food?<select name="rosterBuyer" required><option value="">Select buyer</option>
   ${balances?.rows.map(r=>`<option value="${esc(r.id)}" data-spent="${r.foodPaid}" ${buyer===r?'selected':''}>${esc(r.name)}</option>`).join('')||''}</select></label>
   <label>Amount paid ($)<input name="amount" type="number" min="0" step="0.01" required placeholder="0.00" value="${buyer?(buyer.foodPaid/100).toFixed(2):''}"></label>
   <button type="submit">Review food split</button>
   <small>${buyers.length?buyers.map(r=>esc(r.name)+' paid '+dollars(r.foodPaid)).join(' · '):'Buyers share the bill by default.'}<br>Total purchase includes entries, fees and food. Net profit / loss = prize − total purchase + total purchase paid. Food payments appear separately under Food share. Amount settled includes food credits and transfers.</small>
 </form>`;
 return `<section class="panel settlement-screen">
 <div class="panelhead row between"><div><h2>Settlement · ${esc(t.name)}</h2>
 <p>Prize pool ${money(s.pool)} · Fees ${money(s.fees)} · ${s.rebuys} rebuys · ${s.addons} add-ons · Purchases collected ${dollars(balances.sum('paid')+balances.sum('foodCollected'))}</p>
 ${paymentSummary}
 ${confirmed&&!balances.unallocated?(paymentState(t,balances)==='Settled'?'<strong role="status" style="color:var(--green)">Completed · Settled</strong>':'<button data-action="settle-all">Mark all as settled</button>'):''}
 ${food?`<p>Food bill ${dollars(food.bill)} · ${food.participants} sharing</p>`:''}
 ${finished?'':'<p class="muted">Record purchases and food now. Finish the tournament to assign prizes and settle balances.</p>'}</div>
 <div class="row player-tools">
 ${finished?'<button class="primary" data-action="prize-money">Prize Money</button><button data-action="settlement">Open settlement</button><button data-action="generate-settlements">Generate Settlements</button>':''}
 <button data-action="food-bill" ${t.players.length?'':'disabled'}>${food?'Edit food bill':'Add food bill'}</button></div></div>
 ${t.players.length?`${mealBar}<div class="tablewrap"><table class="purchase-roster"><thead><tr>
 <th>Player</th><th>Total buy-ins</th><th>Food share</th><th>Total purchase</th><th>Total purchase paid</th><th>Prize money</th><th>Net profit / loss</th>${finished?'<th>Amount settled</th>':''}
 </tr></thead><tbody>${t.players.map(p=>`<tr><td>${esc(p.name)}</td><td>${dollars(byPlayer.get(p.id).cost)}</td>${financialCells(p)}</tr>`).join('')}</tbody></table></div>`:'<div class="empty">Add players in Players &amp; buy-ins first.</div>'}</section>`;
}
function players(t,full){
 const s=stats(t);
 const awards=t.podium?.length&&tournamentStatus(t)==='past'?settlementData(t,t.podium):null;
 return `${tableSummary(t)}<section class="panel playerspanel"><div class="panelhead row between"><div><h2>${full?'Players & buy-ins':'The field'} · ${esc(t.name)} <small> / ${t.players.length} players</small></h2>
 <p class="muted">Prize pool ${money(s.pool)} · Fees ${money(s.fees)} · ${s.rebuys} rebuys · ${s.addons} add-ons</p></div><div class="row player-tools">${t.tableCount||t.completedAt?'':'<button data-action="move-player">Move player</button><button data-action="draw-tables">Draw tables</button>'}<button data-action="purchase-settings">Buy-in setup</button><button data-action="chip-counts">Update stacks</button><button data-action="show-stacks">${t.showStacks?'Hide':'Display'} player stacks</button><button class="primary" data-action="add">+ Add player</button><button data-action="select-players">Select players</button></div></div>
 ${t.players.length?`<div class="tablewrap"><table class="purchase-roster"><thead><tr><th>Player</th><th>Buy-in</th><th>Rebuys</th><th>Add-ons</th><th>One add-on</th><th>Total buy-ins</th><th>Chip stack</th><th>Status</th><th>Manage</th></tr></thead><tbody>
 ${t.players.map(p=>{const initial=p.entries.find(e=>e.kind==='buyin'),rebuys=p.entries.filter(e=>e.kind==='rebuy'),addon=p.entries.find(e=>e.kind==='addon'),sum=p.entries.reduce((s,e)=>s+e.buy,0),fees=p.entries.reduce((s,e)=>s+e.fee,0);return `<tr><td><span class="person">${esc(p.name[0].toUpperCase())}</span>${esc(p.name)}${seatControl(t,p)}</td><td><label class="choice"><input type="checkbox" ${initial?'checked':''} data-buyin="${p.id}" aria-label="Buy-in for ${esc(p.name)}">${money(initial?.buy||0)}</label><small>${fmt(initial?.chips||0)} chips</small></td><td><div class="row counter"><button data-player="${p.id}" data-intent="minus" aria-label="Remove rebuy for ${esc(p.name)}" ${!rebuys.length?'disabled':''}>−</button><strong>${rebuys.length}</strong><button data-player="${p.id}" data-intent="plus" aria-label="Add rebuy for ${esc(p.name)}">+</button></div><small>${money(rebuys.reduce((s,e)=>s+e.buy,0))}</small></td><td><label class="choice"><input type="checkbox" name="addon-${p.id}" data-player="${p.id}" data-intent="addon" ${addon?'checked':''} ${!addon&&(p.out||!p.entries.length)?'disabled':''} aria-label="Add-on for ${esc(p.name)}">${money(addon?.buy??t.addon)}</label><br><small data-addon-status="${p.id}">${addon?'1 / 1 used':addonAvailable(t)?'Available':'After level 5 completes'}</small></td><td><strong>${money(sum)}</strong><br><small>+ ${money(fees)} fees · ${money(sum+fees)} total</small></td>     <td>${rosterStack(t,p,s)}${!p.out&&p.entries.length?`<br><button class="edit-count" data-count-player="${esc(p.id)}" aria-label="Edit stack for ${esc(p.name)}">Edit stack</button>`:''}</td>
<td>${rosterStatus(p,awards?.valid?awards.rows.some(r=>r.id===p.id&&r.prize>0):p.inMoney)}</td><td><div class="row"><button data-player="${p.id}">Manage</button>${canRemoveRegistration(t)?`<button data-remove-registration="${esc(p.id)}" aria-label="Delete ${esc(p.name)} from tournament">Delete</button>`:''}${!p.out&&p.entries.length?`<button data-player="${p.id}" data-intent="eliminate">Eliminate</button>`:''}</div></td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">No players yet. Add a player with the tournament’s default buy-in.</div>'}</section>`;}
function blindToggle(){
  const selected=view==='tournament-structure';
  return `<button data-action="current-structure" aria-pressed="${selected}" class="${selected?'primary':''}">${selected?'<span aria-hidden="true">✓ </span>':''}Current blind levels</button>`;
}
function structureTable(t){return `<section class="panel structure"><div class="panelhead row between"><h2>${esc(t.structureName||'Tournament blind levels')}</h2><button data-action="back-to-event">← Back to players &amp; buy-ins</button><button data-action="save-structure">Save as structure</button><button data-action="edit-level">Edit current level</button></div><div class="note">${timingLabel(t.timing)}<br>${t.minutes}-minute levels · Big blind ante · ${t.breakmin}-minute break every ${t.every} levels</div><div class="tablewrap"><table><thead><tr><th>Level</th><th>Small blind</th><th>Big blind</th><th>Ante</th><th>Duration</th></tr></thead><tbody>${t.levels.map((l,i)=>`<tr class="${i===t.level?'current':''}"><td>${l.name}${i===t.level?' · Current':''}</td><td>${l.break?'—':fmt(l.sb)}</td><td>${l.break?'—':fmt(l.bb)}</td><td>${l.break?'—':fmt(l.ante)}</td><td>${l.seconds/60} min</td></tr>`).join('')}</tbody></table></div></section>`}
function quickPurchase(id,kind,paid=false){
  const t=normalizeTournament(current()),p=t.players.find(x=>x.id===id);if(!p)return;
  if(kind==='plus'&&rebuyClosed(t)){toast('Rebuys closed after level '+t.rebuyThrough);return false}
  const index=p.entries.findIndex(e=>e.kind==='buyin');
  function add(type){if(p.out)delete p.table;const e=purchase(t,type,paid);p.entries.push(e);p.chips=(p.out?0:p.chips)+e.chips;p.out=false;}
  function remove(i){if(i<0)return;const [e]=p.entries.splice(i,1);p.chips=Math.max(0,p.chips-e.chips);if(!p.entries.length)p.chips=0;}
  if(kind==='buyin'){if(index>=0)remove(index);else add('buyin');}
  else if(kind==='plus')add('rebuy');
  else if(kind==='minus')remove(p.entries.map(e=>e.kind).lastIndexOf('rebuy'));
  else if(kind==='addon'){const i=p.entries.findIndex(e=>e.kind==='addon');if(i>=0)remove(i);else if(!p.out&&p.entries.length)add('addon');else return;}
  p.counted=Date.now();t.counted=Date.now();save();render();
}
function editTransfers(t,id){
  if(!signed||!t||tournamentStatus(t)!=='past')return;
  const before=settlementData(t,t.podium);
  const r=before.rows.find(row=>row.id===id);
  if(!r)return;
  const cash=n=>'$'+(Math.abs(n)/100).toFixed(2);
  modal('Settlement · '+esc(r.name),`
    <p>${before.valid?'Prize '+cash(r.prize):'Prize pending'} · Total cost including food ${cash(r.totalCost)}</p>
    <p>Buy-ins paid ${cash(r.paid)} · Food share collected ${cash(r.foodCollected)} · Food purchased ${cash(r.foodPaid)}</p>
    <p>Enter cumulative settlement payments only. Exclude buy-ins and food purchases already recorded above.</p>
    ${field('Player received ($)','received',(r.received/100).toFixed(2),'number','min="0" step="0.01"')}
    ${field('Player paid toward settlement ($)','sent',(r.sent/100).toFixed(2),'number','min="0" step="0.01"')}
    <p id="transfer-preview" aria-live="polite"></p>`,d=>{
    if(current()!==t||settlementKey(before)!==settlementKey(settlementData(t,t.podium))){
      toast('Balances changed. Reopen the payment editor.');return;
    }
    const received=Math.round(Number(d.get('received'))*100),sent=Math.round(Number(d.get('sent'))*100);
    if(![received,sent].every(n=>Number.isSafeInteger(n)&&n>=0))return false;
    if(received===r.received&&sent===r.sent)return;
    t.transfers=(t.transfers||[]).filter(x=>x.id!==id);
    if(received||sent)t.transfers.push({id,received,sent});
    const receipts=before.rows.filter(x=>x.id!==id&&x.due&&rowSettled(t,before,x)).map(receiptKey);
    const result=settlementData(t,t.podium);
    t.payment={receipts,key:settlementKey(result)};
    t.payment.state=paymentState(t,result);
  },'Save amounts');
  const form=$('#modal form');
  function preview(){
    const n=r.beforeTransfers+Math.round(100*form.elements.sent.value)-Math.round(100*form.elements.received.value);
    $('#transfer-preview').textContent=(before.valid?'Remaining':'Provisional remaining')+' · '+(n<0?'Player pays '+cash(n):n>0?'Player receives '+cash(n):'Settled');
  }
  form.oninput=preview;
  preview();
}
function bind(){
  const passcode=$('#board-passcode');
  if(passcode)passcode.onclick=leaderboardAccess;
  const reveal=$('#toggle-earnings');
  if(reveal)reveal.onclick=()=>toggleEarnings(reveal);
  const downloadPoints=$('#points-download');
  if(downloadPoints)downloadPoints.onclick=()=>{
    const link=document.createElement('a');
    link.href=pointsPNG(tournamentPoints(db.tournaments));
    link.download='GSPR-All-Time-Leaderboard.png';
    link.click();
  };
  const foodForm=$('#roster-food');
  if(foodForm){
    const {rosterBuyer:buyer,amount}=foodForm.elements;
    buyer.onchange=()=>{
      const cents=Number(buyer.selectedOptions[0]?.dataset.spent);
      amount.value=cents?(cents/100).toFixed(2):'';
    };
    foodForm.onsubmit=e=>{
      e.preventDefault();
      openSettlement(current(),true,{id:buyer.value,amount:amount.value});
    };
  }
  document.querySelectorAll('[data-count-player]').forEach(b=>b.onclick=()=>{
    const t=current(),p=t.players.find(x=>x.id===b.dataset.countPlayer);
    if(!signed||!p||p.out||!p.entries.length)return;
    modal('Stack · '+esc(p.name),field('Chip count','chips',p.chips,'number','min="0" step="1"')+
      (t.deal?.mode==='icm'?'<p>Changing the stack recalculates ICM prizes.</p>':''),d=>{
        if(t!==current()||!t.players.includes(p)||p.out)return;
        const chips=Number(d.get('chips'));
        if(!Number.isSafeInteger(chips)||chips<0)return false;
        if(t.deal?.mode==='icm'&&t.podium?.includes(p.id)&&!chips){toast('ICM requires a positive stack.');return false}
        p.chips=chips;p.counted=t.counted=Date.now();
      },'Save stack');
  });
  document.querySelectorAll('[data-edit-paid]').forEach(button=>button.onclick=()=>{
    const t=current(),p=t.players.find(x=>x.id===button.dataset.editPaid);
    if(!signed||!p)return;
    const r=settlementData(t,t.podium).rows.find(row=>row.id===p.id);
    const cash=n=>'$'+(n/100).toFixed(2);
    const limit=r.totalCost-r.ownFoodCredit;
    modal('Total purchase paid · '+esc(p.name),`
      <p>Total purchase <strong>${cash(r.totalCost)}</strong></p>
      ${r.foodPaid?'<p>Food share already covered '+cash(r.ownFoodCredit)+' · Separate food credit '+cash(r.foodReimbursement)+'</p>':''}
      <label>Amount paid ($)<input name="purchaseAmount" type="number" min="0" max="${(Math.max(limit,r.covered)/100).toFixed(2)}" step="0.01" required value="${(r.covered/100).toFixed(2)}"></label>
      <small>Enter the total paid to the tournament so far. Exclude food bought for the group and settlement transfers.</small>
      <p id="purchase-balance" aria-live="polite"></p>`,form=>{
        let left=Math.round(Number(form.get('purchaseAmount'))*100);
        if(!Number.isSafeInteger(left)||left<0||left>Math.max(limit,r.covered))return false;
        if(left===r.covered)return;
        for(const e of p.entries){
          const cost=Math.round(e.buy*100)+Math.round((e.fee||0)*100);
          e.paid=left>=cost;
          delete e.partialPaid;
          if(!e.paid&&left)e.partialPaid=left;
          left=Math.max(0,left-cost);
        }
        if(left)p.foodCollected=left;
        else delete p.foodCollected;
      },'Save payment');
    const input=$('#modal [name=purchaseAmount]');
    input.oninput=()=>{
      const remaining=limit-Math.round(input.valueAsNumber*100);
      $('#purchase-balance').textContent=!input.validity.valid?'Check the amount entered':remaining>0?'Pending '+cash(remaining):remaining<0?'Credit '+cash(-remaining):'Paid';
    };
    input.oninput();input.select();
  });

  document.querySelectorAll('[data-transfer]').forEach(b=>b.onclick=()=>editTransfers(current(),b.dataset.transfer));
  document.querySelectorAll('[data-receipt]').forEach(box=>{
    const t=current();
    const before=settlementData(t,t.podium);
    box.onchange=()=>{
      const result=settlementData(t,t.podium);
      if(!signed||current()!==t||result.valid!==before.valid||tournamentStatus(t)!=='past'||settlementKey(result)!==settlementKey(before)){
        render();return toast('Balances changed. Review the settlement again.');
      }
      const receipts=result.rows.filter(r=>(r.due||!result.valid)&&(r.id===box.dataset.receipt?box.value==='settled':rowSettled(t,result,r))).map(receiptKey);
      t.payment={receipts,key:settlementKey(result)};
      t.payment.state=result.valid?paymentState(t,result):'Pending';
      save();render();
    };
  });
  bindEventFilters();
  document.querySelectorAll('[data-lock-seat]').forEach(b=>b.onclick=()=>{
    const t=current(),p=t?.players.find(q=>q.id===b.dataset.lockSeat);
    if(!signed||!p||p.out||!p.seatNo||tournamentStatus(t)==='past')return;
    p.seatLocked=!p.seatLocked;
    save();render();
    toast(p.name+' · Seat '+(p.seatLocked?'locked':'unlocked'));
  });
  document.querySelectorAll('[data-edit-seat]').forEach(b=>b.onclick=()=>seatDialog(current(),b.dataset.editSeat));
  const event=current();
  if(event&&tournamentStatus(event)==='past'){
    document.querySelectorAll('[data-action="toggle"],[data-action="finish"],[data-action="next"]').forEach(b=>{if(b.dataset.action==='next')b.remove();else{b.disabled=true;b.textContent='Completed'}});
  }

  document.querySelectorAll('[data-remove-registration]').forEach(button=>button.onclick=()=>{
    const t=current();
    confirmRegistrationRemoval(t,t.players.find(p=>p.id===button.dataset.removeRegistration));
  });
  document.querySelectorAll('[data-roster-status]').forEach(select=>select.onchange=()=>{
    const t=current(),p=t.players.find(x=>x.id===select.dataset.rosterStatus);
    const choice=select.value;
    select.value=select.dataset.original;
    if(!p||!signed)return;
    const result=settlementData(t,t.podium);
    if(choice==='itm'||select.value==='itm'){
      if(tournamentStatus(t)==='past'){
        if(select.value==='itm'&&result.valid)toast('Change the prize recipients to remove this player from the money.');
        return openSettlement(t,false,null,true,choice==='itm'?p.id:null);
      }
      if(choice==='itm'){p.inMoney=true;save();render();return}
      if((choice==='out')===!!p.out){delete p.inMoney;save();render();return}
    }
    manage(p.id,false,choice==='out'?'eliminate':'reinstate');
  });

  document.querySelectorAll('[data-seat-player]').forEach(select=>select.onchange=()=>{
    const t=current(),p=t.players.find(p=>p.id===select.dataset.seatPlayer);
    if(!p||p.out||p.seatLocked||t.tableCount<2||!tableIds(t.tableCount).includes(+select.value))return;
    delete p.seatNo;p.table=Number(select.value);save();render();
  });
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(b.dataset.view==='assistant'){window.open('http://127.0.0.1:4488/','_blank','noopener,noreferrer');return}if(b.dataset.view==='bots'){location.href='bots.html';return}timerMode=false;tv=false;view=b.dataset.view;render()});document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));document.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>['plus','minus','addon'].includes(b.dataset.intent)?quickPurchase(b.dataset.player,b.dataset.intent):manage(b.dataset.player,false,b.dataset.intent||''));document.querySelectorAll('[data-buyin]').forEach(b=>b.onchange=()=>quickPurchase(b.dataset.buyin,'buyin'));$('#tournament-select').onchange=e=>{timerMode=false;tv=false;db.selected=e.target.value;view='event';save();render()};bindManagement();bindBlindDetail();document.querySelectorAll('[data-profile-sort]').forEach(b=>b.onclick=()=>sortProfiles(b.dataset.profileSort));document.querySelectorAll('[data-delete-profile]').forEach(b=>b.onclick=()=>deletePlayerProfile(b.dataset.deleteProfile));document.querySelectorAll('[data-edit-profile]').forEach(b=>b.onclick=()=>editPlayerProfile(b.dataset.editProfile));document.querySelectorAll('[data-clone-live]').forEach(b=>b.onclick=()=>createLiveTournament(b.dataset.cloneLive));document.querySelectorAll('[data-room-action]').forEach(b=>b.onclick=()=>b.dataset.roomAction==='add-player'?editPlayerProfile():editPlayerTemplate());document.querySelectorAll('[data-edit-roster]').forEach(b=>b.onclick=()=>editPlayerTemplate(b.dataset.editRoster))}
function modal(title,fields,submit,label='Save'){refreshPurchaseDialog=null;const m=$('#modal');m.innerHTML=`<form><div class="row between"><h2>${title}</h2><button type="button" id="closemodal" class="ghost" aria-label="Close">✕</button></div>${fields}<div class="actions"><button type="button" id="cancelmodal">Cancel</button><button class="primary">${label}</button></div></form>`;m.showModal();$('#closemodal').onclick=$('#cancelmodal').onclick=()=>m.close();m.querySelector('form').onsubmit=e=>{e.preventDefault();if(submit(new FormData(e.target))!==false){m.close();save();render()}}}
const field=(label,name,value,type='text',extra='',required=true)=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${required?'required':''} ${extra}></label>`;
function refreshPlan(t,source){
  if(!source)throw Error('Select a saved blind structure.');
  if(tournamentStatus(t)==='past')throw Error('Finished tournaments keep their original schedule.');
  BlindLibrary.validate(source.levels);
  const levels=JSON.parse(JSON.stringify(source.levels));
  const upcoming=tournamentStatus(t)==='upcoming';
  const old=t.levels[t.level];
  // Match by playing level, even when breaks were inserted or removed.
  const ordinal=t.levels.slice(0,t.level+1).filter(l=>!l.break).length;
  let n=0,level=0;
  if(!upcoming){
    level=levels.findIndex(l=>{
      if(!l.break)n++;
      return n===ordinal&&!!l.break===!!old.break;
    });
    if(level<0)throw Error(old.break?'This template omits the current break. Refresh after the break.':'This template has no matching current level.');
  }
  const now=Date.now();
  const left=t.running?t.ends-now:t.remaining*1000;
  const elapsed=upcoming?0:Math.max(0,old.seconds*1000-left);
  const timing=source.timing?[...source.timing]:null;
  const appliedMinutes=timing?fieldMinutes(t,timing):null;
  if(timing)for(const l of levels)if(!l.break)l.seconds=appliedMinutes*60;
  const duration=levels[level].seconds*1000;
  const ms=Math.max(0,duration-elapsed);
  const firstBreak=levels.findIndex(l=>l.break);
  return {timing,appliedMinutes,structureId:source.id,structureName:source.name,levels,level,remaining:Math.ceil(ms/1000),
    ends:now+ms,minutes:appliedMinutes||levels[0].seconds/60,every:firstBreak<0?levels.length:firstBreak,
    breakmin:firstBreak<0?0:levels[firstBreak].seconds/60};
}
function refreshBlinds(t){
  sync(t);
  const choices=BlindLibrary.list();
  const initial=BlindLibrary.get(t.structureId);
  const previewId='#refresh-preview';
  const selectId='#refresh-source';
  const originalLevel=t.level;
  const showError=error=>$(previewId).textContent=error.message;
  let previewed;
  modal('Refresh blinds',`<label>Saved blind structure<select id="refresh-source" name="source" required>
    ${initial?'':'<option value="">Choose a template</option>'}
    ${choices.map(s=>`<option value="${esc(s.id)}" ${s.id===initial?.id?'selected':''}>${esc(s.name)}</option>`).join('')}
    </select></label><p>Replace this tournament’s levels, antes, durations and breaks. Keep elapsed time, players, purchases and chip counts. Rankings, big blinds and payouts will be recalculated.</p>
    <div id="refresh-preview" aria-live="polite"></div>`,d=>{
    try{
      if(current()!==t)throw Error('Tournament changed. Close and reopen the preview.');
      sync(t);
      if(t.level!==originalLevel)throw Error('Clock advanced. Reopen the preview for the new level.');
      const source=BlindLibrary.get(d.get('source'));
      if(JSON.stringify(source)!==previewed)throw Error('Template changed. Reopen the preview.');
      const plan=refreshPlan(t,source);
      if(!plan.remaining&&plan.level<plan.levels.length-1){
        plan.level++;
        plan.remaining=plan.levels[plan.level].seconds;
        plan.ends=Date.now()+plan.remaining*1000;
      }
      Object.assign(t,plan);
      if(!plan.remaining)t.running=false;
      toast('Tournament refreshed');
    }catch(error){showError(error);return false}
  },'Apply refresh');
  function preview(){
    try{
      const source=BlindLibrary.get($(selectId).value);
      const plan=refreshPlan(t,source);
      previewed=JSON.stringify(source);
      const label=plan.remaining?esc(plan.levels[plan.level].name)+' · '+time(plan.remaining)+' remaining':
        plan.level+1<plan.levels.length?'Current duration elapsed. Advances to '+esc(plan.levels[plan.level+1].name):'Final level elapsed. The clock will finish.';
      $(previewId).innerHTML='<strong>'+label+'</strong><p>'+timingLabel(plan.timing)+'</p>'+structureRows(plan.levels);
    }catch(error){showError(error)}
  }
  $(selectId).onchange=preview;
  preview();
}
function action(a,confirmed=false){if(signed&&['toggle','next','timer','tv','timer-display'].includes(a))enableBell();let t=current();if(a==='stack-visibility'&&signed&&t)return stackVisibility(t);if(a==='settle-all'&&t)return confirmAllPaid(t);if(a==='generate-settlements'&&t)return settlementReport(t);if(a==='prize-money'&&t)return openSettlement(t,false,null,true);if(a==='food-bill'&&t)return openSettlement(t,true);if(a==='settlement'&&t)return openSettlement(t);if(t&&signed&&(a==='schedule'||a==='edit-tournament'))return scheduleTournament(t,a==='edit-tournament');if(t&&a==='move-player')return seatDialog(t);if(t&&(a==='draw-tables'||a==='merge-tables'))return tableDialog(t,a==='merge-tables');if(a==='refresh-blinds'&&t)return refreshBlinds(t);if(a==='live-entry'&&t)return liveEntry(t);
if(signed&&t&&tournamentStatus(t)!=='past'){
  if(a==='live-addons')return liveAddons(t);
  if(a==='live-eliminate')return liveEliminate(t);
}
if(a==='logout'){leaderboardVisible=false;if(globalThis.GSPRCloud?.active)return location.reload();signed=false;sessionStorage.removeItem('gspr.admin');render()}if(a==='create'){view='create';render();return}if(a==='custom-create')return createLiveTournament();if(a==='demo'){const x={id:crypto.randomUUID(),name:'Sunday Deepstack · Demo',venue:'Georgia Study Poker Room',date:new Date().toLocaleDateString('en-CA'),buy:100,fee:10,stack:20000,minutes:20,every:4,breakmin:10,players:[],level:2,running:false,remaining:14*60+32};x.levels=structure(20,4,10);['Alex Morgan','Jordan Lee','Sam Parker','Casey Williams','Taylor Brooks','Jamie Chen','Riley Davis','Chris Patel'].forEach((name,i)=>x.players.push({id:crypto.randomUUID(),name,chips:[42000,31000,25000,20000,18000,14000,10000,0][i],out:i===7,entries:[{buy:100,fee:10,paid:i!==5,at:Date.now()}]}));db.tournaments.push(x);db.selected=x.id;save();render()}if(a==='timer'){if(!t)return toast('Open a tournament first.');timerReturnView=view;timerMode=true;tv=false;view='timer';render();return}if(a==='timer-display'){tv=!tv;render();return}if(a==='timer-structure'){if(t)modal('Blind schedule · '+esc(t.structureName||t.name),structureRows(t.levels),()=>{},'Done');return}if(a==='tv'){timerReturnView=view;timerMode=false;if(!t)return toast('Create a tournament first.');tv=true;view='overview';render();document.documentElement.requestFullscreen?.().catch(()=>{})}if(a==='exit-tv'){tv=false;timerMode=false;view=timerReturnView;if(document.fullscreenElement)document.exitFullscreen();render();return}if(!t)return;if(a==='duplicate')return duplicateLive(t.id);if(a==='finish')return finishEvent(t);if(a==='current-structure'||a==='back-to-event'){view=a==='back-to-event'||view==='tournament-structure'?'event':'tournament-structure';render();return}if(a==='save-structure')return editBlindStructure(null,false,{name:t.name+' structure',levels:t.levels,timing:t.timing});normalizeTournament(t);if(a==='purchase-settings')return purchaseSettings(t);if(a==='chip-counts')return chipCounts(t);if(a==='show-stacks'){t.showStacks=!t.showStacks;save();render();return}if(a==='toggle'){if(!signed||tournamentStatus(t)==='past')return;if(t.running){t.remaining=remaining(t);t.running=false}else{if(!t.remaining&&t.level===t.levels.length-1)return toast('The blind structure is complete.');delete t.podium;t.completedAt=null;t.startedAt??=Date.now();t.ends=Date.now()+t.remaining*1000;t.running=true;welcome(t)}save();render()}if(a==='next')return levelDialog(t);if(a==='select-players'){modal('Select players',playerSelection(t),d=>{const before=t.players.length;registerSelectedPlayers(t,d);if(!tv&&!timerMode)view='event';const added=t.players.length-before;toast(added+' new '+(added===1?'player':'players')+' registered · '+t.players.length+' total')},'Register players');bindPlayerSelection();return}if(a==='add'){modal('Add a player',`<button type="button" id="pick-saved">Select players from saved list</button>${tablePicker(t)}${field('Player name','name','','text','maxlength="60" placeholder="Full name"')}<label class="choice"><input type="checkbox" name="buyin" value="default" checked>Buy-in · ${money(t.buy)} + ${money(t.fee)} fee · ${fmt(t.stack)} chips</label><label>Payment status<select name="paid"><option value="yes">Paid</option><option value="no">Pending</option></select></label><p class="muted">Uses tournament setup. Rebuys and the optional add-on are tracked separately.</p>`,d=>{const name=d.get('name').trim();if(!name)return false;if(t.players.some(p=>p.name.toLowerCase()===name.toLowerCase())){toast('This player exists. Use Manage to add a rebuy.');return false}if(!t.sample)rememberPlayer(name);t.players.push({id:crypto.randomUUID(),name,table:selectedTable(t,d),chips:d.get('buyin')?t.stack:0,out:false,entries:d.get('buyin')?[purchase(t,'buyin',d.get('paid')==='yes')]:[]})},'Add player');$('#pick-saved').onclick=()=>{$('#modal').close();action('select-players')};return}if(a==='edit-level')return editClock(t)}
function manage(id,confirmed=false,intent=''){
  const t=normalizeTournament(current()),p=t.players.find(p=>p.id===id);let entries=p.entries.map(e=>({...e})),deletePlayer=false;
  modal('Manage '+esc(p.name),`${field('Player name','name',p.name,'text','maxlength="60"')}${field('Current chip count','chips',p.chips,'number','min="0"')}<label>Player status<select name="status"><option value="active" ${!p.out?'selected':''}>Playing</option><option value="out" ${p.out?'selected':''}>Eliminated</option></select></label><div class="purchase-grid"><div><h3>Buy-in</h3><label class="choice"><input type="checkbox" id="buyin-toggle" ${entries.some(e=>e.kind==='buyin')?'checked':''}>Initial entry</label><small id="initial-summary"></small></div><div><h3>Rebuys</h3><div class="row counter"><button type="button" id="entry-minus" aria-label="Remove rebuy">−</button><strong id="entry-count" aria-live="polite"></strong><button type="button" id="entry-plus" aria-label="Add rebuy">+</button></div><small>${money(t.rebuy)} · ${fmt(t.rebuyStack)} chips each</small></div><div><h3>One add-on</h3><label class="choice"><input type="checkbox" name="addon" id="addon-toggle">Select add-on</label><small>${money(t.addon)} · ${fmt(t.addonStack)} chips<br>One per player · select at add-on break</small></div></div><div id="purchase-total" class="demo" aria-live="polite"></div><h3>Purchase ledger</h3><div id="entry-ledger"></div><p class="muted">Changes apply on Save. Rebuys add chips; removing a purchase subtracts its issued chips, down to zero. Elimination retains the player’s buy-ins in the prize pool.</p>${canRemoveRegistration(t)?'<button type="button" id="remove-player" class="ghost">Remove registration and purchases</button>':''}<div id="entry-warning" class="error" role="status"></div>`,d=>{
    const name=d.get('name').trim();if(!name)return false;if(t.players.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase())){toast('Another player has this name.');return false}
    if(deletePlayer)return removeRegistration(t,p);
    if(current()!==t||!t.players.includes(p))return false;
    if(p.out&&entries.length&&d.get('status')==='active'&&!(Number(d.get('chips'))>0)){
      $('#entry-warning').textContent='Enter the restored chip stack or add a rebuy before returning to play.';
      return false;
    }
    if(rebuyClosed(t)&&entries.filter(e=>e.kind==='rebuy').length>p.entries.filter(e=>e.kind==='rebuy').length){toast('Rebuys closed after level '+t.rebuyThrough);return false}
    if(entries.filter(e=>e.kind==='addon').length>1)return false;
    if(entries.some(e=>e.kind==='addon')&&!p.entries.some(e=>e.kind==='addon')&&!addonAvailable(t)){toast('The add-on opens after level 5.');return false}
    if(p.out&&d.get('status')!=='out')delete p.table;
    if(!p.out&&d.get('status')==='out')speakEvent(t,name+' has been eliminated. Thank you for playing.');
    if(intent==='eliminate'||intent==='reinstate')delete p.inMoney;p.name=name;p.entries=entries;p.out=d.get('status')==='out';p.chips=p.out||!entries.length?0:Number(d.get('chips'));p.counted=Date.now();t.counted=Date.now();
  });
  const chips=$('#modal input[name="chips"]'),status=$('#modal select[name="status"]');
  function draw(){const initial=entries.find(e=>e.kind==='buyin'),rebuys=entries.filter(e=>e.kind==='rebuy'),addon=entries.find(e=>e.kind==='addon');
    $('#entry-count').textContent=String(rebuys.length);$('#entry-minus').disabled=!rebuys.length;$('#entry-plus').disabled=deletePlayer;$('#buyin-toggle').checked=!!initial;$('#buyin-toggle').disabled=deletePlayer;
    $('#initial-summary').textContent=initial?`${money(initial.buy)} · ${fmt(initial.chips)} chips`:'Removed';
    $('#addon-toggle').checked=!!addon;$('#addon-toggle').disabled=!entries.length||(!addon&&(!addonAvailable(t)||status.value==='out'));
    const total=entries.reduce((s,e)=>s+e.buy,0),fees=entries.reduce((s,e)=>s+e.fee,0);$('#purchase-total').textContent=`Total buy-ins: ${money(total)} + ${money(fees)} fees = ${money(total+fees)} · Collected: ${money(entries.reduce((s,e)=>s+(e.paid?e.buy+e.fee:(e.partialPaid||0)/100),0))}`;
    $('#entry-warning').textContent=deletePlayer?'Saving will remove this player and all their purchases. Cancel keeps the original record.':entries.length?'':'No purchases selected. The player stays listed as Not entered with zero chips.';
    $('#entry-ledger').innerHTML=entries.map((e,i)=>`<div class="entry-line"><small>${e.kind==='buyin'?'Buy-in':e.kind==='rebuy'?'Rebuy':'Add-on'} · ${money(e.buy)} + ${money(e.fee)} fee · ${fmt(e.chips)} chips</small><div class="row"><select aria-label="Purchase ${i+1} payment status" data-entry-paid="${i}">${e.partialPaid?'<option selected disabled>Partial $'+(e.partialPaid/100).toFixed(2)+'</option>':''}<option value="yes" ${e.paid?'selected':''}>Paid</option><option value="no" ${!e.paid&&!e.partialPaid?'selected':''}>Pending</option></select>${e.kind!=='buyin'?`<button type="button" data-entry-remove="${i}">Remove</button>`:''}</div></div>`).join('');
    document.querySelectorAll('[data-entry-paid]').forEach(input=>input.onchange=()=>{delete entries[+input.dataset.entryPaid].partialPaid;entries[+input.dataset.entryPaid].paid=input.value==='yes';draw()});document.querySelectorAll('[data-entry-remove]').forEach(button=>button.onclick=()=>remove(+button.dataset.entryRemove));
  }
  function remove(i){if(i<0||i>=entries.length)return;const [entry]=entries.splice(i,1);chips.value=String(Math.max(0,(+chips.value||0)-entry.chips));draw()}
  function add(kind){if(deletePlayer)return;if(kind==='addon'&&(entries.some(e=>e.kind==='addon')||!addonAvailable(t)||status.value==='out'))return;const e=purchase(t,kind);entries.push(e);chips.value=String((status.value==='out'?0:(+chips.value||0))+e.chips);status.value='active';draw()}
  $('#entry-minus').onclick=()=>remove(entries.map(e=>e.kind).lastIndexOf('rebuy'));$('#entry-plus').onclick=()=>add('rebuy');$('#addon-toggle').onchange=()=>{const i=entries.findIndex(e=>e.kind==='addon');if($('#addon-toggle').checked){if(i<0)add('addon')}else if(i>=0)remove(i)};
  $('#buyin-toggle').onchange=()=>{const i=entries.findIndex(e=>e.kind==='buyin');if($('#buyin-toggle').checked){if(i<0)add('buyin')}else if(i>=0)remove(i)};if($('#remove-player'))$('#remove-player').onclick=()=>{deletePlayer=true;entries=[];chips.value='0';draw()};status.onchange=draw;
  if(intent==='plus')add('rebuy');else if(intent==='minus')$('#entry-minus').onclick();else if(intent==='addon')$('#addon-toggle').click();else if(intent==='eliminate'){status.value='out';chips.value='0'}else if(intent==='reinstate'){status.value='active';chips.focus();chips.select()}draw();refreshPurchaseDialog=()=>{const owned=entries.some(e=>e.kind==='addon');$('#addon-toggle').disabled=deletePlayer||!entries.length||(!owned&&(!addonAvailable(t)||status.value==='out'));};
}
function breakDuration(seconds){
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(value=>String(value).padStart(2,'0')).join(':');
}
function updateBreakClock(t,rem){
  const onBreak=t.levels[t.level].break;
  const finished=tournamentStatus(t)==='past';
  let seconds=rem;
  let next=null;
  for(let i=t.level+1;i<t.levels.length;i++){
    if(t.levels[i].break){next=t.levels[i];break}
    seconds+=t.levels[i].seconds;
  }
  const paused=t.running?'':' · clock paused';
  $('#breaklabel').textContent=onBreak&&!finished?'Play resumes in':'Next break in';
  $('#breaktime').textContent=finished?'—':onBreak?breakDuration(rem):next?breakDuration(seconds):'—';
  $('#breakcaption').textContent=finished?'Tournament finished':onBreak?'On break'+paused:
    next?(next.seconds/60)+'-minute break'+paused:'No more scheduled breaks';
}
function tick(){updateOverviewClocks();const t=current();if(!t||(!signed&&!tv))return;const old=t.level;sync(t);announceMinute(t);refreshAddonControls(t);if(old!==t.level&&(tv||!['overview','earnings','structure','structure-detail','study'].includes(view)))return render();const rem=remaining(t);if($('#timer'))$('#timer').textContent=time(rem);if($('#progress'))$('#progress').style.width=Math.min(100,rem/t.levels[t.level].seconds*100)+'%';if($('#event-time')){const [label,value]=tournamentCountdown(t);$('#event-label').textContent=label;$('#event-time').textContent=value}if($('#wallclock'))$('#wallclock').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});if($('#breaktime'))updateBreakClock(t,rem);if($('#runstatus'))$('#runstatus').textContent=t.running?'● LIVE':rem===0?'COMPLETE':'PAUSED'}
window.addEventListener('storage',e=>{if(!globalThis.GSPRCloud?.active&&e.key===key){try{db=JSON.parse(e.newValue);render()}catch{}}});setInterval(tick,1000);render();
