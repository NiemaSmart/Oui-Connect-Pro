"""Opportunities: creation, monthly cap, matching, conclusion."""
import uuid, requests
from .conftest import BASE_URL


def test_visiteur_cannot_create_opp(visiteur_auth):
    headers, _ = visiteur_auth
    r = requests.post(f"{BASE_URL}/api/opportunites", headers=headers, json={
        "titre": "TEST", "secteur": "Textile", "description": "x", "budget": 1, "pays": "Burkina Faso"
    })
    assert r.status_code == 403


def test_pro_creates_opp_and_matching(api, admin_auth, business_auth):
    # Create fresh pro user to get clean monthly count
    email = f"TEST_po_{uuid.uuid4().hex[:8]}@test.com"
    reg = api.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "Pro X", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    }).json()
    uid = reg["user"]["id"]; token = reg["token"]
    adm_h, _ = admin_auth
    api.post(f"{BASE_URL}/api/admin/activer", headers=adm_h, json={"user_id": uid, "role": "membre_pro"})
    h = {"Authorization": f"Bearer {token}"}

    body = {"titre": "TEST_Tissu coton", "secteur": "Textile", "description": "desc", "budget": 1000, "pays": "Burkina Faso"}
    r = api.post(f"{BASE_URL}/api/opportunites", headers=h, json=body)
    assert r.status_code == 200, r.text
    oid = r.json()["id"]
    assert r.json()["statut"] == "en_attente"

    # Matching: owner of the "Burkina Textile SARL" (pro@demo.com) should have a new notification
    pro_login = api.post(f"{BASE_URL}/api/auth/login", json={"email": "pro@demo.com", "password": "Demo2026!"}).json()
    pro_h = {"Authorization": f"Bearer {pro_login['token']}"}
    notifs = api.get(f"{BASE_URL}/api/notifications", headers=pro_h).json()
    assert any("TEST_Tissu coton" in n.get("message", "") for n in notifs), "No matching notification created"

    # Conclude: points_recompense + 10
    me_before = api.get(f"{BASE_URL}/api/auth/me", headers=h).json()
    pts_before = me_before.get("points_recompense", 0)
    rr = api.post(f"{BASE_URL}/api/opportunites/{oid}/conclure", headers=h)
    assert rr.status_code == 200
    me_after = api.get(f"{BASE_URL}/api/auth/me", headers=h).json()
    assert me_after["points_recompense"] == pts_before + 10


def test_monthly_cap_3_opportunites(api, admin_auth):
    email = f"TEST_cap_{uuid.uuid4().hex[:8]}@test.com"
    reg = api.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "Cap", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    }).json()
    uid = reg["user"]["id"]; token = reg["token"]
    adm_h, _ = admin_auth
    api.post(f"{BASE_URL}/api/admin/activer", headers=adm_h, json={"user_id": uid, "role": "membre_pro"})
    h = {"Authorization": f"Bearer {token}"}

    body = {"titre": "TEST", "secteur": "Autre", "description": "d", "budget": 1, "pays": "Burkina Faso"}
    codes = []
    for i in range(4):
        b = dict(body); b["titre"] = f"TEST_{i}"
        codes.append(api.post(f"{BASE_URL}/api/opportunites", headers=h, json=b).status_code)
    assert codes[:3] == [200, 200, 200], codes
    assert codes[3] == 400, codes
