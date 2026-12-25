"""Le branchement des adresses, contre la vraie base et les vrais plafonds de Sellbird."""

import os
import shutil
from pathlib import Path

import pytest
from dotenv import dotenv_values

from sellbird.config import load_config
from sellbird.integrations.smtp_mail import SmtpImapProvider
from sellbird.mailboxes import MailboxStore, load_inboxes
from sellbird.secrets import MemorySecretBackend, SecretStore, SecretStoreUnavailable
from sellbird.state import StateManager

from sellbird_teemdrop.adresses import FichierRefuse, brancher, lire, regler_rythme

EXEMPLE = Path(__file__).parents[1] / "sellbird.exemple.yaml"
# Les colonnes de l'export d'Outreach2day, décrites sur sa page publique.
ENTETE = ("Email,First Name,Last Name,IMAP Username,IMAP Password,IMAP Host,IMAP Port,SMTP Username,"
          "SMTP Password,SMTP Host,SMTP Port,Daily Limit,Warmup Enabled,Warmup Limit,Warmup Increment")


def ligne(n, mdp="p#a's\\s 1", port=465):
    e = f"emma{n}@vendeur{n}.example"
    return f"{e},Emma,Martin,{e},{mdp},mail.example,993,{e},{mdp},mail.example,{port},20,TRUE,20,3"


def csv_de(tmp_path, *lignes, entete=ENTETE):
    f = tmp_path / "export.csv"
    f.write_text("\n".join([entete, *lignes]), encoding="utf-8")
    return f


class Env:
    smtp_host = smtp_username = smtp_password = ""


@pytest.fixture
async def poste(tmp_path):
    config = tmp_path / "sellbird.local.yaml"
    shutil.copy(EXEMPLE, config)
    state = StateManager(os.path.join(tmp_path, "t.db"))
    await state.init_db()

    class Poste:
        magasin = MailboxStore(db_path=state.db_path)
        secrets = SecretStore(MemorySecretBackend())
        yaml, env = config, tmp_path / ".env"

        async def brancher(self, fichier, en_panne=(), par_adresse=5):
            async def tester(a, *_):
                return a.email not in en_panne, "SMTP login failed"
            return await brancher(lire(fichier), magasin=self.magasin, secrets=self.secrets,
                                  config=load_config(str(self.yaml)), env=Env(), fichier_config=self.yaml,
                                  fichier_env=self.env, par_adresse=par_adresse, tester=tester)

        async def plafonds(self):
            """Ce que Sellbird autorise vraiment aujourd'hui, adresse par adresse."""
            c, v = load_config(str(self.yaml)), dotenv_values(self.env)
            env = type("E", (), {k.lower(): x for k, x in v.items()})()
            vues = await load_inboxes(self.magasin, c, env, SmtpImapProvider(c, env), secrets=self.secrets)
            assert all(i.connected for i in vues.inboxes.values())
            return {i.address: i.cap for i in vues.inboxes.values()}, c.channels.email.max_daily_sends
    return Poste()


async def test_dix_adresses_font_cinquante_mails_par_jour(poste, tmp_path):
    bilan = await poste.brancher(csv_de(tmp_path, *(ligne(n) for n in range(10))))
    caps, total = await poste.plafonds()
    assert len(caps) == 10 and set(caps.values()) == {5} and total == 60
    assert bilan.principale == "emma0@vendeur0.example" and not bilan.refusees
    assert dotenv_values(poste.env)["SMTP_PASSWORD"] == "p#a's\\s 1"
    assert load_config(str(poste.yaml)).channels.email.require_approval is True


async def test_passer_a_cent_mails_par_jour(poste, tmp_path):
    fichier = csv_de(tmp_path, *(ligne(n) for n in range(10)))
    await poste.brancher(fichier)
    await poste.brancher(fichier, par_adresse=10)       # relançable, sans doublon
    caps, total = await poste.plafonds()
    assert sum(caps.values()) == 100 and total == 110


async def test_une_adresse_en_panne_est_laissee_de_cote(poste, tmp_path):
    bilan = await poste.brancher(csv_de(tmp_path, *(ligne(n) for n in range(3))), en_panne={"emma0@vendeur0.example"})
    caps, _ = await poste.plafonds()
    assert set(caps) == {"emma1@vendeur1.example", "emma2@vendeur2.example"}
    assert bilan.refusees == [("emma0@vendeur0.example", "SMTP login failed")]


async def test_une_seule_adresse_ne_prend_pas_la_marge(poste, tmp_path):
    await poste.brancher(csv_de(tmp_path, ligne(1)))
    assert await poste.plafonds() == ({"emma1@vendeur1.example": 5}, 5)


async def test_sans_trousseau_rien_ne_change(poste, tmp_path):
    class Absent:
        def set(self, *_):
            raise SecretStoreUnavailable()
    poste.secrets, avant = Absent(), poste.yaml.read_text()
    with pytest.raises(SecretStoreUnavailable):
        await poste.brancher(csv_de(tmp_path, ligne(1), ligne(2)))
    assert poste.yaml.read_text() == avant and not poste.env.exists()
    assert await poste.magasin.list_mailboxes() == []


async def test_un_nouvel_export_met_le_mot_de_passe_a_jour(poste, tmp_path):
    await poste.brancher(csv_de(tmp_path, ligne(1), ligne(2)))
    await poste.brancher(csv_de(tmp_path, ligne(1, "neuf1"), ligne(2, "neuf2")))
    [m] = await poste.magasin.list_mailboxes()
    assert poste.secrets.get(m["credential_ref"]) == "neuf2"
    assert dotenv_values(poste.env)["SMTP_PASSWORD"] == "neuf1"


@pytest.mark.parametrize("lignes, mot", [
    ([ligne(1, mdp="")], "désactivée"), ([ligne(1, port=25)], "chiffré"), ([], "aucune adresse")])
def test_fichiers_refuses(tmp_path, lignes, mot):
    with pytest.raises(FichierRefuse, match=mot):
        lire(csv_de(tmp_path, *lignes))


def test_mauvais_export(tmp_path):
    with pytest.raises(FichierRefuse, match="smtp host"):
        lire(csv_de(tmp_path, "a@b.example,x", entete="Email,Password"))


def test_le_mot_de_passe_ne_s_affiche_jamais(tmp_path):
    [a] = lire(csv_de(tmp_path, ligne(1, "secret")))
    assert "secret" not in repr(a)


def test_pas_plus_que_le_conseil_du_vendeur():
    with pytest.raises(FichierRefuse, match="25"):
        regler_rythme(EXEMPLE.read_text(), 10, 26)


def test_le_reste_du_fichier_ne_bouge_pas():
    avant, apres = EXEMPLE.read_text().splitlines(), regler_rythme(EXEMPLE.read_text(), 10, 5).splitlines()
    assert sum(a != b for a, b in zip(avant, apres)) == 1 and len(avant) == len(apres)
