const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.ready',{timeout:20000});
const info=await p.evaluate(()=>clipInfo());fs.writeFileSync(process.argv[3]+'/info.json',JSON.stringify(info));
const n=Math.ceil(info.end*30);fs.mkdirSync(process.argv[3]+'/seq',{recursive:true});
for(let i=0;i<n;i++){const d=await p.evaluate(t=>{renderAt(t);return document.getElementById('cv').toDataURL('image/jpeg',.93)},i/30);
fs.writeFileSync(`${process.argv[3]}/seq/${String(i).padStart(5,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
console.log('frames',n,'errors',errs);await b.close()})();
