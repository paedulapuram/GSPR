// Keep the assistant and its credentials off the public Pages site.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {randomBytes} = require('node:crypto');
const {promisify} = require('node:util');
const execute = promisify(require('node:child_process').execFile);
function exec(...args){
  const promise=execute(...args);
  promise.child.stdin.end();
  return promise;
}
const root = path.resolve(__dirname, '..');
const host = '127.0.0.1';
const origin = 'http://'+host+':4488';
const remote = 'https://github.com/paedulapuram/GSPR.git';
const key = randomBytes(24).toString('hex');
const cli = '/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex';
const run = async (cwd, program, args, timeout=60000) =>
  (await exec(program,args,{cwd,timeout,maxBuffer:4000000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})).stdout.trim();
const git = (...args)=>run(root,'git',args);
let state={stage:'Ready'}, busy=false, folder, preview, base, revision, proposal;
function cleanup(){
  preview?.close(); preview=undefined;
  if(folder) fs.rmSync(folder,{recursive:true,force:true});
  folder=undefined;
}
function applyEdits(files,edits){
  if(!Array.isArray(edits)||edits.length>50) throw Error('Invalid proposal');
  for(const {file,before,after} of edits){
    const source=files.get(file);
    if(!source || !before || typeof after!=='string' || source.split(before).length!==2)
      throw Error('Could not uniquely match an edit in '+file+'. Try a smaller request.');
    files.set(file,source.replace(before,()=>after));
  }
}
const schema={type:'object',additionalProperties:false,required:['summary','edits'],properties:{
  summary:{type:'string'},edits:{type:'array',items:{type:'object',additionalProperties:false,
  properties:{file:{type:'string'},before:{type:'string'},after:{type:'string'}},required:['file','before','after']}}}};
