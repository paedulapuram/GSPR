const {test,expect}=require('@playwright/test')
test('private room isolates local records, persists changes and detects stale writes',async({page})=>{
  let row={version:1,data:{'gspr.room.v1':{tournaments:[],selected:null},'gspr.botTournaments.v2':[{}]}}
  await page.route('https://*.supabase.co/**',async route=>{
    const r=route.request()
    if(r.url().includes('/token'))return route.fulfill({json:{access_token:'test'}})
    if(r.headers().authorization!=='Bearer test')return route.fulfill({status:403})
    if(r.method()==='PATCH'){
      if(!r.url().includes('version=eq.'+row.version))return route.fulfill({json:[]})
      row={version:row.version+1,data:r.postDataJSON().data}
    }
    return route.fulfill({json:[row]})
  })
  async function open(){
    await page.getByText('Open shared room',{exact:true}).click()
    await page.locator('dialog input[name=email]').fill('test@example.com')
    await page.locator('dialog input[name=pass]').fill('test')
    await page.getByText('Open room',{exact:true}).click()
    await expect(page.getByText('Shared room · Synced')).toBeVisible()
  }
  await page.goto('/')
  await open()
  await page.evaluate(()=>{db.playerNames=['Test'];save()})
  await expect.poll(()=>row.version).toBe(2)
  expect(row.data['gspr.botTournaments.v2']).toEqual([{}])
  expect(await page.evaluate(()=>localStorage.getItem(key))).toBeNull()
  await page.reload()
  await open()
  expect(await page.evaluate(()=>db.playerNames)).toEqual(['Test'])
  row.version++
  await page.evaluate(()=>{db.playerNames=['Conflict'];save()})
  await expect(page.getByText(/Conflict · Download/)).toBeVisible()
  expect(row.data['gspr.room.v1'].playerNames).toEqual(['Test'])
})
