async function recordPurchase(page,name,amount){
 await page.getByLabel('Edit total purchase paid for '+name,{exact:true}).click();
 await page.fill('[name=purchaseAmount]',amount);
 await page.getByRole('button',{name:'Save payment'}).click();
}
const { test, expect } = require('@playwright/test');

test('settlement is gated, saved per tournament and exportable', async ({page})=>{
  test.setTimeout(40000);
  await page.goto('/');
  const button=(name)=>page.getByRole('button',{name,exact:true});
  await page.getByLabel('Username').fill('admin');
  await page.getByLabel('Password').fill('admin');
  await button('Sign in').click();
  await page.locator('[data-action=create]').first().click();
  await page.locator('[data-action=custom-create]').click();
  await page.locator('#modal [name=name]').fill('Settlement test');
  await page.locator('[name=newPlayers]').fill('Alex\nBlair\nCasey\nDev');
  await button('Save tournament').click();
  await page.getByText('More actions',{exact:true}).click();
  await button('Settlement').click();
  await expect(page.getByRole('status')).toHaveText('Tournament is not finished yet.');
  await button('Open tournament').click();
  for(const name of ['Alex','Blair','Casey','Dev'])await page.getByLabel('Buy-in for '+name,{exact:true}).check();
  await page.locator('[data-action=toggle]').first().click();
  await button('Settlement').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.locator('[data-action=finish]').click();
  await page.locator('#modal .primary').click();
  await button('Settlement').click();
  await button('Open settlement').click();
  const dialog=page.locator('dialog.settlement');
  await dialog.locator('[data-close]').click();
  await page.getByLabel('Settlement status for Alex').selectOption('settled');
  await expect(page.getByLabel('Settlement status for Alex')).toHaveValue('settled');
  await button('Open settlement').click();
  const places=dialog.locator('select[name=place]');
  for(let i=0;i<3;i++)await places.nth(i).selectOption({index:i+1});
  await button('Preview settlement').click();
  await page.click('.settlement [data-confirm]');
  await expect(dialog.locator('tbody tr')).toHaveCount(4);
  await expect(dialog.locator('tbody tr').first()).toContainText('Receive $100');
  await dialog.locator('[data-close]').click();
  await expect(page.getByLabel('Settlement status for Alex')).toHaveValue('pending');
  await page.reload();
  await button('Settlement').click();
  await expect(dialog.locator('tbody tr').last()).toContainText('Owe $100');
  const download=page.waitForEvent('download');
  await button('Export CSV').click();
  const csv=require('node:fs').readFileSync(await(await download).path(),'utf8');
  expect(csv).toContain('Receive $100');
  expect(csv).toContain('Owe $100');
  await dialog.getByRole('button',{name:'Close'}).click();
  await button('Open tournament').click();
  await button('Settlement').click();
  await button('Open settlement').click();
  await expect(dialog.locator('tbody tr')).toHaveCount(4);
});

