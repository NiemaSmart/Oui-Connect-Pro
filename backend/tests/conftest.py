import os
import pytest
import requests
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent.parent / ".env")

BASE_URL = os.environ["EXPO_PUBLIC_BACKEND_URL"].rstrip("/") if os.environ.get("EXPO_PUBLIC_BACKEND_URL") else None
if not BASE_URL:
    # Fallback: read from frontend/.env
    fe = Path("/app/frontend/.env")
    for line in fe.read_text().splitlines():
        if line.startswith("EXPO_PUBLIC_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
            break


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(session, email, password):
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password}, timeout=20)
    assert r.status_code == 200, f"login failed for {email}: {r.status_code} {r.text}"
    data = r.json()
    return data["token"], data["user"]


@pytest.fixture
def admin_auth(api):
    token, user = _login(api, "admin@ouiconnect.pro", "AdminPro2026!")
    return {"Authorization": f"Bearer {token}"}, user


@pytest.fixture
def visiteur_auth(api):
    token, user = _login(api, "visiteur@demo.com", "Demo2026!")
    return {"Authorization": f"Bearer {token}"}, user


@pytest.fixture
def business_auth(api):
    token, user = _login(api, "business@demo.com", "Demo2026!")
    return {"Authorization": f"Bearer {token}"}, user


@pytest.fixture
def pro_auth(api):
    token, user = _login(api, "pro@demo.com", "Demo2026!")
    return {"Authorization": f"Bearer {token}"}, user
