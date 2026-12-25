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

test('Sample tournaments open real roster controls without mixing with existing results',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const t={id:'original',name:'Existing event',players:[],level:0,levels:structure(15,4,10),remaining:0,completedAt:1};
    localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
  });
  await page.reload();
  const button=name=>page.getByRole('button',{name,exact:true});
  const original=await page.evaluate(()=>JSON.stringify(current()));
  await button('Add sample tournaments').click();
  await expect(page.locator('.event-card')).toHaveCount(4);
  for(const [status,size] of [['Live',12],['Paused',8],['Upcoming',9]]){
    const card=page.locator('.event-card').filter({has:page.getByText(status,{exact:true})});
    await card.getByRole('button',{name:'Open tournament'}).click();
    await expect(page.locator('.playerspanel tbody tr')).toHaveCount(size);
    expect(await page.evaluate(()=>current().players.reduce((a,p)=>a+p.chips,0)===stats(current()).chips)).toBe(true);
    if(status==='Upcoming')await expect(page.locator('[data-buyin]:checked')).toHaveCount(6);
    await page.reload();
  }
  expect(await page.evaluate(()=>savedPlayers().length)).toBe(0);
  await button('Remove sample tournaments').click();
  await button('Remove samples').click();
  await expect(page.locator('.event-card')).toHaveCount(1);
  expect(await page.evaluate(()=>JSON.stringify(db.tournaments[0]))).toBe(original);
});

test('Dashboard actions target the chosen event and both running clocks stay independent',async({page},info)=>{
  await page.clock.install({time:new Date('2026-12-25T11:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-25T11:01:00Z'));
  await page.goto('/');
  await page.evaluate(()=>sessionStorage.setItem('gspr.admin','yes'));
  await page.reload();
  const button=(name,parent=page)=>parent.getByRole('button',{name,exact:true});
  const card=name=>page.getByRole('article').filter({hasText:name});
  const live=card('Peachtree Open'),paused=card('Midtown Turbo'),upcoming=card('Sunday Deepstack');
  await button('Add sample tournaments').click();
  await expect(live.locator('[data-left]')).toHaveText('16:27');
  await expect(live.locator('[data-break-left]')).toHaveText('00:36:27');
  await expect(upcoming).toContainText('1 seat open');
  const start=await upcoming.locator('[data-start]').innerText();
  await page.clock.fastForward(1000);
  await expect(live.locator('[data-left]')).toHaveText('16:26');
  await expect(paused.locator('[data-left]')).toHaveText('07:53');
  await expect(upcoming.locator('[data-start]')).not.toHaveText(start);
  await button('Pause',live).click();
  await expect(button('Resume',live)).toBeVisible();
  await button('Resume',paused).click();
  await page.clock.fastForward(1000);
  await expect(live.locator('[data-left]')).toHaveText('16:26');
  await expect(paused.locator('[data-left]')).toHaveText('07:52');
  await button('Live tournaments, 1').click();
  await expect(live).toBeHidden();
  await expect(paused).toBeVisible();
  await button('Upcoming tournaments, 1').click();
  await upcoming.locator('summary').first().click();
  await expect(upcoming.locator('.dash-player')).toHaveCount(9);
  await expect(upcoming.getByRole('link')).toHaveAttribute('href',/^https:\/\/wa.me\//);
  await button('Draw tables',upcoming).click();
  await expect(page.locator('#seat-preview')).toContainText('Table 1');
  await button('Cancel').click();
  await button('Register players',upcoming).click();
  await expect(page.locator('#modal')).toContainText('Select players');
  await button('Cancel').click();
  await button('Start tournament',upcoming).click();
  await expect(button('Pause',upcoming)).toBeVisible();
  await button('List').click();
  await page.getByLabel('Sort tournaments').selectOption('players');
  await expect(page.getByRole('article').first()).toContainText('Peachtree Open');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('list.png'),fullPage:true});
  await button('TV view',paused).click();
  await expect(page.locator('body')).toHaveClass(/tv/);
  await expect(page.locator('#timer')).toHaveText('07:52');
  await page.locator('[data-action=exit-tv]').click();
  await expect(button('List')).toHaveAttribute('aria-pressed','true');
});
