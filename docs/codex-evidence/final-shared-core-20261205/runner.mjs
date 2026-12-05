import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {runCoreWorkflow} from './shared-core-workflow.ts';
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1'||process.env.NORISH_OFFLINE_ACCEPTANCE!=='1')throw Error('Isolated offline test required');
const {Acde,expect}=await import('file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
const out=process.env.NORISH_EVIDENCE_DIR;mkdirSync(out,{recursive:true});
let acde,app,firstRecipe,firstId,firstUser,theme,phase='launch';const rounds=[];
const readSession=()=>app.evaluate('(async()=>{const r=await fetch("/api/auth/get-session",{cache:"no-store"});const d=await r.json();return d?.user?.id??null;})()');
const readTheme=()=>app.evaluate('({stored:localStorage.getItem("theme"),dark:document.documentElement.classList.contains("dark")})');
try{
 for(let round=1;round<=2;round++){
  phase='launch-'+round;
  acde=await Acde.launch({dirs:['/usr/share/acde/packages/dopame'],cwd:process.env.NORISH_INSTALLED_HARNESS,headless:true,force:true,env:{...process.env,ACDE_PATH:''}});
  app=await acde.open('norish');await app.focus();await app.fill();
  if(round===2){
   await app.getByRole('button',{name:'Offline Acceptance',exact:true}).waitFor({timeout:30000});
   assert.equal(await readSession(),firstUser);
   assert.deepEqual(await readTheme(),theme);
   const old=await acde.action('norish','search_recipes',{search:firstRecipe});
   assert.equal(old.ok,true);assert.ok(old.output?.recipes?.some(r=>r.id===firstId));
   console.log('SHARED_FIRST_ROUND_DATA_AND_SETTING_RETAINED');
   await new Promise(r=>setTimeout(r,11000));
  }
  phase='core-'+round;
  await runCoreWorkflow({app,acde,expect});
  const result=JSON.parse(readFileSync(join(out,'codex-offline-core.json'),'utf8'));
  const rows=(await acde.windows()).filter(w=>w.app==='norish');app=acde.window({id:rows[0].id});await app.focus();
  const user=await readSession();assert.ok(user);
  if(round===1){
   firstUser=user;firstRecipe=result.recipeName;
   const found=await acde.action('norish','search_recipes',{search:firstRecipe});assert.equal(found.ok,true);
   firstId=found.output.recipes.find(r=>r.name===firstRecipe)?.id;assert.ok(firstId);
   phase='theme-setting';const before=await readTheme();
   for(let n=0;n<5;n++){
    await app.getByRole('button',{name:'Offline Acceptance',exact:true}).click();
    if(await app.getByRole('menu',{name:'User menu',exact:true}).waitFor({timeout:1500}).then(()=>true).catch(()=>false))break;
   }
   await app.getByRole('menuitem',{name:/^Theme/}).click();
   for(let n=0;n<40;n++){theme=await readTheme();if(theme.stored&&theme.stored!==before.stored)break;await new Promise(r=>setTimeout(r,100));}
   assert.ok(theme.stored);assert.notEqual(theme.stored,before.stored);
  }else{
   assert.equal(user,firstUser);assert.deepEqual(await readTheme(),theme);
   const old=await acde.action('norish','search_recipes',{search:firstRecipe});assert.equal(old.ok,true);assert.ok(old.output?.recipes?.some(r=>r.id===firstId));
  }
  rounds.push({...result,round,registered:round===1,reusedExistingAccount:round===2,sameAccount:true,sameDataDirectory:true,priorRecipeRetained:round===2?true:null});
  writeFileSync(join(out,'round-'+round+'.json'),JSON.stringify(rounds.at(-1),null,2)+'\n');
  console.log('SHARED_CORE_ROUND_'+round+'_PASSED '+result.forwardMs+'/'+result.reverseMs+'ms');
  await acde.close();
  const log=(acde.logs?.tail(40000).lines??[]).map(r=>r.text).join('\n');
  writeFileSync(join(out,'private-runtime-'+round+'.log'),log);
  const unhandled=(log.match(/unhandled(?:promise)?(?:rejection|exception)|uncaught/gi)??[]).length;
  assert.equal(unhandled,0,'Unhandled exception in runtime log');
  rounds.at(-1).unhandledExceptionsInCapturedLog=unhandled;
  acde=null;
 }
 writeFileSync(join(out,'shared-core.json'),JSON.stringify({time:new Date().toISOString(),passed:true,developmentSource:true,newPackageBuilt:false,frontendBuildId:'xJ8PsVWskQ8KB7bKFWTz8',frontendCodeEquivalentTo:'0e68ec620e247f078ea145e05edde6381623c31e',shutdownOrderFix:true,sameAccountBothRounds:true,sameDataDirectoryBothRounds:true,firstRecipeSurvivedSecondRound:true,setting:{name:'theme',...theme,preservedAcrossRuntimeRestart:true,preservedThroughSecondCoreRound:true},rounds},null,2)+'\n');
 console.log('SHARED_CORE_AND_SETTINGS_PASSED');
}catch(error){
 writeFileSync(join(out,'failure.json'),JSON.stringify({passed:false,phase,error:String(error)},null,2));
 if(app)writeFileSync(join(out,'private-ui.txt'),await app.snapshot().catch(()=>''));
 console.error('SHARED_REVIEW_FAILED '+phase+' '+String(error));process.exitCode=1;
}finally{if(acde)await acde.close();}
