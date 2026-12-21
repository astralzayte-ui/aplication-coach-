import json,csv,re,unicodedata,sys
src,dst,skip=sys.argv[1],sys.argv[2],set(sys.argv[3:])
H=['Handle','Title','Body (HTML)','Vendor','Type','Tags','Published','Option1 Name','Option1 Value','Option2 Name','Option2 Value','Variant SKU','Variant Grams','Variant Inventory Tracker','Variant Inventory Policy','Variant Fulfillment Service','Variant Price','Variant Requires Shipping','Variant Taxable','Image Src','Image Position','Image Alt Text','Gift Card','Google Shopping / Gender','Google Shopping / Age Group','Google Shopping / Condition','Status']
def slug(t):
    t=unicodedata.normalize('NFD',t.lower()); t=''.join(c for c in t if unicodedata.category(c)!='Mn')
    return re.sub(r'[^a-z0-9]+','-',t).strip('-')
w=csv.writer(open(dst,'w',newline='',encoding='utf-8')); w.writerow(H); n=0
for l in open(src):
    p=json.loads(l)['input']
    if any(v['sku'].split('-')[0] in skip for v in p['variants']): continue
    h=slug(p['title']); n+=1
    rows=[]
    for i,v in enumerate(p['variants']):
        o={x['optionName']:x['name'] for x in v['optionValues']}
        r=dict.fromkeys(H,'')
        r.update({'Handle':h,'Option1 Value':o['Couleur'],'Option2 Value':o['Taille'],'Variant SKU':v['sku'],'Variant Grams':str(p.get('grams',800)),'Variant Inventory Policy':'continue','Variant Fulfillment Service':'manual','Variant Price':v['price'],'Variant Requires Shipping':'TRUE','Variant Taxable':'TRUE'})
        if i==0:
            r.update({'Title':p['title'],'Body (HTML)':p['descriptionHtml'],'Vendor':p['vendor'],'Type':p['productType'],'Tags':', '.join(p['tags']),'Published':'FALSE','Option1 Name':'Couleur','Option2 Name':'Taille','Gift Card':'FALSE','Google Shopping / Gender':'Female','Google Shopping / Age Group':'Adult','Google Shopping / Condition':'New','Status':'draft'})
        rows.append(r)
    for j,f in enumerate(p['files']):
        if j<len(rows): rows[j].update({'Image Src':f['originalSource'],'Image Position':str(j+1),'Image Alt Text':f['alt']})
        else:
            r=dict.fromkeys(H,''); r.update({'Handle':h,'Image Src':f['originalSource'],'Image Position':str(j+1),'Image Alt Text':f['alt']}); rows.append(r)
    for r in rows: w.writerow([r[k] for k in H])
print(n,'produits')
