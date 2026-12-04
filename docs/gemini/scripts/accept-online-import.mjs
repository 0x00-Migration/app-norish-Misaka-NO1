import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const {Acde,expect}=await import(process.env.ACDEV_DRIVER || 'file:///opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js');
if(process.env.NORISH_INSTALLED_ACCEPTANCE!=='1'||!process.env.NORISH_PROJECT||!process.env.NORISH_EVIDENCE_DIR)throw Error('Use only an existing dedicated installed acceptance session.');
const acde=await Acde.attach({cwd:process.env.NORISH_PROJECT});
const row=(await acde.windows()).find(row=>row.app==='norish');
if(!row)throw Error('No acceptance app window');
const app=acde.window({id:row.id});
const result={time:new Date().toISOString(),sourceCommit:'7f5ab540597fc891b51ad9f76df0ece4b8ff3cee',url:'https://www.bbcgoodfood.com/recipes/perfect-scrambled-eggs-recipe',semanticUi:true,externalNetworkEnabled:true,businessActionsCalled:false,pageWritesInjected:false,importSubmittedOnce:false,passed:false};
try{
 await app.fill();await app.focus();
 const recipes=app.getByRole('link',{name:'Recipes',exact:true});
 for(let i=0;i<10&&!(await recipes.isVisible());i++){await app.getByRole('main').scroll(-800);await new Promise(r=>setTimeout(r,150));}
 await recipes.click();
 await expect(app.getByRole('heading',{name:'Your library',exact:true})).toBeVisible({timeout:15000});
 const imported=app.getByRole('heading',{name:/scrambled eggs/i});
 if(await imported.isVisible())throw Error('Fixture already exists; use a fresh isolated session rather than resubmitting.');
 await app.getByRole('textbox',{name:'Search or add recipe...',exact:true}).fill(result.url);
 result.importSubmittedOnce=true;
 await expect(imported).toBeVisible({timeout:120000});
 await imported.click();
 await expect(app.getByRole('heading',{name:/scrambled eggs/i,level:1})).toBeVisible({timeout:20000});
 await expect(app.getByRole('heading',{name:'Ingredients',exact:true})).toBeVisible();
 result.detail=await app.evaluate('({path:location.pathname,title:document.querySelector("h1")?.textContent})');
 result.passed=true;
}catch(error){result.error=String(error);process.exitCode=1;}
writeFileSync(join(process.env.NORISH_EVIDENCE_DIR,'online-import-7f5ab54.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
process.exit(process.exitCode||0);
