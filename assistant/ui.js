const $=s=>document.querySelector(s);
let key='',id,timer;
async function send(action,body={}){
  const response=await fetch('/'+action,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok) throw Error(response.status===403?'Check the local key or reload if the server restarted.':'Request refused. Refresh and check the current proposal.');
  return response.json();
}
async function update(action,body){
  clearTimeout(timer);
  $('#error').textContent='';
  $('#draft').disabled=true;
  $('#publish').hidden=true;
  try{
    if(action) await send(action,body);
    const s=await send('status');
    $('#gate').hidden=true;
    $('#desk').hidden=false;
    $('#key').value='';
    $('#stage').textContent=s.stage;
    $('#message').textContent=[s.prompt,s.summary,s.commit].filter(Boolean).join('\n\n');
    $('#tests').textContent=s.tests||'';
    $('#warning').textContent=s.error||'';
    $('#preview').hidden=!s.preview;
    $('#preview').href=s.preview||'#';
    $('#changes').hidden=!s.diff;
    $('pre').textContent=s.diff||'';
    id=s.proposal;
    $('#publish').hidden=!id||s.busy;
    $('#draft').disabled=$('#discard').disabled=s.busy;
    if(s.busy) timer=setTimeout(()=>update(),1600);
  }catch(e){$('#error').textContent=e.message;$('#draft').disabled=false}
}
$('#unlock').onsubmit=e=>{e.preventDefault();key=$('#key').value.trim();update()};
$('#request').onsubmit=e=>{
  e.preventDefault();
  if(!id||confirm('Replace the current proposal?')) update('draft',{prompt:$('textarea').value.trim()});
};
$('#discard').onclick=()=>update('discard');
$('#publish').onclick=()=>{
  if(confirm('Commit the reviewed changes and push to paedulapuram/GSPR main? This starts public deployment.'))update('publish',{id});
};