test('food buyers share once, exact payouts preview before saving and survive reload',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const t={id:'food',name:'Food test',date:'2025-12-25',completedAt:Date.now(),level:0,levels:structure(25,6,10),
      buy:100,fee:0,stack:20000,players:['Prashu','Chandu','Alex','Ben'].map(name=>({
        id:name,name,chips:20000,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]
      }))};
    localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
  });
  await page.reload();
  await page.click('[data-settle]');
  await page.check('[name=payout][value=amount]');
  await page.selectOption('[name=count]','2');
  await page.locator('[name=dollars]').first().fill('250');
  await page.locator('[name=dollars]').last().fill('149');
  const beforeDraft62=await page.evaluate(()=>localStorage.getItem('gspr.room.v1'));
  await page.click('.settlement [type=submit]');
  await expect(page.locator('.settlement [role=alert]')).not.toBeEmpty();
  await expect(page.locator('.settlement [data-confirm]')).toBeDisabled();
  await page.click('.settlement [data-edit]');
  expect(await page.evaluate(()=>localStorage.getItem('gspr.room.v1'))).toEqual(beforeDraft62);
  await page.locator('[name=dollars]').last().fill('150');
  await page.check('[name=food]');
  await page.selectOption('[name=buyer]',{label:'Prashu'});
  await page.fill('[name=buyerAmount]','210');
  await expect(page.getByLabel('Food paid by Prashu')).toHaveValue('210');
  await expect(page.getByLabel('Food share for Prashu')).toHaveAttribute('placeholder','52.50');
  await expect(page.locator('[data-adjust]').first()).toHaveText('+$157.50');
  await page.getByLabel('Food share for Prashu').fill('211');
  const beforeDraft76=await page.evaluate(()=>localStorage.getItem('gspr.room.v1'));
  await page.click('.settlement [type=submit]');
  await expect(page.locator('.settlement [role=alert]')).not.toBeEmpty();
  await expect(page.locator('.settlement [data-confirm]')).toBeDisabled();
  await page.click('.settlement [data-edit]');
  expect(await page.evaluate(()=>localStorage.getItem('gspr.room.v1'))).toEqual(beforeDraft76);
  await page.getByLabel('Food share for Prashu').fill('30');
  await expect(page.getByLabel('Food share for Chandu')).toHaveAttribute('placeholder','60.00');
  await page.click('.settlement [type=submit]');
  await expect(page.locator('.settlement tbody tr').first()).toContainText('Receive $330');
  await page.click('[data-edit]');
  await page.getByLabel('Food share for Prashu').clear();
  await page.fill('[aria-label="Food paid by Prashu"]','150');
  await page.fill('[aria-label="Food paid by Chandu"]','40');
  await page.uncheck('[name=sharing][value=Ben]');
  await expect(page.locator('#food-summary')).toContainText('$190');
  await page.click('.settlement [type=submit]');
  await expect(page.locator('.settlement tbody tr').first()).toContainText('Receive $236.66');
  expect(await page.evaluate(()=>current().deal)).toBeUndefined();
  await page.click('[data-edit]');
  await expect(page.locator('[aria-label="Food paid by Prashu"]')).toHaveValue('150');
  await page.check('[name=sharing][value=Ben]');
  await page.click('.settlement [type=submit]');
  await page.click('[data-confirm]');
  await page.reload();
  await page.click('[data-settle]');
  await expect(page.locator('.settlement tbody tr').first()).toContainText('Receive $252.5');
  await expect(page.locator('.settlement tbody tr').nth(1)).toContainText('Receive $42.5');
  expect(await page.evaluate(()=>settlementData(current(),current().podium).sum('adjustment'))).toBe(0);
  const download=page.waitForEvent('download');
  await page.click('[data-export]');
  const csv=require('node:fs').readFileSync(await(await download).path(),'utf8');
  expect(csv).toContain('"Food paid","Food share","Food adjustment"');
  expect(csv).toContain('"$150","$47.50","$102.50","Receive $252.50"');
  await page.click('[data-edit]');
  await expect(page.locator('[aria-label="Food paid by Prashu"]')).toHaveValue('150.00');
  await expect(page.locator('[name=dollars]').first()).toHaveValue('250.00');
  await page.uncheck('[name=food]');
  await page.click('.settlement [type=submit]');
  await expect(page.locator('.settlement tbody tr').first()).toContainText('Receive $150');
  await page.click('.settlement [data-close]');
  expect(await page.evaluate(()=>current().deal.food.length)).toBe(4);
});

