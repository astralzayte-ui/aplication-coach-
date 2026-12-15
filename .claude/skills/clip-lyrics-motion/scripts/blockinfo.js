const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.ready');
const r=await p.evaluate(()=>window.blockInfo());r.forEach(x=>console.log(x));await b.close()})();
