# Lot 2 : final.json + raw/<spu>.json + titres.txt -> lot3.jsonl (même format que build.py)
import json,re,sys,os
D=sys.argv[1]
TYPE={'ensembles':'Ensembles','robes':'Robes','manteaux':'Manteaux et vestes','pulls':'Pulls et gilets','tops':'Tops et chemises','bas':'Jupes et pantalons','sacs':'Sacs','bonnets':'Bonnets et chapeaux','echarpes':'Écharpes','gants':'Gants et cache-oreilles'}
INTRO={'ensembles':"L'ensemble tout doux qui tient chaud du matin au soir, à la maison comme dehors.",'robes':"Une robe pensée pour être belle sans effort, du quotidien aux soirées.",
'manteaux':"La pièce qui fait toute la tenue : chaude, élégante, facile à porter.",
'pulls':"Une maille douce pour rester au chaud avec style tout l'hiver.",
'tops':"Un haut facile à associer, pour un look soigné en un instant.",
'bas':"Le bas confortable qui affine la silhouette et se porte avec tout.",
'sacs':"Le sac pratique et chic qui suit toutes tes journées.",
'bonnets':"L'accessoire qui garde au chaud et finit la tenue.",
'echarpes':"Douce et chaude, elle réchauffe la tenue autant que toi.",
'gants':"Pour garder les mains au chaud sans renoncer au style."}
# --- couleurs : mot à mot, couleur d'abord puis nuance
BASE={'black':'Noir','white':'Blanc','pink':'Rose','khaki':'Kaki','brown':'Marron','gray':'Gris','grey':'Gris','red':'Rouge','green':'Vert','blue':'Bleu','purple':'Violet','apricot':'Abricot','beige':'Beige','camel':'Camel','yellow':'Jaune','caramel':'Caramel','orange':'Orange','golden':'Doré','gold':'Doré','champagne':'Champagne','coffee':'Café','olive':'Olive','silver':'Argent','crimson':'Pourpre','terracotta':'Terracotta','lavender':'Lavande','tangerine':'Mandarine','mahogany':'Acajou','turmeric':'Curcuma','maroon':'Bordeaux','burgundy':'Bordeaux','salmon':'Saumon','cocoa':'Cacao','honey':'Miel','ginger':'Gingembre','mocha':'Moka','oat':'Avoine','oats':'Avoine','oatmeal':'Avoine','ivory':'Ivoire','navy':'Bleu marine','violet':'Violet','vermilion':'Vermillon','curry':'Curry','custard':'Vanille','cream':'Crème','taro':'Taro','denim':'Jean','mint':'Menthe','pumpkin':'Citrouille','wheat':'Blé','mustard':'Moutarde','lemon':'Citron','cherry':'Cerise','raspberry':'Framboise','plum':'Prune','peach':'Pêche','emerald':'Émeraude','sapphire':'Saphir','malachite':'Malachite','avocado':'Avocat','matcha':'Matcha','teal':'Bleu canard','rust':'Rouille','skin':'Nude','nude':'Nude','leopard':'Léopard','panda':'Panda','lotus':'Lotus','sakura':'Rose sakura','persimmon':'Kaki orangé','brick':'Brique','charcoal':'Anthracite','hemp':'Lin','rose':'Rose','wine':'Bordeaux','tan':'Fauve','bronze':'Bronze','fuchsia':'Fuchsia','smoke':'Fumée','frost':'Givre','date':'Datte','maca':'Maca','klein':'Bleu Klein','graphite':'Graphite'}
PHR={'peacock green':'Vert paon','navy blue':'Bleu marine','wine red':'Bordeaux','rose red':'Rose fuchsia','army green':'Vert militaire','military green':'Vert militaire','olive green':'Vert olive','peacock blue':'Bleu canard','sky blue':'Bleu ciel','off-white':'Blanc cassé','off white':'Blanc cassé','orange red':'Rouge orangé','orange-red':'Rouge orangé','purple red':'Pourpre','royal blue':'Bleu roi','lake blue':'Bleu lac','lake green':'Vert lac','grandma gray':'Gris chiné','heather gray':'Gris chiné','lotus root color':'Rose poudré','earthy yellow':'Jaune ocre','milky white':'Blanc lait','milk white':'Blanc lait','anchor red':'Rouge ancre','star grey':'Gris étoile','force blue':'Bleu intense','rose gold':'Or rose','lotus pink':'Rose lotus','fruit green':'Vert pomme','miami blue':'Bleu Miami','angora red':'Rouge','seaweed blue':'Bleu algue','light pinkish red':'Rose framboise','klein blue':'Bleu Klein','sea blue':'Bleu océan','bean green':'Vert amande','baby powder':'Rose poudré','gray powder':'Gris rosé','leather pink':'Vieux rose','leather powder':'Vieux rose','skin powder':'Nude','korean pink':'Rose','hermès orange':'Orange','chick yellow':'Jaune poussin','forest green':'Vert forêt','autumn green':'Vert automne','mars green':'Vert foncé','boyfriend gray':'Gris','date red':'Rouge datte','london blue':'Bleu Londres','true red':'Rouge vif','big red':'Rouge vif','denim blue':'Bleu jean','water blue':'Bleu d\'eau','space gray':'Gris sidéral','black purple':'Violet noir','vip blue':'Bleu','naitian blue':'Bleu ciel','brook blue':'Bleu ruisseau','glacier blue':'Bleu glacier','shiyuan blue':'Bleu','phantom black':'Noir','extra black':'Noir intense','pure black':'Noir','pure white':'Blanc pur','beige white':'Blanc beige','cream white':'Blanc crème','ivory white':'Blanc ivoire','white apricot':'Abricot clair','grey beige':'Beige grisé','brown gray':'Gris taupe','yellow gray':'Gris jaune','pink gray':'Gris rosé','gray green':'Vert de gris','hemp ash':'Gris lin','mocha brown':'Moka','coffee brown':'Marron café','dark plum purple':'Prune foncé','floral purple':'Violet','sage gray':'Gris sauge','dark navy':'Bleu nuit','camel gray':'Gris camel','fog blue':'Bleu brume','classic polka dots':'Pois classiques','black and white love':'Noir et blanc cœurs','white twist':'Blanc torsadé','cherry blossom pink':'Rose sakura','dark camel':'Camel foncé','elegant gray':'Gris','fashion black':'Noir','designer brown':'Marron','designer beige':'Beige'}
MOD={'light':'clair','dark':'foncé','deep':'foncé','bright':'vif','shallow':'clair','medium':'moyen','pale':'pâle','dull':'mat'}
PAT={'stripes':'rayé','stripe':'rayé','striped':'rayé','pinstripe':'à fines rayures','pinstripes':'à fines rayures','plaid':'à carreaux','check':'à carreaux','checkered':'à carreaux','grid':'à carreaux','lattice':'à carreaux','houndstooth':'pied-de-poule','velvet':'velours','fleece':'polaire','leather':'effet cuir','knitted':'maille','floral':'fleuri','flower':'fleuri','reflective':'réfléchissant','waterproof':'imperméable','shiny':'brillant','matte':'mat','christmas':'Noël','halloween':'Halloween','bow':'à nœud','horn':'cornes'}
DROP=r'\b(logo|letter|mens|men|male|man)\b'
STOP=set('wool fur color colored colour in-stock in stock item is model style womens women female the with without and a of thick large small big tablet flat knit blend lining double line circle yarn honeycomb glacier autumn french england english wave wavy colorful diagonal arctic premium fox three ribs lgc midline center seam sauce mig mige rice ornaments hanging pendants upgrade cloth rod bar pole hair mixed set suit piece three-piece cropped transparent sheer triangle waistband regular waist length invisible zipper chain unlabeled label mark'.split())
def code_strip(s):
    s=re.sub(r'\b[a-z]*\d[\w-]*\b',' ',s)            # codes : gltx2611-41, 7840, z0a70075-3 ...
    return re.sub(r'\s+',' ',s.replace('/',' ').replace('&',' ')).strip(' -')
