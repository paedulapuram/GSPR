'use strict';
const keys=['gspr.room.v1','gspr.blindStructures.v1','gspr.botTournaments.v2','gspr.botTemplates.v1','gspr.botTournament.v1','gspr.botDraft.v1'];
const hosted='https://paedulapuram.github.io';
const local=['http://127.0.0.1:4390','http://localhost:4390'];
const el=id=>document.getElementById(id);
const report=text=>el('status').textContent=text;
function read(){
  return keys.map(k=>JSON.parse(localStorage.getItem(k)));
}
function counts([room,,games]){
  return (room?.tournaments?.length||0)+' tournaments · '+(room?.playerProfiles?.length||room?.playerNames?.length||0)+' players · '+(games?.length||0)+' bot tournaments';
}
function merge(before,incoming){
  const result=structuredClone(before);
  function union(a=[],b=[]){
    const seen=new Set(a.map(x=>typeof x==='string'?x.toLowerCase():x.id));
    return a.concat(b.filter(x=>!seen.has(typeof x==='string'?x.toLowerCase():x.id)));
  }
  for(let i=0;i<keys.length;i++){
    const data=incoming[i];
    if(!data)continue;
    if(!result[i])result[i]=data;
    else if(i===0){
      const room=result[i];
      for(const field of ['tournaments','trash','playerProfiles','playerTemplates','playerNames','deletedPlayerNames']){
        room[field]=union(room[field],data[field]);
      }
      room.selected??=data.selected;
    }else if(i<4)result[i]=union(result[i],data);
  }
  return result;
}
function save(data){
  const before=read(),after=merge(before,data),written=[];
  try{
    keys.forEach((key,i)=>{
      if(JSON.stringify(before[i])===JSON.stringify(after[i]))return;
      localStorage.setItem(key,JSON.stringify(after[i]));
      written.push(i);
    });
  }catch(error){
    for(const i of written.reverse()){
      if(before[i]===null)localStorage.removeItem(keys[i]);
      else localStorage.setItem(keys[i],JSON.stringify(before[i]));
    }
    throw error;
  }
}
function start(){
  el('site').textContent=location.origin;
  el('counts').textContent=counts(read());
  el('backup').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(keys.map((k,i)=>[k,read()[i]])))],{type:'application/json'}));
    a.download='GSPR-'+Date.now()+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  if(local.includes(location.origin)){
    const button=el('send');
    button.hidden=false;
    let target;
    button.onclick=()=>{
      target=window.open(hosted+'/GSPR/transfer.html','_blank');
      report(target?'Review the counts in the new tab and confirm the import.':'Allow pop-ups and try again.');
    };
    window.addEventListener('message',e=>{
      if(!target||e.source!==target||e.origin!==hosted)return;
      if(e.data==='gspr-ready')target.postMessage({type:'gspr-copy',data:read()},hosted);
      if(e.data==='gspr-saved')report('Transfer complete. Your original records remain here.');
    });
  }else if(location.origin===hosted&&window.opener){
    window.addEventListener('message',e=>{
      if(e.source!==window.opener||!local.includes(e.origin)||e.data?.type!=='gspr-copy')return;
      const data=e.data.data;
      report('From '+e.origin+'\n'+counts(data)+'\nAfter import · '+counts(merge(read(),data))+'\nOnly accept data from your own local GSPR server.');
      el('accept').hidden=false;
      el('accept').onclick=()=>{
        try{
          save(data);
          el('counts').textContent=counts(read());
          el('accept').hidden=true;
          report('Import complete. Open Overview to see your tournaments.');
          e.source.postMessage('gspr-saved',e.origin);
        }catch{report('Import failed. Check available browser storage and retry.')}
      };
    });
    for(const origin of local)window.opener.postMessage('gspr-ready',origin);
  }else report('Start the transfer from the local GSPR Overview on port 4390.');
}
if(typeof module!=='undefined')module.exports={merge,save,read};
else try{start()}catch{report('Could not read this browser’s GSPR data.')}
