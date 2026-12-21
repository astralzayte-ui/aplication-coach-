import json,glob
C={'black':'Noir','brown':'Marron','dark green':'Vert foncé','sea blue':'Bleu océan','apricot':'Abricot','white':'Blanc','wine red':'Bordeaux','khaki':'Kaki','dark gray':'Gris foncé','deep khaki':'Kaki foncé','light khaki':'Kaki clair','light blue':'Bleu clair','light gray':'Gris clair','navy blue':'Bleu marine','bean green':'Vert amande','sky blue':'Bleu ciel','burgundy':'Bordeaux','navy':'Bleu marine','pink':'Rose','grey':'Gris','gray':'Gris','blue':'Bleu','light green':'Vert clair','army green':'Vert militaire','purple':'Violet','olive green':'Vert olive','yellow':'Jaune','dark brown':'Marron foncé','khaki color':'Kaki','red':'Rouge','charcoal gray':'Gris anthracite','camel color':'Camel','coffee':'Café','green':'Vert','off-white':'Blanc cassé','coffee color':'Café','dark red':'Rouge foncé','matcha green':'Vert matcha','rose red':'Rose fuchsia','dark army green':'Vert militaire foncé','no. 11 blue':'Bleu roi','peacock blue':'Bleu canard'}
P={
'SU00082554':('Ensemble sweat à capuche doublé polaire + jogging femme',34.90,"Le sweat à capuche et son jogging assorti, doublés polaire à l'intérieur pour rester au chaud.",['Intérieur doublé polaire','Capuche et épaules tombantes','Jogging assorti avec taille élastique'],'Polyester (95 % et plus), élasthanne'),
'SU00123321':('Ensemble sweat demi-zip oversize + pantalon large femme',28.90,"Le sweat demi-zip coupe oversize avec son pantalon large assorti : décontracté et confortable.",['Col montant demi-zip','Coupe oversize','Pantalon large assorti'],'Polyester (70 à 80 %), élasthanne'),
'SUWOCIL00155':('Ensemble détente col montant zippé + pantalon femme',41.90,"L'ensemble détente au col montant zippé, doux et légèrement extensible.",['Col montant demi-zip','Matière douce légèrement extensible','Pantalon assorti'],'95 % polyester, 5 % élasthanne'),
'SUWOCSA00127':('Ensemble polaire col zippé + jogging femme',31.90,"L'ensemble en polaire douce et chaude : sweat col zippé et jogging assorti, du S au 5XL.",['Polaire douce et chaude','Col zippé','Du S au 5XL'],'95 % polyester (polaire)'),
'SUWOCSA00305':('Ensemble sweat demi-zip + pantalon large femme',35.90,"Le sweat demi-zip en molleton doux et son pantalon large assorti.",['Col demi-zip','Molleton doux','Pantalon large assorti'],'100 % polyester (molleton)'),
'SUWOCSA00313':('Ensemble sweat court zippé à capuche + pantalon évasé femme',35.90,"Le sweat court zippé à capuche et son pantalon évasé, pour une silhouette affinée.",['Sweat court zippé à capuche','Pantalon évasé','Coupe ajustée'],'Polyester (90 à 95 %)'),
'SUWOCSA00350':('Ensemble polaire col montant + jupe longue femme',40.90,"Le sweat col montant en polaire double face et sa jupe longue évasée assortie : chaud et élégant.",['Polaire double face','Col montant','Jupe longue évasée assortie'],'95 % polyester (polaire), élasthanne'),
'SUWOCSA00382':('Ensemble sweat + pantalon large à bandes femme',39.90,"Le sweat et son pantalon large à bandes, pour un look sport chic.",['Bandes contrastées','Pantalon large','Matière légèrement extensible'],'95 % polyester, 5 % élasthanne'),
'SUWOCSA00404':('Ensemble velours haut + pantalon femme',38.90,"L'ensemble au toucher velours : haut col rond et pantalon long assorti.",['Toucher velours tout doux','Haut col rond manches longues','Pantalon long assorti'],'100 % polyester, toucher velours'),
'SUWOCSA00415':('Ensemble gilet sweat boutonné + pantalon large femme',34.90,"Le gilet sweat col montant boutonné et son pantalon large assorti : la version chic de l'ensemble confort.",['Gilet col montant boutonné','Pantalon large assorti','Maille douce'],'Polyester en maille (90 à 95 %)'),
'SUWOCSA00454':('Ensemble sweat boutons dorés + pantalon large femme',38.90,"Le sweat col montant à boutons dorés et son pantalon large : chic sans effort.",['Boutons dorés','Col montant','Pantalon large assorti'],'95 % polyester, 5 % élasthanne'),
'SUWOCSA00478':('Ensemble hoodie épaules tombantes + pantalon large femme',35.90,"Le hoodie aux épaules tombantes et son pantalon large assorti : le confort version tendance.",['Hoodie à capuche épaules tombantes','Pantalon large droit','10 couleurs'],'100 % polyester'),
'SUWOCSC00106':('Ensemble maille côtelée col V + pantalon femme',34.90,"L'ensemble en maille côtelée : haut col V et pantalon assorti, doux et extensible.",['Maille côtelée extensible','Col V','Pantalon assorti'],'Polyester (95 % et plus), maille côtelée'),
'SUWOCSS00123':('Ensemble sweat col montant bicolore + pantalon large femme',35.90,"Le sweat col montant bicolore et son pantalon large assorti.",['Effet bicolore','Col montant','Pantalon large assorti'],'Mélange coton, polyester et élasthanne'),
}
out=open('lot1.jsonl','w'); recap=[]
for f in sorted(glob.glob('raw/*.json')):
    d=json.load(open(f))['data']; spu=d['spu']
    if spu not in P: continue
    title,price,intro,bul,mat=P[spu]
    V=d['variantList']
    cols=list(dict.fromkeys(v['propertyValue1'] for v in V)); sz=list(dict.fromkeys(v['propertyValue2'] for v in V))
    fr={}; used={}
    for c in cols:
        n=C.get(c.strip().lower()); assert n, c
        if n in used: n=n+' '+str(sum(1 for x in fr.values() if x.startswith(n))+1)
        used[n]=1; fr[c]=n
    cimg={}
    for v in V: cimg.setdefault(v['propertyValue1'],v.get('image'))
    files=[{'originalSource':u,'contentType':'IMAGE','alt':title} for u in d['images'][:5]]
    seen=set(x['originalSource'] for x in files)
    for c,u in cimg.items():
        if u and u not in seen: files.append({'originalSource':u,'contentType':'IMAGE','alt':title+' – '+fr[c]}); seen.add(u)
    variants=[]
    for v in V:
        var={'optionValues':[{'optionName':'Couleur','name':fr[v['propertyValue1']]},{'optionName':'Taille','name':v['propertyValue2']}],'price':f'{price:.2f}','sku':v['sku'],'inventoryPolicy':'CONTINUE','inventoryItem':{'tracked':False}}
        if v.get('image'): var['file']={'originalSource':v['image'],'contentType':'IMAGE','alt':title+' – '+fr[v['propertyValue1']]}
        variants.append(var)
    desc='<p>'+intro+'</p><ul>'+''.join('<li>'+b+'</li>' for b in bul)+'</ul><p><strong>Matière :</strong> '+mat+'</p><p><strong>Tailles :</strong> '+', '.join(sz)+'</p>'
    inp={'title':title,'descriptionHtml':desc,'productType':'Ensembles','vendor':'Ambre Noire Paris','status':'DRAFT','tags':['nouveau','lot1'],
      'productOptions':[{'name':'Couleur','values':[{'name':fr[c]} for c in cols]},{'name':'Taille','values':[{'name':s} for s in sz]}],
      'files':files,'variants':variants,
      'metafields':[{'namespace':'mm-google-shopping','key':'gender','type':'single_line_text_field','value':'female'},{'namespace':'mm-google-shopping','key':'age_group','type':'single_line_text_field','value':'adult'},{'namespace':'mm-google-shopping','key':'condition','type':'single_line_text_field','value':'new'}]}
    out.write(json.dumps({'input':inp},ensure_ascii=False)+'\n')
    recap.append((spu,title,price,len(cols),'/'.join(sz),len(files),len(variants)))
out.close()
for r in recap: print(*r,sep=' | ')
