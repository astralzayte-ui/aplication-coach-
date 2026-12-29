"""Répertorier toutes les gravures d'un auteur d'Openclipart (domaine public) : python index_gravures.py johnny_automatic | Firkin

Écrit sortie/gravures/index/index-<auteur>.json : {numéro: nom}. S'arrête quand trois séries de pages n'apportent presque plus rien.
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

INDEX = Path(__file__).parent / "sortie" / "gravures" / "index"


def page(auteur: str, numero: int) -> dict[str, str] | None:
    for essai in range(4):
        try:
            demande = urllib.request.Request(f"https://openclipart.org/artist/{auteur}?p={numero}", headers={"User-Agent": "Mozilla/5.0"})
            return dict(re.findall(r"/detail/([0-9]+)/([a-z0-9-]+)", urllib.request.urlopen(demande, timeout=25).read().decode(errors="ignore")))
        except OSError:
            time.sleep(2 + 3 * essai)
    return None


def main() -> None:
    auteur, tout, numero, calme, rates = sys.argv[1], {}, 0, 0, 0
    INDEX.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as x:
        while calme < 3 and numero < 700:
            avant = len(tout)
            for r in x.map(lambda n: page(auteur, n), range(numero, numero + 16)):
                rates += r is None
                tout.update(r or {})
            numero += 16
            calme = calme + 1 if len(tout) - avant < 6 else 0
            print(numero, "pages,", len(tout), "gravures,", rates, "pages ratées", flush=True)
            (INDEX / f"index-{auteur}.json").write_text(json.dumps(tout))


if __name__ == "__main__":
    main()