test('food on the roster preserves prizes and entries',async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>{
   sessionStorage.setItem('gspr.admin','yes');
   const t={id:'meal',name:'Meal',completedAt:Date.now(),level:0,levels:structure(25,6,10),buy:100,fee:0,stack:20000,
     podium:['0','1','2'],deal:{mode:'standard',ladder:[50,30,20]},
     players:Array.from({length:9},(_,i)=>({id:String(i),name:i===7?'Buyer':'Guest '+i,chips:20000,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]}))};
   localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
 });
 await page.reload();
 await page.click('[data-open-live]');
 await page.click('[data-view=event-settlement]');
 const before=await page.evaluate(()=>current());
 await expect(page.locator('.settlement-screen th')).toHaveText(['Player','Total buy-ins','Food share','Total purchase','Total purchase paid','Prize money','Net profit / loss','Amount settled']);
 await page.selectOption('[name=rosterBuyer]',{label:'Buyer'});
 await page.fill('#roster-food [name=amount]','210.11');
 await page.click('#roster-food button');
 await expect(page.getByLabel('Food paid by Buyer')).toHaveValue('210.11');
 await page.getByLabel('Food share for Buyer').fill('23.35');
 await page.getByRole('button',{name:'Save food bill'}).click();
 await expect(page.locator('.food-cell').filter({hasText:'210.11'})).toContainText('186.76');
 const after=await page.evaluate(()=>current());
 expect(after.deal.food).toHaveLength(9);
 delete after.deal.food;
 expect(after).toEqual(before);
 const buyerRow=page.locator('.purchase-roster tbody tr').filter({hasText:'Buyer'});
 await expect(buyerRow.locator('.purchase-net')).toHaveText('−$123.35');
 await expect(buyerRow.locator('.purchase-paid strong')).toHaveText('$0.00');
 await page.click('[data-view=event]');
 await page.getByLabel('Edit stack for Buyer').click();
 await page.fill('#modal [name=chips]','55000');
 await page.click('#modal .primary');
 await expect(buyerRow).toContainText('55,000');
 await page.click('[data-view=event-settlement]');
 await recordPurchase(page,'Buyer','100');
 await expect(buyerRow).toContainText('Receive $186.76');
 await expect(buyerRow.locator('.purchase-net')).toHaveText('−$23.35');

 await recordPurchase(page,'Guest 0','123.35');
 const readGuest=()=>page.evaluate(()=>settlementData(current(),current().podium).rows[0]);
 expect(await readGuest()).toMatchObject({foodCollected:2335,paid:10000,totalCost:12335,due:45000,purchasePending:0});
 await recordPurchase(page,'Guest 0','0');
 expect(await readGuest()).toMatchObject({foodCollected:0,paid:0,due:32665,purchasePending:12335});
 await recordPurchase(page,'Guest 0','123.35');
 await page.reload();
 await page.click('[data-open-live]');
 await page.click('[data-view=event-settlement]');
 await expect(page.locator('.purchase-roster tbody tr').filter({hasText:'Guest 0'}).locator('.purchase-paid')).toContainText('Paid');
 await page.reload();
 await page.click('[data-settle]');
 await expect(page.locator('.settlement')).toContainText('Food bill · $210.11 shared by 9');
});

test('roster tracks settled players independently of purchases and payouts',async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>{
   sessionStorage.setItem('gspr.admin','yes');
   const t={id:'row',name:'Roster',completedAt:Date.now(),level:0,levels:structure(25,6,10),buy:100,fee:0,stack:20000,
    podium:['0','1','2'],deal:{mode:'standard',ladder:[50,30,20]},
    players:['A','B','C','D'].map((name,i)=>({id:String(i),name,chips:20000,entries:[{kind:'buyin',buy:100,fee:0,chips:20000,paid:i===1}]}))};
   localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
 });
 await page.reload();
 await page.click('[data-open-live]');
 await page.click('[data-view=event-settlement]');
 const original=await page.evaluate(()=>current());
 await expect(page.locator('.balance-cell')).toHaveText([/Receive \$100.00/,/Receive \$120.00/,/Pay \$20.00/,/Pay \$100.00/]);
 await page.getByLabel('Settlement status for A').selectOption('settled');
 await expect(page.getByText(/Outstanding to pay/)).toContainText('Outstanding to pay $120.00');
 await page.reload();
 await expect(page.getByRole('article')).toContainText('Partially settled');
 await page.click('[data-open-live]');
 await page.click('[data-view=event-settlement]');
 await expect(page.getByLabel('Settlement status for A')).toHaveValue('settled');
 for(const name of ['B','C','D'])await page.getByLabel('Settlement status for '+name).selectOption('settled');
 await expect(page.getByText(/Outstanding to pay/)).toContainText('Settled · 4 / 4');
 await page.getByLabel('Settlement status for D').selectOption('pending');
 const after=await page.evaluate(()=>current());
 expect(after.payment.state).toBe('Partially settled');
 delete after.payment;
 expect(after).toEqual(original);
 await page.click('[data-action=settle-all]');
 await expect(page.locator('#modal')).toContainText('D · Paid $100.00');
 await page.click('#modal .primary');
 await expect(page.getByText('Completed · Settled')).toBeVisible();
 await page.reload();
 await expect(page.getByRole('article')).toContainText('Completed · Settled');
});

