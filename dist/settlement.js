// Cash values stay in integer cents until display. The chip comparison is informational.
// Probability of each unordered set of finishers, then each next player.
function icmShares(stacks,ladder){
  const n=stacks.length;
  if(!n||n>16||stacks.some(v=>!Number.isFinite(v)||v<=0))return [];
  const equity=Array(n).fill(0),prob=new Float64Array(1<<n);
  prob[0]=1;
  for(let mask=0;mask<prob.length-1;mask++){
    if(!prob[mask])continue;
    let left=0,place=0;
    for(let i=0;i<n;i++)if(mask&(1<<i))place++;else left+=stacks[i];
    if(place>=ladder.length)continue;
    for(let i=0;i<n;i++)if(!(mask&(1<<i))){
      const p=prob[mask]*stacks[i]/left;
      equity[i]+=p*ladder[place];
      prob[mask|(1<<i)]+=p;
    }
  }
  return equity;
}
function allocateCents(pool,shares){
  const exact=shares.map(v=>pool*v/100),amounts=exact.map(Math.floor);
  const order=exact.map((v,i)=>i).sort((a,b)=>(exact[b]-amounts[b])-(exact[a]-amounts[a]));
  const left=pool-amounts.reduce((a,b)=>a+b,0);
  for(const i of order.slice(0,left))amounts[i]++;
  return amounts;
}
function settlementData(t, places = [], deal=t.deal) {
  const cents = n => Math.round(Number(n || 0) * 100);
  const rows = t.players.map(p => {
    const entries = p.entries;
    const total = f => entries.reduce((sum,e)=>sum+f(e),0);
    const amount = kind => total(e=>e.kind===kind?cents(e.buy):0);
    const fees = total(e=>cents(e.fee));
    const buys = total(e=>cents(e.buy));
    const paid = total(e=>e.paid?cents(e.buy)+cents(e.fee):0);
    const bought = total(e=>Number(e.chips));
    const end = p.out ? 0 : Number(p.chips);
    const delta = end-bought;
    return {id:p.id,name:p.name,entered:entries.length>0,initial:amount('buyin'),
      rebuys:entries.filter(e=>e.kind==='rebuy').length,rebuy:amount('rebuy'),addon:amount('addon'),
      fees,buys,cost:buys+fees,paid,bought,end,delta,chipValue:t.stack?Math.round(delta*cents(t.buy)/t.stack):0};
  });
  const sum = key => rows.reduce((n,r)=>n+r[key],0);
  const pool = sum('buys');
  const eligible = rows.filter(r=>r.entered);
  const mode=deal?.mode||'percent';
  const active=eligible.filter(r=>t.players.some(p=>p.id===r.id&&!p.out));
  const ladder=deal?.ladder||(eligible.length>=3?[50,30,20]:eligible.length===2?[60,40]:[100]);
  const good=Array.isArray(ladder)&&ladder.length>0&&ladder.length<=eligible.length&&
    ladder.every(v=>Number.isFinite(v)&&v>0)&&Math.abs(ladder.reduce((a,b)=>a+b,0)-100)<1e-7;
  const unique=places.length>0&&new Set(places).size===places.length&&places.every(id=>eligible.some(r=>r.id===id));
  let shares=[],error='';
  if(mode==='equal'){
    if(unique)shares=places.map(()=>100/places.length);
  }else if(!good)error='Enter positive prize percentages totaling 100%.';
  else if(mode==='icm'){
    if(!active.length||active.length>16||ladder.length>active.length)error='ICM requires 1–16 active players and no more prizes than active players.';
    else if(places.length!==active.length||!active.every(r=>places.includes(r.id)))error='Use every active player for ICM.';
    else{
      shares=icmShares(places.map(id=>active.find(r=>r.id===id).end),ladder);
      if(!shares.length)error='Update stacks first. Every active player needs a positive stack.';
    }
  }else if(mode==='percent')shares=ladder;
  const valid=unique&&shares.length===places.length&&!error;
  if(!valid&&!error)error='Choose a different player for each payout.';
  const prizes=valid?allocateCents(pool,shares):[];
  for(const r of rows){
    r.place=valid?places.indexOf(r.id)+1:0;
    r.prize=prizes[r.place-1]||0;
    r.net=r.prize-r.cost;
    r.due=r.net+r.paid;
  }
  const receive=rows.reduce((n,r)=>n+Math.max(0,r.due),0);
  const collect=rows.reduce((n,r)=>n+Math.max(0,-r.due),0);
  return {mode,active,ladder,error,rows,eligible,valid,shares,prizes,receive,collect,sum,pool,unallocated:pool-sum('prize')};
}

