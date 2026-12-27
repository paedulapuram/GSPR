const {test,expect}=require('@playwright/test');
test('Rank gross tournament points independently of finish counts and export a PNG', async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>{
   sessionStorage.setItem('gspr.admin','yes');
   function game(id,names,amounts){
     return {id,name:id,completedAt:Date.now(),levels:structure(25,6,10),level:0,stack:20000,buy:100,fee:5,
      podium:amounts?['1','2']:[],deal:amounts?{mode:'amount',amounts}:undefined,
      players:names.map((name,i)=>({id:String(i+1),name,chips:20000,entries:[{kind:'buyin',buy:100,fee:5,chips:20000,paid:!i}]}))};
   }
   const a=game('one',['Ada','Bob'],[3001,16999]);
   a.foodBill=[{id:'1',paid:2000,sharing:true},{id:'2',sharing:true}];
   const b=game('two',['Carl','ada'],[13499,6501]);
   const tournaments=[a,b,game('pending',['Bob','Carl']),{...a,id:'demo',sample:true}];
   localStorage.setItem('gspr.room.v1',JSON.stringify({selected:'one',tournaments}));
 });
 await page.reload();
 await expect(page.locator('.points-panel')).toHaveCount(0);
 await page.click('[data-view=earnings]');
 await expect(page.locator('h1')).toHaveText('All-Time Leaderboard');
 const table=page.locator('.points-panel table');
 await expect(table.locator('th')).toHaveText(['Rank','Player','In the money','Total points']);
 await expect(table.locator('tbody td')).toHaveText(['1','Bob','1','33,998','2','Carl','1','26,998','3','Ada','2','19,004']);
 await expect(page.locator('.content')).not.toContainText(/\$|buy-in|food/i);
 expect(await table.evaluate(el=>el.getBoundingClientRect().right<=innerWidth)).toBeTruthy();
 const [file]=await Promise.all([page.waitForEvent('download'),page.click('#points-download')]);
 expect(await file.failure()).toBeNull();
 expect(await page.evaluate(()=>{const t=current();return tournamentPoints([{...t,deal:{mode:'equal'}}]).rows.map(p=>p.rank)})).toEqual([1,1]);
 await page.click('[data-view=overview]');
 await expect(page.locator('.points-panel')).toHaveCount(0);
 await expect(page.locator('.event-room')).toBeVisible();
});
