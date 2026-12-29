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
    const paid = total(e=>e.paid?cents(e.buy)+cents(e.fee):(e.partialPaid||0));
    const bought = total(e=>Number(e.chips));
    const end = p.out ? 0 : Number(p.chips);
    const delta = end-bought;
    return {id:p.id,name:p.name,entered:entries.length>0,buyInCount:entries.filter(e=>e.kind==='buyin').length,initial:amount('buyin'),
      rebuys:entries.filter(e=>e.kind==='rebuy').length,rebuy:amount('rebuy'),addonCount:entries.filter(e=>e.kind==='addon').length,addon:amount('addon'),
      fees,buys,cost:buys+fees,paid,foodCollected:p.foodCollected||0,bought,end,delta,chipValue:t.stack?Math.round(delta*cents(t.buy)/t.stack):0};
  });
  const sum = key => rows.reduce((n,r)=>n+r[key],0);
  const pool = sum('buys');
  const eligible = rows.filter(r=>r.entered);
  const mode=deal?.mode==='standard'?'percent':deal?.mode||'percent';
  const active=eligible.filter(r=>t.players.some(p=>p.id===r.id&&!p.out));
  const ladder=deal?.ladder||(eligible.length>=3?[50,30,20]:eligible.length===2?[60,40]:[100]);
  const good=Array.isArray(ladder)&&ladder.length>0&&ladder.length<=eligible.length&&
    ladder.every(v=>Number.isFinite(v)&&v>0)&&Math.abs(ladder.reduce((a,b)=>a+b,0)-100)<1e-7;
  const unique=places.length>0&&new Set(places).size===places.length&&places.every(id=>eligible.some(r=>r.id===id));
  let shares=[],error='';
  const amounts=deal?.amounts||[];
  if(mode==='amount'){
    if(!unique||amounts.length!==places.length||!amounts.every(n=>Number.isSafeInteger(n)&&n>0)||amounts.reduce((a,b)=>a+b,0)!==pool)
      error='Select distinct players and allocate the exact prize pool in dollars.';
    else shares=amounts.map(n=>100*n/pool);
  }else if(mode==='equal'){
    if(unique)shares=places.map(()=>100/places.length);
  }else if(!good)error='Enter positive prize percentages totaling 100%.';
  else if(mode==='icm'){
    if(!unique||places.length>16||ladder.length>places.length)error='ICM requires 1–16 active players and no more prizes than active players.';
    else if((!deal.selectedOnly&&places.length!==active.length)||!places.every(id=>active.some(r=>r.id===id)))error='Select active players for ICM.';
    else{
      shares=icmShares(places.map(id=>active.find(r=>r.id===id).end),ladder);
      if(!shares.length)error='Update stacks first. Every active player needs a positive stack.';
    }
  }else if(mode==='percent')shares=ladder;
  const food=deal?.food??(deal===t.deal?t.foodBill:null);
  let bill=0,participants=0;
  for(const r of rows){
    const entry=food?.find(x=>x.id===r.id);
    r.foodPaid=entry?.paid??0;
    r.sharing=!!entry?.sharing;
    r.manualShare=r.sharing?entry?.share??null:null;
    if(r.manualShare!==null&&(!Number.isSafeInteger(r.manualShare)||r.manualShare<0))error='Check the food shares.';
    if(!Number.isSafeInteger(r.foodPaid)||r.foodPaid<0)error='Enter valid food purchases.';
    bill+=r.foodPaid;
    if(r.sharing)participants++;
  }
  if(food&&(!Number.isSafeInteger(bill)||bill<=0||!participants))error='Enter food purchases and select at least one person to share the bill.';
  const automatic=rows.filter(r=>r.sharing&&r.manualShare===null).length;
  const remainder=bill-rows.reduce((n,r)=>n+(r.manualShare??0),0);
  if(remainder<0||(!automatic&&remainder>0&&participants))error='Food shares must match the bill. Clear a share to split the remaining balance automatically.';
  const available=Math.max(0,remainder);
  let index=0;
  for(const r of rows){
    r.foodShare=!r.sharing?0:r.manualShare??(Math.floor(available/automatic)+(index++<available%automatic?1:0));
    r.adjustment=r.foodPaid-r.foodShare;
  }
  const foodError=error;
  const valid=unique&&shares.length===places.length&&!error;
  if(!valid&&!error)error='Choose a different player for each payout.';
  const prizes=valid?(mode==='amount'?amounts:allocateCents(pool,shares)):[];
  for(const r of rows){
    r.place=valid?places.indexOf(r.id)+1:0;
    r.prize=prizes[r.place-1]||0;
    r.net=r.prize-r.cost;
    r.totalCost=r.cost+r.foodShare;
    // A buyer's own share is already covered by spending at the vendor.
    r.covered=r.paid+r.foodCollected;
    r.ownFoodCredit=Math.min(r.foodPaid,r.foodShare);
    r.purchasePending=Math.max(0,r.totalCost-r.covered-r.ownFoodCredit);
    r.purchaseNet=r.prize-r.totalCost+r.covered;
    r.foodReimbursement=Math.max(0,r.foodPaid-r.foodShare);
    r.beforeTransfers=r.purchaseNet+r.ownFoodCredit+r.foodReimbursement;
    const transfer=t.transfers?.find(x=>x.id===r.id);
    r.received=transfer?.received||0;
    r.sent=transfer?.sent||0;
    r.due=r.beforeTransfers+r.sent-r.received;
  }
  const receive=rows.reduce((n,r)=>n+Math.max(0,r.due),0);
  const collect=rows.reduce((n,r)=>n+Math.max(0,-r.due),0);
  return {foodError,bill,participants,mode,active,ladder,error,rows,eligible,valid,shares,prizes,receive,collect,sum,pool,unallocated:pool-sum('prize')};
}

