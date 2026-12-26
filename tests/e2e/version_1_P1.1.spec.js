const {test,expect}=require('@playwright/test');
const path=require('node:path');

test.describe.serial('version_1_P1.1',()=>{
  let page, paused;
  const errors=[];
  const players=()=>page.click('[data-view=event]');
  const settlement=()=>page.click('[data-view=event-settlement]');
  const first=()=>page.locator('.playerspanel tbody tr').first();
  const bill=()=>page.locator('.settlement-screen tbody tr').first();
  const clock=()=>page.locator('#timer');
  const checkStack=async()=>{
    await expect(first().locator('td').nth(5)).toContainText('40,000');
    await expect(first().locator('.counter strong')).toHaveText('1');
  };
  const checkPayment=async()=>{
    await expect(bill().locator('.total-purchase')).toHaveText('$200.00');
    await expect(bill().locator('.purchase-paid strong')).toHaveText('$75.00');
    await expect(bill().locator('.purchase-paid')).toContainText('Pending $125.00');
  };
  test.beforeAll(async({browser,baseURL},info)=>{
    page=await browser.newPage({baseURL,viewport:info.project.use.viewport});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('/');
    await page.addScriptTag({path:path.resolve(__dirname,'../fixtures/enhancement.js')});
    await page.reload();
    await page.getByLabel('Username').fill('admin');
    await page.getByLabel('Password').fill('admin');
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await expect(page.locator('h1')).toHaveText('Room overview');
  });
  test.afterEach(async({},info)=>{
    if(info.status!=='passed'&&page&&!page.isClosed())await info.attach('Failure',{body:await page.screenshot(),contentType:'image/png'});
    expect(errors).toEqual([]);
  });
  test.afterAll(async()=>{await page?.context().close()});

  test('Open Enhancement Testing and verify nine entries',async()=>{
    await page.click('[data-open-live]');
    await expect(page.locator('h1')).toHaveText('Enhancement Testing');
    const rows=page.locator('.playerspanel tbody tr');
    await expect(rows).toHaveCount(9);
    await expect(rows.locator('[data-buyin]:checked')).toHaveCount(9);
    await expect(rows.locator('td:nth-child(6)')).toHaveText(Array(9).fill(/20,000/));
    await expect(page.locator('.metrics')).toContainText('$900');
    await expect(clock()).toHaveText('25:00');
    await expect(page.locator('[data-action=toggle]')).toContainText('Start');
  });

  test('Check 25-minute levels and the break after Level 5',async()=>{
    const toggle=page.locator('[data-action=current-structure]');
    await toggle.click();
    const levels=page.locator('.structure tbody tr');
    await expect(page.locator('.structure h2')).toContainText('Turbo');
    for(let i=0;i<5;i++){
      await expect(levels.nth(i)).toContainText('Level '+(i+1));
      await expect(levels.nth(i).locator('td').last()).toHaveText('25 min');
    }
    await expect(levels.nth(5)).toContainText('Break');
    await expect(levels.nth(5).locator('td').last()).toHaveText('5 min');
    await expect(levels.nth(6)).toContainText('Level 6');
    await toggle.click();
  });

  test('Add a $100 rebuy and verify 40,000 chips and a $1,000 pool',async()=>{
    await page.getByLabel('Add rebuy for Player 01',{exact:true}).click();
    await checkStack();
    await expect(page.locator('.metrics')).toContainText('$1,000');
    await expect(page.locator('.purchase-paid')).toHaveCount(0);
  });

  test('Open Settlement and verify the $200 purchase',async()=>{
    await settlement();
    await expect(page.locator('.settlement-screen tbody tr')).toHaveCount(9);
    await expect(bill()).toContainText('Player 01');
    await expect(bill().locator('.total-purchase')).toHaveText('$200.00');
    await expect(page.locator('[data-intent=plus],[data-action=prize-money]')).toHaveCount(0);
  });

  test('Record $75 paid and verify $125 pending',async()=>{
    await page.getByLabel('Edit total purchase paid for Player 01').click();
    await page.fill('[name=purchaseAmount]','75');
    await expect(page.locator('#purchase-balance')).toContainText('Pending $125.00');
    await page.getByRole('button',{name:'Save payment'}).click();
    await checkPayment();
  });

  test('Return to Players and verify the stack and rebuy are unchanged',async()=>{
    await players();
    await checkStack();
    await expect(clock()).toHaveText('25:00');
    await expect(page.locator('.settlement-screen')).toHaveCount(0);
  });

  test('Run the clock across both screens and pause it',async()=>{
    await page.click('[data-action=toggle]');
    await expect(clock()).not.toHaveText('25:00');
    const before=await clock().innerText();
    const deadline=await page.evaluate(()=>current().ends);
    await settlement();
    await checkPayment();
    await expect.poll(()=>page.evaluate(()=>remaining(current()))).toBeLessThan(Number(before.slice(0,2))*60+Number(before.slice(3)));
    await players();
    await expect(clock()).not.toHaveText(before);
    expect(await page.evaluate(()=>current().ends)).toBe(deadline);
    await page.click('[data-action=toggle]');
    await expect(page.locator('[data-action=toggle]')).toContainText('Start');
    paused=await clock().innerText();
    expect(paused).toMatch(/^24:/);
  });

  test('Reload and verify the paused clock, rebuy and partial payment',async()=>{
    await page.reload();
    await page.click('[data-open-live]');
    await checkStack();
    await expect(clock()).toHaveText(paused);
    await expect(page.locator('[data-action=toggle]')).toContainText('Start');
    await settlement();
    await checkPayment();
    await players();
  });

  test('Finish, award $500 / $300 / $200 and reconcile the report',async()=>{
    await page.click('[data-action=finish]');
    await page.click('#modal .primary');
    await settlement();
    await page.click('[data-action=prize-money]');
    await page.check('[name=payout][value=standard]');
    for(let i=0;i<3;i++)await page.locator('select[name=place]').nth(i).selectOption('test-'+i);
    await page.getByRole('button',{name:'Save prize money'}).click();
    const rows=page.locator('.settlement-screen tbody tr');
    await expect(rows.locator('td:nth-child(6)')).toHaveText(['$500.00','$300.00','$200.00',...Array(6).fill('$0.00')]);
    await expect(rows.locator('.balance-cell')).toHaveText([/Receive \$375.00/,/Receive \$200.00/,/Receive \$100.00/,...Array(6).fill(/Pay \$100.00/)]);
    await page.click('[data-action=generate-settlements]');
    const report=page.locator('#balance-report');
    await expect(report).toContainText('Receive · 3 +$675.00');
    await expect(report).toContainText('Pay · 6 -$600.00');
    await expect(report).toContainText('Verified difference +$75.00');
  });
});
