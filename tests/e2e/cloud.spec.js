const {test,expect}=require('@playwright/test')
test('private room isolates local records, persists changes and detects stale writes',async({page})=>{
  const logins=[]
  let row={version:1,data:{'gspr.room.v1':{tournaments:[],selected:null},'gspr.botTournaments.v2':[{}]}}
  await page.route('https://*.supabase.co/**',async route=>{
    const r=route.request()
    if(r.url().includes('/token')){
      logins.push(r.postDataJSON().email)
      return route.fulfill({json:{access_token:'test'}})
    }
    if(r.headers().authorization!=='Bearer test')return route.fulfill({status:403})
    if(r.method()==='PATCH'){
      if(!r.url().includes('version=eq.'+row.version))return route.fulfill({json:[]})
      row={version:row.version+1,data:r.postDataJSON().data}
    }
    return route.fulfill({json:[row]})
  })
  async function open(login='test@example.com'){
    await page.getByText('Open shared room',{exact:true}).click()
    await page.locator('dialog input[name=email]').fill(login)
    await page.locator('dialog input[name=pass]').fill('test')
    await page.getByText('Open room',{exact:true}).click()
    await expect(page.getByText('Shared room · Synced')).toBeVisible()
  }
  await page.goto('/')
  await open()
  await page.evaluate(()=>{
    const t={id:'check',name:'Layout',players:[],levels:structure(25,5,10),level:0,remaining:1500,buy:100,breakmin:10}
    db.tournaments=[t];db.selected=t.id;action('tv')
  })
  const exit=page.locator('[data-action=exit-tv]')
  await expect(page.locator('.timer-toolbar > button:first-child')).toContainText('Shared room')
  await exit.click({timeout:4000})
  await expect(exit).toHaveCount(0)
  await page.evaluate(()=>{db.playerNames=['Test'];save()})
  await expect.poll(()=>row.version).toBe(2)
  expect(row.data['gspr.botTournaments.v2']).toEqual([{}])
  expect(await page.evaluate(()=>localStorage.getItem(key))).toBeNull()
  await page.reload()
  await open('GSPRAdmin')
  expect(logins).toEqual(['test@example.com','gspradmin-7e4b31d9@example.com'])
  expect(await page.evaluate(()=>db.playerNames)).toEqual(['Test'])
  row.version++
  await page.evaluate(()=>{db.playerNames=['Conflict'];save()})
  await expect(page.getByText(/Conflict · Download/)).toBeVisible()
  expect(row.data['gspr.room.v1'].playerNames).toEqual(['Test'])
})
