"""Les produits validés : les seuls qu'un mail a le droit de proposer.

« TeemDrop a le produit » ne suffit pas pour vendre. Un produit n'est validé
qu'avec son vrai coût (achat + livraison + douane et TVA), un délai, un stock
vérifié et, sauf choix contraire, un échantillon reçu. La vérification du stock
expire : passé ce délai, les mails attendent au lieu de promettre un produit
peut-être épuisé.
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from pathlib import Path

from sellbird_teemdrop.besoins import PAR_CODE
from sellbird_teemdrop.catalogue import ecrire_json

STOCK_VALABLE_JOURS = 30
MARGE_MINIMALE = 0.30


class ValidationRefusee(ValueError):
    """Le produit ne peut pas être proposé, avec la raison."""


@dataclass(frozen=True)
class ProduitValide:
    besoin: str
    nom: str               # en français, tel que le client le lira
    achat: float           # les quatre montants sont par pièce, même monnaie
    livraison: float
    taxes: float
    prix: float
    monnaie: str
    delai_jours: int
    stock_verifie_le: str  # AAAA-MM-JJ
    echantillon: bool
    certificat_ce: bool = False

    @property
    def cout(self) -> float:
        return self.achat + self.livraison + self.taxes

    @property
    def marge(self) -> float:
        return (self.prix - self.cout) / self.prix

    def a_reverifier(self, aujourdhui: date) -> bool:
        limite = date.fromisoformat(self.stock_verifie_le) + timedelta(days=STOCK_VALABLE_JOURS)
        return aujourdhui > limite

    def offre(self) -> str:
        return f"{self.nom}, {self.prix:.2f} {self.monnaie} pièce livrée, sous {self.delai_jours} jours"


def verifier(p: ProduitValide, *, sans_echantillon: bool = False) -> None:
    besoin = PAR_CODE.get(p.besoin)
    if besoin is None:
        raise ValidationRefusee(f"Besoin inconnu : {p.besoin}. Connus : {', '.join(PAR_CODE)}.")
    if min(p.achat, p.livraison, p.taxes) < 0 or p.prix <= 0 or p.delai_jours <= 0:
        raise ValidationRefusee("Les montants et le délai doivent être positifs.")
    if p.marge < MARGE_MINIMALE:
        raise ValidationRefusee(
            f"Marge de {p.marge:.0%} : il en faut au moins {MARGE_MINIMALE:.0%}. "
            f"Coût réel {p.cout:.2f}, prix {p.prix:.2f}.")
    if besoin.electrique and not p.certificat_ce:
        raise ValidationRefusee(
            "Produit électrique : demande le certificat CE à TeemDrop, puis ajoute --certificat-ce.")
    if not p.echantillon and not sans_echantillon:
        raise ValidationRefusee(
            "Aucun échantillon reçu. Commande-en un, ou ajoute --sans-echantillon pour assumer le risque.")


class Produits:
    def __init__(self, dossier: Path):
        self.fichier = Path(dossier) / "produits.json"

    def tous(self) -> dict[str, ProduitValide]:
        """Un fichier illisible lève une erreur : la règle d'envoi retient alors
        tous les mails, au lieu de croire qu'il n'y a rien à vérifier."""
        if not self.fichier.exists():
            return {}
        return {c: ProduitValide(**p)
                for c, p in json.loads(self.fichier.read_text(encoding="utf-8")).items()}

    def ajouter(self, p: ProduitValide, *, sans_echantillon: bool = False) -> None:
        verifier(p, sans_echantillon=sans_echantillon)
        tous = {c: asdict(v) for c, v in self.tous().items()}
        tous[p.besoin] = asdict(p)
        ecrire_json(self.fichier, tous)

    def proposables(self, aujourdhui: date | None = None) -> dict[str, ProduitValide]:
        jour = aujourdhui or date.today()
        return {c: p for c, p in self.tous().items() if not p.a_reverifier(jour)}
