// Rend les images [a,b) d'un clip (30 i/s) — usage : node render_range.js build.html outdir a b
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,html,out,a,b]=process.argv;const br=await chromium.launch();const p=await br.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html);await p.waitForFunction('window.ready',{timeout:20000});
const info=await p.evaluate(()=>clipInfo());const n=Math.ceil(info.end*30);fs.mkdirSync(out+'/seq',{recursive:true});
for(let i=+a;i<Math.min(+b,n);i++){const f=`${out}/seq/${String(i).padStart(5,'0')}.jpg`;if(fs.existsSync(f))continue;
 const d=await p.evaluate(t=>{renderAt(t);return document.getElementById('cv').toDataURL('image/jpeg',.93)},i/30);fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'))}
console.log('done',a,b,'of',n,'errors',errs);await br.close()})();
