"""Auth tests"""
import uuid, requests
from .conftest import BASE_URL


def test_register_visiteur():
    email = f"TEST_{uuid.uuid4().hex[:8]}@test.com"
    r = requests.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "Test User", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    })
    assert r.status_code == 200, r.text
    d = r.json()
    assert "token" in d and "user" in d
    assert d["user"]["role"] == "visiteur"
    assert d["user"]["pays"] == "Burkina Faso"
    # cleanup via duplicate check
    r2 = requests.post(f"{BASE_URL}/api/auth/register", json={
        "nom": "x", "email": email, "password": "Passw0rd!", "pays": "Burkina Faso"
    })
    assert r2.status_code == 400


def test_login_admin_and_me(admin_auth):
    headers, user = admin_auth
    assert user["role"] == "admin"
    r = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
    assert r.status_code == 200
    me = r.json()
    assert me["email"] == "admin@ouiconnect.pro"
    assert me["role"] == "admin"


def test_login_wrong_password():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@ouiconnect.pro", "password": "wrong"})
    assert r.status_code == 401


def test_me_requires_auth():
    r = requests.get(f"{BASE_URL}/api/auth/me")
    assert r.status_code == 401
