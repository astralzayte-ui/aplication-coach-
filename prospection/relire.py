"""Fabriquer des planches pour regarder les cartes choisies : python relire.py 1 20 planche.png"""

import asyncio
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import httpx

ICI = Path(__file__).resolve().parent
PHOTO = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
await Promise.all(JSON.parse(process.argv[2]).map(async([u,f])=>{const p=await b.newPage({viewport:{width:900,height:1270}});
try{await p.goto(u,{waitUntil:'domcontentloaded',timeout:20000});await p.waitForTimeout(3000);
await p.evaluate(()=>{for(const e of document.querySelectorAll('body *')){const c=getComputedStyle(e);if(c.position==='fixed')e.style.display='none'}});
const y=await p.evaluate(()=>{const n=document.createTreeWalker(document.body,4);let t;while(t=n.nextNode()){if(/\\d\\s?€|\\d[.,]\\d0/.test(t.data)&&t.parentElement.offsetHeight){return t.parentElement.getBoundingClientRect().top+scrollY}}return 0});
await p.evaluate(y=>scrollTo(0,Math.max(0,y-260)),y);await p.waitForTimeout(700);await p.screenshot({path:f})}catch(e){}await p.close()}));await b.close()})()"""


async def main() -> None:
    de, a, sortie = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    liste = [r for r in json.loads((ICI / "sortie" / "liste.json").read_text()) if de <= r["rang"] <= a]
    with tempfile.TemporaryDirectory() as t:
        d = Path(t)
        (d / "photo.js").write_text(PHOTO)
        async with httpx.AsyncClient(timeout=20, follow_redirects=True, headers={"User-Agent": "Mozilla/5.0"}) as c:
            async def un(r):
                try:
                    (d / f"{r['rang']}.pdf").write_bytes((await c.get(r["carte"])).content)
                    p = await asyncio.create_subprocess_exec("pdftoppm", "-l", "1", "-scale-to", "1270", "-png", "-singlefile",
                                                             str(d / f"{r['rang']}.pdf"), str(d / str(r["rang"])), stderr=subprocess.DEVNULL)
                    await asyncio.wait_for(p.wait(), 25)
                except (httpx.HTTPError, TimeoutError) as e:
                    print(r["rang"], type(e).__name__)
            pages = [[r["carte"], str(d / f"{r['rang']}.png")] for r in liste if r["forme"] == "page"]
            photo = await asyncio.create_subprocess_exec("node", str(d / "photo.js"), json.dumps(pages))
            await asyncio.gather(photo.wait(), *(un(r) for r in liste if r["forme"] != "page"))
        vues = []
        for r in liste:
            f = d / f"{r['rang']}.png"
            if f.exists():
                vues += ["-label", re.sub(r"[%@\\]", "", f"{r['rang']}. {r['nom'][:28]}"), str(f)]
            else:
                print("pas d'image :", r["rang"], r["nom"], r["carte"])
        subprocess.run(["montage", *vues, "-resize", "300x424", "-geometry", "+6+6", "-tile", "7x", "-pointsize", "18", sortie], check=True)


asyncio.run(main())
