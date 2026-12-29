const {test,expect}=require('@playwright/test');
test('TV countdown and level labels', async ({page})=>{
  await page.goto('/');
  await page.getByLabel('Username').fill('admin');
  await page.getByLabel('Password').fill('admin');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.locator('[data-action=create]').first().click();
  await page.locator('[data-action=custom-create]').click();
  await page.locator('#modal [name=name]').fill('TV clock test');
  await page.locator('#modal [name=date]').fill('2099-12-24');
  await page.locator('#modal [name=startTime]').fill('18:00');
  await page.getByRole('button',{name:'Save tournament'}).click();
  await page.getByText('More actions',{exact:true}).click();
  await page.getByRole('button',{name:'Edit tournament'}).click();
  const start=page.locator('#modal [name=startTime]');
  await expect(start).toHaveValue('18:00');
  await start.fill('19:30');
  await page.getByRole('button',{name:'Save changes'}).click();
  await page.reload();
  await page.getByRole('button',{name:'Open tournament'}).click();
  await page.getByRole('button',{name:'Edit tournament'}).click();
  await expect(start).toHaveValue('19:30');
  await page.getByRole('button',{name:'Cancel'}).click();
  await page.locator('[data-action=timer]').first().click();
  await page.locator('[data-action=timer-display]').click();
  await expect(page.locator('#event-label')).toHaveText('Starts in');
  const initial=await page.locator('#event-time').innerText();
  await expect(page.locator('#event-time')).not.toHaveText(initial);
  for(const [width,height] of [[1280,720],[1920,1080]]){
    await page.setViewportSize({width,height});
    const box=await page.locator('.event-countdown').boundingBox();
    expect(box.x).toBeGreaterThan(width/2);
    expect(box.x+box.width).toBeLessThanOrEqual(width);
    const label=await page.getByText('TIME REMAINING',{exact:true}).boundingBox();
    const next=await page.locator('.next-blind-line').boundingBox();
    expect(label.y+label.height).toBeLessThanOrEqual(next.y+1);
    const stacks=await page.locator('.clock-stacks').boundingBox();
    expect(stacks.y+stacks.height).toBeLessThanOrEqual(height);
  }
});
test('TV names, seat numbers and purchase totals fit nine rows',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const t={id:'tv',name:'Friday tournament',venue:'Room',date:'2026-12-25',tableCount:1,buy:100,fee:0,stack:20000,minutes:25,every:6,breakmin:10,
      levels:structure(25,6,10),level:0,remaining:1500,running:false,
      players:['Chandu','Kishore','Manish','Alex','Vipin','Prem','Rahul','Prashu','AG'].map((name,i)=>({
        id:name,name,table:1,seatNo:i+1,chips:i?20000:55000,entries:(i?['buyin']:['buyin','rebuy','addon']).map(kind=>({kind,buy:kind==='addon'?50:100,fee:0,chips:kind==='addon'?15000:20000}))
      }))};
    localStorage.setItem('gspr.room.v1',JSON.stringify({tournaments:[t],selected:t.id}));
  });
  await page.reload();
  await page.click('[data-open-live]');
  await page.evaluate(()=>action('tv'));
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('.air-board')).not.toContainText('Leaderboard');
  await expect(page.locator('.air-scroll th')).toHaveText(['Seat','Player','Status']);
  await expect(page.locator('.air-scroll tbody td:first-child')).toHaveText(['1','2','3','4','5','6','7','8','9']);
  for(const [width,height] of [[1280,720],[1920,1080],[1440,900]]){
    await page.setViewportSize({width,height});
    await expect(page.locator('.field-summary strong')).toHaveText(['9','9','9','1','1']);
    await expect(page.locator('.field-summary small')).toHaveText(['Registered players','Players in play','Buy-ins','Rebuys','Add-ons']);
    await expect(page.locator('.clock-stack strong').first()).toContainText('23,889');
    await expect(page.locator('.clock-stack strong').nth(1)).toContainText('215,000');
    expect(await page.locator('.field-summary>div').evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1))).toBe(true);
    const issues=await page.locator('.air-scroll').evaluate(box=>[box,...box.querySelectorAll('td,th,td small,td span')].filter(c=>c.scrollWidth>c.clientWidth+1||c.scrollHeight>c.clientHeight+1).map(c=>[c.tagName,c.textContent.slice(0,20),c.scrollHeight,c.clientHeight,c.scrollWidth,c.clientWidth]));
    expect(issues).toEqual([]);
  }
  await expect(page.locator('.air-scroll tbody tr').first()).toContainText('2 buy-ins · 1 add-on');
  await page.click('[data-action=live-entry]');
  await expect(page.locator('#entry-review')).toContainText('$250');
  await expect(page.locator('#entry-review')).toContainText('75,000 chips');
  await page.selectOption('#modal [name=player]','Kishore');
  await expect(page.locator('#entry-review')).toContainText('$100');
  await page.click('#modal .primary');
  await expect(page.locator('.air-scroll tbody tr').filter({hasText:'Kishore'})).toContainText('2 buy-ins · 0 add-ons');

  await expect(page.locator('.field-summary strong')).toHaveText(['9','9','9','2','1']);
  await expect(page.locator('.clock-stack strong').nth(1)).toContainText('235,000');
  await expect(page.locator('.room-metrics')).toContainText('$1,150');
  const before=await page.evaluate(()=>current().players);
  const settings=page.locator('[data-action=stack-visibility]');
  await settings.click();
  await page.uncheck('#modal [name=high]');
  await page.click('#modal .primary');
  await expect(page.locator('.clock-stack>span')).toHaveText(['Average stack','Total chips in play','Smallest stack']);
  await settings.click();
  await page.uncheck('#modal [name=low]');
  await page.uncheck('#modal [name=players]');
  await page.click('#modal .primary');
  await expect(page.locator('.clock-stack>span')).toHaveText(['Average stack','Total chips in play']);
  await expect(page.locator('.air-scroll th')).toHaveText(['Seat','Player','Status']);
  await expect(page.locator('.air-scroll tbody tr').first()).toContainText('2 buy-ins');
  await settings.click();
  for(const key of ['high','low','players'])await page.check('#modal [name='+key+']');
  await page.click('#modal .primary');
  await expect(page.locator('.clock-stack')).toHaveCount(4);
  await expect(page.locator('.air-scroll th')).toHaveCount(5);
  expect(await page.evaluate(()=>current().players)).toEqual(before);
  await page.evaluate(()=>{
    const t=current();
    t.players[0].seatNo=9;
    t.players[8].seatNo=1;
    t.players[2].out=true;
    render();
  });
  await expect(page.locator('.air-player span')).toHaveText(['AG','Kishore','Alex','Vipin','Prem','Rahul','Prashu','Chandu','Manish']);
  await expect(page.locator('.air-scroll tbody td:first-child')).toHaveText(['1','2','4','5','6','7','8','9','—']);
  await expect(page.locator('.field-summary strong')).toHaveText(['9','8','9','2','1']);
  await expect(page.locator('.air-scroll tbody tr').last()).toContainText('Eliminated');
});

