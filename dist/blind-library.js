(function(root){
const key='gspr.blindStructures.v1';
function levels(minutes,every,breakMinutes){const pairs=[[100,200],[200,400],[300,600],[400,800],[500,1000],[600,1200],[800,1600],[1000,2000],[1500,3000],[2000,4000],[3000,6000],[4000,8000],[6000,12000],[8000,16000],[10000,20000],[15000,30000]];const rows=[];pairs.forEach(([sb,bb],i)=>{rows.push({name:'Level '+(i+1),sb,bb,ante:bb,seconds:minutes*60});if((i+1)%every===0&&i<pairs.length-1)rows.push({name:'Break',break:true,seconds:breakMinutes*60})});return rows}
function defaults(){return [{id:'standard',name:'Standard · 20-minute levels',levels:levels(20,5,10)},{id:'turbo',name:'Turbo · 10-minute levels',levels:levels(10,5,5)},{id:'deepstack',name:'Deepstack · 30-minute levels',levels:levels(30,4,10)},{id:'kupozi25',name:'Kupozi · 25 minutes · rebuys through level 6',levels:levels(25,6,10)}].map(s=>({...s,protected:true}))}
function all(){let saved=[];try{saved=JSON.parse((globalThis.GSPRCloud?.storage||localStorage).getItem(key))||[]}catch{}const base=defaults();return [...base,...saved.filter(s=>!base.some(d=>d.id===s.id))]}
function list(){return all().filter(s=>!s.deleted)}
function get(id){return list().find(s=>s.id===id)}
function validate(rows){if(!rows.length||!rows.some(l=>!l.break))throw Error('Add at least one playing level.');for(const l of rows){if(!Number.isFinite(l.seconds)||l.seconds<60||l.seconds>7200)throw Error('Durations must be between 1 and 120 minutes.');if(!l.break&&(!Number.isInteger(l.sb)||!Number.isInteger(l.bb)||!Number.isInteger(l.ante)||l.sb<1||l.bb<l.sb||l.ante<0))throw Error('Use whole chips with a big blind at least as large as the small blind.')}}
function save(item){
  if(item.timing&&(!Array.isArray(item.timing)||item.timing.length!==3||item.timing.some(n=>!Number.isInteger(n)||n<1||n>120)))throw Error('Enter 1–120 whole minutes for every player group.');
if(defaults().some(s=>s.id===item.id))throw Error('Clone this default template before saving changes.');validate(item.levels);if(!item.name.trim())throw Error('Enter a structure name.');const rows=all(),copy=JSON.parse(JSON.stringify(item));let count=0;copy.levels.forEach(l=>l.name=l.break?'Break':'Level '+(++count));copy.name=copy.name.trim();copy.id||=crypto.randomUUID();copy.deleted=false;copy.protected=false;const i=rows.findIndex(s=>s.id===copy.id);if(i>=0)rows[i]=copy;else rows.push(copy);(globalThis.GSPRCloud?.storage||localStorage).setItem(key,JSON.stringify(rows));return copy}
function remove(id){if(defaults().some(s=>s.id===id))return;const rows=all(),s=rows.find(s=>s.id===id);if(s)s.deleted=true;(globalThis.GSPRCloud?.storage||localStorage).setItem(key,JSON.stringify(rows))}
function restore(id){const rows=all(),s=rows.find(s=>s.id===id);if(s)s.deleted=false;(globalThis.GSPRCloud?.storage||localStorage).setItem(key,JSON.stringify(rows))}
root.BlindLibrary={all,list,get,save,remove,restore,validate};
})(globalThis);
