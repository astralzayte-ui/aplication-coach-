const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.ready',{timeout:20000});
const info=await p.evaluate(()=>clipInfo());console.log(JSON.stringify(info));
const times=process.argv[4]?process.argv[4].split(',').map(Number):[];
fs.mkdirSync(process.argv[3],{recursive:true});
for(const t of times){const d=await p.evaluate(t=>{renderAt(t);return document.getElementById('cv').toDataURL('image/jpeg',.85)},t);
fs.writeFileSync(`${process.argv[3]}/f_${t.toFixed(2)}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
await p.screenshot({path:process.argv[3]+'/page.png'});
console.log('errors:',errs);await b.close()})();
