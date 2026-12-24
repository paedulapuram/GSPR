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
