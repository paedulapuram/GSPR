const fs = require('node:fs');
const path = require('node:path');
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);

module.exports = class StatusReporter {
  onBegin(config, suite) {
    this.suite = suite;
    this.channel = config.projects[0].use.channel || 'chromium';
  }

  onEnd(result) {
    const rows = this.suite.allTests().map((test, index) => {
      const device = test.titlePath().slice(0,-1).some(x => /\bmobile\b/i.test(x)) ? 'Mobile' : 'Desktop';
      const last = test.results.at(-1);
      const state = test.outcome()==='flaky' ? 'Flaky' : !last || last.status==='skipped' ? 'Skipped' : last.status==='passed' ? 'Passed' : 'Failed';
      const button = test.title.startsWith('valid credentials open overview and');
      const enter = test.title.startsWith('valid credentials open overview with');
      const title = button ? 'Sign in and refresh' : enter ? 'Sign in with Enter' : test.title;
      const steps = button ? 'Fill the username and password fields. Click Sign in. Verify Room overview, reload the page and verify the overview again.' :
        enter ? 'Fill the username and password fields. Press Enter in the password field. Verify Room overview appears.' : test.title;
      const duration = test.results.reduce((s,r)=>s+r.duration,0);
      return {device,state,title,steps,duration,id:'TC-'+String(index+1).padStart(2,'0')};
    });
    const states=['Passed','Failed','Flaky','Skipped'];
    const counts=states.map(s=>rows.filter(r=>r.state===s).length);
    const total=rows.length;
    const rate=total?Math.round(100*counts[0]/total):0;
    const elapsed=(result.duration/1000).toFixed(2)+' s';
    const stamp=result.startTime.toISOString().replace('T',' ').slice(0,19)+' UTC';
    const ok=total && counts[0]===total && result.status==='passed';
    const label=ok?'All checks passed':result.status==='passed'?'Review results':'Run '+result.status;
    const summary=['GSPR | '+label,stamp,counts[0]+' of '+total+' passed ('+rate+'%)',counts[1]+' failed · '+counts[2]+' flaky · '+counts[3]+' skipped',elapsed].join(' · ');
    const cards=states.map((state,i)=>`<button class="card ${state}" data-filter="${state}" aria-pressed="false"><span>● &nbsp;${state}</span><b>${counts[i]}</b></button>`).join('');
    const tests=rows.map(r=>`<details data-device="${r.device}" data-state="${r.state}"><summary>
      <small>${r.id}</small><strong>${escape(r.title)}</strong><span>${r.device}</span><small>${r.duration} ms</small>
      <span class="badge ${r.state}">${r.state}</span></summary><article>${escape(r.steps)}<br>
      <small>${r.device==='Mobile'?'Mobile emulation · 390 × 844':'Desktop · 1440 × 900'} · ${escape(this.channel)}</small></article></details>`).join('');
    const html=fs.readFileSync(path.join(__dirname,'status.html'),'utf8').replace(/@@(\w+)@@/g,(_,key)=>({
      stamp,elapsed,rate,label:escape(label),summary:escape(summary),cards,tests,total,
      tone:ok?'Passed':'Flaky',passed:counts[0],channel:escape(this.channel)
    })[key]);
    const dir=path.resolve(__dirname,'../../reports');
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'GSPR-status.html'),html);
  }
};
