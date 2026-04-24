"""Entreprises: visibility for visiteur vs membre_business, 5/day cap."""
import requests
from .conftest import BASE_URL


def test_list_entreprises_visiteur_locked(visiteur_auth):
    headers, _ = visiteur_auth
    r = requests.get(f"{BASE_URL}/api/entreprises", headers=headers)
    assert r.status_code == 200
    lst = r.json()
    assert len(lst) >= 1
    for e in lst:
        assert e["locked"] is True
        assert e["telephone"] is None
        assert e["whatsapp"] is None
        assert e["email"] is None


def test_list_entreprises_business_unlocked(business_auth):
    headers, _ = business_auth
    r = requests.get(f"{BASE_URL}/api/entreprises", headers=headers)
    assert r.status_code == 200
    lst = r.json()
    assert len(lst) >= 1
    # At least one entreprise should have contact info filled
    contactful = [e for e in lst if e.get("telephone")]
    assert contactful, "Expected at least one entreprise with telephone for membre_business"
    for e in lst:
        assert e["locked"] is False


def test_visiteur_5_views_daily_cap(api):
    # Register fresh visiteur to avoid view-count pollution
    import uuid
    email = f"TEST_cap_{uuid.uuid4().hex[:8]}@test.com"
    r = api.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "Cap Test", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    })
    assert r.status_code == 200
    token = r.json()["token"]
    h = {"Authorization": f"Bearer {token}"}

    lst = api.get(f"{BASE_URL}/api/entreprises", headers=h).json()
    assert len(lst) >= 1
    eid = lst[0]["id"]
    statuses = []
    for _ in range(6):
        rr = api.get(f"{BASE_URL}/api/entreprises/{eid}", headers=h)
        statuses.append(rr.status_code)
    # First 5 should be 200, 6th should be 429
    assert statuses[:5] == [200]*5, f"Got {statuses}"
    assert statuses[5] == 429, f"Expected 429 on 6th view; got {statuses}"


def test_create_entreprise_pro_en_attente(pro_auth, api, admin_auth):
    # pro user already has entreprise linked; hitting POST will UPDATE it (not create fresh en_attente)
    # Use a new membre_pro: admin activates a fresh visiteur as membre_pro
    import uuid
    email = f"TEST_pro_{uuid.uuid4().hex[:8]}@test.com"
    reg = api.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "Pro Fresh", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    }).json()
    token = reg["token"]; uid = reg["user"]["id"]
    adm_h, _ = admin_auth
    r = api.post(f"{BASE_URL}/api/admin/activer", headers=adm_h, json={"user_id": uid, "role": "membre_pro"})
    assert r.status_code == 200

    h = {"Authorization": f"Bearer {token}"}
    body = {"nom": "TEST_Entreprise", "secteur": "Textile", "ville": "Ouaga", "pays": "Burkina Faso"}
    r = api.post(f"{BASE_URL}/api/entreprises", headers=h, json=body)
    assert r.status_code == 200, r.text
    e = r.json()
    assert e["statut"] == "en_attente"
    assert e["est_verifie"] is False