test('each player can record partial settlements and overpayments separately from buys',async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>{
   sessionStorage.setItem('gspr.admin','yes');
   const t={id:'partial',name:'Partial',completedAt:Date.now(),level:0,levels:structure(25,6,10),buy:100,fee:0,stack:20000,
    podium:['A','B'],deal:{mode:'amount',amounts:[21250,23750],food:[{id:'A',paid:0,sharing:true,share:2334},{id:'B',paid:4668,sharing:true}]},
    players:['A','B'].map(id=>({id,name:id,chips:20000,entries:[{kind:'buyin',buy:id==='A'?350:100,fee:0,chips:20000,paid:id==='A'}]}))};
   localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
 });
 await page.reload();
 await page.click('[data-open-live]');
 await page.click('[data-view=event-settlement]');
 await expect(page.locator('[data-transfer]')).toHaveCount(2);
 const row=page.locator('.settlement-screen tbody tr').first();
 await expect(row).toContainText('$373.34');
 await expect(row).toContainText('$212.50');
 await expect(row.locator('.purchase-paid strong')).toHaveText('$350.00');
 await expect(row.locator('.purchase-net')).toHaveText('+$189.16');
 await expect(row.locator('.purchase-paid')).toContainText('Pending $23.34');
 await recordPurchase(page,'A','87.65');
 await expect(row.locator('.purchase-paid')).toContainText('Pending $285.69');
 await expect(row.locator('.purchase-net')).toHaveText('−$73.19');
 await recordPurchase(page,'A','373.34');
 await expect(row.locator('.purchase-paid strong')).toHaveText('$373.34');
 await expect(row.locator('.purchase-net')).toHaveText('+$212.50');
 await expect(row.locator('.balance-cell')).toContainText('Receive $212.50');
 await page.click('[data-action=generate-settlements]');
 await expect(page.locator('#balance-report')).toContainText('A · Total purchase $373.34 / Total purchase paid $373.34');
 const firstImage=await page.locator('#balance-report img').getAttribute('src');
 await page.getByLabel('Close report').click();
 await recordPurchase(page,'A','350');
 await page.click('[data-action=generate-settlements]');
 await expect(page.locator('#balance-report')).toContainText('A · Total purchase $373.34 / Total purchase paid $350.00');
 await expect(page.locator('#balance-report')).toContainText('A +$189.16');
 expect((await page.locator('#balance-report img').getAttribute('src'))!==firstImage).toBe(true);
 await page.getByLabel('Close report').click();
 await expect(row).toContainText('Receive $189.16');
 await page.getByLabel('Edit settled amounts for A').click();
 await page.fill('#modal [name=received]','210');
 await expect(page.locator('#transfer-preview')).toContainText('Player pays $20.84');
 await page.click('#modal .primary');
 await page.reload();
 await page.click('[data-open-live]');
 await page.click('[data-view=event-settlement]');
 await expect(row.locator('.balance-cell')).toContainText('Pay $20.84');
  await page.click('[data-action=generate-settlements]');
  await expect(page.locator('#balance-report')).toContainText('Pay · 1  -$20.84');
  const report=page.locator('#balance-report');
  await expect(report).toContainText('Food bill paid $46.68 · Own share covered $23.34 · Reimbursement $23.34');
  await expect(report).toContainText('A paid $350.00 and received $210.00');
  await expect(report).toContainText('Verified difference   +$140.00');
  await expect(report).toContainText('Still to pay $20.84');
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByText('Download PNG').click()]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  expect(await download.failure()).toBeNull();
  await page.getByLabel('Close report').click();
 await page.getByLabel('Edit settled amounts for A').click();
 await page.fill('#modal [name=sent]','20.84');
 await page.click('#modal .primary');
 await expect(row.locator('.balance-cell')).toContainText('No payment due');
 const result=await page.evaluate(()=>settlementData(current(),current().podium));
 expect(result.rows[0]).toMatchObject({due:0,paid:35000,prize:21250,received:21000,sent:2084});
 expect(result.rows[1].received).toBe(0);
 await page.click('[data-action=generate-settlements]');
 await expect(report).toContainText('Verified difference   +$160.84');
 await expect(report).toContainText('A paid $370.84 and received $210.00');
 await expect(report).not.toContainText('Still to pay $20.84');
});