def fr_color(raw):
    s=raw.strip().lower()
    if s in PHR: return PHR[s]
    s=code_strip(s)
    if s in PHR: return PHR[s]
    for k,v in PHR.items():
        if re.search(r'\b'+re.escape(k)+r'\b',s): s=re.sub(r'\b'+re.escape(k)+r'\b','§'+v.replace(' ','_'),s)
    ws=[w for w in re.split(r'[\s\-,]+',s) if w]
    base=[];mod=[];pat=[];unk=[]
    for w in ws:
        if w.startswith('§'): base.append(w[1:].replace('_',' '))
        elif w in BASE: base.append(BASE[w])
        elif w in MOD: mod.append(MOD[w])
        elif w in PAT: pat.append(PAT[w])
        elif w in STOP: pass
        else: unk.append(w)
    if not base or unk: return None
    base=list(dict.fromkeys(base))
    MAIN={'Rouge','Vert','Bleu','Jaune','Gris','Violet','Rose','Blanc','Noir','Marron','Orange','Beige'}
    if len(base)==2 and base[1] in MAIN and base[0] not in MAIN and ' ' not in base[0]: base=[base[1]+' '+base[0].lower()]
    if base[0]=='Noir' and mod and mod[0]=='clair': base[0]='Gris anthracite'; mod=[]
    b=base[0]+(' '+mod[0] if mod else '')
    if len(base)>1: b+=' et '+' et '.join(x.lower() for x in base[1:])
    pat=list(dict.fromkeys(pat))
    if pat: b+=' '+' '.join(pat)
    return b
