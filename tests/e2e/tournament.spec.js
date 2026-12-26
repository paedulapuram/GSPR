const {test,expect}=require('@playwright/test');
test('admin can swap seats, skip blinds, finish and save all payout methods',async({page,baseURL})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(baseURL);
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const t={id:'demo',name:'Seat test',venue:'Room',date:'2026-12-15',tableCount:2,
      buy:100,fee:0,stack:20000,minutes:20,every:4,breakmin:10,level:0,remaining:1200,running:false,
      levels:structure(20,4,10),players:['A','B','C','D'].map((name,i)=>({
        id:name,name,table:i<2?1:2,seatNo:1+i%2,chips:[30000,25000,15000,10000][i],
        entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]
      }))};
    localStorage.setItem('gspr.room.v1',JSON.stringify({tournaments:[t],selected:t.id}));
  });
  await page.reload();
  const click=s=>page.locator(s).first().click({timeout:3500});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gspr.room.v1')).tournaments[0]);
  await click('[data-open-live]');
  await click('[data-edit-seat="A"]');
  await page.selectOption('#seat-table','2');
  await page.fill('#seat-number','2');
  page.once('dialog',d=>d.accept());
  await click('#modal .primary');
  expect((await read()).players.map(p=>[p.table,p.seatNo])).toEqual([[2,2],[1,2],[2,1],[1,1]]);
  await click('[data-edit-seat="A"]');
  await page.fill('#seat-number','7');
  await click('#modal .primary');
  expect((await read()).players[0].seatNo).toBe(7);
  await click('[data-action=next]');
  await page.selectOption('[name=target]','3');
  await page.selectOption('[name=clock]','run');
  await click('#modal .primary');
  expect(await read()).toMatchObject({level:3,running:true});
  await click('[data-action=next]');
  await page.selectOption('[name=clock]','pause');
  await click('#modal .primary');
  expect(await read()).toMatchObject({level:4,running:false});
  await click('[data-action=toggle]');
  await click('[data-action=finish]');
  await click('#cancelmodal');
  expect((await read()).running).toBe(true);
  await click('[data-action=finish]');
  await click('#modal .primary');
  expect((await read()).completedAt).toBeTruthy();
  expect((await read()).running).toBe(false);
  await page.reload();
  await expect(page.getByRole('article').getByText('Completed',{exact:true})).toBeVisible();
  await click('[data-settle]');
  for(const mode of ['equal','percent','icm']){
    const option=page.locator('[name=payout][value='+(mode==='icm'?'icm':'custom')+']');
    await option.check();
    await expect(page.locator('[name=payout]:checked')).toHaveCount(1);
    if(mode==='equal')await page.check('[name=equal]');
    if(mode==='percent'){
      await page.uncheck('[name=equal]');
      await page.selectOption('[name=count]','3');
      await page.locator('[name=share]').nth(0).fill('40');
      const beforeDraft58=await page.evaluate(()=>localStorage.getItem('gspr.room.v1'));
      await page.click('.settlement [type=submit]');
      await expect(page.locator('.settlement [role=alert]')).not.toBeEmpty();
      await expect(page.locator('.settlement [data-confirm]')).toBeDisabled();
      await page.click('.settlement [data-edit]');
      expect(await page.evaluate(()=>localStorage.getItem('gspr.room.v1'))).toEqual(beforeDraft58);
      await page.locator('[name=share]').nth(2).fill('30');
      await expect(page.locator('#total')).toContainText('100% of 100%');
    }
    await click('.settlement [type=submit]');
    await page.click('.settlement [data-confirm]');
    await expect(page.locator('.settlement [data-export]')).toBeVisible();
    expect((await read()).deal.mode).toBe(mode);
    const totals=await page.evaluate(()=>settlementData(current(),current().podium).prizes);
    expect(totals.reduce((a,b)=>a+b,0)).toBe(40000);
    if(mode==='equal')expect(totals).toEqual([10000,10000,10000,10000]);
    if(mode==='percent')expect(totals).toEqual([16000,12000,12000]);
    await click('.settlement [data-edit]');
  }
  await page.reload();
  await click('[data-settle]');
  await expect(page.locator('.settlement h3').first()).toContainText('ICM');
  await page.locator('.settlement [data-close]').click();
  const card=page.getByRole('article');
  await expect(card).toContainText('Pending');
  await card.getByRole('button',{name:'Payment status'}).click();
  await page.locator('#modal select').selectOption('Partially settled');
  await click('#modal .primary');
  await page.reload();
  await expect(card).toContainText('Partially settled');
  expect(errors).toEqual([]);
});