function openSettlement(t,foodOnly=false,purchase=null,prizesOnly=false,nominee=null){
  if(!signed||!t)return;
  sync(t);
  if(!foodOnly&&tournamentStatus(t)!=='past')return toast('Tournament is not finished yet.');
  normalizeTournament(t);
  const dialog=document.createElement('dialog');
  dialog.className='settlement';
  document.body.append(dialog);
  dialog.onclose=()=>{dialog.remove();if(!tv&&['overview','event','players','event-settlement'].includes(view))render()};
  const cash=n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
  const signedCash=n=>n<0?'−'+cash(-n):cash(n);
  const query=sel=>dialog.querySelector(sel);
  let data=settlementData(t,t.podium);
  const title=`<div class="row between"><div><small>GSPR · ${foodOnly?"SETTLEMENT":"COMPLETED "+esc(t.finishReason||"")}</small><h2>${esc(t.name)} · ${foodOnly?"Food bill":prizesOnly?"Prize Money":"Settlement"}</h2></div><button type="button" data-close>Close</button></div>`;
  const closeButton=()=>query('[data-close]').onclick=()=>dialog.close();
  function choose(){
    const active=data.active;
    const standard=data.eligible.length>=3?[50,30,20]:data.eligible.length===2?[60,40]:[100];
    const starting=active.slice().sort((a,b)=>b.end-a.end).map(r=>r.id);
    const flagged=t.players.filter(p=>p.inMoney&&p.entries.length).map(p=>p.id);
    const chosen=t.podium?.slice()||[...new Set([...flagged,...starting])];
    if(nominee&&!chosen.includes(nominee))chosen.unshift(nominee);
    else if(nominee&&!t.podium)chosen.unshift(...chosen.splice(chosen.indexOf(nominee),1));
    const fixed=t.deal?.mode==='standard'||!t.deal;
    let method=fixed?'standard':t.deal.mode==='amount'?'amount':t.deal.mode==='icm'?'icm':'custom';
    const fixedIds=fixed||nominee?chosen.slice():starting.slice();
    const customIds=chosen.slice();
    const values=t.deal?.mode==='percent'?data.ladder.slice():standard.slice();
    const dollars=(t.deal?.amounts||[]).map(n=>(n/100).toFixed(2));
    const icmDefault=active.length>=3?[50,30,20]:active.length===2?[60,40]:[100];
    const methods=[['standard','Finishing positions',standard.join('% / ')+'%'],['custom','Player percentages','Custom or equal split'],['amount','Specific amounts','Exact dollars per player'],['icm','ICM','By remaining stacks']];
    dialog.innerHTML=title+`<h3>Split the ${cash(data.pool)} prize pool</h3>
    <form novalidate><div class="deal-options" role="group" aria-label="Choose one payout method">
    ${methods.map(([id,name,hint])=>`<label><input type="checkbox" name="payout" value="${id}" ${id===method?'checked':''}><span>${name}<small>${hint}</small></span></label>`).join('')}</div>
    <div id="custom-controls"><label>Number of recipients<select name="count">${data.eligible.map((_,i)=>'<option>'+(i+1)+'</option>').join('')}</select></label>
    <label class="equal-option"><input type="checkbox" name="equal" ${t.deal?.mode==='equal'?'checked':''}> Divide equally</label></div>
    <label id="ladder">Remaining prize percentages in order<input name="ladder" value="${esc((method==='icm'?data.ladder:icmDefault).join(', '))}"></label>
    <p class="muted" id="help"></p><div id="winners"></div><strong id="total"></strong>
    <section id="food-panel">
    <label class="equal-option"><input type="checkbox" name="food" ${(foodOnly||data.bill)?'checked':''}> Include food bill</label>
    <div id="food-fields">
      <div class="buyer-picker"><label>Who purchased the food?<select name="buyer"><option value="">Select a player</option>${data.rows.map((r,i)=>`<option value="${i}">${esc(r.name)}</option>`).join('')}</select></label>
      <label>Amount paid ($)<input name="buyerAmount" type="number" min="0" step="0.01" placeholder="0.00" disabled></label></div>
      <p>Enter each buyer’s total once. Selecting another buyer keeps earlier payments. Check everyone sharing the bill, including buyers who ate.</p>
      <p>Leave shares blank to split the balance evenly, or enter individual amounts. Extra cents go to the first automatic shares in roster order.</p>
      <div class="food-line"><b>Share · Player</b><b>Paid ($)</b><b>Food share ($)</b><b>Adjustment</b></div>
      ${data.rows.map(r=>`<div class="food-line"><label><input type="checkbox" name="sharing" value="${esc(r.id)}" ${(data.bill?r.sharing:foodOnly||r.entered)?'checked':''}>${esc(r.name)}</label>
      <input aria-label="Food paid by ${esc(r.name)}" type="number" min="0" step="0.01" name="foodPaid" placeholder="0.00" value="${r.foodPaid?(r.foodPaid/100).toFixed(2):''}">
      <input aria-label="Food share for ${esc(r.name)}" name="foodShare" type="number" min="0" step="0.01" value="${r.manualShare===null?'':(r.manualShare/100).toFixed(2)}">
      <b data-adjust></b></div>`).join('')}
      <p id="food-summary"></p>
    </div></section>
    <div id="projection"  aria-live="polite"></div><div role="alert" class="warn"></div>
    <button class="primary" type="submit">Preview settlement</button></form>`;
    closeButton();
    const form=query('form'),f=form.elements;
    if(prizesOnly)query('#food-panel').hidden=true;
    f.count.value=String(Math.max(1,t.podium?.length||chosen.length||standard.length));
    let draft;
    function refresh(){
      const amounts=method==='amount';
      const custom=method==='custom',equal=custom&&f.equal.checked;
      const mode=equal?'equal':custom?'percent':method;
      const places=new FormData(form).getAll('place');
      const ladder=method==='icm'?f.ladder.value.split(',').map(v=>Number(v.trim().replace(/%$/,''))):
        custom&&!equal?new FormData(form).getAll('share').map(Number):standard;
      const total=ladder.reduce((a,b)=>a+b,0);
      query('#total').textContent=equal?'Equal split · '+(100/places.length).toFixed(3)+'% each':
        'Total · '+(Number.isFinite(total)?+total.toFixed(6):'—')+'% of 100%';
      const deal={mode,ladder,...(mode==='icm'?{selectedOnly:true}:{})};
      const entries=new FormData(form);
      const toCents=value=>Math.round(Number(value)*100);
      if(amounts){
        deal.amounts=entries.getAll('dollars').map(toCents);
        query('#total').textContent='Allocated '+cash(deal.amounts.reduce((a,b)=>a+b,0))+' of '+cash(data.pool);
      }
      const food=f.food.checked;
      query('#food-fields').hidden=!food;
      const payments=query('#food-fields').querySelectorAll('[name=foodPaid]');
      payments.forEach(input=>input.disabled=!food);
      const shareFields=form.querySelectorAll('[name=foodShare]');
      const buyer=f.buyer.value;
      f.buyerAmount.disabled=!food||buyer==='';
      if(buyer!==''&&document.activeElement!==f.buyerAmount)f.buyerAmount.value=payments[buyer].value;
      const sharing=new Set(entries.getAll('sharing'));
      shareFields.forEach((el,i)=>el.disabled=!food||!sharing.has(data.rows[i].id));
      if(food){
        deal.food=data.rows.map((r,i)=>({id:r.id,sharing:sharing.has(r.id),paid:toCents(payments[i].value),
          share:sharing.has(r.id)&&shareFields[i].value!==''?toCents(shareFields[i].value):null}));
      }
      if(prizesOnly&&food)deal.food=t.deal?.food??t.foodBill;
      if(foodOnly){
        const review=settlementData(t,[],{mode:'equal',food:deal.food});
        const issue=food&&review.foodError;
        const invalid=query('#food-panel').querySelector('input:invalid');
        query('[role=alert]').textContent=invalid?.validationMessage||issue||'';
        query('[type=submit]').disabled=!!(invalid||issue);
        draft=review;
        draft.deal=deal;
      }else draft=settlementData(t,places,deal);
      if(food){
        shareFields.forEach((el,i)=>el.placeholder=(draft.rows[i].foodShare/100).toFixed(2));
        query('#food-summary').textContent='Bill '+cash(draft.bill)+' · '+draft.participants+' sharing'+' · Shares '+cash(draft.sum('foodShare'))+' · Unassigned '+signedCash(draft.bill-draft.sum('foodShare'));
        form.querySelectorAll('[data-adjust]').forEach((el,i)=>{
          const n=draft.rows[i].adjustment;
          el.textContent=(n>0?'+':'')+signedCash(n);
        });
      }
      if(foodOnly)return;
      draft.deal=deal;draft.places=places;
      const problems=[];
      const invalid=[...form.querySelectorAll(':invalid')].filter(el=>el.matches('input,select')&&!el.disabled);
      for(const el of invalid){
        const label=el.getAttribute('aria-label')||el.closest('label')?.firstChild?.textContent||el.name;
        problems.push(label+' — '+el.validationMessage);
      }
      if(!places.length)problems.push('Choose at least one recipient.');
      if(places.includes(''))problems.push('Choose a player for each place or reduce the recipient count.');
      if(new Set(places.filter(Boolean)).size<places.filter(Boolean).length)problems.push('A player is listed twice. Select each recipient only once.');
      if(amounts){
        const left=data.pool-deal.amounts.reduce((a,b)=>a+b,0);
        if(left)problems.push((left>0?'Still to allocate ':'Over the prize pool by ')+cash(Math.abs(left))+'.');
      }
      if(draft.error)problems.push(draft.error);
      draft.error=[...new Set(problems)].join(' ');
      draft.valid=draft.valid&&!draft.error;
      query('[role=alert]').textContent=draft.error;
      query('[type=submit]').textContent=prizesOnly?'Save prize money':'Preview settlement';
      query('#projection').innerHTML=draft.valid?'<h3>Preview · '+cash(draft.pool)+'</h3>'+places.map((id,i)=>{
        const r=data.eligible.find(x=>x.id===id);
        return '<div class="row between"><span>'+esc(r.name)+(mode==='icm'?' · '+fmt(r.end)+' chips':'')+'</span><strong>'+cash(draft.prizes[i])+'</strong></div>';
      }).join(''):'';
    }
    function rebuild(){
      const amounts=method==='amount',custom=method==='custom'||amounts,icm=method==='icm';
      f.equal.closest('label').hidden=amounts;
      query('#custom-controls').hidden=!custom;
      query('#ladder').hidden=!icm;
      query('#help').textContent=icm?'Select the active players in the deal. Excluded players receive zero. Verify stacks and remaining prizes.'+
        (data.sum('delta')?' Warning: ending stacks differ from purchases by '+fmt(data.sum('delta'))+' chips.':''):
        amounts?'Enter the exact dollar payout for each recipient.':custom?(f.equal.checked?'Select everyone in the chop. Extra cents go in selection order.':'Pick each player once and enter their percentage. Shares must total 100%.'):
        'Confirm the official finishing order. Initial suggestions use stack size.';
      const n=icm?0:custom?+f.count.value:standard.length;
      const selected=custom?customIds:fixedIds;
      query('#winners').innerHTML=icm?active.map(r=>`<label class="choice"><input type="checkbox" name="place" value="${esc(r.id)}" ${t.deal?.mode!=='icm'||chosen.includes(r.id)?'checked':''}>${esc(r.name)} · ${fmt(r.end)} chips</label>`).join(''):Array.from({length:n},(_,i)=>`<div class="deal-player"><label>${custom?'Recipient '+(i+1):['1st','2nd','3rd'][i]+' place · '+standard[i]+'%'}<select required name="place"><option value="">Select player</option>${data.eligible.map(r=>`<option value="${esc(r.id)}" ${selected[i]===r.id?'selected':''}>${esc(r.name)} · ${fmt(r.end)} chips</option>`).join('')}</select></label>
      ${amounts?`<label>Prize $<input type="number" name="dollars" required min="0.01" step="0.01" value="${esc(dollars[i]??'')}"></label>`:custom&&!f.equal.checked?`<label>Share %<input type="number" required min="0" max="100" step="any" name="share" value="${esc(values[i]??'')}"></label>`:''}</div>`).join('');
      refresh();
    }
    form.querySelectorAll('[name=payout]').forEach(box=>box.onchange=()=>{
      method=box.value;
      form.querySelectorAll('[name=payout]').forEach(b=>b.checked=b===box);
      rebuild();
    });
    f.count.onchange=f.equal.onchange=rebuild;
    f.ladder.oninput=refresh;
    f.buyer.onchange=()=>{
      f.buyerAmount.value=f.buyer.value===''?'':form.querySelectorAll('[name=foodPaid]')[f.buyer.value].value;
      refresh();
    };
    query('#food-panel').oninput=e=>{
      if(e.target===f.buyerAmount&&f.buyer.value!==''){
        form.querySelectorAll('[name=foodPaid]')[f.buyer.value].value=f.buyerAmount.value;
      }
      refresh();
    };
    query('#winners').oninput=()=>{
      const entries=new FormData(form);
      if(method!=='icm')Object.assign(method==='standard'?fixedIds:customIds,entries.getAll('place'));
      Object.assign(dollars,entries.getAll('dollars'));
      Object.assign(values,entries.getAll('share'));
      refresh();
    };
    if(foodOnly){
      dialog.querySelector('h3').hidden=true;
      for(const el of form.children)if(!el.matches('#food-panel,[role=alert],[type=submit]'))el.hidden=true;
      const submit=query('[type=submit]');
      submit.textContent='Save food bill';
      if(purchase){
        const i=data.rows.findIndex(r=>r.id===purchase.id);
        if(i>=0){
          f.buyer.value=String(i);
          form.querySelectorAll('[name=foodPaid]')[i].value=purchase.amount;
          form.querySelectorAll('[name=sharing]')[i].checked=true;
        }
      }
      const original=JSON.stringify(t.deal?.food??t.foodBill);
      form.onsubmit=e=>{
        e.preventDefault();
        refresh();
        if(submit.disabled)return;
        if(!db.tournaments.includes(t)||original!==JSON.stringify(t.deal?.food??t.foodBill)){
          query('[role=alert]').textContent='Food bill changed. Close and reopen.';return;
        }
        if(t.deal){t.deal.food=draft.deal.food;delete t.foodBill}
        else t.foodBill=draft.deal.food;
        save();dialog.close();render();
      };
      refresh();return;
    }
    form.onsubmit=e=>{
      e.preventDefault();
      if(!db.tournaments.includes(t)||tournamentStatus(t)!=='past'){
        query('[role=alert]').textContent='Tournament changed. Reopen Settlement.';return;
      }
      refresh();
      if(prizesOnly){
        if(!draft.valid){query('[role=alert]').scrollIntoView({block:'center'});return}
        t.podium=draft.places;
        t.deal=draft.deal;
        delete t.foodBill;
        save();dialog.close();toast('Prize money saved. Player balances updated.');return;
      }
      const previous=[...dialog.childNodes];
      const scroll=dialog.scrollTop;
      const snapshot=JSON.stringify(t);
      if(draft.valid)sheet(draft);
      else{
        const labels=Array.from(form.querySelectorAll('[name=place]')).filter(el=>el.tagName==='SELECT'||el.checked);
        const recipients=labels.map((el,i)=>{
          const name=data.eligible.find(r=>r.id===el.value)?.name||'Select player';
          const value=draft.mode==='amount'?cash(draft.deal.amounts[i]):draft.mode==='equal'?'Equal share':draft.mode==='icm'?'ICM':(draft.ladder[i]||0)+'%';
          return '<div><small>Recipient '+(i+1)+'</small><strong>'+esc(name)+' · '+esc(value)+'</strong></div>';
        });
        dialog.innerHTML=title+`<h3 data-preview>Draft preview · Not saved</h3>
          <p class="warn" role="alert">${esc(draft.error)}</p>
          <button class="primary" data-edit>Back to edit</button>
          <h3>Prize pool · ${cash(draft.pool)}</h3><p>${esc(form.querySelector('#total').textContent)}</p>
          <div class="settle-grid">${recipients.join('')}</div>
          <h3>Player costs and food adjustments</h3>
          <div class="settle-grid">${draft.rows.map(r=>`<div><strong>${esc(r.name)}</strong>Purchases ${cash(r.cost)} · Paid ${cash(r.paid)}${draft.deal.food?`<br>Food purchase ${cash(r.foodPaid)} · Share collected ${cash(r.foodCollected)} · Share ${cash(r.foodShare)} · Adjustment ${signedCash(r.adjustment)}`:''}</div>`).join('')}</div>
          <p>Final balances will appear once the highlighted issues are resolved.</p>
          <button disabled data-confirm>Confirm settlement</button>`;
        closeButton();
        dialog.scrollTop=0;
      }
      query('[data-edit]').onclick=()=>{
        dialog.replaceChildren(...previous);
        dialog.scrollTop=scroll;
      };
      if(!draft.valid)return;
      query('[data-confirm]').onclick=()=>{
        if(!db.tournaments.includes(t)||JSON.stringify(t)!==snapshot){
          query('[data-confirm]').disabled=true;
          query('[data-preview]').textContent='Tournament changed. Close and reopen settlement.';
          return;
        }
        t.podium=draft.places;t.deal=draft.deal;delete t.foodBill;
        save();data=settlementData(t,t.podium);sheet();
      };
    };
    rebuild();
  }
  function sheet(preview){
    const d=preview||data, sum=d.sum;
    const method=d.mode==='amount'?'Specific amounts':d.mode==='icm'?'ICM ('+d.ladder.join(' / ')+'%)':d.mode==='equal'?'Equal chop':(preview?.deal||t.deal)?.mode==='standard'?'Finishing positions':'Percentages';
    const balance=r=>r.due>0?'Receive '+cash(r.due):r.due<0?'Owe '+cash(-r.due):'Settled';
    const columns=['Player','Place','Buy-in','Rebuys','Rebuy cost','Add-on','Fees','Total cost','Paid','Chips bought','Chips left','Net chips','Chip value Δ','Prize','Poker net','Food paid','Food share','Food adjustment','Settlement','Total purchase','Food share collected','Purchase pending','Before transfers','Player received','Player paid at settlement'];
    const cells=r=>[r.name,r.place?(d.mode==='percent'?r.place:d.mode==='equal'?'Chop':d.mode==='amount'?'Fixed':'ICM'):'—',cash(r.initial),r.rebuys,cash(r.rebuy),cash(r.addon),cash(r.fees),cash(r.cost),cash(r.paid),fmt(r.bought),fmt(r.end),fmt(r.delta),signedCash(r.chipValue),cash(r.prize),signedCash(r.net),cash(r.foodPaid),cash(r.foodShare),signedCash(r.adjustment),balance(r),cash(r.totalCost),cash(r.foodCollected),cash(r.purchasePending),signedCash(r.beforeTransfers),cash(r.received),cash(r.sent)];
    const totals=['Totals','',cash(sum('initial')),sum('rebuys'),cash(sum('rebuy')),cash(sum('addon')),cash(sum('fees')),cash(sum('cost')),cash(sum('paid')),fmt(sum('bought')),fmt(sum('end')),fmt(sum('delta')),signedCash(sum('chipValue')),cash(sum('prize')),signedCash(sum('net')),cash(sum('foodPaid')),cash(sum('foodShare')),signedCash(sum('adjustment')),'',cash(sum('totalCost')),cash(sum('foodCollected')),cash(sum('purchasePending')),signedCash(sum('beforeTransfers')),cash(sum('received')),cash(sum('sent'))];
    const ordered=d.rows.slice().sort((a,b)=>(a.place||Infinity)-(b.place||Infinity));
    const lines=ordered.map(cells);
    const row=(values,tag='td')=>'<tr>'+values.map(v=>`<${tag}>${esc(v)}</${tag}>`).join('')+'</tr>';
    const reconciliation='Collected '+cash(sum('paid')+sum('foodCollected')+sum('sent'))+' + to collect '+cash(d.collect)+' = already paid out '+cash(sum('received'))+' + to pay '+cash(d.receive)+' + fees '+cash(sum('fees'))+' + unallocated '+cash(d.unallocated);
    dialog.innerHTML=title+`${preview?'<h3 data-preview>Preview · Not saved</h3>':''}<div class="settle-grid">${[['Prize pool',cash(d.pool)],['Chips purchased',fmt(sum('bought'))],['Chips left',fmt(sum('end'))],['To pay / collect',cash(d.receive)+' / '+cash(d.collect)]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
      <h3>In the money · ${method}</h3><div class="settle-grid">${ordered.filter(r=>r.place).map(r=>`<div><small>${d.mode==='percent'?'#'+r.place+' · ':''}${+d.shares[r.place-1].toFixed(3)}%</small><strong>${esc(r.name)} · ${cash(r.prize)}</strong></div>`).join('')}</div>
      ${d.unallocated?'<p class="warn">Fewer than three entrants. Unfilled prize shares remain unallocated. Review before paying.</p>':''}
      ${sum('delta')?'<p class="warn">Ending stacks differ from chips purchased by '+fmt(sum('delta'))+' chips. Check final counts under Update stacks.</p>':''}
      ${d.bill?`<h3>Food bill · ${cash(d.bill)} shared by ${d.participants}</h3><p>Food adjustment = amount spent − individual share. A credit reduces what a player owes or increases what they receive.</p>`:''}
      <h3>Final balances</h3><div class="settle-grid">${ordered.map(r=>`<div><b>${esc(r.name)}</b><strong>${balance(r)}</strong>${d.bill?`<small>Food purchase ${cash(r.foodPaid)} · Share collected ${cash(r.foodCollected)} · Share ${cash(r.foodShare)} · Adjustment ${signedCash(r.adjustment)}</small>`:''}</div>`).join('')}</div>
      <div class="row between"><h3>Player settlement sheet</h3><div class="row">${preview?'':'<button data-edit>Edit settlement</button><button data-print>Print / PDF</button><button class="primary" data-export>Export CSV</button>'}</div></div>
      <div class="tablewrap"><table><thead>${row(columns,'th')}</thead><tbody>${lines.map(l=>row(l)).join('')}</tbody><tfoot>${row(totals)}</tfoot></table></div>
      <p>${reconciliation}</p><small>Poker net = prize − purchases and fees. Settlement includes the food adjustment, accounts for paid purchases and deducts recorded settlement payments. Chip value uses ${cash(Math.round(t.buy*100))} per ${fmt(t.stack)} chips for comparison only. It is excluded from payouts.</small>`;
    closeButton();
    dialog.scrollTop=0;
    if(preview){
      dialog.insertAdjacentHTML('beforeend','<div class="row between preview-actions"><button data-edit>Back to edit</button><button class="primary" data-confirm>Confirm settlement</button></div>');
      return;
    }
    query('[data-edit]').onclick=choose;
    query('[data-print]').onclick=()=>window.print();
    query('[data-export]').onclick=()=>{
      const quote=v=>{
        let s=String(v);
        if(typeof v==='string'&&/^\s*[=+@-]/.test(s))s="'"+s;
        return '"'+s.replaceAll('"','""')+'"';
      };
      const csv=[[t.name],['Finish reason',t.finishReason||''],['Method',method],['Food bill',cash(d.bill),'Participants',d.participants],columns,...lines,totals,[reconciliation]].map(line=>line.map(quote).join(',')).join('\r\n');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
      a.download='GSPR-settlement-'+t.id+'.csv';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
  }
  if(foodOnly)choose();
  else if(!data.eligible.length){
    dialog.innerHTML=title+'<p>No purchases recorded. There is no prize pool to settle.</p>';closeButton();
  }else if(data.valid&&!prizesOnly)sheet();
  else choose();
  dialog.showModal();
}
if(typeof module!=='undefined')module.exports=settlementData;
