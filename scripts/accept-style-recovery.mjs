// Fault injection uses a real local backend: acdev route() only intercepts
// fetch/XHR and cannot simulate a stylesheet resource load failure.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
const {Acde}=await import(process.env.ACDEV_DRIVER||'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1'||!process.env.STYLE_PROBE_ROOT)throw Error('Run under a dedicated acceptance account with STYLE_PROBE_ROOT.');
const root=resolve(process.env.STYLE_PROBE_ROOT), fixture=join(root,'app');
mkdirSync(join(fixture,'public'),{recursive:true});
const compiled=await new Bun.Transpiler({loader:'ts'}).transform(readFileSync(resolve(import.meta.dirname,'../src/native-styles.ts'),'utf8'));
writeFileSync(join(fixture,'public/guard.js'),compiled);
writeFileSync(join(fixture,'package.json'),JSON.stringify({name:'norish-style-probe',type:'module',packageManager:'bun@1.4.5'}));
writeFileSync(join(fixture,'acde.config.jsonc'),JSON.stringify({type:'app',id:'norish-style-probe',label:'Stylesheet recovery fixture',entry:'/',framework:'none',size:[640,480],backend:{entry:'server.ts',port:80},capabilities:{}}));
const serverSource=String.raw`
let pages=0;const requests=[];
export default {fetch(request){const u=new URL(request.url);
 if(u.pathname==='/'){pages++;return new Response('<!doctype html><html><head><link rel="stylesheet" href="/_next/static/css/fixture.css"></head><body><h1>Stylesheet fixture</h1><input aria-label="Draft" value="unsaved fixture"><div class="probe">Layout probe</div><script type="module">import {recoverNativeStylesheets} from "/guard.js";recoverNativeStylesheets();</script></body></html>',{headers:{'Content-Type':'text/html'}});}
 if(u.pathname==='/_next/static/css/fixture.css'){requests.push(u.search);const mode='__MODE__';const fail=mode==='always-fail'||(mode==='first-fail'&&requests.length===1);return new Response(fail?'deliberate stylesheet failure':'.probe{height:64px;width:240px;background:rgb(12,34,56)}',{status:fail?503:200,headers:{'Content-Type':'text/css','Cache-Control':'no-store'}});}
 if(u.pathname==='/metrics')return Response.json({pages,requests});return new Response('not found',{status:404});}};
`;
const results=[];
for(const mode of ['healthy','first-fail','always-fail']){
 writeFileSync(join(fixture,'server.ts'),serverSource.replace('__MODE__',mode));
 const harness=join(root,mode);mkdirSync(harness,{recursive:true});
 const acde=await Acde.launch({dirs:[fixture],cwd:harness,headless:true,force:true,env:{...process.env,STYLE_PROBE_MODE:mode,ACDE_PATH:''}});
 try{
  const row=(await acde.windows()).find(r=>r.app==='norish-style-probe');if(!row)throw Error('Fixture window missing');
  const app=acde.window({id:row.id});const start=Date.now();let page;
  while(Date.now()-start<16000){
   page=await app.evaluate('({state:document.documentElement.dataset.norishStylesheetRecovery??null,attached:[...document.querySelectorAll("link[rel=stylesheet]")].filter(e=>e.sheet).length,height:document.querySelector(".probe")?.getBoundingClientRect().height,draft:document.querySelector("input")?.value})');
   if((mode==='healthy'&&page.height===64)||(mode==='first-fail'&&page.state==='recovered')||(mode==='always-fail'&&page.state==='failed'))break;
   await new Promise(r=>setTimeout(r,200));
  }
  // Allow another grace period to catch accidental endless retries.
  await new Promise(r=>setTimeout(r,3500));
  const metrics=await app.evaluate('(async()=>await (await fetch("/metrics")).json())()');
  const expected=mode==='healthy'?1:mode==='first-fail'?2:3;
  const passed=metrics.pages===1&&metrics.requests.length===expected&&page.draft==='unsaved fixture'&&(mode==='always-fail'?page.state==='failed':page.height===64);
  results.push({mode,...page,...metrics,expectedCssRequests:expected,passed});
 }finally{await acde.close();}
}
const report={time:new Date().toISOString(),realRuntime:true,realHttp503:true,pageReloadUsed:false,cases:results,passed:results.every(r=>r.passed)};
writeFileSync(join(root,'style-recovery-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
if(!report.passed)process.exitCode=1;
