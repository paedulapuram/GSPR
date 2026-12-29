const {test,expect}=require('@playwright/test');
async function visibility(page,choice='show'){
 const pin=process.env.GSPR_BOARD_PIN;
 if(!pin)await page.evaluate(()=>{checkEarningsPassword=async value=>value==='fixture'});
 await page.click('#board-passcode');
 const dialog=page.locator('#modal');
 await expect(dialog.locator('.primary')).toBeDisabled();
 await dialog.locator('[name=pin]').fill(pin||'fixture');
 await dialog.locator('[name=show]').check();
 await dialog.locator('[name='+choice+']').check();
 await expect(dialog.locator(choice==='show'?'[name=hide]':'[name=show]')).not.toBeChecked();
 await dialog.locator('.primary').click();
 await expect(dialog).not.toBeVisible();
}
async function openBoard(page){
 await expect(page.locator('[data-view=earnings]')).toHaveCount(0);
 await visibility(page);
 await page.click('[data-view=earnings]');
}
test('Leaderboard requires Apply and hides immediately from the active page',async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>sessionStorage.setItem('gspr.admin','yes'));
 await page.reload();
 await page.click('#board-passcode');
 await page.fill('#modal [name=pin]','invalid');
 await page.check('#modal [name=show]');
 await page.click('#modal .primary');
 await expect(page.locator('#modal [role=alert]')).toContainText('Incorrect passcode');
 await page.click('#modal [type=button]');
 await openBoard(page);
 await visibility(page,'hide');
 await expect(page.locator('h1')).toHaveText('Room overview');
 await expect(page.locator('[data-view=earnings],.points-panel')).toHaveCount(0);
});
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
   tournaments[2].players[0].entries.push({kind:'rebuy',buy:100,fee:5,chips:20000},{kind:'addon',buy:50,fee:0,chips:15000});
   localStorage.setItem('gspr.room.v1',JSON.stringify({selected:'one',tournaments}));
 });
 await page.reload();
 await expect(page.locator('.points-panel')).toHaveCount(0);
 await openBoard(page);
 await expect(page.locator('h1')).toHaveText('All-Time Leaderboard');
 const table=page.locator('.points-panel table');
 await expect(table.locator('th')).toHaveText(['Rank','Player','Tournaments played','Buy-ins','Rebuys','Add-ons','In the points','Total points']);
 await expect(table.locator('tbody td')).toHaveText(['1','Bob','2','2','1','1','1','33,998','2','Carl','2','2','0','0','1','26,998','3','Ada','2','2','0','0','2','19,004']);
 await expect(page.locator('.content')).not.toContainText(/\$|total buy-ins|food/i);
 expect(await table.evaluate(el=>el.parentElement.getBoundingClientRect().right<=innerWidth && el.parentElement.scrollWidth>=el.offsetWidth)).toBeTruthy();
 const toggle=page.locator('#toggle-earnings');
 const unlock=async value=>{
   await toggle.click();
   const dialog=page.getByRole('dialog');
   await dialog.getByLabel('Leaderboard password').fill(value);
   await dialog.getByRole('button',{name:'Show earnings'}).click();
 };
 await unlock('invalid');
 await expect(page.getByRole('dialog')).toContainText('Incorrect password');
 await page.getByRole('button',{name:'Cancel'}).click();
 await expect(table.locator('.prize-total')).toHaveCount(0);
 if(process.env.GSPR_BOARD_PIN){
   await unlock(process.env.GSPR_BOARD_PIN);
   await expect(table.locator('.prize-total')).toHaveText(['Total buy-ins','Total earnings','Net profit / loss',
     '$365.00','$169.99','-$195.01*','$210.00','$134.99','-$75.01*','$210.00','$95.02','-$114.98']);
   await toggle.click();
   await expect(table.locator('.prize-total')).toHaveCount(0);
   await unlock(process.env.GSPR_BOARD_PIN);
   await expect(toggle).toHaveText('Hide earnings');
 }
 const [file]=await Promise.all([page.waitForEvent('download'),page.click('#points-download')]);
 expect(await file.failure()).toBeNull();
 expect(await page.evaluate(()=>{const t=current();return tournamentPoints([{...t,deal:{mode:'equal'}}]).rows.map(p=>p.rank)})).toEqual([1,1]);
 await page.reload();
 await openBoard(page);
 await expect(table.locator('.prize-total')).toHaveCount(0);
 await expect(toggle).toHaveText('Show earnings');
 await page.click('[data-view=overview]');
 await expect(page.locator('.points-panel')).toHaveCount(0);
 await expect(page.locator('.event-room')).toBeVisible();
});

test('In the points counts every paid finish, preserves all prize points and shares tied ranks',async({page})=>{
 await page.goto('/');
 const results=await page.evaluate(()=>{
   const podium=['A','B','C','D'];
   const event={completedAt:1,levels:structure(25,5,5),podium,
     players:podium.map(id=>({id,name:id,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]}))};
   const scores=deal=>tournamentPoints([{...event,deal}]).rows.map(r=>[r.name,r.inPoints,r.points]);
   return [
     scores({mode:'percent',ladder:[40,30,20,10]}),
     scores({mode:'amount',amounts:[4000,16000,12000,8000]}),
     scores({mode:'equal'})
   ];
 });
 expect(results[0]).toEqual([['A',1,32000],['B',1,24000],['C',1,16000],['D',1,8000]]);
 expect(results[1]).toEqual([['B',1,32000],['C',1,24000],['D',1,16000],['A',1,8000]]);
 expect(results[2].map(r=>r[1])).toEqual([1,1,1,1]);
});

test('Leaderboard shows all ranks in a single table',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 await page.evaluate(()=>{
   sessionStorage.setItem('gspr.admin','yes');
   const podium=['A','B','C','D'];
   const event={id:'test',name:'test',completedAt:1,levels:structure(25,5,5),level:0,podium,
     deal:{mode:'amount',amounts:[18000,12000,7000,3000]},
     players:podium.map(id=>({id,name:id,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]}))};
   localStorage.setItem('gspr.room.v1',JSON.stringify({selected:'test',tournaments:[event]}));
 });
 await page.reload();
 await openBoard(page);
 await expect(page.locator('.champions')).toHaveCount(0);
 await expect(page.locator('.points-panel tbody tr:visible td:first-child')).toHaveText(['1','2','3','4']);
 await expect(page.locator('.points-panel tbody tr:visible td:nth-child(2)')).toHaveText(['A','B','C','D']);
});