test('roster prize editor updates net, status and outstanding balance without changing purchases',async({page})=>{
  test.setTimeout(40000);
  await page.goto('/');
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const t={id:'awards',name:'Awards',completedAt:Date.now(),level:0,levels:structure(25,6,10),buy:100,fee:0,stack:20000,
      foodBill:[{id:'A',sharing:true,paid:4000},{id:'B',sharing:true,paid:0}],
      players:['A','B','C','D'].map(id=>({id,name:id,chips:20000,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]}))};
    localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
  });
  await page.reload();
  await page.click('[data-open-live]');
 await page.click('[data-view=event-settlement]');
  const before=await page.evaluate(()=>current());
  const first=page.locator('.purchase-roster tbody tr').first();
  await expect(first.locator('.total-purchase')).toHaveText('$120.00');
  await expect(first.locator('.total-purchase select')).toHaveCount(0);
  await expect(page.getByRole('columnheader',{name:'Remaining · Pay / Receive'})).toHaveCount(0);
  for(const method of ['standard','icm','custom','amount']){
    await page.getByRole('button',{name:'Prize Money',exact:true}).click();
    await page.check('[name=payout][value='+method+']');
    if(method==='custom'||method==='amount'){
      await page.selectOption('[name=count]','2');
      const field=page.locator(method==='amount'?'[name=dollars]':'[name=share]');
      await field.first().fill(method==='amount'?'250':'60');
      await field.last().fill(method==='amount'?'150':'40');
    }
    await page.getByRole('button',{name:'Save prize money'}).click();
    await expect(page.locator('.settlement')).toHaveCount(0);
    await page.click('[data-view=event]');
    await expect(first.locator('[data-roster-status]')).toHaveValue('itm');
    await page.click('[data-view=event-settlement]');
    expect(await page.evaluate(()=>current().deal.mode)).toBe(method==='custom'?'percent':method);
  }
  await expect(first).toContainText('$250.00');
  await expect(first.locator('.purchase-net')).toHaveText('+$130.00');
  await expect(first.locator('.balance-cell')).toContainText('Receive $170.00');
  await page.click('[data-action=generate-settlements]');
  await expect(page.locator('#balance-report')).toContainText('Receive · 2  +$200.00');
  await page.getByLabel('Close report').click();
  const after=await page.evaluate(()=>current());
  expect(after.players).toEqual(before.players);
  expect(after.deal.food).toEqual(before.foodBill);
  await page.reload();
  await page.click('[data-open-live]');
  await expect(first.locator('[data-roster-status]')).toHaveValue('itm');
});
