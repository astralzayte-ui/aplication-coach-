"""Les besoins qu'un site de restaurant ou d'hôtel laisse voir.

Un site montre ce que l'entreprise vend, pas ce qu'elle achète. Chaque besoin
part donc d'un indice écrit noir sur blanc (« terrasse », « séminaires »...),
jamais d'une supposition, et la phrase trouvée est gardée comme preuve.

``requete`` est cherchée dans TeemDrop. ``titre`` et ``titre_exclu`` trient les
réponses : la recherche TeemDrop est large (« ice bucket » rend aussi des bains
de glace), un produit n'est retenu que si son titre colle vraiment.

Il n'y a volontairement aucun produit pour enfants ni cosmétique.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass


@dataclass(frozen=True)
class Besoin:
    code: str
    nom: str
    indice: str            # expression cherchée dans le texte du site (sans accents)
    requete: str           # mots cherchés dans TeemDrop
    titre: str             # le titre du produit doit contenir ceci
    titre_exclu: str = r"(?!)"
    electrique: bool = False
    constat: str = ""      # ce que le mail a le droit de dire
    autour: str = ""       # mots exigés près de l'indice
    autour_exclu: str = r"(?!)"  # mots qui, tout près, lui donnent un autre sens


@dataclass(frozen=True)
class Indice:
    besoin: Besoin
    extrait: str
    url: str


_TERRASSE = r"\b(terrasses?|rooftop|toit[- ]terrasse|patio|outdoor (dining|seating)|al fresco)\b"
# La terrasse où l'on mange, pas le balcon d'une chambre ni un sol en pierre.
_ON_Y_MANGE = (r"\b(restaurants?|tables?|dejeun\w*|diners?|repas|cuisine|verres?|bar|cocktails?|carte|menus?"
               r"|plats?|brunch|boissons?|aperos?|aperitifs?|manger|couverts?|attable\w*|lunch|dinner|drinks?)\b")
_UNE_CHAMBRE = r"\b(chambres?|suites?|lits?|m2|appartements?|studios?|salles? de bains?|balcons?|rooms?|beds?|en pierre)\b"
# « réception » au singulier, c'est presque toujours l'accueil de l'hôtel.
_BANQUETS = (r"\b(banquets?|mariages?|receptions|salles? de reception|seminaires?|privatis\w+"
             r"|evenements? prives?|weddings?|private (events?|dining|hire))\b")

BESOINS: tuple[Besoin, ...] = (
    Besoin(
        "terrasse-pinces", "Pinces de nappe anti-vent pour la terrasse",
        _TERRASSE,
        "tablecloth clips", r"tablecloth clip",
        constat="Leur site parle d'une terrasse où l'on mange ou boit.",
        autour=_ON_Y_MANGE, autour_exclu=_UNE_CHAMBRE),
    Besoin(
        "terrasse-plaids", "Plaids pour la terrasse",
        _TERRASSE,
        "fleece blanket", r"blanket",
        r"\b(usb|electric|heat(ed|ing)|kids?|child\w*|baby|cat|dog|pet|wearable|hood\w*|shark|sleeping bag|christmas|halloween|dress)\b",
        constat="Leur site parle d'une terrasse où l'on mange ou boit.",
        autour=_ON_Y_MANGE, autour_exclu=_UNE_CHAMBRE),
    Besoin(
        "terrasse-lampes", "Lampes de table sans fil",
        _TERRASSE + r"|\b(diners? aux chandelles|candlelit|(ambiance|lumiere) (tamisee|intimiste|feutree))\b",
        "rechargeable table lamp", r"\b(bar|restaurant)\b.*\b(table )?lamp|\b(table )?lamp\b.*\b(bar|restaurant)\b",
        r"\b(dice|jellyfish|flower|kids?|cartoon|christmas|halloween)\b",
        electrique=True,
        constat="Leur site parle d'une terrasse où l'on mange, ou d'une ambiance tamisée.",
        autour=_ON_Y_MANGE, autour_exclu=_UNE_CHAMBRE),
    Besoin(
        "banquets-housses", "Housses de table extensibles pour banquets",
        _BANQUETS,
        "stretch table cover banquet", r"(table ?cover|tablecloth)",
        r"\b(cat|christmas|halloween|mat)\b",
        constat="Leur site propose des réceptions, des séminaires ou une privatisation."),
    Besoin(
        "banquets-numeros", "Porte-numéros de table pour banquets",
        _BANQUETS,
        "table number holder", r"table number",
        constat="Leur site propose des réceptions, des séminaires ou une privatisation."),
    Besoin(
        "carte-supports", "Supports de carte de table",
        r"\b(carte des (vins|cocktails|desserts)|plats? du jour|(a|sur) l'ardoise|notre ardoise|ardoise du (jour|moment)|menu du (jour|midi)|suggestions? du (chef|moment|jour)|wine list|daily specials?)\b",
        "menu holder", r"menu holder|menu .*stand",
        constat="Leur site met en avant une carte ou des plats du jour qui changent."),
    Besoin(
        "vin-seaux", "Seaux à champagne et à vin",
        r"\b(champagnes?|carte des vins|bar a vins?|wine (list|bar)|vins? au verre)\b",
        "ice bucket", r"\b(wine|champagne)\b.*bucket|bucket.*\b(wine|champagne)\b|brass ice bucket",
        r"\b(bath|tub|mat|cat|model room)\b",
        constat="Leur site met en avant des vins ou du champagne."),
    Besoin(
        "spa-peignoirs", "Peignoirs gaufrés",
        r"\b(spa|hammam|sauna|jacuzzi|bain a remous|espace bien[- ]etre|piscines?|swimming pool|hot tub)\b",
        "waffle bathrobe", r"waffle.*(bathrobe|robe)|bathrobe.*waffle",
        r"\b(coral fleece|nightgown|kids?|child\w*)\b",
        constat="Leur site parle d'un spa, d'une piscine ou d'un espace bien-être."),
    Besoin(
        "chambres-chaussons", "Chaussons jetables pour les chambres",
        r"\b(nos chambres|chambres? (doubles?|superieures?|deluxe|familiales?)|suites? (junior|deluxe|parentale)|our rooms|deluxe rooms?)\b",
        "disposable slippers", r"disposable.*slippers?",
        constat="Leur site présente des chambres."),
    Besoin(
        "chambres-savon", "Distributeurs de savon rechargeables",
        r"\b(eco[- ]?responsables?|developpement durable|zero dechet|clef verte|ecolabel|green key|sustainab\w+|sans plastique)\b",
        "soap dispenser", r"soap dispenser",
        r"\b(automatic|sensor|inductive|rechargeable|kitchen|pigeon|electric)\b",
        constat="Leur site met en avant une démarche écologique."),
)

PAR_CODE = {b.code: b for b in BESOINS}

# Les types d'entreprises visés en ce moment, et ce qu'on propose à chacun.
# Un besoin absent d'ici est noté mais attend : les terrasses, par exemple,
# n'ont de sens qu'au printemps.
TYPES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("Restaurants et hôtels qui reçoivent des groupes", ("banquets-housses", "banquets-numeros")),
    ("Hôtels", ("chambres-chaussons",)),
    ("Hôtels avec spa ou piscine", ("spa-peignoirs",)),
    ("Restaurants avec carte des vins", ("vin-seaux",)),
)
TYPE_DE = {code: nom for nom, codes in TYPES for code in codes}
PAR_TYPE = 100            # entreprises contactées par type

# « pas de terrasse », « without a pool » : l'indice dit le contraire.
_NEGATION = re.compile(
    r"\b(pas de|pas d'|sans|aucune?|ni|plus de|no|not|without)\s+(?:\w+\s+)?$")


def sans_accents(texte: str) -> str:
    """Minuscules sans accents, à longueur égale : les positions restent justes."""
    sortie = []
    for c in texte.replace("’", "'"):
        base = unicodedata.normalize("NFD", c)[0].lower()
        sortie.append(base if len(base) == 1 else c)
    return "".join(sortie)


def trouver_indices(texte: str, url: str = "") -> list[Indice]:
    """Un indice au plus par besoin, avec la phrase qui le prouve."""
    propre = re.sub(r"\s+", " ", texte or "").strip()
    plat = sans_accents(propre)
    trouves = []
    for besoin in BESOINS:
        for m in re.finditer(besoin.indice, plat):
            if _NEGATION.search(plat[max(0, m.start() - 30):m.start()]):
                continue
            if besoin.autour and not re.search(besoin.autour, plat[max(0, m.start() - 90):m.end() + 90]):
                continue
            if re.search(besoin.autour_exclu, plat[max(0, m.start() - 60):m.end() + 60]):
                continue
            debut = propre.rfind(" ", 0, max(0, m.start() - 50)) + 1 if m.start() > 50 else 0
            fin = propre.find(" ", min(len(propre), m.end() + 50))
            extrait = propre[debut:fin if fin != -1 else len(propre)].strip()
            trouves.append(Indice(besoin, extrait, url))
            break
    return trouves
