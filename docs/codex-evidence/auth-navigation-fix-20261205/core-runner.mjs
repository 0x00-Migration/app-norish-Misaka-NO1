import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {runCoreWorkflow} from '../e2e/core-workflow.ts';
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1'||process.env.NORISH_OFFLINE_ACCEPTANCE!=='1')throw Error('Dedicated offline fixture required');
const evidence=process.env.NORISH_EVIDENCE_DIR;
mkdirSync(evidence,{recursive:true});
const {Acde,expect}=await import('file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
const acde=await Acde.launch({dirs:['/usr/share/acde/packages/dopame'],cwd:process.env.NORISH_INSTALLED_HARNESS,headless:true,force:true,env:{...process.env,ACDE_PATH:''}});
let app;
try{
 app=await acde.open('norish');await app.focus();await app.fill();
 await runCoreWorkflow({app,acde,expect});
 const result=JSON.parse(readFileSync(join(evidence,'codex-offline-core.json'),'utf8'));
 Object.assign(result,{round:Number(process.env.NORISH_CORE_ROUND),baseInstalledSource:'95afbd38a2a2bf84cdbd303f30ae1970b63db2b8',developmentSource:true,validatedSourceCommit:'0e68ec620e247f078ea145e05edde6381623c31e',frontendBuildId:'xJ8PsVWskQ8KB7bKFWTz8',authHelperSha256:'1350844441eaebcbdc52675d49d8ee4083834bb493b252778ee76273f91844f0',baseMain:'788734da3b80cc36a919130230df0f712413c7cb',applicationCodeUnchanged:false,newPackageBuilt:false});
 const found=await acde.action('norish','search_recipes',{search:result.recipeName});
 if(!found.ok||!found.output?.recipes?.some(row=>row.name===result.recipeName))throw Error('Native action did not bind to signed-in account');
 const actionName='认证后动作-'+process.env.NORISH_CORE_ROUND+'-'+Date.now();
 const created=await acde.action('norish','create_recipe',{name:actionName,servings:2,ingredients:[{name:'番茄',amount:200,unit:'克'}],steps:['切好后煮熟']});
 if(!created.ok||!created.output?.recipeId)throw Error('Native create failed after authentication');
 const checked=await acde.action('norish','search_recipes',{search:actionName});
 if(!checked.ok||checked.output?.recipes?.length!==1||checked.output.recipes[0].id!==created.output.recipeId)throw Error('Native action duplicated or lost recipe');
 Object.assign(result,{nativeActionRebindPassed:true,nativeDeveloperActionCalls:3,duplicateActionWrite:false,actualChiefAcceptance:false});
 writeFileSync(join(evidence,'result.json'),JSON.stringify(result,null,2)+'\n');
 console.log('CORE_ROUND_'+process.env.NORISH_CORE_ROUND+'_PASSED '+result.forwardMs+'/'+result.reverseMs+'ms');
}catch(error){
 const page=app?await app.evaluate('({path:location.pathname,ready:document.readyState,bodyPresent:!!document.body,bodyTextLen:document.body?.innerText?.length??null,cssAttached:!!document.querySelector("link[rel=stylesheet]")?.sheet})').catch(()=>({unavailable:true})):null;
 writeFileSync(join(evidence,'failure.json'),JSON.stringify({round:Number(process.env.NORISH_CORE_ROUND),passed:false,error:String(error),page},null,2)+'\n');
 const logs=acde.logs?.tail(10000).lines??[];
 writeFileSync(join(evidence,'private-failure.log'),logs.map(row=>row.text).join('\n'));
 console.error('CORE_ROUND_FAILED '+String(error));process.exitCode=1;
}finally{await acde.close();}
