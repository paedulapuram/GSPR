// Local preview only. Never replace an existing room.
function seedEnhancementRoom(){
  if(localStorage.getItem('gspr.room.v1'))return;
  const template=BlindLibrary.save({name:'Turbo · 25 minutes · break after Level 5',
    levels:BlindLibrary.get('turbo').levels.map(l=>({...l,seconds:l.break?300:1500}))});
  const players=Array.from({length:9},(_,i)=>({id:'test-'+i,name:'Player 0'+(i+1),table:1,seat:i+1,
    chips:20000,out:false,entries:[{kind:'buyin',buy:100,fee:0,chips:20000,paid:false,at:Date.now()}]}));
  const t={id:'enhancement-testing',name:'Enhancement Testing',venue:'Local preview',date:new Date().toISOString().slice(0,10),
    tableCount:1,finalTable:false,structureId:template.id,structureName:template.name,levels:template.levels,
    minutes:25,every:5,breakmin:5,level:0,remaining:1500,running:false,rebuyThrough:5,
    buy:100,stack:20000,fee:0,rebuy:100,rebuyFee:0,rebuyStack:20000,addon:50,addonStack:15000,players};
  localStorage.setItem('gspr.room.v1',JSON.stringify({selected:t.id,tournaments:[t]}));
}
seedEnhancementRoom();
