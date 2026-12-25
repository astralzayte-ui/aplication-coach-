"""Brancher d'un coup les adresses achetées, à partir du fichier CSV du vendeur.

Le fichier contient les mots de passe : ils vont dans le trousseau de
l'ordinateur (ou dans .env pour l'adresse principale), jamais à l'écran.
"""

from __future__ import annotations

import asyncio
import csv
import re
from dataclasses import dataclass, field
from pathlib import Path

MAX_PAR_ADRESSE = 25      # le conseil d'Outreach2day pour une adresse chauffée
PAR_ADRESSE = 5
MARGE_REPONSES = 10       # les réponses comptent dans max_daily_sends
PORTS_CHIFFRES = (465, 587)


class FichierRefuse(Exception):
    """Pourquoi le fichier ou le réglage n'est pas accepté. Affiché tel quel."""


@dataclass(frozen=True)
class Adresse:
    email: str
    mot_de_passe: str = field(repr=False)
    smtp_hote: str
    smtp_port: int
    imap_hote: str
    imap_port: int

    def reglages(self):
        from sellbird.integrations.smtp_mail import SmtpSettings
        return SmtpSettings(host=self.smtp_hote, username=self.email, password=self.mot_de_passe,
                            port=self.smtp_port, imap_host=self.imap_hote, imap_port=self.imap_port)


def lire(chemin: Path) -> list[Adresse]:
    try:
        texte = Path(chemin).read_text(encoding="utf-8-sig")
    except (OSError, UnicodeDecodeError):
        raise FichierRefuse(f"je n'arrive pas à lire {chemin}") from None
    lignes = csv.DictReader(texte.splitlines())
    lignes.fieldnames = [(c or "").strip().lower() for c in lignes.fieldnames or []]
    manque = [c for c in ("email", "smtp host", "smtp port", "smtp password", "imap host", "imap port")
              if c not in lignes.fieldnames]
    if manque:
        raise FichierRefuse(f"colonnes absentes : {', '.join(manque)}. "
                            "Il faut le fichier du bouton Export > Download CSV.")
    adresses: dict[str, Adresse] = {}
    for n, ligne in enumerate(lignes, start=2):
        v = {c: (ligne.get(c) or "").strip() for c in lignes.fieldnames}
        email = v["email"].lower()
        if not any(v.values()):
            continue
        if "@" not in email:
            raise FichierRefuse(f"ligne {n} : adresse illisible")
        if not v["smtp password"]:
            raise FichierRefuse(f"{email} : mot de passe vide, l'adresse est désactivée chez le vendeur")
        try:
            smtp_port, imap_port = int(v["smtp port"]), int(v["imap port"])
        except ValueError:
            raise FichierRefuse(f"{email} : port illisible") from None
        if smtp_port not in PORTS_CHIFFRES:
            raise FichierRefuse(f"{email} : le port {smtp_port} n'est pas chiffré, il faut 465 ou 587")
        if not v["smtp host"] or not v["imap host"]:
            raise FichierRefuse(f"{email} : serveur absent")
        adresses[email] = Adresse(email, v["smtp password"], v["smtp host"], smtp_port,
                                  v["imap host"], imap_port)
    if not adresses:
        raise FichierRefuse("aucune adresse dans ce fichier")
    return list(adresses.values())


def regler_rythme(texte: str, nombre: int, par_adresse: int) -> str:
    """Le YAML avec les deux plafonds. Les commentaires et le reste ne bougent pas."""
    if not 1 <= par_adresse <= MAX_PAR_ADRESSE:
        raise FichierRefuse(f"entre 1 et {MAX_PAR_ADRESSE} mails par adresse et par jour")
    # Avec une seule adresse, Sellbird ne lit que max_daily_sends : pas de marge.
    total = nombre * par_adresse + (MARGE_REPONSES if nombre > 1 else 0)
    texte = _remplacer(texte, "max_daily_sends", str(total))
    return _remplacer(texte, "per_inbox_daily_cap", str(par_adresse))