test('TV elimination and bulk add-ons preserve purchases and exclude players who are out',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    signed=true;
    const players=['A','B','C','D','E'].map((name,i)=>({name,id:name,table:1,seatNo:i+1,chips:i===4?0:20000,
      entries:i===4?[]:[{kind:'buyin',buy:100,chips:20000,fee:0}]}));
    db={selected:'bulk',tournaments:[{id:'bulk',name:'TV test',players,tableCount:1,levels:structure(25,5,10),
      level:5,remaining:600,buy:100,stack:20000,fee:0,breakmin:10}]};
    action('tv');
  });
  const tool=a=>page.locator('.timer-toolbar [data-action='+a+']');
  const apply=page.locator('#modal .primary');
  await expect(tool('add')).toHaveCount(0);
  await expect(tool('select-players')).toBeVisible();
  await tool('live-eliminate').click();
  await page.selectOption('[name=eliminate-player]','A');
  await apply.click();
  await expect(page.locator('.field-summary strong')).toHaveText(['5','3','4','0','0']);
  await tool('live-addons').click();
  await expect(page.locator('#addon-list input[value=A]')).toHaveCount(0);
  await expect(page.locator('#addon-list input[value=E]')).toBeDisabled();
  await page.check('#addon-list input[value=B]');
  await expect(page.locator('#addon-total')).toContainText('$50 · +15,000 chips');
  await apply.click();
  await tool('live-addons').click();
  await expect(page.locator('#addon-list input[value=B]')).toBeDisabled();
  await page.check('#all-addons');
  await expect(page.locator('#addon-total')).toContainText('2 selected · $100 · +30,000 chips');
  await apply.click();
  await expect(page.locator('.field-summary strong')).toHaveText(['5','3','4','0','3']);
  await expect(page.locator('.room-metrics')).toContainText('$550');
  await expect(page.locator('.clock-stack strong').nth(1)).toContainText('125,000');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem(key)).tournaments[0].players.map(p=>[!!p.out,p.chips,p.entries.length]))).toEqual([[true,0,1],[false,35000,2],[false,35000,2],[false,35000,2],[false,0,0]]);
  await tool('live-addons').click();
  await expect(apply).toBeDisabled();
});
