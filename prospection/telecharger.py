"""Télécharger la liste officielle d'une ou plusieurs régions : python telecharger.py Bretagne Occitanie"""

import asyncio
import sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / "sellbird-teemdrop"))
from sellbird_teemdrop.entreprises import telecharger  # noqa: E402


async def main() -> None:
    for r in await asyncio.gather(*(telecharger(n, ICI / "sortie") for n in sys.argv[1:]), return_exceptions=True):
        print(r if isinstance(r, Exception) else r.name)


asyncio.run(main())