function openSettlement(t){
  if(!signed||!t)return;
  sync(t);
  if(tournamentStatus(t)!=='past')return toast('Tournament is not finished yet.');
  normalizeTournament(t);
  const dialog=document.createElement('dialog');
  dialog.className='settlement';
  document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();
  const cash=n=>money(n/100);
  const signedCash=n=>n<0?'−'+cash(-n):cash(n);
  const query=sel=>dialog.querySelector(sel);
  const data=settlementData(t,t.podium);
  const title=`<div class="row between"><div><small>GSPR · COMPLETED</small><h2>${esc(t.name)} · Settlement</h2></div><button type="button" data-close>Close</button></div>`;
  const closeButton=()=>query('[data-close]').onclick=()=>dialog.close();
  function choose(){
    const active=data.active;
    let selected=t.podium?.slice()||active.slice().sort((a,b)=>b.end-a.end).map(r=>r.id);
    const initial=t.deal?.mode||'percent';
    dialog.innerHTML=title+`<h3>Choose a payout method</h3>
    <form><label>Split the prize pool<select name="method">
      <option value="percent">Custom percentages</option><option value="equal">Equal chop</option><option value="icm">ICM · remaining stacks</option>
    </select></label>
    <label id="ladder">Prize percentages in finishing order<input name="ladder" value="${esc(data.ladder.join(', '))}" placeholder="50, 30, 20"></label>
    <label id="count">Players sharing the pot<select name="count">${data.eligible.map((r,i)=>'<option>'+(i+1)+'</option>').join('')}</select></label>
    <p class="muted" id="help"></p><div id="winners"></div><div id="projection" aria-live="polite"></div>
    <p role="alert" class="warn"></p><button class="primary" type="submit">Save &amp; generate settlement</button></form>`;
    closeButton();
    const form=query('form'),f=form.elements;
    f.namedItem("method").value=initial;
    f.count.value=String(Math.max(1,selected.length));
    let draft;
    function refresh(){
      const mode=f.namedItem("method").value;
      const ladder=f.ladder.value.split(',').map(x=>Number(x.trim().replace(/%$/,'')));
      const places=mode==='icm'?active.map(r=>r.id):Array.from(form.querySelectorAll('[name=place]'),s=>s.value);
      const deal={mode,ladder:mode==='equal'?data.ladder:ladder};
      draft=settlementData(t,places,deal);
      draft.deal=deal;draft.places=places;
      query('[role=alert]').textContent=draft.error;
      query('[type=submit]').disabled=!draft.valid;
      query('#projection').innerHTML=draft.valid?'<h3>Preview · '+cash(draft.pool)+'</h3>'+places.map((id,i)=>{
        const r=data.eligible.find(x=>x.id===id);
        return '<div class="row between"><span>'+esc(r.name)+(mode==='icm'?' · '+fmt(r.end)+' chips':'')+'</span><strong>'+cash(draft.prizes[i])+'</strong></div>';
      }).join(''):'';
    }
    function rebuild(){
      const mode=f.namedItem("method").value;
      query('#count').hidden=mode!=='equal';
      query('#ladder').hidden=mode==='equal';
      query('#help').textContent=mode==='icm'?'ICM estimates each active player’s share using final stacks and the remaining prize percentages. Verify stacks before saving.':mode==='equal'?'Choose everyone in the chop. Any extra cents go in selection order.':'Enter percentages separated by commas. Check the order before saving. New results initially list players by stack size.';
      const n=mode==='icm'?0:mode==='equal'?+f.count.value:Math.min(data.eligible.length,f.ladder.value.split(',').length);
      query('#winners').innerHTML=Array.from({length:n},(_,i)=>`<label>${mode==='equal'?'Recipient':'Place'} ${i+1}<select required name="place"><option value="">Select player</option>${data.eligible.map(r=>`<option value="${esc(r.id)}" ${selected[i]===r.id?'selected':''}>${esc(r.name)} · ${fmt(r.end)} chips</option>`).join('')}</select></label>`).join('');
      refresh();
    }
    f.namedItem("method").onchange=f.count.onchange=f.ladder.oninput=rebuild;
    query('#winners').onchange=()=>{selected=new FormData(form).getAll('place');refresh()};
    form.onsubmit=e=>{
      e.preventDefault();
      if(!db.tournaments.includes(t)||tournamentStatus(t)!=='past'){
        query('[role=alert]').textContent='Tournament changed. Reopen Settlement.';return;
      }
      refresh();
      if(!draft.valid)return;
      t.podium=draft.places;t.deal=draft.deal;
      save();sheet();
    };
    rebuild();
  }
  function sheet(){
    const d=settlementData(t,t.podium), sum=d.sum;
    const columns=['Player','Place','Buy-in','Rebuys','Rebuy cost','Add-on','Fees','Total cost','Paid','Chips bought','Chips left','Net chips','Chip value Δ','Prize','Net result','Settlement'];
    const cells=r=>[r.name,r.place?(d.mode==='percent'?r.place:d.mode==='equal'?'Chop':'ICM'):'—',cash(r.initial),r.rebuys,cash(r.rebuy),cash(r.addon),cash(r.fees),cash(r.cost),cash(r.paid),fmt(r.bought),fmt(r.end),fmt(r.delta),signedCash(r.chipValue),cash(r.prize),signedCash(r.net),r.due>0?'Receive '+cash(r.due):r.due<0?'Owe '+cash(-r.due):'Settled'];
    const totals=['Totals','',cash(sum('initial')),sum('rebuys'),cash(sum('rebuy')),cash(sum('addon')),cash(sum('fees')),cash(sum('cost')),cash(sum('paid')),fmt(sum('bought')),fmt(sum('end')),fmt(sum('delta')),signedCash(sum('chipValue')),cash(sum('prize')),signedCash(sum('net')),''];
    const lines=d.rows.sort((a,b)=>(a.place||Infinity)-(b.place||Infinity)).map(cells);
    const row=(values,tag='td')=>'<tr>'+values.map(v=>`<${tag}>${esc(v)}</${tag}>`).join('')+'</tr>';
    const reconciliation='Collected '+cash(sum('paid'))+' + to collect '+cash(d.collect)+' = to pay '+cash(d.receive)+' + fees '+cash(sum('fees'))+' + unallocated '+cash(d.unallocated);
    dialog.innerHTML=title+`<div class="settle-grid">${[['Prize pool',cash(d.pool)],['Chips purchased',fmt(sum('bought'))],['Chips left',fmt(sum('end'))],['To pay / collect',cash(d.receive)+' / '+cash(d.collect)]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
      <h3>In the money · ${d.mode==='icm'?'ICM ('+d.ladder.join(' / ')+'%)':d.mode==='equal'?'Equal chop':'Percentages'}</h3><div class="settle-grid">${d.rows.filter(r=>r.place).map(r=>`<div><small>${d.mode==='percent'?'#'+r.place+' · ':''}${+d.shares[r.place-1].toFixed(3)}%</small><strong>${esc(r.name)} · ${cash(r.prize)}</strong></div>`).join('')}</div>
      ${d.unallocated?'<p class="warn">Fewer than three entrants. Unfilled prize shares remain unallocated. Review before paying.</p>':''}
      ${sum('delta')?'<p class="warn">Ending stacks differ from chips purchased by '+fmt(sum('delta'))+' chips. Check final counts under Update stacks.</p>':''}
      <div class="row between"><h3>Player settlement sheet</h3><div class="row"><button data-edit>Change payout method</button><button data-print>Print / PDF</button><button class="primary" data-export>Export CSV</button></div></div>
      <div class="tablewrap"><table><thead>${row(columns,'th')}</thead><tbody>${lines.map(l=>row(l)).join('')}</tbody><tfoot>${row(totals)}</tfoot></table></div>
      <p>${reconciliation}</p><small>Net result = prize − purchases and fees. Settlement subtracts only unpaid costs and assumes no prizes have been paid yet. Chip value uses ${cash(Math.round(t.buy*100))} per ${fmt(t.stack)} chips for comparison only. It is excluded from payouts.</small>`;
    closeButton();
    query('[data-edit]').onclick=choose;
    query('[data-print]').onclick=()=>window.print();
    query('[data-export]').onclick=()=>{
      const quote=v=>{
        let s=String(v);
        if(typeof v==='string'&&/^\s*[=+@-]/.test(s))s="'"+s;
        return '"'+s.replaceAll('"','""')+'"';
      };
      const csv=[[t.name],['Method',d.mode,d.mode==='equal'?'Equal shares':d.ladder.join(' / ')+'%'],columns,...lines,totals,[reconciliation]].map(line=>line.map(quote).join(',')).join('\r\n');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
      a.download='GSPR-settlement-'+t.id+'.csv';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
  }
  if(!data.eligible.length){
    dialog.innerHTML=title+'<p>No purchases recorded. There is no prize pool to settle.</p>';closeButton();
  }else if(data.valid)sheet();
  else choose();
  dialog.showModal();
}
if(typeof module!=='undefined')module.exports=settlementData;
