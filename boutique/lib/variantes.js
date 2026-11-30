/* FABRIQUÉ à partir de CJ le 30/11/2026 : produit de la boutique → variantes CJ (vid).
   Lu avec get_product_variants (lecture seule). Une taille = un vid ; `skus` = le SKU CJ de la même variante.
   Tailles : noms CJ gardés, sauf « 2XL » / « 2xl » → « XXL » et « Xl » → « XL » (noté par produit).
   null = produit introuvable chez CJ : ne pas commander automatiquement. */
export const VARIANTES = {
  // ⚠ RETIRÉ DE LA VENTE chez CJ (« Product has been removed from shelves », vérifié le 30/11/2026).
  'ensemble-col-rond': null,

  'ensemble-hoodie': { pid: '2087441685433995266', couleurCJ: 'White',
    tailles: { S: '2087441685614350343', M: '2087441685614350344', L: '2087441685614350345', XL: '2087441685614350346', XXL: '2087441685614350347' },
    skus: { S: 'CJTZ305535006FU', M: 'CJTZ305535007GT', L: 'CJTZ305535008HS', XL: 'CJTZ305535009IR', XXL: 'CJTZ305535010JQ' } },

  'ensemble-sable': { pid: '2115998368952020994', couleurCJ: 'Khaki',
    tailles: { S: '2115998369027518490', M: '2115998369027518491', L: '2115998369027518492', XL: '2115998369027518493', XXL: '2115998369027518494' },
    skus: { S: 'CJWA353640626ZA', M: 'CJWA353640627AZ', L: 'CJWA353640628BY', XL: 'CJWA353640629CX', XXL: 'CJWA353640630DW' } },

  'hoodie-ailes': { pid: '2511040800371638200', couleurCJ: 'Light Gray',
    tailles: { XS: '2512240733501627900', S: '2511040800381632400', M: '2511040800381632700', L: '2511040800381632900', XL: '2511040800381633200',
      XXL: '2511040800381633400', '3XL': '2511040800381633600', '4XL': '2511040800381633800', '5XL': '2511040800381634000' },
    skus: { XS: 'CJWY258041045SH', S: 'CJWY258041017QJ', M: 'CJWY258041018RI', L: 'CJWY258041019SH', XL: 'CJWY258041020TG',
      XXL: 'CJWY258041021UF', '3XL': 'CJWY258041022VE', '4XL': 'CJWY258041023WD', '5XL': 'CJWY258041024XC' } },

  'gilet-court': { pid: '2101226511509782530', couleurCJ: 'Pink',
    tailles: { S: '2101226511602057223', M: '2101226511602057224', L: '2101226511602057225', XL: '2101226511602057226', XXL: '2101226511602057227' },
    skus: { S: 'CJWC317896606FU', M: 'CJWC317896607GT', L: 'CJWC317896608HS', XL: 'CJWC317896609IR', XXL: 'CJWC317896610JQ' } },

  // pas de XXL chez CJ pour cette couleur
  'pull-uni': { pid: '2512070644531625600', couleurCJ: 'Yellow',
    tailles: { S: '2512070644531625800', M: '2512070644531626000', L: '2512070644531626100', XL: '2512070644531626300' },
    skus: { S: 'CJMY263481501AZ', M: 'CJMY263481502BY', L: 'CJMY263481503CX', XL: 'CJMY263481504DW' } },

  // une seule couleur chez CJ (rayures bleu/violet/blanc)
  'pull-raye': { pid: '166A18D3-233C-4270-A441-44BEDE65E5D1', couleurCJ: 'Blue',
    tailles: { S: '5076C1E9-0BB4-4F64-9373-EB7F755D2342', M: 'B12127A1-59AF-4FD0-A53B-48C8BECB0AA3', L: '21DB385F-6EB7-4BEF-B210-152D7FF54D8A' },
    skus: { S: 'CJNSSYMY02536-Blue-S', M: 'CJNSSYMY02536-Blue-M', L: 'CJNSSYMY02536-Blue-L' } },

  // CJ écrit « Xl » et « 2xl » → XL et XXL. Pas de XS ni de 3XL chez CJ (la boutique les affiche).
  'gilet-doux': { pid: '2087748598582636546', couleurCJ: 'Green',
    tailles: { S: '2087748600197443586', M: '2087748600197443587', L: '2087748600197443588', XL: '2087748600197443589', XXL: '2087748600197443590' },
    skus: { S: 'CJMY305746101AZ', M: 'CJMY305746102BY', L: 'CJMY305746103CX', XL: 'CJMY305746104DW', XXL: 'CJMY305746105EV' } },

  // ⚠ CJ a À LA FOIS « XXL » et « 1XL/2XL… » (deux grilles). XXL = la variante « XXL ». 1XL/2XL gardés tels quels, PAS fusionnés.
  'robe-cache-coeur': { pid: '2091458972570935297', couleurCJ: 'Black',
    tailles: { S: '2091458972650627074', M: '2091458972650627075', L: '2091458972650627076', XL: '2091458972650627077', XXL: '2091458972650627078',
      '1XL': '2091458972650627079', '2XL': '2091458972650627080', '3XL': '2091458972650627081', '4XL': '2091458972650627082', '5XL': '2091458972650627083' },
    skus: { S: 'CJLY308778001AZ', M: 'CJLY308778002BY', L: 'CJLY308778003CX', XL: 'CJLY308778004DW', XXL: 'CJLY308778005EV',
      '1XL': 'CJLY308778006FU', '2XL': 'CJLY308778007GT', '3XL': 'CJLY308778008HS', '4XL': 'CJLY308778009IR', '5XL': 'CJLY308778010JQ' } },

  // CJ « 2XL » → XXL. Couleur choisie sur photo : « Army Green » (vert olive) et non « Dark green » (vert sapin).
  'robe-maille': { pid: '1650348736230461440', couleurCJ: 'Army Green',
    tailles: { S: '1650348736519868416', M: '1650348736540839936', L: '1650348736561811456', XL: '1650348736578588672', XXL: '1650348736595365888', '3XL': '1650348736620531712' },
    skus: { S: 'CJLY174289613MN', M: 'CJLY174289614NM', L: 'CJLY174289615OL', XL: 'CJLY174289616PK', XXL: 'CJLY174289617QJ', '3XL': 'CJLY174289618RI' } },

  'robe-dos-nu': { pid: '1916329833231912961', couleurCJ: 'Black',
    tailles: { XS: '1916329833772978178', S: '1916329833772978179', M: '1916329833772978180', L: '1916329833772978181', XL: '1916329833772978182' },
    skus: { XS: 'CJLY236362401AZ', S: 'CJLY236362402BY', M: 'CJLY236362403CX', L: 'CJLY236362404DW', XL: 'CJLY236362405EV' } },

  'doudoune-courte': { pid: '2512171019011612400', couleurCJ: 'Brown',
    tailles: { S: '2512171019011612800', M: '2512171019011613000', L: '2512171019011613200', XL: '2512171019011613400' },
    skus: { S: 'CJJK265335601AZ', M: 'CJJK265335602BY', L: 'CJJK265335603CX', XL: 'CJJK265335604DW' } },

  'doudoune-col': { pid: '2512040350161611600', couleurCJ: 'Pink',
    tailles: { S: '2512040350161613900', M: '2512040350161614100', L: '2512040350161614200', XL: '2512040350161614400' },
    skus: { S: 'CJJK263111913MN', M: 'CJJK263111914NM', L: 'CJJK263111915OL', XL: 'CJJK263111916PK' } },

  // retrouvé par recherche CJ + photo (ceinture à boucle, 2 anses, cuir verni) : même modèle.
  'sac-boucle': { pid: '2606080701181610500', couleurCJ: 'Brown', unique: '2606080701181613100', sku: 'CJNS292563504DW' },

  // retrouvé par recherche CJ + photo (poche avant, étiquette en bas). Variante simple ; existe aussi « Wine red double zipper » (2610131124281631703).
  'sac-hobo': { pid: '2410100831111621300', couleurCJ: 'Wine Red', unique: '2410100831111621700', sku: 'CJNS215631703CX' },

  'echarpe-grise': { pid: '2409030930561629600', couleurCJ: 'Light Gray Sufficient 280g', unique: '2409030930571622600', sku: 'CJYD212731817QJ' },

  'echarpe-leopard': { pid: '2506240608321624400', couleurCJ: 'Black Leopard Print-190X60CM', unique: '2506240608321624900', sku: 'CJYD240983303CX' },

  'bonnet-camouflage': { pid: '2607280700111613400', couleurCJ: 'Camouflage Pink-Elastic 55 To 61 Cm', unique: '2607280700111614700', sku: 'CJBQ301381001AZ' },

  'bonnet-pompon': { pid: '1586975827936423936', couleurCJ: 'Black-One size', unique: '1586975828003532800', sku: 'CJMZ160137501AZ' },
};

/* Le vid CJ pour un article du panier (id boutique + taille). null si inconnu. */
export function vidCJ(id, taille) {
  const v = VARIANTES[id];
  if (!v) return null;
  if (v.unique) return v.unique;
  return (v.tailles && v.tailles[taille]) || null;
}

// l'envoi Chine → France choisi (devis CJ du 30/11 : 4 à 10 jours, ~9 $ pour un hoodie)
export const LOGISTIQUE = 'CJPacket Ordinary I';
