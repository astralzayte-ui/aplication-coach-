"""Le lien complet, contre la vraie base et le vrai expéditeur de Sellbird."""

import os
from datetime import date, datetime, timedelta, timezone

import httpx
import pytest

from sellbird import extensions
from sellbird.models.company import Company
from sellbird.models.prospect import Prospect
from sellbird.send_hooks import Hold, SendCheck
from sellbird.state import StateManager

from sellbird_teemdrop import moteur, plugin
from sellbird_teemdrop.besoins import BESOINS, PAR_CODE, TYPE_DE, TYPES, trouver_indices
from sellbird_teemdrop.catalogue import (
    VALIDITE_SECONDES, Catalogue, CatalogueIndisponible, Produit, garder, lire_prix)
from sellbird_teemdrop.produits import Produits, ProduitValide, ValidationRefusee
from sellbird_teemdrop.site import SiteIllisible, lire_indices

LONG = " Une maison de famille au coeur du village, ouverte toute l'année et tenue avec soin."


def codes(texte):
    return {i.besoin.code for i in trouver_indices(texte)}


def client(pages, robots=""):
    def repondre(requete):
        if requete.url.path == "/robots.txt":
            return httpx.Response(200, text=robots)
        html = pages.get(requete.url.path)
        return (httpx.Response(200, html=html) if html is not None else httpx.Response(404))
    return httpx.AsyncClient(transport=httpx.MockTransport(repondre), follow_redirects=True)


def produit(**k):
    base = dict(besoin="banquets-housses", nom="Housse de table extensible", achat=1.25,
                livraison=2.0, taxes=1.0, prix=9.9, monnaie="€", delai_jours=15,
                stock_verifie_le=date.today().isoformat(), echantillon=True)
    return ProduitValide(**{**base, **k})


@pytest.fixture
async def state(tmp_path):
    s = StateManager(os.path.join(tmp_path, "t.db"))
    await s.init_db()
    await moteur.declarer_signaux(s)
    return s


async def restaurant(state, statut="new", domaine="chezanna.example"):
    cid = await state.add_company(Company(name="Chez Anna", domain=domaine, website=f"https://{domaine}"))
    pid = await state.add_prospect(Prospect(
        company_id=cid, company="Chez Anna", email=f"contact@{domaine}", email_status="verified",
        source="company_inbox", status=statut))
    return cid, pid


# ── indices ──

def test_un_indice_garde_la_phrase_qui_le_prouve():
    [i] = [i for i in trouver_indices("Déjeunez sur notre Terrasse ombragée au bord de l'eau.", "u")
           if i.besoin.code == "terrasse-pinces"]
    assert "Terrasse ombragée" in i.extrait and i.url == "u"


@pytest.mark.parametrize("texte", ["Nous n'avons pas de terrasse.", "Établissement sans piscine", "no spa here"])
def test_une_negation_n_est_pas_un_indice(texte):
    assert codes(texte) == set()


def test_une_negation_n_efface_pas_une_vraie_mention():
    assert "spa-peignoirs" in codes("Chambres sans piscine privée. Notre spa vous accueille tous les jours.")


@pytest.mark.parametrize("texte", [   # phrases lues sur de vrais sites
    "Réception ouverte de 9h00 à 12h00", "Réservez votre table reception@hotel.example", "un hôtel 4 étoiles (réception 24h/24)",
    "la toiture en ardoise arrondie", "tonalités : grège, fumée, ardoise",
    "des chambres doubles ou twin de 20 m², certaines avec terrasse. Restaurant sur place",
    "salles de bain et terrasse en pierre de Bourgogne", "canapé lit double dans le salon. Terrasse vue lac."])
def test_vrais_faux_positifs(texte):
    assert not {c for c in codes(texte) if c.startswith(("terrasse", "banquets", "carte"))}


