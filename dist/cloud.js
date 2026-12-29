// Shared room. Credentials and cloud records live only in this tab.
globalThis.GSPRCloud=(()=>{
  const host='https://hqkoxvtmengljmcgyrsn.supabase.co'
  const apikey='sb_publishable_1lCndbyNdP0Jdx3IeWDuVQ_7pPNPWov'
  const path='/rest/v1/gspr_data?id=eq.main'
  let session,expires,room,version,dirty=false,busy=false,conflict=false,bar,timer
  async function request(endpoint,body,method=body?'POST':'GET'){
    const headers={apikey,'Content-Type':'application/json'}
    if(endpoint.startsWith('/rest')){
      if(Date.now()>=expires)await auth('refresh_token',{refresh_token:session.refresh_token})
      headers.Authorization='Bearer '+session.access_token
      headers.Prefer='return=representation'
    }
    const res=await fetch(host+endpoint,{method,headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(18000)})
    if(!res.ok)throw Error(res.status)
    return res.json()
  }
  async function auth(type,credentials){
    session=await request('/auth/v1/token?grant_type='+type,credentials)
    expires=Date.now()+((session.expires_in||3600)-90)*1000
  }
  function status(s){bar.textContent='Shared room · '+s}
  function download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(room)],{type:'application/json'}))
    a.download='GSPR-shared-'+Date.now()+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  function apply(row){
    const next=structuredClone(row.data[key])
    if(!Array.isArray(next.tournaments))throw Error('Invalid room')
    if(room && next.tournaments.some(t=>t.id===db.selected))next.selected=db.selected
    room=row.data
    version=row.version
    db=next
    status('Synced')
    render()
  }
  async function syncCloud(){
    if(!room||busy||conflict)return
    busy=true
    try{
      if(dirty){
        const snapshot=room
        status('Saving…')
        const [row]=await request(path+'&version=eq.'+version+'&select=version',{data:snapshot},'PATCH')
        if(!row){
          conflict=true
          status('Conflict · Download edits before reloading')
          return
        }
        version=row.version
        dirty=room!==snapshot
        status(dirty?'Saving…':'Synced')
        if(dirty)setTimeout(syncCloud,0)
      }else{
        const [v]=await request(path+'&select=version')
        if(!v)throw Error('Access')
        if(v.version!==version){
          const editing=()=>dirty||document.querySelector('dialog[open]')||['create','structure-detail'].includes(view)||document.activeElement.matches('input,textarea,select')
          if(editing())return status(dirty?'Saving…':'Update available')
          const [row]=await request(path+'&select=data,version')
          if(!editing())apply(row)
        }else if(!dirty)status('Synced')
      }
    }catch{status(dirty?'Unsaved · Click to retry':'Connection lost · Retry')}
    finally{busy=false}
  }
  function change(k,value){
    room={...room,[k]:value}
    dirty=true
    if(conflict)return
    status('Saving…')
    clearTimeout(timer)
    timer=setTimeout(syncCloud,200)
  }
  function loginCloud(){
    const d=document.createElement('dialog')
    d.innerHTML='<form style="padding:24px;display:grid;gap:16px"><h2>Shared room</h2>Use your approved GSPR account.<label>Email or username<input name="email" type="text" autocapitalize="none" spellcheck="false" autocomplete="username" required></label><label>Password<input name="pass" type="password" autocomplete="current-password" required></label><div role="alert"></div><button class="primary">Open room</button><button type="button">Cancel</button></form>'
    document.body.append(d)
    d.showModal()
    const f=d.querySelector('form'),button=f.querySelector('button'),error=f.querySelector('[role=alert]')
    f.lastElementChild.onclick=()=>d.close()
    d.onclose=()=>d.remove()
    f.onsubmit=async e=>{
      e.preventDefault()
      button.disabled=true
      error.textContent='Connecting…'
      try{
        const login=f.elements.email.value.trim()
        const email=login.toLowerCase()==='gspradmin'?'gspradmin-7e4b31d9@example.com':login
        if(!email.includes('@')){error.textContent='Enter your approved username or email.';return}
        await auth('password',{email,password:f.elements.pass.value})
        const [row]=await request(path+'&select=data,version')
        if(!d.open)return
        if(!row){error.textContent='No shared room available. Check membership and import status.';return}
        if(!Array.isArray(row.data?.[key]?.tournaments))throw Error()
        d.close()
        sessionStorage.removeItem('gspr.admin')
        leaderboardVisible=false
        signed=true
        tv=false
        view='overview'
        bar=document.createElement('button')
        bar.style='position:fixed;bottom:6px;left:8px;z-index:9999;background:#144438;color:white;padding:6px 12px;font-size:13px'
        bar.onclick=()=>conflict?download():syncCloud()
        document.body.append(bar)
        apply(row)
        setInterval(syncCloud,12000)
        window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
      }catch{error.textContent='Could not open the room. Check your login, password and connection.'}
      finally{button.disabled=false}
    }
  }
  function placeStatus(){
    if(!bar)return
    const toolbar=document.querySelector('.timer-toolbar')
    bar.style.position=toolbar?'static':'fixed'
    if(toolbar)toolbar.prepend(bar)
    else document.body.append(bar)
  }
  return {login:loginCloud,download,placeStatus,get active(){return !!room},
    get storage(){return room?{getItem:k=>JSON.stringify(room[k]??null),setItem:(k,v)=>change(k,JSON.parse(v))}:null},
    save(value){
      const copy=structuredClone(value)
      copy.selected=room[key].selected
      if(JSON.stringify(copy)!==JSON.stringify(room[key]))change(key,copy)
    }}
})()