def regler_principale(texte: str, email: str) -> str:
    bloc = re.search(r"(?ms)^persona:.*?(?=^\S|\Z)", texte)
    if not bloc:
        raise FichierRefuse("le bloc persona manque dans la configuration")
    nouveau, n = re.subn(r"(?m)^(\s+email:).*$", lambda m: f'{m[1]} "{email}"', bloc[0], count=1)
    if not n:
        raise FichierRefuse("la ligne persona.email manque dans la configuration")
    return texte[:bloc.start()] + nouveau + texte[bloc.end():]


def _remplacer(texte: str, cle: str, valeur: str) -> str:
    nouveau, n = re.subn(rf"(?m)^(\s+{cle}:\s*)\d+", lambda m: m[1] + valeur, texte, count=1)
    if not n:
        raise FichierRefuse(f"la ligne {cle} manque dans la configuration")
    return nouveau


async def _tester(adresse: Adresse, config, env) -> tuple[bool, str]:
    from sellbird.integrations.smtp_mail import SmtpImapProvider
    try:
        return await SmtpImapProvider(config, env, smtp=adresse.reglages()).test_connection()
    except Exception as e:
        return False, type(e).__name__


@dataclass
class Bilan:
    principale: str = ""
    branchees: list[str] = field(default_factory=list)
    refusees: list[tuple[str, str]] = field(default_factory=list)


async def brancher(adresses: list[Adresse], *, magasin, secrets, config, env, fichier_config: Path,
                   fichier_env: Path, par_adresse: int, tester=_tester) -> Bilan:
    """Teste chaque adresse, puis branche celles qui répondent.

    Une adresse illisible bloquerait tous les envois : elle est laissée de côté.
    L'adresse principale est écrite en dernier, pour qu'un trousseau absent
    n'ait rien changé."""
    from sellbird.mailboxes import check_provider_allows_inboxes, connect_smtp_mailbox

    check_provider_allows_inboxes(config)
    if config.channels.email.provider != "smtp":
        raise FichierRefuse("channels.email.provider doit être « smtp »")
    texte = fichier_config.read_text(encoding="utf-8")
    regler_rythme(texte, len(adresses), par_adresse)       # refuse avant de toucher à quoi que ce soit

    bilan = Bilan()
    essais = await asyncio.gather(*(tester(a, config, env) for a in adresses))
    bonnes = []
    for adresse, (ok, detail) in zip(adresses, essais):
        if ok:
            bonnes.append(adresse)
        else:
            bilan.refusees.append((adresse.email, detail))
    if not bonnes:
        return bilan

    actuelle = (config.persona.email or "").strip().lower()
    par_email = {a.email: a for a in bonnes}
    connues = {m["address"]: m for m in await magasin.list_mailboxes()}
    if "@" in actuelle:
        bilan.principale = actuelle
    else:
        bilan.principale = next((a.email for a in bonnes if a.email not in connues), "")
        if not bilan.principale:
            raise FichierRefuse("toutes ces adresses sont déjà branchées, mais persona.email est vide")

    for adresse in bonnes:
        if adresse.email == bilan.principale:
            continue
        if adresse.email in connues:                       # nouvel export : mot de passe à jour
            secrets.set(connues[adresse.email]["credential_ref"], adresse.mot_de_passe)
        else:
            await connect_smtp_mailbox(magasin, secrets, config, address=adresse.email,
                                       display_name="", warmup_started_at="", settings=adresse.reglages())

    if bilan.principale in par_email:
        _ecrire_env(fichier_env, par_email[bilan.principale])
        texte = regler_principale(texte, bilan.principale)
    bilan.branchees = sorted({bilan.principale, *(m["address"] for m in await magasin.list_mailboxes())})
    fichier_config.write_text(regler_rythme(texte, len(bilan.branchees), par_adresse), encoding="utf-8")
    return bilan


def _ecrire_env(fichier: Path, a: Adresse) -> None:
    from dotenv import set_key
    fichier.touch(mode=0o600, exist_ok=True)
    for cle, valeur in {
        "SMTP_HOST": a.smtp_hote, "SMTP_PORT": str(a.smtp_port), "SMTP_USERNAME": a.email,
        "SMTP_PASSWORD": a.mot_de_passe, "IMAP_HOST": a.imap_hote, "IMAP_PORT": str(a.imap_port),
        "IMAP_USERNAME": a.email, "IMAP_PASSWORD": a.mot_de_passe}.items():
        set_key(str(fichier), cle, valeur)
    fichier.chmod(0o600)
