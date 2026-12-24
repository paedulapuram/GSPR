// Cash values stay in integer cents until display. The chip comparison is informational.
function settlementData(t, places = []) {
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
  const shares = eligible.length>=3?[50,30,20]:eligible.length===2?[50,30]:eligible.length?[50]:[];
  const prizes = shares.map(p=>Math.round(pool*p/100));
  if(shares.length===3)prizes[0]=pool-prizes[1]-prizes[2];
  const valid = eligible.length>0 && places.length===shares.length &&
    new Set(places).size===places.length && places.every(id=>eligible.some(r=>r.id===id));
  for(const r of rows){
    r.place=valid?places.indexOf(r.id)+1:0;
    r.prize=prizes[r.place-1]||0;
    r.net=r.prize-r.cost;
    r.due=r.net+r.paid;
  }
  const receive=rows.reduce((n,r)=>n+Math.max(0,r.due),0);
  const collect=rows.reduce((n,r)=>n+Math.max(0,-r.due),0);
  return {rows,eligible,valid,shares,prizes,receive,collect,sum,pool,unallocated:pool-sum('prize')};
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
    dialog.innerHTML=title+`<h3>Confirm finishing positions</h3><p>Choose the official results, including eliminated players. Chip stacks do not determine finishing order.</p>
    <form>${data.shares.map((share,i)=>`<label>Place ${i+1} · ${share}% · ${cash(data.prizes[i])}
      <select required name="place"><option value="">Select player</option>${data.eligible.map(r=>`<option value="${esc(r.id)}" ${t.podium?.[i]===r.id?'selected':''}>${esc(r.name)} · ${fmt(r.end)} chips</option>`).join('')}</select></label>`).join('')}
      <div role="alert" class="error"></div><button class="primary">Save &amp; generate settlement</button></form>`;
    closeButton();
    query('form').onsubmit=e=>{
      e.preventDefault();
      const places=new FormData(e.target).getAll('place');
      if(!db.tournaments.includes(t)||tournamentStatus(t)!=='past'){
        query('[role=alert]').textContent='Tournament changed. Close and reopen Settlement.';return;
      }
      if(!settlementData(t,places).valid){
        query('[role=alert]').textContent='Choose a different player for each place.';return;
      }
      t.podium=places;
      save();
      sheet();
    };
  }
  function sheet(){
    const d=settlementData(t,t.podium), sum=d.sum;
    const columns=['Player','Place','Buy-in','Rebuys','Rebuy cost','Add-on','Fees','Total cost','Paid','Chips bought','Chips left','Net chips','Chip value Δ','Prize','Net result','Settlement'];
    const cells=r=>[r.name,r.place||'—',cash(r.initial),r.rebuys,cash(r.rebuy),cash(r.addon),cash(r.fees),cash(r.cost),cash(r.paid),fmt(r.bought),fmt(r.end),fmt(r.delta),signedCash(r.chipValue),cash(r.prize),signedCash(r.net),r.due>0?'Receive '+cash(r.due):r.due<0?'Owe '+cash(-r.due):'Settled'];
    const totals=['Totals','',cash(sum('initial')),sum('rebuys'),cash(sum('rebuy')),cash(sum('addon')),cash(sum('fees')),cash(sum('cost')),cash(sum('paid')),fmt(sum('bought')),fmt(sum('end')),fmt(sum('delta')),signedCash(sum('chipValue')),cash(sum('prize')),signedCash(sum('net')),''];
    const lines=d.rows.sort((a,b)=>(a.place||4)-(b.place||4)).map(cells);
    const row=(values,tag='td')=>'<tr>'+values.map(v=>`<${tag}>${esc(v)}</${tag}>`).join('')+'</tr>';
    const reconciliation='Collected '+cash(sum('paid'))+' + to collect '+cash(d.collect)+' = to pay '+cash(d.receive)+' + fees '+cash(sum('fees'))+' + unallocated '+cash(d.unallocated);
    dialog.innerHTML=title+`<div class="settle-grid">${[['Prize pool',cash(d.pool)],['Chips purchased',fmt(sum('bought'))],['Chips left',fmt(sum('end'))],['To pay / collect',cash(d.receive)+' / '+cash(d.collect)]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
      <h3>In the money</h3><div class="settle-grid">${d.rows.filter(r=>r.place).map(r=>`<div><small>#${r.place} · ${d.shares[r.place-1]}%</small><strong>${esc(r.name)} · ${cash(r.prize)}</strong></div>`).join('')}</div>
      ${d.unallocated?'<p class="warn">Fewer than three entrants. Unfilled prize shares remain unallocated. Review before paying.</p>':''}
      ${sum('delta')?'<p class="warn">Ending stacks differ from chips purchased by '+fmt(sum('delta'))+' chips. Check final counts under Update stacks.</p>':''}
      <div class="row between"><h3>Player settlement sheet</h3><div class="row"><button data-edit>Change places</button><button data-print>Print / PDF</button><button class="primary" data-export>Export CSV</button></div></div>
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
      const csv=[[t.name],columns,...lines,totals,[reconciliation]].map(line=>line.map(quote).join(',')).join('\r\n');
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