UNI={'','default','one size fits all','all yards','one size','individually bagged','adjustable','one size adjustable','free size','scarf'}
def fr_size(s):
    t=s.strip(); l=t.lower()
    if l in UNI: return 'Taille unique'
    m={'xxl':'2XL','xxxl':'3XL','xxxxl':'4XL','1xl':'XL','5xl':'5XL'}
    if l in m: return m[l]
    if re.fullmatch(r'(xxs|xs|s|m|l|xl|[2-6]xl)',l): return t.upper()
    t=re.sub(r'(?i)large head circumference','Tour de tête',t); t=re.sub(r'(?i)head circumference','Tour de tête',t)
    t=re.sub(r'(?i)\badjustable\b','réglable',t)
    t=re.sub(r'(\d)\s*[x*X]\s*(\d)',r'\1 x \2',t); t=re.sub(r'(\d)cm',r'\1 cm',t)
    t=re.sub(r'^M\s*\(?\s*(\d)',r'\1',t).rstrip(')')
    return t if re.search(r'\d',t) and not re.search(r'[a-zA-Z]{4,}',re.sub(r'(?i)tour de tête|réglable|cm','',t)) else None
FIB=[('spandex','élasthanne'),('elastane','élasthanne'),('polyester','polyester'),('cotton','coton'),('acrylic','acrylique'),('viscose','viscose'),('rayon','viscose'),('nylon','polyamide'),('polyamide','polyamide'),('wool','laine'),('alpaca','alpaga'),('pu leather','simili cuir'),('synthetic leather','simili cuir'),('faux fur','fausse fourrure'),('imitation fox fur','fausse fourrure')]
def matiere(desc):
    t=re.sub('<[^>]+>','\n',desc or '').replace('&nbsp;',' ').replace('&lt;','<').replace('&amp;','&')
    x=re.findall(r'(?:Material|Fabric|Composition)[^:\n]{0,20}[:：]\s*([^\n]{2,200})',t,re.I)
    if not x: return None
    s=x[0].lower(); out=[];seen=set()
    for k,v in FIB:
        for mm in re.finditer(re.escape(k),s):
            if v in seen: break
            pct=re.search(r'(\d{1,3}(?:\s*%?\s*-\s*\d{1,3})?\s*%)\s*$',s[max(0,mm.start()-14):mm.start()]) or re.match(r'\s*(?:fiber|fibre)?\s*\(?\s*(\d{1,3}(?:\s*%?\s*-\s*\d{1,3})?\s*%)',s[mm.end():])
            if v in ('laine','alpaga') and not pct: break   # pas de laine sans pourcentage écrit
            if 'imitation' in s[max(0,mm.start()-12):mm.start()] and v not in ('fausse fourrure',): break
            p=re.sub(r'\s+','',pct.group(1)).replace('%','').replace('-',' à ')+' % ' if pct else ''
            out.append((mm.start(),p+v)); seen.add(v); break
    if not out: return None
    out=[o for _,o in sorted(out)]; r=', '.join(out)
    return r[0].upper()+r[1:]
