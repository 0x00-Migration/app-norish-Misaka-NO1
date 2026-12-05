import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1')throw Error('Dedicated account required');
const {Acde}=await import('file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
const acde=await Acde.launch({dirs:['/usr/share/acde/packages/dopame'],cwd:process.env.NORISH_INSTALLED_HARNESS,headless:true,force:true,env:{...process.env,ACDE_PATH:''}});
const output=process.env.NORISH_EVIDENCE_DIR;mkdirSync(output,{recursive:true});
const samples=[];let app,phase='open';
const inspect=async()=>app.evaluate('({href:location.pathname+location.search,ready:document.readyState,bodyPresent:!!document.body,bodyTextLen:document.body?.innerText?.length??null,menuCount:document.querySelectorAll("[role=menu]").length,cssAttached:!!document.querySelector("link[rel=stylesheet]")?.sheet,recovery:document.documentElement?.dataset.norishStylesheetRecovery??null,alerts:[...document.querySelectorAll("[role=alert]")].map(e=>e.textContent)})');
try{
 app=await acde.open('norish');await app.focus();await app.fill();
 const email=`auth-probe-${Date.now()}@example.test`,password=randomBytes(18).toString('base64url');
 phase='register';await app.getByRole('link',{name:'Sign up',exact:true}).waitFor({timeout:30000});await app.getByRole('link',{name:'Sign up',exact:true}).click();
 await app.getByLabel('Name',{exact:true}).fill('Auth Probe');await app.getByLabel('Email',{exact:true}).fill(email);await app.getByLabel('Password',{exact:true}).fill(password);await app.getByLabel('Confirm password',{exact:true}).fill(password);await app.getByRole('button',{name:'Create account',exact:true}).click();
 await app.getByRole('heading',{name:'Your library',exact:true}).waitFor({timeout:20000});
 for(let cycle=1;cycle<=10;cycle++){
  // Preserve upstream authentication limits (fourth attempt within ten seconds is 429).
  // Pace test users instead of weakening the application or retrying a rejected login.
  await new Promise(resolve=>setTimeout(resolve,11000));
  phase=`${cycle}:open-user-menu`;
  const menu=app.getByRole('menu',{name:'User menu',exact:true});
  for(let attempt=0;attempt<5;attempt++){
   await app.getByRole('button',{name:'Auth Probe',exact:true}).click();
   if(await menu.waitFor({timeout:1500}).then(()=>true).catch(()=>false))break;
   await new Promise(resolve=>setTimeout(resolve,400));
  }
  await menu.waitFor({timeout:5000});
  phase=`${cycle}:sign-out`;await app.getByRole('menuitem',{name:'Sign out',exact:true}).click();
  await app.getByLabel('Email',{exact:true}).waitFor({timeout:20000});samples.push({cycle,phase:'signed-out',...await inspect()});
  phase=`${cycle}:fill-login`;await app.getByLabel('Email',{exact:true}).fill(email);await app.getByLabel('Password',{exact:true}).fill(password);phase=`${cycle}:sign-in`;await app.getByRole('button',{name:'Sign in',exact:true}).click();
  await app.getByRole('heading',{name:'Your library',exact:true}).waitFor({timeout:20000});samples.push({cycle,phase:'signed-in',...await inspect()});
 }
 writeFileSync(join(output,'auth-navigation.json'),JSON.stringify({sourceCommit:'95afbd38a2a2bf84cdbd303f30ae1970b63db2b8',runtime:'1.2.3 headless / software Vulkan',passed:true,cycles:10,manualReload:false,priorFailureErased:false,samples},null,2));
 console.log('AUTH_NAVIGATION_POST_REBOOT_10_CYCLES_PASSED');
}catch(error){
 const page=app?await inspect().catch(()=>({diagnosticUnavailable:true})):null;
 writeFileSync(join(output,'auth-navigation.json'),JSON.stringify({sourceCommit:'95afbd38a2a2bf84cdbd303f30ae1970b63db2b8',passed:false,phase,error:String(error),page,samples,priorFailureErased:false},null,2));
 console.error('Auth probe failed at '+phase);process.exitCode=1;
}finally{await acde.close();}
