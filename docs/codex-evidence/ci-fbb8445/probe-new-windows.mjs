import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const {Acde}=await import(process.env.ACDEV_DRIVER||'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1'||!process.env.NORISH_PROJECT||!process.env.NORISH_EVIDENCE_DIR)throw Error('Dedicated installed acceptance session required.');
const acde=await Acde.attach({cwd:process.env.NORISH_PROJECT});
const firstRow=(await acde.windows()).find(r=>r.app==='norish');
if(!firstRow)throw Error('No test app window');
const first=acde.window({id:firstRow.id});
const samples=[];
for(let attempt=1;attempt<=3;attempt++){
 await first.focus();
 const button=first.getByRole('button',{name:'Open another window',exact:true});
 if(!(await button.isVisible()))await first.getByRole('button',{name:'Norish tools',exact:true}).click();
 const before=new Set((await acde.windows()).map(r=>r.id));
 await button.click();
 let row;const created=Date.now();
 while(!(row=(await acde.windows()).find(r=>r.app==='norish'&&!before.has(r.id)))){
  if(Date.now()-created>10000)throw Error('No new window');
  await new Promise(r=>setTimeout(r,100));
 }
 const second=acde.window({id:row.id});await second.focus();await second.fill();
 let page;const start=Date.now();
 while(Date.now()-start<20000){
  page=await second.evaluate('({ready:document.readyState,recovery:document.documentElement.dataset.norishStylesheetRecovery??null,stylesheetAttached:!!document.querySelector("link[rel=stylesheet]")?.sheet,navbarWidth:document.querySelector("nav")?.getBoundingClientRect().width??0,links:[...document.querySelectorAll("nav a")].map(e=>({text:e.textContent,width:e.getBoundingClientRect().width}))})');
  if(page.stylesheetAttached&&page.navbarWidth>0)break;
  await new Promise(r=>setTimeout(r,250));
 }
 samples.push({attempt,elapsedMs:Date.now()-start,...page,passed:!!page?.stylesheetAttached&&page.navbarWidth>0});
 await second.close();
}
const result={time:new Date().toISOString(),sourceCommit:'fbb84456125910511490afe9ada2057221e78590',runtime:'1.2.3 headless / software Vulkan',businessWrites:false,manualReload:false,samples,passed:samples.every(s=>s.passed),priorFailureErased:false};
writeFileSync(join(process.env.NORISH_EVIDENCE_DIR,'window-styles-probe-fbb8445.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));process.exit(result.passed?0:1);