F=json.load(open(os.path.join(D,'final.json')))
TIT={int(a):b for a,b in (l.rstrip('\n').split('|',1) for l in open(os.path.join(D,'titres.txt')))}
out=open(os.path.join(D,'lot3.jsonl'),'w'); n=0; probs=[]
for cat in F:
  for it in F[cat]:
    n+=1; title=TIT[n]
    d=json.load(open(os.path.join(D,'raw',it['spu']+'.json')))['data']; V=d['variantList']
    rows=[];used={};colmap={}
    for v in V:
        a,b=(v.get('propertyValue1') or ''),(v.get('propertyValue2') or '')
        if fr_size(a) and fr_size(a)!='Taille unique' and fr_color(b): a,b=b,a          # couleur/taille inversées
        if re.search(DROP,a.lower()) or re.search(DROP,b.lower()): continue
        c=fr_color(a) if a.strip() and a.strip().lower() not in UNI|{'skirt'} else None
        if c is None:
            if a not in colmap: colmap[a]='Modèle '+str(len(colmap)+1)
            c=colmap[a]
        SPEC={'with pendant':' avec pendentif','without accessories':' sans pendentif','pullover':'','women scarf':''}
        if b.strip().lower() in SPEC: c=c+SPEC[b.strip().lower()]; b=''
        sz=fr_size(b)
        if sz is None:
            c2=fr_color(b)
            if c2: c=c+' – '+c2 if not c.startswith('Modèle') else c2; sz='Taille unique'
            else: probs.append((n,'taille',b)); continue
        rows.append([a,c,sz,v])
    # couleurs FR uniques par couleur d'origine
    fr={};cnt={}
    for r in rows:
        if r[0] not in fr:
            k=r[1]; cnt[k]=cnt.get(k,0)+1; fr[r[0]]=k if cnt[k]==1 else k+' '+str(cnt[k])
        r[1]=fr[r[0]]
    seen=set(); rr=[]
    for r in rows:
        if (r[1],r[2]) in seen: continue
        seen.add((r[1],r[2])); rr.append(r)
    if not rr: probs.append((n,'vide','')); continue
    cols=list(dict.fromkeys(r[1] for r in rr)); sz=list(dict.fromkeys(r[2] for r in rr))
    files=[{'originalSource':u,'contentType':'IMAGE','alt':title} for u in (d.get('images') or [])[:5]]
    have=set(x['originalSource'] for x in files)
    for r in rr:
        u=r[3].get('image')
        if u and u not in have: files.append({'originalSource':u,'contentType':'IMAGE','alt':title+' – '+r[1]}); have.add(u)
    variants=[{'optionValues':[{'optionName':'Couleur','name':r[1]},{'optionName':'Taille','name':r[2]}],'price':f"{it['P']:.2f}",'sku':r[3]['sku'],'inventoryPolicy':'CONTINUE','inventoryItem':{'tracked':False}} for r in rr]
    mat=matiere(d.get('description'))
    desc='<p>'+INTRO[cat]+'</p>'+(f'<p><strong>Matière :</strong> {mat}</p>' if mat else '')+'<p><strong>Coloris :</strong> '+', '.join(cols)+'</p><p><strong>Tailles :</strong> '+', '.join(sz)+'</p>'
    inp={'title':title,'descriptionHtml':desc,'productType':TYPE[cat],'vendor':'Ambre Noire Paris','status':'DRAFT','tags':['nouveau','lot3',TYPE[cat]],'files':files,'variants':variants,'grams':int(float(it.get('w') or 500))}
    out.write(json.dumps({'input':inp},ensure_ascii=False)+'\n')
out.close()
print('produits',n,'problèmes',len(probs)); [print(p) for p in probs[:40]]