@pytest.mark.parametrize("texte, attendu", [
    ("plat du jour seul 18 € La terrasse Appréciez la beauté du lieu", "terrasse-pinces"),
    ("installez-vous sur le rooftop, entre amis, pour un verre", "terrasse-plaids"),
    ("Menus & Carte Réceptions & groupes", "banquets-housses"), ("nos suggestions à l’ardoise", "carte-supports")])
def test_vrais_indices(texte, attendu):
    assert attendu in codes(texte)


def test_mots_proches_ignores():
    assert codes("Un espace convivial, des spaghettis maison et un parking.") == set()


# ── catalogue ──

def test_lire_prix():
    assert lire_prix("$2.06-2.43") == (2.06, 2.43)
    assert lire_prix("$1,204.5") == (1204.5, 1204.5)
    assert lire_prix("Contact us") is None


def test_garder_ecarte_les_faux_amis():
    titres = ["Foldable Adult Ice Bath Bucket", "Stainless Steel Champagne Bucket Creative Metal",
              "Ocean wind cartoon gel mat method bucket cat summer ice mat"]
    assert [p.titre for p in garder(PAR_CODE["vin-seaux"], [Produit(t, 1, 1) for t in titres])] == [titres[1]]


async def test_une_recherche_par_semaine(tmp_path):
    appels, heure = [], [1000.0]

    async def lire(q):
        appels.append(q)
        return [Produit("Disposable slippers", 0.43, 0.68)]
    c = Catalogue(tmp_path, lire=lire, horloge=lambda: heure[0])
    besoin = PAR_CODE["chambres-chaussons"]
    assert len(await c.pour(besoin)) == len(await Catalogue(tmp_path, lire=lire, horloge=lambda: heure[0]).pour(besoin)) == 1
    assert len(appels) == 1
    heure[0] += VALIDITE_SECONDES + 1
    await Catalogue(tmp_path, lire=lire, horloge=lambda: heure[0]).pour(besoin)
    assert len(appels) == 2


async def test_une_panne_n_est_pas_gardee_comme_aucun_produit(tmp_path):
    async def panne(q):
        raise CatalogueIndisponible("en panne")
    c = Catalogue(tmp_path, lire=panne)
    with pytest.raises(CatalogueIndisponible):
        await c.chercher("x")
    assert c.en_memoire("x") is None


# ── validation ──

@pytest.mark.parametrize("faute, mot", [
    ({"prix": 5.0}, "Marge"), ({"echantillon": False}, "échantillon"), ({"besoin": "inconnu"}, "inconnu"),
    ({"delai_jours": 0}, "positifs"), ({"besoin": "terrasse-lampes"}, "CE")])
def test_validation_refusee(tmp_path, faute, mot):
    with pytest.raises(ValidationRefusee, match=mot):
        Produits(tmp_path).ajouter(produit(**faute))
    assert Produits(tmp_path).tous() == {}


def test_le_stock_expire(tmp_path):
    p = Produits(tmp_path)
    p.ajouter(produit())
    assert "banquets-housses" in p.proposables()
    assert p.proposables(date.today() + timedelta(days=31)) == {}


# ── site ──

async def test_lit_l_accueil_et_les_pages_utiles():
    pages = {"/": f'<p>{LONG}</p><a href="/seminaires">Séminaires</a><a href="/mentions">Mentions</a>'
                  '<a href="https://autre.example/spa">Spa</a>',
             "/seminaires": "<p>Privatisation de la salle pour vos banquets.</p>",
             "/mentions": "<p>terrasse</p>"}
    async with client(pages) as c:
        indices = await lire_indices(c, "chezanna.example")
    assert {i.besoin.code for i in indices} == {"banquets-housses", "banquets-numeros"}
    assert all(i.url.endswith("/seminaires") for i in indices)


async def test_robots_et_pages_vides():
    async with client({"/": f"<p>terrasse {LONG}</p>"}, robots="User-agent: *\nDisallow: /") as c:
        with pytest.raises(SiteIllisible, match="robots"):
            await lire_indices(c, "a.example")
    async with client({"/": "<div id=app></div>"}) as c:
        with pytest.raises(SiteIllisible, match="JavaScript"):
            await lire_indices(c, "a.example")


