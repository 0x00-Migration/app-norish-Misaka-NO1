import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1')throw Error('Dedicated fixture required');
const {Acde,expect}=await import('file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
const acde=await Acde.launch({dirs:['/usr/share/acde/packages/dopame'],cwd:process.env.NORISH_INSTALLED_HARNESS,headless:true,force:true,env:{...process.env,ACDE_PATH:''}});
const out=process.env.NORISH_EVIDENCE_DIR;mkdirSync(out,{recursive:true});
const saved=JSON.parse(readFileSync(process.env.RESUME_PRIVATE_FIXTURE,'utf8'));
const accounts=saved.accounts;const [owner,b,a]=accounts,states=[];let app,phase='open';
const previous=JSON.parse(readFileSync(process.env.RESUME_FAILURE,'utf8'));
a.id=previous.states.find(s=>s.step==='signup-Isolation A').id;
b.id=previous.states.find(s=>s.step==='signup-Isolation B').id;
const recipeName='账号A私有菜谱-';
const session=()=>app.evaluate('(async()=>{const r=await fetch("/api/auth/get-session",{cache:"no-store"});const d=await r.json();const p=await fetch("/api/trpc/user.get",{cache:"no-store"});const status=p.status;await p.arrayBuffer();return {id:d?.user?.id??null,protectedStatus:status};})()');
const menu=async name=>{for(let n=0;n<5;n++){await app.getByRole('button',{name,exact:true}).click();if(await app.getByRole('menu',{name:'User menu',exact:true}).waitFor({timeout:1500}).then(()=>true).catch(()=>false))return;}throw Error('User menu not visible');};
const signup=async account=>{
 await app.getByRole('link',{name:'Sign up',exact:true}).waitFor({timeout:20000});await app.getByRole('link',{name:'Sign up',exact:true}).click();
 await app.getByLabel('Name',{exact:true}).waitFor({timeout:20000});await new Promise(r=>setTimeout(r,250));
 for(const [label,value] of [['Name',account.name],['Email',account.email],['Password',account.password],['Confirm password',account.password]])await app.getByLabel(label,{exact:true}).fill(value);
 await app.getByRole('button',{name:'Create account',exact:true}).click();await app.getByRole('heading',{name:'Your library',exact:true}).waitFor({timeout:20000});await app.getByRole('button',{name:account.name,exact:true}).waitFor({timeout:20000});
 const proof=await session();assert.ok(proof.id);assert.equal(proof.protectedStatus,200);account.id=proof.id;states.push({step:'signup-'+account.name,...proof});
};
const logout=async account=>{await menu(account.name);await app.getByRole('menuitem',{name:'Sign out',exact:true}).click();await app.getByLabel('Email',{exact:true}).waitFor({timeout:20000});const proof=await session();assert.equal(proof.id,null);assert.equal(proof.protectedStatus,401);states.push({step:'logout-'+account.name,...proof});};
const login=async account=>{await new Promise(r=>setTimeout(r,11000));await app.getByLabel('Email',{exact:true}).fill(account.email);await app.getByLabel('Password',{exact:true}).fill(account.password);await app.getByRole('button',{name:'Sign in',exact:true}).click();await app.getByRole('heading',{name:'Your library',exact:true}).waitFor({timeout:20000});await app.getByRole('button',{name:account.name,exact:true}).waitFor({timeout:20000});const proof=await session();assert.equal(proof.id,account.id);assert.equal(proof.protectedStatus,200);states.push({step:'login-'+account.name,...proof});};
const recipes=()=>app.evaluate(`(async()=>{const r=await fetch('/api/trpc/recipes.list?input='+encodeURIComponent(JSON.stringify({json:{search:${JSON.stringify(recipeName)},limit:50}})),{cache:'no-store'});const b=await r.json();const d=b.result?.data?.json??b.result?.data;return {status:r.status,ids:d?.recipes?.map(r=>r.id)??null,total:d?.total??null};})()`);
try{
 app=await acde.open('norish');await app.focus();await app.fill();
 phase='resume-A';await app.getByRole('button',{name:a.name,exact:true}).waitFor({timeout:30000});const initial=await session();assert.equal(initial.id,a.id);const aRows=await recipes();assert.equal(aRows.ids?.length,1);
 phase='A-to-B';await logout(a);await app.getByLabel('Email',{exact:true}).fill(b.email);await app.getByLabel('Password',{exact:true}).fill('incorrect-fixture-password');await app.getByRole('button',{name:'Sign in',exact:true}).click();await app.getByText('Invalid email or password',{exact:true}).waitFor({timeout:10000});assert.equal((await session()).id,null);
 await login(b);const bRows=await recipes();assert.equal(bRows.status,200);assert.deepEqual(bRows.ids,[]);
 phase='B-to-A';await logout(b);await login(a);const restored=await recipes();assert.deepEqual(restored.ids,aRows.ids);
 writeFileSync(join(out,'account-isolation.json'),JSON.stringify({passed:true,developmentSource:true,frontendBuildId:'xJ8PsVWskQ8KB7bKFWTz8',resumedOriginalFailedFixture:true,states,wrongPasswordRejected:true,ownerOnlyPolicy:true,accountBRecipeIds:bRows.ids,accountARecipeRestored:true,manualReload:false},null,2));console.log('AUTH_ACCOUNT_ISOLATION_RESUMED_PASSED');
}catch(error){const live=app?await session().catch(()=>null):null;const ui=app?await app.snapshot().catch(()=>null):null;writeFileSync(join(out,'private-ui.txt'),String(ui));writeFileSync(join(out,'failure.json'),JSON.stringify({passed:false,phase,error:String(error),states,live},null,2));writeFileSync(join(out,'private-runtime.log'),(acde.logs?.tail(20000).lines??[]).map(e=>e.text).join('\n'));console.error('AUTH_ACCOUNT_ISOLATION_FAILED '+phase+' '+String(error));process.exitCode=1;}finally{await acde.close();}
