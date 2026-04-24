"""Admin endpoints & authorization."""
import uuid, requests
from .conftest import BASE_URL


def test_admin_endpoints_require_admin(visiteur_auth, business_auth, pro_auth):
    for headers, _ in [visiteur_auth, business_auth, pro_auth]:
        r = requests.get(f"{BASE_URL}/api/admin/stats", headers=headers)
        assert r.status_code == 403


def test_admin_approve_entreprise(admin_auth, api):
    # Create en_attente entreprise via fresh pro
    import uuid as u
    email = f"TEST_ap_{u.uuid4().hex[:8]}@test.com"
    reg = api.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "ApprovePro", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    }).json()
    uid = reg["user"]["id"]; token = reg["token"]
    adm_h, _ = admin_auth
    api.post(f"{BASE_URL}/api/admin/activer", headers=adm_h, json={"user_id": uid, "role": "membre_pro"})
    h = {"Authorization": f"Bearer {token}"}
    body = {"nom": "TEST_EApprove", "secteur": "Textile", "ville": "Ouaga", "pays": "Burkina Faso"}
    r = api.post(f"{BASE_URL}/api/entreprises", headers=h, json=body)
    assert r.status_code == 200
    eid = r.json()["id"]
    assert r.json()["statut"] == "en_attente"

    # Approve
    rr = api.post(f"{BASE_URL}/api/admin/entreprises/{eid}/approuver", headers=adm_h)
    assert rr.status_code == 200

    # Verify via GET
    g = api.get(f"{BASE_URL}/api/entreprises/{eid}", headers=adm_h)
    assert g.status_code == 200
    d = g.json()
    assert d["statut"] == "actif"
    assert d["est_verifie"] is True


def test_admin_activer_changes_role_and_notifies(admin_auth, api):
    email = f"TEST_act_{uuid.uuid4().hex[:8]}@test.com"
    reg = api.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "A", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    }).json()
    uid = reg["user"]["id"]; token = reg["token"]
    adm_h, _ = admin_auth
    r = api.post(f"{BASE_URL}/api/admin/activer", headers=adm_h, json={"user_id": uid, "role": "membre_business"})
    assert r.status_code == 200
    # verify via /me
    me = api.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {token}"}).json()
    assert me["role"] == "membre_business"
    # notification
    notifs = api.get(f"{BASE_URL}/api/notifications", headers={"Authorization": f"Bearer {token}"}).json()
    assert any("Membre Business" in n["message"] or "membre_business" in n["message"].lower() for n in notifs)


def test_admin_push_creates_notifications_for_all(admin_auth, api):
    adm_h, _ = admin_auth
    titre = f"TEST_PUSH_{uuid.uuid4().hex[:6]}"
    r = api.post(f"{BASE_URL}/api/admin/push", headers=adm_h, json={"titre": titre, "message": "bonjour"})
    assert r.status_code == 200
    data = r.json()
    assert data["ok"] is True
    assert data["envoyes"] >= 4  # admin + 3 demo users + any test users created
    # Admin should have gotten one
    notifs = api.get(f"{BASE_URL}/api/notifications", headers=adm_h).json()
    assert any(titre in n["message"] for n in notifs)
