"""La liste officielle des hôtels et restaurants, sans jamais toucher au réseau."""

import os
import time

import httpx
import pytest

from sellbird import extensions
from sellbird.models.company import Company
from sellbird.models.prospect import Prospect
from sellbird.send_hooks import Hold, SendCheck
from sellbird.state import StateManager

from sellbird_teemdrop import entreprises, moteur, plugin
from sellbird_teemdrop.entreprises import ListeIndisponible, ajouter_lot, lire, recharger, telecharger
from sellbird_teemdrop.produits import Produits

O = "https://www.datatourisme.fr/ontology/core#"
ENTETE = "Nom_du_POI,Categories_de_POI,Code_postal_et_commune,Contacts_du_POI,URI_ID_du_POI\n"


def ligne(nom, classes, contact, n=0, commune="69001#Lyon"):
    return f'"{nom}","{"|".join(O + c for c in classes)}","{commune}","{contact}","https://data.example/{n}"\n'


def fichier(chemin, *lignes):
    chemin.write_text(ENTETE + "".join(lignes), encoding="utf-8-sig")
    return chemin


def hotels(debut, fin):
    return [ligne(f"Hôtel {n}", ["Hotel"], f"#https://www.hotel{n}.example/", n) for n in range(debut, fin)]


@pytest.fixture
async def state(tmp_path):
    s = StateManager(os.path.join(tmp_path, "t.db"))
    await s.init_db()
    await moteur.declarer_signaux(s)
    return s


def test_seulement_des_hotels_et_restaurants_avec_leur_propre_site(tmp_path):
    liste = lire(fichier(
        tmp_path / "r.csv",
        ligne("Hôtel des Sites", ["PlaceOfInterest", "Hotel"], "0400000000#https://www.hoteldessites.example/fr"),
        ligne("Chez Anna", ["FoodEstablishment"], "#http://chezanna.example"),
        ligne("Hôtel-Restaurant du Lac", ["FoodEstablishment", "Hotel"], "#https://dulac.example/"),
        ligne("Domaine viticole", ["FoodEstablishment", "Winery"], "#https://vin.example"),
        ligne("Musée", ["CulturalSite"], "#https://musee.example"),
        ligne("Sans site", ["Hotel"], "0400000000#"),
        ligne("Sur Facebook", ["FoodEstablishment"], "#https://www.facebook.com/chezpaul"),
        *[ligne(f"Chaîne {n}", ["Hotel"], f"#https://all.chaine.example/{n}") for n in range(3)]))
    assert [(e.nom, e.metier, e.domaine) for e in liste] == [
        ("Hôtel des Sites", "hôtel", "hoteldessites.example"),
        ("Chez Anna", "restaurant", "chezanna.example"),
        ("Hôtel-Restaurant du Lac", "hôtel", "dulac.example")]
    assert liste[0].lieu == "Lyon, France"


async def test_un_lot_apres_l_autre_puis_la_region_suivante(state, tmp_path):
    demandes = []

    async def obtenir(region, dossier):
        demandes.append(region)
        noms = list(entreprises.REGIONS)
        return fichier(tmp_path / "r.csv", *(hotels(0, 3) if region == noms[0] else
                                             hotels(3, 5) if region == noms[1] else []))
    premiere, seconde = list(entreprises.REGIONS)[:2]
    assert await ajouter_lot(state, tmp_path, 2, obtenir) == (2, premiere)
    assert await ajouter_lot(state, tmp_path, 2, obtenir) == (1, premiere)
    assert await ajouter_lot(state, tmp_path, 2, obtenir) == (2, seconde)
    assert await ajouter_lot(state, tmp_path, 2, obtenir) == (0, "")
    assert len(await moteur.a_lire(state, 50)) == 5


async def test_on_ne_recharge_que_si_c_est_utile(state, tmp_path):
    async def obtenir(region, dossier):
        return fichier(tmp_path / "r.csv", *hotels(0, 1000))
    options = dict(obtenir=obtenir, produits_prets=True)
    assert (await recharger(state, tmp_path, a_lire=0, places=0, **options))[0] == 0
    assert (await recharger(state, tmp_path, a_lire=40, places=10, **options))[0] == 0
    assert (await recharger(state, tmp_path, a_lire=39, places=10, **options))[0] == 400
    assert (await recharger(state, tmp_path, a_lire=0, places=10, **options))[0] == 400


