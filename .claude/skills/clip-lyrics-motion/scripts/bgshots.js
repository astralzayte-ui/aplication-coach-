const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.ready',{timeout:20000});
const out=process.argv[3],times=process.argv[4].split(',').map(Number),bgs=process.argv[5].split(',');fs.mkdirSync(out,{recursive:true});
for(const bg of bgs)for(const t of times){const d=await p.evaluate(([t,bg])=>{setBG(bg);renderAt(t);return document.getElementById('cv').toDataURL('image/jpeg',.9)},[t,bg]);
fs.writeFileSync(`${out}/${bg}_${t.toFixed(2)}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
console.log('errors',errs);await b.close()})();
