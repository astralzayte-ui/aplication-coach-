import math
R=0.92; F=8.99; k=1-1/6-0.03
# nom, produit$, livraison rapide$, prix actuel, zara courant (€)
rows=[
("Manteau long à revers",19.14,36.94,69.90,119),
("Manteau long croisé à ceinture",39.07,47.65,69.90,119),
("Trench oversize à manches cape",20.20,33.59,69.90,75),
("Veste courte effet cuir",11.28,22.27,43.90,45.95),
("Trench court ceinturé",7.60,21.72,49.90,75),
("Robe longue satinée à bretelles",7.63,18.89,32.90,42),
("Robe longue en maille épaules dénudées",9.71,21.46,38.90,39.95),
("Robe pull courte évasée",11.12,19.69,39.90,39.95),
("Robe blazer cintrée",11.08,21.32,44.90,42),
("Robe longue en dentelle",35.81,31.20,68.90,45),
("Ensemble maille col montant + pantalon large",11.20,25.84,44.90,72),
("Ensemble pull à volants + jupe longue",8.21,24.25,44.90,66),
("Ensemble pull torsadé + jupe courte",11.20,22.55,44.90,66),
("Ensemble maille pull + pantalon large",19.03,31.08,52.90,72),
("Pull col roulé grosse maille",7.04,18.91,35.90,35.95),
("Pull épaules dénudées",7.93,18.06,36.90,35.95),
("Pull col roulé tout doux",6.47,20.71,34.90,35.95),
("Pull duveteux épaules dénudées",4.82,18.84,30.90,35.95),
("Top noir bordure dentelle",8.93,17.99,34.90,22.95),
("Top crème col V dentelle",6.32,15.40,31.90,22.95),
("Top corset",6.07,15.61,31.90,22.95),
("Top épaule dénudée asymétrique",1.81,14.36,26.90,22.95),
("Top rayé épaules dénudées",4.91,18.12,29.90,22.95),
("Jupe longue satinée à dentelle",7.41,16.99,32.90,29.95),
("Jupe satinée noire fendue",8.63,16.20,33.90,29.95),
("Jupe longue plissée satinée",5.81,18.32,31.90,29.95),
("Pantalon large marron délavé",9.71,19.97,38.90,35.95),
("Pantalon parachute camouflage",6.18,19.45,34.90,35.95),
("Sac cabas + pochette",5.04,22.78,34.90,35.95),
("Sac baguette à fermoir doré",5.09,17.11,32.90,35.95),
("Sac baguette rétro",7.47,22.89,34.90,35.95),
("Sac porté épaule léopard",2.58,26.70,29.90,35.95),
("Bonnet effet fourrure",0.89,16.74,19.90,19.95),
("Chapka effet fourrure",8.47,27.00,29.90,25.95),
("Cagoule écharpe en maille",7.92,17.31,29.90,19.95),
("Bob effet fourrure",1.40,27.03,19.90,22),
("Écharpe à carreaux douce",3.31,15.38,22.90,24),
("Écharpe à carreaux XXL",2.90,21.54,22.90,24),
("Écharpe tartan",2.71,18.65,22.90,24),
("Cache-oreilles effet fourrure pliables",1.43,16.86,17.90,18),
]
def gain(P,c): return (P+F)*k-c
out=[]
for n,p,s,cur,z in rows:
    c=(p+s)*R
    tgt=(c+13)/k-F               # prix pour ~13 € de gain (1 article)
    P=math.floor(tgt)+0.9 if tgt-math.floor(tgt)<=0.9 else math.floor(tgt)+1.9
    P=max(P, 12.9)
    out.append((n,c,cur,gain(cur,c),P,gain(P,c),z))
    print(f"{n[:34]:34} coût {c:5.1f} | actuel {cur:5.2f} gain {gain(cur,c):5.1f} | NOUVEAU {P:5.2f} gain {gain(P,c):5.1f} | Zara {z}")