async def test_sans_produit_un_seul_lot(state, tmp_path):
    async def obtenir(region, dossier):
        return fichier(tmp_path / "r.csv", *hotels(0, 1000))
    options = dict(obtenir=obtenir, produits_prets=False, a_lire=0, places=10)
    assert (await recharger(state, tmp_path, **options))[0] == 400
    assert (await recharger(state, tmp_path, **options))[0] == 0


@pytest.mark.parametrize("panne", [True, False])
async def test_une_panne_n_est_pas_une_liste_vide(tmp_path, monkeypatch, panne):
    region, vrai, appels = list(entreprises.REGIONS)[0], httpx.AsyncClient, []

    def repondre(requete):
        appels.append(1)
        return httpx.Response(503) if panne or len(appels) == 1 else httpx.Response(200, text=ENTETE)
    monkeypatch.setattr(entreprises, "PAUSE", 0)
    monkeypatch.setattr(entreprises.httpx, "AsyncClient", lambda **k: vrai(
        transport=httpx.MockTransport(repondre), **k))
    if not panne:
        assert (await telecharger(region, tmp_path)).exists() and len(appels) == 2
        return
    with pytest.raises(ListeIndisponible):
        await telecharger(region, tmp_path)
    assert len(appels) == 3
    assert not list(tmp_path.glob("regions/*.csv"))


async def test_le_fichier_est_garde_trente_jours(tmp_path, monkeypatch):
    region, appels = list(entreprises.REGIONS)[0], []
    vrai = httpx.AsyncClient

    def repondre(requete):
        appels.append(1)
        return httpx.Response(200, text=ENTETE)
    monkeypatch.setattr(entreprises.httpx, "AsyncClient", lambda **k: vrai(
        transport=httpx.MockTransport(repondre), **k))
    chemin = await telecharger(region, tmp_path)
    await telecharger(region, tmp_path)
    assert len(appels) == 1
    vieux = time.time() - entreprises.FICHIER_VALABLE - 10
    os.utime(chemin, (vieux, vieux))
    await telecharger(region, tmp_path)
    assert len(appels) == 2


async def test_le_cycle_continue_quand_la_liste_est_en_panne(state, tmp_path, monkeypatch):
    async def panne(*a, **k):
        raise ListeIndisponible("injoignable")
    monkeypatch.setattr(entreprises, "recharger", panne)
    monkeypatch.setattr(plugin, "_dossier", lambda: tmp_path)
    await plugin.cycle(extensions.TickContext(config=None, state=state))


async def test_jamais_une_personne_nommee(state, tmp_path):
    cid = await state.add_company(Company(name="Hôtel du Lac", domain="dulac.example"))
    pid = await state.add_prospect(Prospect(
        company_id=cid, company="Hôtel du Lac", first_name="Jeanne", last_name="Martin",
        email="jeanne.martin@dulac.example", email_status="verified", source="company_website"))
    verdict = await moteur.regle_envoi(Produits(tmp_path))(SendCheck(
        item={"kind": "sequence"}, prospect=await state.get_prospect(pid), config=None, state=state))
    assert isinstance(verdict, Hold) and "adresse générale" in verdict.reason


async def test_l_adresse_d_accueil_francaise_est_trouvee(monkeypatch):
    from sellbird.agents import scout
    monkeypatch.setattr(scout, "INBOX_PREFERRED", scout.INBOX_PREFERRED)
    monkeypatch.setattr(scout, "INBOX_PAGES", scout.INBOX_PAGES)
    plugin._parler_francais()
    robot = scout.Scout.__new__(scout.Scout)

    async def site(domaine):
        return {"base": "https://dulac.example", "tried": set(), "fetches": 0, "pages": [
            ("https://dulac.example/contact", '<a href="mailto:accueil@dulac.example">Écrire</a> jeanne.martin@dulac.example')]}
    monkeypatch.setattr(robot, "_read_site", site, raising=False)
    assert await robot._find_inbox_address("dulac.example") == "accueil@dulac.example"


@pytest.mark.parametrize("cle, bloque", [("", True), ("abc", False)])
async def test_l_etat_previent_sans_cle_de_verification(tmp_path, monkeypatch, capsys, cle, bloque):
    import sellbird.config
    monkeypatch.setattr(sellbird.config, "load_env", lambda *a, **k: sellbird.config.EnvConfig(reoon_api_key=cle))
    monkeypatch.setattr("sellbird.state.StateManager", lambda: StateManager(os.path.join(tmp_path, "t.db")))
    monkeypatch.setattr(plugin, "_dossier", lambda: tmp_path)
    assert await plugin._etat(None) == 0
    assert ("Bloquant" in capsys.readouterr().out) is bloque