async function suggest(dir,prompt){
  fs.writeFileSync(path.join(folder,'schema.json'),JSON.stringify(schema));
  const output=path.join(folder,'answer.json');
  const instructions='Work only on this GSPR static app. Read relevant files. Return exact unique literal text replacements, paths relative to this directory, e.g. dist/app.js. Existing JS, CSS and HTML only. Keep changes minimal. No shell instructions in results. Return no edits for questions or unsupported tasks. Request: '+prompt;
  try{
    await run(dir,fs.existsSync(cli)?cli:'codex',['exec','--no-subagents','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only','--output-schema',path.join(folder,'schema.json'),'-o',output,instructions],480000);
  }catch(e){throw Error('Codex failed. Check codex login and connectivity. '+(e.stderr||e.code||'').toString().slice(-350))}
  return JSON.parse(fs.readFileSync(output,'utf8'));
}
async function checkRepo(){
  if(await git('status','--porcelain')) throw Error('Commit or set aside existing changes first.');
  if(await git('rev-parse','HEAD')!==base) throw Error('Project changed. Generate a fresh proposal.');
  if(await git('remote','get-url','--push','origin')!==remote) throw Error('Unexpected GitHub destination.');
}
async function prepare(prompt,generate=suggest){
  cleanup();
  state={stage:'Reading GSPR',prompt};
  base=await git('rev-parse','HEAD');
  await checkRepo();
  folder=fs.mkdtempSync(path.join(os.tmpdir(),'gspr-review-'));
  const dir=path.join(folder,'source');
  const repo=path.join(folder,'review');
  await run(folder,'git',['clone','--no-local','--quiet',root,repo]);
  const local=(...args)=>run(repo,'git',args);
  if(await local('rev-parse','HEAD')!==base) throw Error('Source changed. Retry.');
  const files=new Map();
  for(const file of (await local('ls-files','dist')).split('\n')){
    if(!/^dist\/[\w./-]+\.(js|html|css)$/.test(file)) continue;
    const src=path.join(repo,file);
    if(!fs.lstatSync(src).isFile()) throw Error('Unexpected file type');
    files.set(file,fs.readFileSync(src,'utf8'));
    fs.mkdirSync(path.dirname(path.join(dir,file)),{recursive:true});
    fs.copyFileSync(src,path.join(dir,file));
  }
  state.stage='Drafting changes';
  const {summary,edits}=await generate(dir,prompt);
  state.summary=summary;
  applyEdits(files,edits);
  for(const [file,body] of files) fs.writeFileSync(path.join(repo,file),body);
  const diff=await local('diff','--no-ext-diff','--','dist');
  if(!diff){state.stage='No changes';return}
  state.diff=diff;
  state.stage='Checking code';
  await local('diff','--check');
  for(const file of new Set(edits.map(e=>e.file))) if(file.endsWith('.js')) await run(repo,process.execPath,['--check',file]);
  const types={'.css':'text/css','.js':'text/javascript','.html':'text/html'};
  preview=http.createServer((req,res)=>{
    const name='dist'+req.url.split('?')[0].replace(/\/$/,'/index.html');
    if(req.headers.host!==new URL(state.preview).host||!files.has(name)) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':types[path.extname(name)]+'; charset=utf-8','Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'self'; frame-ancestors 'self'; worker-src 'none'"});
    res.end(files.get(name));
  });
  await new Promise((resolve,reject)=>preview.once('error',reject).listen(0,host,resolve));
  state.preview='http://'+host+':'+preview.address().port+'/';
  state.stage='Testing desktop and mobile login';
  const {chromium}=require('@playwright/test');
  const {LoginPage}=require('../tests/e2e/pages/login');
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const width of [1440,390]){
      const page=await browser.newPage({viewport:{width,height:900},isMobile:width===390});
      page.setDefaultTimeout(8000);
      const login=new LoginPage(page);
      await login.open(state.preview);
      await login.signIn();
      await login.overview.waitFor();
      await page.reload();
      await login.overview.waitFor();
      await page.close();
    }
  }finally{await browser.close()}
  await local('add','--','dist');
  revision=await local('write-tree');
  proposal=randomBytes(16).toString('hex');
  Object.assign(state,{stage:'Ready for review',proposal,tests:'Desktop and mobile sign-in and reload passed.'});
}
async function publish(id){
  if(!id||id!==proposal||state.stage!=='Ready for review') throw Error('Review a tested change first.');
  await checkRepo();
  const repo=path.join(folder,'review');
  const local=(...args)=>run(repo,'git',args);
  if(await local('write-tree')!==revision || await local('rev-parse','HEAD')!==base) throw Error('Proposal changed.');
  state.stage='Publishing';
  delete state.proposal;
  for(const setting of ['user.name','user.email']) await local('config',setting,await git('config',setting));
  await local('commit','-m','Update GSPR from reviewed assistant proposal');
  const sha=await local('rev-parse','HEAD');
  if(await local('rev-parse','HEAD^{tree}')!==revision) throw Error('Commit differs from reviewed changes.');
  await git('fetch',repo,sha);
  await checkRepo();
  await git('merge','--ff-only',sha);
  state.commit=sha;
  await git('push','origin',sha+':refs/heads/main');
  state.stage='Pushed to main · check GitHub Actions for deployment';
}
function start(){
  http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    if(req.headers.host!==new URL(origin).host) return res.writeHead(403).end();
    if(req.method==='GET' && ['/','/ui.js'].includes(req.url)){
      const js=req.url==='/ui.js';
      res.setHeader('Content-Type',js?'text/javascript':'text/html; charset=utf-8');
      return res.end(fs.readFileSync(path.join(__dirname,js?'ui.js':'index.html')));
    }
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers.authorization!=='Bearer '+key) return res.writeHead(403).end();
    res.setHeader('Content-Type','application/json');
    try{
      let body='';
      for await(const part of req){body+=part;if(body.length>24000) throw Error('Request too long')}
      const {prompt,id}=JSON.parse(body);
      if(req.url==='/status')return res.end(JSON.stringify({...state,busy}));
      if(busy) return res.writeHead(409).end();
      let job;
      if(req.url==='/draft' && typeof prompt==='string' && prompt.trim() && prompt.length<=4000) job=()=>prepare(prompt);
      else if(req.url==='/publish' && id && id===state.proposal) job=()=>publish(id);
      else if(req.url==='/discard') job=()=>{cleanup();state={stage:'Ready'}};
      else return res.writeHead(400).end();
      busy=true;
      Promise.resolve().then(job).catch(e=>{
        state.stage='Stopped';state.error=(e.stdout||e.message).slice(0,1300);delete state.proposal;
      }).finally(()=>busy=false);
      res.end('{}');
    }catch{res.writeHead(400).end()}
  }).listen(4488,host,()=>console.log('GSPR assistant:',origin,'\nLocal access key:',key));
}
if(require.main===module){process.on('exit',cleanup);process.on('SIGINT',()=>process.exit());start()}
module.exports={applyEdits,prepare,cleanup,status:()=>state};