# ── le lien complet ──

async def verdict(state, pid, dossier, kind="sequence"):
    return await moteur.regle_envoi(Produits(dossier))(SendCheck(
        item={"kind": kind}, prospect=await state.get_prospect(pid), config=None, state=state))


async def test_rien_ne_part_sans_produit_valide_puis_tout_se_debloque(state, tmp_path):
    cid, pid = await restaurant(state, statut="no_tip")
    async with client({"/": f"<p>Nos salons face à la mer accueillent séminaires et mariages.{LONG}</p>"}) as c:
        assert await moteur.analyser_sites(state, c) == 2
        assert await moteur.a_lire(state) == []
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 0
    assert isinstance(await verdict(state, pid, tmp_path), Hold)
    assert (await state.get_prospect(pid)).status == "no_tip"

    Produits(tmp_path).ajouter(produit())
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 1
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 0
    assert await verdict(state, pid, tmp_path) is None
    assert (await state.get_prospect(pid)).status == "new"
    detail = (await state.get_company(cid)).signals[0]["detail"]
    assert "face à la mer" in detail and "9.90 € pièce livrée" in detail


async def test_un_prix_change_retient_le_mail_deja_ecrit(state, tmp_path):
    cid, pid = await restaurant(state)
    async with client({"/": f"<p>Nos salons accueillent séminaires et mariages.{LONG}</p>"}) as c:
        await moteur.analyser_sites(state, c)
    Produits(tmp_path).ajouter(produit())
    await moteur.publier_offres(state, Produits(tmp_path))
    Produits(tmp_path).ajouter(produit(prix=14.9))
    assert "revérifier" in (await verdict(state, pid, tmp_path)).reason
    assert await verdict(state, pid, tmp_path, kind="reply") is None


async def test_un_mail_a_l_ancien_prix_est_annule_puis_reecrit(state, tmp_path):
    cid, pid = await restaurant(state)
    async with client({"/": f"<p>Nos salons accueillent séminaires et mariages.{LONG}</p>"}) as c:
        await moteur.analyser_sites(state, c)
    Produits(tmp_path).ajouter(produit())
    await moteur.publier_offres(state, Produits(tmp_path))
    ancien = await state.add_outbox_item(prospect_id=pid, campaign_id="c1", step=1, to_email="contact@chezanna.example",
                                         subject="s", body="9.90 €", status="approved", send_at="2026-01-01T00:00:00")
    await state.queue_prospect_if_unsent(pid)
    Produits(tmp_path).ajouter(produit(prix=14.9))
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 1
    [ligne] = await moteur._lignes(state, "SELECT status FROM outbox WHERE id = ?", (ancien,))
    assert ligne["status"] == "cancelled" and (await state.get_prospect(pid)).status == "new"
    assert "14.90 €" in (await moteur.offre_en_cours(state, cid))["offre"]


async def test_un_client_deja_contacte_n_est_pas_recontacte_pour_autre_chose(state, tmp_path):
    cid, pid = await restaurant(state)
    async with client({"/": f"<p>Séminaires et mariages. Nos chambres doubles donnent sur le lac.{LONG}</p>"}) as c:
        await moteur.analyser_sites(state, c)
    Produits(tmp_path).ajouter(produit())
    await moteur.publier_offres(state, Produits(tmp_path))
    envoye = await state.add_outbox_item(prospect_id=pid, campaign_id="c1", step=1, to_email="contact@chezanna.example",
                                         subject="s", body="b", status="approved", send_at="2026-01-01T00:00:00")
    await state.update_outbox_item(envoye, status="sent")
    (tmp_path / "produits.json").unlink()
    Produits(tmp_path).ajouter(produit(besoin="chambres-chaussons"))
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 0


