const {test,expect}=require('@playwright/test');

async function openModule(page,view){
  await page.goto('/');
  await page.getByLabel('Username').fill('admin');
  await page.getByLabel('Password').fill('admin');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.locator('[data-view="'+view+'"]').first().click();
}

test('Players · save without playing style and edit the profile',async({page})=>{
  await openModule(page,'directory');
  await page.click('[data-room-action=add-player]');
  await page.fill('#modal [name=name]','Smoke Player');
  await page.click('#modal .primary');
  await page.click('[aria-label="Edit Smoke Player"]');
  await page.fill('#modal [name=name]','Updated Player');
  await page.click('#modal .primary');
  await page.reload();
  await page.click('[data-view=directory]');
  await expect(page.locator('[aria-label="Edit Updated Player"]')).toBeVisible();
});

test('Blinds · clone Kupozi and save an independent schedule',async({page})=>{
  await openModule(page,'structure');
  await page.click('[data-copy-structure=kupozi25]');
  await page.fill('#blind-detail-form [name=structureName]','Smoke Schedule');
  const levels=page.locator('[data-level-index]');
  const count=await levels.count();
  expect(count).toBeGreaterThan(0);
  await page.click('#append-break');
  await expect.poll(()=>levels.count()).toBeGreaterThan(count);
  await page.click('#blind-detail-form button.primary');
  await expect(page.getByText('Smoke Schedule',{exact:true}).first()).toBeVisible();
  await expect(page.locator('[data-copy-structure=kupozi25]')).toBeVisible();
});

test('Bots · clone a preset, start play, pause and resume',async({page})=>{
  await openModule(page,'bots');
  await expect(page.locator('[data-clone-default]')).toHaveCount(3);
  await page.locator('[data-clone-default]').first().click();
  if(await page.locator('#fill-bots').isEnabled())await page.click('#fill-bots');
  await page.click('#start-roster');
  await expect(page.locator('#bot-clock')).toBeVisible();
  await page.click('#pause-bots');
  await expect(page.locator('#pause-bots')).toHaveText('Resume');
  await page.click('#pause-bots');
  await expect(page.locator('#pause-bots')).toHaveText('Pause');
});

test('Assistant · verify the local launch target without submitting a request',async({page})=>{
  await page.addInitScript(()=>{window.open=url=>{window.launchTarget=url}});
  await openModule(page,'assistant');
  expect(await page.evaluate(()=>window.launchTarget)).toBe('http://127.0.0.1:4488/');
});

async function study(page){
  await openModule(page,'study');
  const room=page.frameLocator('.study-frame');
  await expect.poll(()=>room.locator('#auth-form').evaluate(form=>!!form.onsubmit)).toBe(true);
  await room.locator('#auth-form [name=username]').fill('admin');
  await room.locator('#auth-password').fill('admin');
  await room.locator('#auth-submit').click();
  await expect(room.locator('#aa-table')).toBeVisible();
  return room;
}

test('Study Poker · switch from practice to notebook and back',async({page})=>{
  const room=await study(page);
  await room.locator('#aa-notebook').click();
  await expect(room.locator('#aa-study')).toBeHidden();
  await room.locator('#aa-practice').click();
  await expect(room.locator('#aa-table')).toBeVisible();
});

test('My Training · start a session and review an answer',async({page})=>{
  const room=await study(page);
  await room.locator('#my-training-button').click();
  await room.locator('#training-start').click();
  await room.locator('[name=training-confidence][value=Sure]').check();
  await room.locator('[data-training-answer]').first().click();
  await expect(room.locator('#training-next')).toBeVisible();
});

test('Poker Coach · verify 169 hands and select suited ace king',async({page})=>{
  const room=await study(page);
  await room.locator('#coach-button').click();
  await expect(room.locator('#poker-coach [data-hand]')).toHaveCount(169);
  const hand=room.locator('[data-hand=AKs]');
  await hand.click();
  await expect(hand).toHaveAttribute('aria-pressed','true');
});

test('Terminology · open a lesson and start a quiz',async({page})=>{
  const room=await study(page);
  await room.locator('#terminology-button').click();
  await room.locator('[data-lesson]').first().click();
  await expect(room.locator('[data-step]').first()).toBeVisible();
  await room.locator('#poker-terminology [data-start]').first().click();
  await expect(room.locator('[data-choice],[data-pick],[data-order-row]').first()).toBeVisible();
});

test('Stacks · reveal a hint, answer and move to the next hand',async({page})=>{
  const room=await study(page);
  await room.locator('#stack-module-button').click();
  await room.locator('#stack-hint').click();
  await expect(room.locator('.stack-hint')).toBeVisible();
  await room.locator('[data-stack-answer]').first().click();
  await room.locator('#stack-next').click();
  await expect(room.locator('[data-stack-answer]').first()).toBeEnabled();
});
