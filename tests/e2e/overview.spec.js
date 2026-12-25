const {test,expect}=require('@playwright/test');
test('Overview filters events and shows saved prize splits without horizontal overflow',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const tournaments=['Friday Night Turbo','Holiday Classic · The Final Table','Saturday Deepstack','Sunday Main Event'].map((name,index)=>({
      id:'sample'+index,name,date:'2026-12-2'+(5-index),venue:'Atlanta Poker Club',buy:100,fee:0,stack:20000,
      structureName:index?'Deepstack':'Turbo',level:0,remaining:900,levels:structure(15,5,10),
      running:index===2,ends:Date.now()+900000,completedAt:index<2?Date.now():null,
      podium:index===1?['1','2','3','4']:['2','3','1'],deal:index===1?{mode:'equal'}:{mode:'percent',ladder:[40,30,30]},
      players:['Sam','Alex','Drew','Blair','Jordan','Eli','Lee','Kelly'].map((name,i)=>({id:String(i+1),name,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}],chips:20000}))
    }));
    localStorage.setItem('gspr.room.v1',JSON.stringify({selected:'sample0',tournaments}));
  });
  await page.reload();
  await expect(page.locator('.event-card:visible')).toHaveCount(4);
  await page.getByRole('button',{name:/^Past /}).click();
  await expect(page.locator('.event-card:visible')).toHaveCount(2);
  await expect(page.locator('.event-results').getByText('$200',{exact:true})).toHaveCount(4);
  await expect(page.locator('.event-results').getByText('$320',{exact:true})).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:test.info().outputPath('overview.png'),fullPage:true});
  await page.getByLabel('Search tournaments').fill('holiday');
  await expect(page.locator('.event-card:visible')).toHaveCount(1);
  await page.getByLabel('Search tournaments').fill('');
  await page.getByRole('button',{name:/^Live & paused/}).click();
  await expect(page.locator('.event-card:visible')).toHaveCount(1);
  await expect(page.locator('.event-card:visible')).toContainText('Saturday');
});