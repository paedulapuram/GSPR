const {test,expect}=require('@playwright/test');
test('25 minute TV clock, purchases, announcements and selected ICM',async({page,baseURL})=>{
  await page.addInitScript(()=>{
    window.spoken=[];
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:u=>spoken.push(u.text)}});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  });
  await page.goto(baseURL);
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const t={id:'demo',name:'Night',structureId:'kupozi25',rebuyThrough:6,buy:100,fee:0,stack:20000,
      minutes:25,every:6,breakmin:10,level:0,remaining:1500,running:false,
      levels:BlindLibrary.get('kupozi25').levels,players:['A','B','C','D','E'].map(name=>({
        id:name,name,chips:20000,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]
      }))};
    localStorage.setItem('gspr.room.v1',JSON.stringify({tournaments:[t],selected:t.id}));
  });
  await page.reload();
  const click=s=>page.locator(s).first().click({timeout:3500});
  const save=()=>click('#modal .primary');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gspr.room.v1')).tournaments[0]);
  await click('[data-open-live]');
  await click('[data-action=toggle]');
  await click('[data-action=edit-level]');
  await page.fill('[name=duration]','1');
  await page.fill('[name=seconds]','0');
  await page.fill('[name=bb]','250');
  await save();
  expect((await read()).levels[1]).toMatchObject({seconds:1500,bb:400});
  expect(await page.evaluate(()=>BlindLibrary.get('kupozi25').levels[0].bb)).toBe(200);
  await click('[data-action=timer]');
  await click('[data-action=timer-display]');
  await click('.timer-toolbar [data-action=live-entry]');
  await save();
  expect((await read()).players[0].chips).toBe(40000);
  expect(await page.evaluate(()=>stats(current()).pool)).toBe(600);
  await click('[data-action=exit-tv]');
  await click('[data-player="E"][data-intent=eliminate]');
  await save();
  const speech=await page.evaluate(()=>spoken);
  expect(speech).toHaveLength(3);
  expect(speech[0]).toContain('Welcome to the Georgia Poker Room tournament! Maximum five buy-ins through the end of Level 6.');
  expect(speech[0]).not.toContain('A, B, C');
  expect(await page.evaluate(()=>welcomeText({...current(),date:'2025-12-28',venue:'Manish Place',rebuyThrough:5,levels:[{sb:100,bb:200}]}))).toBe('Welcome to the Georgia Poker Room tournament on December 28th at Manish Place! Maximum five buy-ins through the end of Level 5. One add-on at Level 6. 50 dollars for 15,000 chips. Good luck, everyone! Level 1. Small blind 100, big blind 200. Shuffle up and deal!');
  expect(speech[1]).toContain('Level 2. Small blind 200. Big blind 400');
  expect(speech[2]).toContain('E has been eliminated');
  expect(await page.evaluate(()=>[5,6,7].map(level=>!!rebuyClosed({...current(),level})))).toEqual([false,true,true]);
  await click('[data-action=finish]');
  await page.selectOption('[name=reason]','Agreed chop');
  await page.check('[name=settle]');
  await save();
  await page.check('[name=payout][value=icm]');
  await page.uncheck('[name=place][value=D]');
  await click('.settlement [type=submit]');
  await page.click('.settlement [data-confirm]');
  expect(await read()).toMatchObject({finishReason:'Agreed chop',podium:['A','B','C']});
  await page.reload();
  await click('[data-settle]');
  await expect(page.locator('.settlement')).toContainText('Agreed chop');
  expect(await page.evaluate(()=>settlementData(current(),current().podium).unallocated)).toBe(0);
});

test('create Kupozi and buy in a waiting player from TV',async({page,baseURL})=>{
  await page.goto(baseURL);
  await page.evaluate(()=>{sessionStorage.setItem('gspr.admin','yes')});
  await page.reload();
  await page.evaluate(()=>createLiveTournament());
  await page.selectOption('#new-tournament-structure','kupozi25');
  await expect(page.locator('[name=rebuyThrough]')).toHaveValue('6');
  await page.fill('#modal [name=name]','Sample night');
  await page.fill('#modal [name=newPlayers]','Player One');
  await page.click('#modal .primary');
  await page.click('[data-open-live]');
  await page.evaluate(()=>action('tv'));
  await page.click('.timer-toolbar [data-action=live-entry]');
  await page.click('#modal .primary');
  const state=await page.evaluate(()=>{
    const t=current(),s=stats(t);
    return [t.remaining,t.levels[6].break,t.rebuyThrough,t.players[0].chips,s.pool,s.chips];
  });
  expect(state).toEqual([1500,true,6,20000,100,20000]);
});
test('venue welcome, both warnings once and two buzzer pulses at zero',async({page,baseURL})=>{
  await page.goto(baseURL);
  const result=await page.evaluate(()=>{
    signed=true;
    const t={id:'test',name:'Kupozi',date:'2025-12-25',venue:"Kishore's place",players:[],rebuyThrough:6,
      levels:BlindLibrary.get('kupozi25').levels,level:0,running:true,ends:Date.now()+1500000};
    db.tournaments=[t];db.selected=t.id;
    const lines=[];
    speakEvent=(_,line)=>lines.push(line);
    const pulses=[];
    bellContext={state:'running',currentTime:0,createOscillator:()=>({frequency:{},connect:()=>({connect(){}}),start(){},stop(at){pulses.push(at)}}),
      createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){}}})};
    welcome(t);welcome(t);
    for(const seconds of [121,120,119,60,59,0]){
      t.ends=Date.now()+seconds*1000;
      announceMinute(t);
    }
    sync(t);sync(t);
    return {lines,pulses,level:t.level};
  });
  expect(result.lines).toHaveLength(3);
  expect(result.lines[0]).toContain("Kishore's place");
  expect(result.lines[0]).toContain("Welcome to the Georgia Poker Room tournament on December 25th at Kishore's place!");
  expect(result.lines[0]).not.toContain('players today');
  expect(result.lines[1]).toContain('Two minutes remaining in Level 1. Next, Level 2');
  expect(result.lines[2]).toContain('One minute remaining');
  expect(result.pulses).toEqual([.9,2]);
  expect(result.level).toBe(1);
});
test('blind schedule toggles back to the same running tournament and buy-ins',async({page,baseURL})=>{
  await page.goto(baseURL);
  await page.evaluate(()=>{
    sessionStorage.setItem('gspr.admin','yes');
    const t={id:'nav',name:'Navigation',venue:'Room',date:'2025-12-25',tableCount:1,buy:100,stack:20000,fee:0,
      minutes:25,every:6,breakmin:10,level:0,remaining:1500,running:true,ends:Date.now()+1500000,
      levels:BlindLibrary.get('kupozi25').levels,players:[{name:'Alex',id:'alex',chips:20000,entries:[{kind:'buyin',buy:100,fee:0,chips:20000}]}]};
    localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
  });
  await page.reload();
  await page.click('[data-open-live]');
  const before=await page.evaluate(()=>current());
  const toggle=page.getByRole('button',{name:'Current blind levels',exact:true});
  for(const back of [toggle,page.locator('[data-action=back-to-event]')]){
    await expect(toggle).toHaveAttribute('aria-pressed','false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed','true');
    await expect(toggle).toHaveClass(/primary/);
    await expect(page.locator('.panel.structure')).toBeVisible();
    await back.click();
    await expect(toggle).toHaveAttribute('aria-pressed','false');
    await expect(page.locator('[data-player=alex]').first()).toBeVisible();
    expect(await page.evaluate(()=>current())).toEqual(before);
  }
});
