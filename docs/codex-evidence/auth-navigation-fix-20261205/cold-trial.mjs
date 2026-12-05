import {mkdirSync,writeFileSync} from 'node:fs';
import {randomBytes,createHash} from 'node:crypto';
import {join} from 'node:path';
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1')throw Error('Dedicated fixture required');
const {Acde}=await import('file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
const out=process.env.NORISH_EVIDENCE_DIR;mkdirSync(out,{recursive:true});
const acde=await Acde.launch({dirs:['/usr/share/acde/packages/dopame'],cwd:process.env.NORISH_INSTALLED_HARNESS,headless:true,force:true,env:{...process.env,ACDE_PATH:'',ACDE_LOG:'info'}});
const trial=Number(process.env.NORISH_AUTH_TRIAL),samples=[];
let app,phase='open';
const snapshot=()=>app.evaluate(`({path:location.pathname,ready:document.readyState,bodyPresent:!!document.body,bodyTextLen:document.body?.innerText?.length??null,outerHtmlLen:document.documentElement?.outerHTML?.length??null,nativeMounted:document.documentElement?.dataset.norishNative??null,documentMarker:globalThis.__norishAuthDoc??null,recovery:document.documentElement?.dataset.norishStylesheetRecovery??null,css:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>({href:new URL(e.href,location.href).pathname,attached:!!e.sheet})),scripts:[...document.querySelectorAll('script[src]')].map(e=>new URL(e.src,location.href).pathname)})`);
const resources=async()=>{
 try{const data=await app.network({limit:1000});return {dropped:data.dropped,next:data.next,entries:data.entries.map(e=>({seq:e.seq,time:e.time,at:e.at,kind:e.kind,method:e.method,path:new URL(e.url,'http://acde.local').pathname,status:e.status,done:e.done,ms:e.ms,responseBytes:e.responseBytes,error:e.error?String(e.error).slice(0,200):null}))};}catch(error){return {unavailable:String(error)};}
};
let expectedUser=null;
const sample=async(label)=>{
 const page=await snapshot();
 const auth=await app.evaluate('(async()=>{const r=await fetch("/api/auth/get-session",{cache:"no-store"});const d=await r.json();const p=await fetch("/api/trpc/user.get",{cache:"no-store"});const status=p.status;await p.arrayBuffer();return {userId:d?.user?.id??null,protectedStatus:status};})()');
 samples.push({label,at:Date.now(),page,auth,network:await resources()});
 if(page.documentMarker!=='trial-'+trial)throw Error('Authentication replaced the native document');
 if(label==='signed-up'){if(!auth.userId||auth.protectedStatus!==200)throw Error('Signup session missing');expectedUser=auth.userId;}
 if(label==='signed-out'&&(auth.userId!==null||auth.protectedStatus!==401))throw Error('Signout retained authorization');
 if(label==='signed-in'&&(auth.userId!==expectedUser||auth.protectedStatus!==200))throw Error('Signin session mismatch');
};
const waitHydrated=async()=>{const end=Date.now()+20000;while((await snapshot()).nativeMounted!=='true'){if(Date.now()>end)throw Error('Native React mount not ready');await new Promise(r=>setTimeout(r,100));}};
try{
 app=await acde.open('norish');await app.evaluate('globalThis.__norishAuthDoc='+JSON.stringify('trial-'+trial));await app.focus();await app.fill();
 phase='signup-open';await app.getByRole('link',{name:'Sign up',exact:true}).waitFor({timeout:30000});await app.getByRole('link',{name:'Sign up',exact:true}).click();
 await app.getByLabel('Name',{exact:true}).waitFor({timeout:20000});await waitHydrated();
 const email=`cold-${trial}-${Date.now()}@example.test`,password=randomBytes(18).toString('base64url');
 phase='signup';await app.evaluate('globalThis.__norishAuthDoc='+JSON.stringify('trial-'+trial));await app.getByLabel('Name',{exact:true}).fill('Cold Auth');await app.getByLabel('Email',{exact:true}).fill(email);await app.getByLabel('Password',{exact:true}).fill(password);await app.getByLabel('Confirm password',{exact:true}).fill(password);await app.getByRole('button',{name:'Create account',exact:true}).click();
 await app.getByRole('heading',{name:'Your library',exact:true}).waitFor({timeout:20000});await waitHydrated();await sample('signed-up');
 phase='signout';const menu=app.getByRole('menu',{name:'User menu',exact:true});
 for(let n=0;n<5;n++){await app.getByRole('button',{name:'Cold Auth',exact:true}).click();if(await menu.waitFor({timeout:1500}).then(()=>true).catch(()=>false))break;}
 await menu.waitFor({timeout:5000});await app.getByRole('menuitem',{name:'Sign out',exact:true}).click();await app.getByLabel('Email',{exact:true}).waitFor({timeout:20000});await waitHydrated();await sample('signed-out');
 phase='signin';await app.getByLabel('Email',{exact:true}).fill(email);await app.getByLabel('Password',{exact:true}).fill(password);await app.getByRole('button',{name:'Sign in',exact:true}).click();
 await new Promise(r=>setTimeout(r,100));await sample('after-signin-click');
 await app.getByRole('heading',{name:'Your library',exact:true}).waitFor({timeout:20000});await waitHydrated();await sample('signed-in');
 writeFileSync(join(out,'trial.json'),JSON.stringify({developmentSource:true,validatedSourceCommit:'0e68ec620e247f078ea145e05edde6381623c31e',frontendBuildId:'xJ8PsVWskQ8KB7bKFWTz8',trial,passed:true,samples,manualReload:false},null,2));console.log('AUTH_COLD_'+trial+'_PASSED');
}catch(error){
 const page=app?await snapshot().catch(()=>({unavailable:true})):null;
 const network=app?await resources():null;
 const logs=acde.logs?.tail(20000).lines??[];
 writeFileSync(join(out,'private-runtime.log'),logs.map(e=>e.text).join('\n'));
 let htmlHash=null;
 if(app){try{const html=await app.evaluate('document.documentElement?.outerHTML??""');writeFileSync(join(out,'private-page.html'),html);htmlHash=createHash('sha256').update(html).digest('hex');}catch{}}
 writeFileSync(join(out,'trial.json'),JSON.stringify({developmentSource:true,validatedSourceCommit:'0e68ec620e247f078ea145e05edde6381623c31e',frontendBuildId:'xJ8PsVWskQ8KB7bKFWTz8',trial,passed:false,phase,error:String(error),page,network,samples,privateHtmlSha256:htmlHash,manualReload:false},null,2));console.error('AUTH_COLD_'+trial+'_FAILED '+phase+' '+String(error));process.exitCode=1;
}finally{await acde.close();}