async def test_cent_entreprises_par_type_une_seule_offre_chacune(state, tmp_path, monkeypatch):
    monkeypatch.setattr(moteur, "PAR_TYPE", 2)
    page = {"/": f"<p>Séminaires et mariages. Nos chambres doubles donnent sur le lac.{LONG}</p>"}
    ids = [await restaurant(state, domaine=f"hotel{n}.example") for n in range(5)]
    async with client(page) as c:
        await moteur.analyser_sites(state, c)
    Produits(tmp_path).ajouter(produit())
    Produits(tmp_path).ajouter(produit(besoin="chambres-chaussons"))
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 4
    assert sorted((await moteur.offres_par_type(state)).values()) == [2, 2]
    offres = {cid: await moteur.offre_en_cours(state, cid) for cid, _ in ids}
    mort = next(pid for cid, pid in ids if offres[cid])
    prospect = await state.get_prospect(mort)
    await state.update_prospect_email(mort, prospect.email, "invalid")     # adresse morte : la place se libère
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 1


async def test_les_terrasses_attendent(state, tmp_path):
    await restaurant(state)
    async with client({"/": f"<p>Déjeunez sur notre terrasse.{LONG}</p>"}) as c:
        assert await moteur.analyser_sites(state, c) == 3
    Produits(tmp_path).ajouter(produit(besoin="terrasse-pinces"))
    assert await moteur.publier_offres(state, Produits(tmp_path)) == 0


async def test_un_fichier_produits_casse_retient_les_mails(state, tmp_path):
    from sellbird.send_hooks import first_verdict
    cid, pid = await restaurant(state)
    await state.add_observation(moteur.OFFRE, company_id=cid, value_text='{"besoin": "banquets-housses", "offre": "x"}')
    (tmp_path / "produits.json").write_text("{cassé")
    check = SendCheck({"kind": "sequence"}, await state.get_prospect(pid), None, state)
    assert (await first_verdict({"teemdrop.produit": moteur.regle_envoi(Produits(tmp_path))}, check))[0] == "approved"


async def test_le_signal_passe_devant_les_autres(state, tmp_path):
    cid, _ = await restaurant(state)
    await state.update_company_signals(cid, new_signals=[{"type": f"s{n}", "detail": "d"} for n in range(4)])
    async with client({"/": f"<p>Nos salons accueillent séminaires et mariages.{LONG}</p>"}) as c:
        await moteur.analyser_sites(state, c)
    Produits(tmp_path).ajouter(produit())
    await moteur.publier_offres(state, Produits(tmp_path))
    signaux = (await state.get_company(cid)).signals
    assert signaux[0]["type"] == moteur.TYPE_SIGNAL and len(signaux) == 5


async def test_un_site_en_panne_est_relu_sans_conclure(state):
    cid, _ = await restaurant(state)
    async with client({}) as c:
        assert await moteur.analyser_sites(state, c) == 0
    assert await moteur.a_lire(state) == []
    async with state._connect() as db:
        vieux = (datetime.now(timezone.utc) - timedelta(days=8)).strftime("%Y-%m-%d %H:%M:%S")
        await db.execute("UPDATE observations SET observed_at = ?", (vieux,))
        await db.commit()
    assert [e["id"] for e in await moteur.a_lire(state)] == [cid]


# ── branchement ──

def test_installation():
    from sellbird.collectors.discover import OpenStreetMap
    r = extensions.Registry()
    plugin.install(r)
    assert "teemdrop.lien" in r.tick_steps and "teemdrop" in r.cli_commands and "teemdrop.produit" in r.send_rules
    assert OpenStreetMap()._tags("hôtels à Lyon") == ["tourism=hotel"]
    assert OpenStreetMap()._tags("restaurant") == ["amenity=restaurant"]


def test_codes_uniques():
    assert len(PAR_CODE) == len(BESOINS)
    assert set(TYPE_DE) <= set(PAR_CODE) and len(TYPE_DE) == sum(len(c) for _, c in TYPES)
