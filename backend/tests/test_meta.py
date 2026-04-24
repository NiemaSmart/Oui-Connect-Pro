"""Backend tests for Oui Connect Pro — meta/stats/parametres"""
import requests
from .conftest import BASE_URL


def test_root_ok():
    r = requests.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_meta_pays_returns_9():
    r = requests.get(f"{BASE_URL}/api/meta/pays")
    assert r.status_code == 200
    pays = r.json()["pays"]
    assert len(pays) == 9
    assert "Burkina Faso" in pays
    assert "Sénégal" in pays
    assert "Togo" in pays


def test_parametres_defaults():
    r = requests.get(f"{BASE_URL}/api/parametres")
    assert r.status_code == 200
    d = r.json()
    assert d.get("frais_adhesion_business") == "49000"
    assert d.get("frais_adhesion_pro") == "120000"
    assert d.get("devise") == "FCFA"


def test_stats_has_expected_keys():
    r = requests.get(f"{BASE_URL}/api/stats")
    assert r.status_code == 200
    d = r.json()
    for k in ["nb_entreprises", "nb_deals", "nb_opportunites", "nb_membres"]:
        assert k in d
        assert isinstance(d[k], int)
