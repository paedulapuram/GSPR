const assert=require('node:assert/strict');
const {applyEdits,prepare,cleanup,status}=require('./server.cjs');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {chromium}=require('@playwright/test');
async function test(){
  const files=new Map([['dist/index.html','foo foo']]);
  for(const file of ['dist/index.html','../package.json'])
    assert.throws(()=>applyEdits(files,[{file,before:'foo',after:'test'}]));
  const child=spawn(process.execPath,[require.resolve('./server.cjs')],{stdio:['ignore','pipe','inherit']});
  let browser;
  try{
    let output='';
    for await(const chunk of child.stdout){
      output+=chunk;
      if(output.includes('Local access key:'))break;
    }
    const key=output.match(/key: (\w+)/)[1];
    const url='http://127.0.0.1:4488';
    assert.equal((await fetch(url+'/status',{method:'POST',headers:{Origin:url}})).status,403);
    assert.equal((await fetch(url+'/status',{method:'POST',headers:{Origin:'https://example.org',Authorization:'Bearer '+key}})).status,403);
    browser=await chromium.launch({channel:'chrome'});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(5000);
    await page.goto(url);
    await page.fill('#key',key);
    await page.click('#unlock button');
    await page.waitForSelector('#desk');
    await page.click('#discard');
    assert.equal(await page.isVisible('#publish'),false);
    console.log('PASS local key, origin, mobile UI and discard');
    await prepare('Smoke test',async()=>({summary:'Preview only',edits:[{
      file:'dist/index.html',before:'<title>GSPR',after:'<title>Smoke GSPR'
    }]}));
    const s=status();
    assert.equal(s.stage,'Ready for review');
    assert.match(s.diff,/Smoke GSPR/);
    await page.goto(s.preview);
    assert.match(await page.title(),/Smoke GSPR/);
    console.log('PASS isolated diff, preview, desktop and mobile login and reload');
  }finally{child.kill();cleanup();await browser?.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
