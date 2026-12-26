const {test,expect}=require('@playwright/test');
test('Leaderboard ranks cumulative points without exposing money', async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>{
   sessionStorage.setItem('gspr.admin','yes');
   function game(id,names,amounts){
     return {id,name:id,completedAt:Date.now(),levels:structure(25,6,10),level:0,stack:20000,buy:100,fee:5,
      podium:amounts?['1','2']:[],deal:amounts?{mode:'amount',amounts}:undefined,
      players:names.map((name,i)=>({id:String(i+1),name,chips:20000,entries:[{kind:'buyin',buy:100,fee:5,chips:20000,paid:!i}]}))};
   }
   const a=game('one',['Ada','Bob'],[18001,1999]);
   a.foodBill=[{id:'1',paid:2000,sharing:true},{id:'2',sharing:true}];
   const b=game('two',['Carl','ada'],[10000,10000]);
   const tournaments=[a,b,game('pending',['Bob','Carl']),{...a,id:'demo',sample:true}];
   localStorage.setItem('gspr.room.v1',JSON.stringify({selected:'one',tournaments}));
 });
 await page.reload();
 await expect(page.locator('.points-board')).toHaveCount(0);
 await page.click('[data-view=earnings]');
 await expect(page.locator('h1')).toHaveText('All-Time Leaderboard');
 const table=page.getByRole('table',{name:'All-time player points'});
 await expect(table.locator('th')).toHaveText(['Rank','Player Name','Total Points']);
 await expect(table.locator('tbody td')).toHaveText(['1','Ada','14,002','2','Bob','0','2','Carl','0']);
 await expect(page.locator('.content')).not.toContainText(/earnings|prize|cash|buy-in|\$/i);
 expect(await table.evaluate(el=>el.getBoundingClientRect().right<=innerWidth)).toBeTruthy();
 await expect(page.locator('.content button:visible')).toHaveCount(0);
 await page.click('[data-view=overview]');
 await expect(page.locator('.points-board')).toHaveCount(0);
 await expect(page.locator('.event-room')).toBeVisible();
});
