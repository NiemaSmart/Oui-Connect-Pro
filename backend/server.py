from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta, date
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# ---- Logging ----
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("ouiconnectpro")

# ---- Mongo ----
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ---- Constants ----
JWT_ALGO = "HS256"
PAYS_LIST = [
    "Burkina Faso", "Sénégal", "Niger", "Côte d'Ivoire", "Mali",
    "Bénin", "Togo", "Guinée-Conakry", "Autre"
]
ROLES = ["visiteur", "membre_business", "membre_pro", "admin"]


def utcnow():
    return datetime.now(timezone.utc)


def today_str():
    return date.today().isoformat()


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": utcnow() + timedelta(days=30),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGO)


# ---- Schemas ----
class RegisterIn(BaseModel):
    nom: str
    email: EmailStr
    password: str
    pays: str = "Burkina Faso"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    nom: str
    email: EmailStr
    role: str
    pays: str
    entreprise_id: Optional[str] = None
    score_confiance: int = 0
    points_recompense: int = 0
    vues_aujourd_hui: int = 0
    date_vues: Optional[str] = None


class EntrepriseIn(BaseModel):
    nom: str
    secteur: str
    ville: str
    pays: str
    logo_b64: Optional[str] = None
    photos: List[str] = []
    whatsapp: Optional[str] = None
    telephone: Optional[str] = None
    email: Optional[EmailStr] = None
    rccm_b64: Optional[str] = None
    ifu_b64: Optional[str] = None


class OpportuniteIn(BaseModel):
    titre: str
    secteur: str
    description: str
    budget: float = 0
    pays: str


class ParamIn(BaseModel):
    cle: str
    valeur: str


class PushIn(BaseModel):
    titre: str
    message: str


class ActivationIn(BaseModel):
    user_id: str
    role: str  # membre_business | membre_pro | visiteur


# ---- Helpers ----
def user_public(u: dict) -> dict:
    return {
        "id": u["id"],
        "nom": u.get("nom", ""),
        "email": u.get("email", ""),
        "role": u.get("role", "visiteur"),
        "pays": u.get("pays", "Burkina Faso"),
        "entreprise_id": u.get("entreprise_id"),
        "score_confiance": u.get("score_confiance", 0),
        "points_recompense": u.get("points_recompense", 0),
        "vues_aujourd_hui": u.get("vues_aujourd_hui", 0),
        "date_vues": u.get("date_vues"),
    }


def compute_score(e: dict) -> int:
    score = 0
    if e.get("rccm_b64"): score += 30
    if e.get("ifu_b64"): score += 20
    if e.get("logo_b64"): score += 20
    if len(e.get("photos") or []) >= 2: score += 20
    if (e.get("nb_deals") or 0) >= 1: score += 10
    return min(100, score)


def entreprise_public(e: dict, viewer_role: str) -> dict:
    locked = viewer_role == "visiteur"
    nb_deals = e.get("nb_deals") or 0
    score = compute_score(e)
    data = {
        "id": e["id"],
        "nom": e.get("nom", ""),
        "secteur": e.get("secteur", ""),
        "ville": e.get("ville", ""),
        "pays": e.get("pays", ""),
        "logo_b64": e.get("logo_b64"),
        "photos": e.get("photos") or [],
        "est_verifie": bool(e.get("est_verifie")),
        "statut": e.get("statut", "en_attente"),
        "nb_deals": nb_deals,
        "score_confiance": score,
        "badge_activite": "Top Contributeur" if nb_deals >= 5 else ("Entreprise Active" if nb_deals >= 1 else None),
        "locked": locked,
        # Contact info - hidden for visitors
        "whatsapp": None if locked else e.get("whatsapp"),
        "telephone": None if locked else e.get("telephone"),
        "email": None if locked else e.get("email"),
        "rccm_b64": None if locked else e.get("rccm_b64"),
        "ifu_b64": None if locked else e.get("ifu_b64"),
    }
    return data


def opportunite_public(o: dict, viewer_role: str) -> dict:
    locked = viewer_role == "visiteur"
    return {
        "id": o["id"],
        "titre": o.get("titre", ""),
        "secteur": o.get("secteur", ""),
        "description": "" if locked else o.get("description", ""),
        "budget": 0 if locked else o.get("budget", 0),
        "pays": o.get("pays", ""),
        "createur_id": o.get("createur_id"),
        "entreprise_id": o.get("entreprise_id"),
        "createur_nom": o.get("createur_nom"),
        "statut": o.get("statut", "en_attente"),
        "created_at": o.get("created_at").isoformat() if isinstance(o.get("created_at"), datetime) else o.get("created_at"),
        "locked": locked,
    }


# ---- Auth dependency ----
async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    token = None
    if auth.startswith("Bearer "):
        token = auth[7:]
    if not token:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Non authentifié")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGO])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Token invalide")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utilisateur introuvable")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expirée")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")


async def require_admin(user=Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Accès admin requis")
    return user


# ---- App ----
app = FastAPI(title="Oui Connect Pro API")
api = APIRouter(prefix="/api")


# ---- Startup ----
@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.entreprises.create_index("pays")
    await db.opportunites.create_index([("pays", 1), ("secteur", 1)])

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@ouiconnect.pro")
    admin_pwd = os.environ.get("ADMIN_PASSWORD", "AdminPro2026!")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "nom": os.environ.get("ADMIN_NAME", "Administrateur"),
            "email": admin_email,
            "password_hash": hash_password(admin_pwd),
            "role": "admin",
            "pays": "Burkina Faso",
            "entreprise_id": None,
            "score_confiance": 0,
            "points_recompense": 0,
            "vues_aujourd_hui": 0,
            "date_vues": None,
            "created_at": utcnow(),
        })
        logger.info("Admin seeded")
    else:
        if not verify_password(admin_pwd, existing.get("password_hash", "")):
            await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_pwd)}})

    # Seed parametres
    defaults = {
        "frais_adhesion_business": "49000",
        "frais_adhesion_pro": "120000",
        "devise": "FCFA",
        "banniere_img": "",
        "banniere_url": "",
    }
    for k, v in defaults.items():
        await db.parametres.update_one({"cle": k}, {"$setOnInsert": {"cle": k, "valeur": v}}, upsert=True)
    logger.info("Parametres seeded")


@app.on_event("shutdown")
async def shutdown():
    client.close()


# ---- Meta ----
@api.get("/")
async def root():
    return {"app": "Oui Connect Pro", "status": "ok"}


@api.get("/meta/pays")
async def get_pays():
    return {"pays": PAYS_LIST}


# ---- Auth ----
@api.post("/auth/register")
async def register(body: RegisterIn):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    if body.pays not in PAYS_LIST:
        raise HTTPException(status_code=400, detail="Pays invalide")
    if len(body.password) < 6:
        raise HTTPException(status_code=400, detail="Mot de passe trop court (min 6)")
    uid = str(uuid.uuid4())
    doc = {
        "id": uid,
        "nom": body.nom.strip(),
        "email": email,
        "password_hash": hash_password(body.password),
        "role": "visiteur",
        "pays": body.pays,
        "entreprise_id": None,
        "score_confiance": 0,
        "points_recompense": 0,
        "vues_aujourd_hui": 0,
        "date_vues": None,
        "created_at": utcnow(),
    }
    await db.users.insert_one(doc)
    token = create_access_token(uid, email)
    return {"token": token, "user": user_public(doc)}


@api.post("/auth/login")
async def login(body: LoginIn):
    email = body.email.lower()
    u = await db.users.find_one({"email": email})
    if not u or not verify_password(body.password, u.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Identifiants incorrects")
    token = create_access_token(u["id"], email)
    return {"token": token, "user": user_public(u)}


@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user_public(user)


# ---- Parametres public ----
@api.get("/parametres")
async def get_parametres():
    docs = await db.parametres.find({}, {"_id": 0}).to_list(100)
    return {d["cle"]: d["valeur"] for d in docs}


# ---- Stats public ----
@api.get("/stats")
async def stats():
    nb_entreprises = await db.entreprises.count_documents({"statut": "actif"})
    nb_deals = await db.transactions.count_documents({})
    nb_opp = await db.opportunites.count_documents({"statut": {"$ne": "conclue"}})
    nb_membres = await db.users.count_documents({"role": {"$in": ["membre_business", "membre_pro"]}})
    return {
        "nb_entreprises": nb_entreprises,
        "nb_deals": nb_deals,
        "nb_opportunites": nb_opp,
        "nb_membres": nb_membres,
    }


# ---- Entreprises ----
@api.get("/entreprises")
async def list_entreprises(user=Depends(get_current_user)):
    q = {"statut": "actif", "pays": user["pays"]}
    docs = await db.entreprises.find(q, {"_id": 0}).to_list(500)
    # Sort: membre_pro first (entreprises with certified owners), then by score
    # Simple: by score desc
    docs_sorted = sorted(docs, key=lambda e: compute_score(e), reverse=True)
    return [entreprise_public(e, user["role"]) for e in docs_sorted]


async def _check_and_inc_vues(user: dict):
    """Returns updated user. Enforces 5 views/day for visiteur."""
    if user.get("role") != "visiteur":
        return user
    t = today_str()
    if user.get("date_vues") != t:
        await db.users.update_one({"id": user["id"]}, {"$set": {"vues_aujourd_hui": 0, "date_vues": t}})
        user["vues_aujourd_hui"] = 0
        user["date_vues"] = t
    if (user.get("vues_aujourd_hui") or 0) >= 5:
        raise HTTPException(status_code=429, detail="Limite quotidienne atteinte (5 vues). Débloquez avec le Pass Pro.")
    await db.users.update_one({"id": user["id"]}, {"$inc": {"vues_aujourd_hui": 1}})
    user["vues_aujourd_hui"] = (user.get("vues_aujourd_hui") or 0) + 1
    return user


@api.get("/entreprises/{eid}")
async def get_entreprise(eid: str, user=Depends(get_current_user)):
    e = await db.entreprises.find_one({"id": eid}, {"_id": 0})
    if not e:
        raise HTTPException(status_code=404, detail="Entreprise introuvable")
    # Count view for visiteurs
    user = await _check_and_inc_vues(user)
    data = entreprise_public(e, user["role"])
    data["viewer_vues"] = user.get("vues_aujourd_hui", 0)
    return data


@api.post("/entreprises")
async def create_or_update_entreprise(body: EntrepriseIn, user=Depends(get_current_user)):
    if user["role"] not in ("membre_business", "membre_pro", "admin"):
        raise HTTPException(status_code=403, detail="Adhésion requise pour créer une entreprise")
    existing_id = user.get("entreprise_id")
    if existing_id:
        # Update
        update = body.model_dump()
        update["pays"] = user["pays"]
        await db.entreprises.update_one({"id": existing_id}, {"$set": update})
        e = await db.entreprises.find_one({"id": existing_id}, {"_id": 0})
        return entreprise_public(e, user["role"])
    # Create
    eid = str(uuid.uuid4())
    doc = body.model_dump()
    doc.update({
        "id": eid,
        "createur_id": user["id"],
        "est_verifie": False,
        "statut": "en_attente",
        "nb_deals": 0,
        "pays": user["pays"],
        "created_at": utcnow(),
    })
    await db.entreprises.insert_one(doc)
    await db.users.update_one({"id": user["id"]}, {"$set": {"entreprise_id": eid}})
    doc["_id"] = None
    return entreprise_public(doc, user["role"])


@api.get("/mon-entreprise")
async def mon_entreprise(user=Depends(get_current_user)):
    if not user.get("entreprise_id"):
        return None
    e = await db.entreprises.find_one({"id": user["entreprise_id"]}, {"_id": 0})
    if not e:
        return None
    d = entreprise_public(e, "membre_pro")  # always unlock for owner
    return d


# ---- Opportunites ----
@api.get("/opportunites")
async def list_opportunites(user=Depends(get_current_user)):
    q = {"pays": user["pays"], "statut": {"$ne": "conclue"}}
    docs = await db.opportunites.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    # Prioritize membre_pro creators
    pro_ids = set()
    if docs:
        uids = list({d["createur_id"] for d in docs if d.get("createur_id")})
        async for u in db.users.find({"id": {"$in": uids}}, {"_id": 0, "id": 1, "role": 1}):
            if u.get("role") == "membre_pro":
                pro_ids.add(u["id"])
    docs_sorted = sorted(docs, key=lambda o: (0 if o.get("createur_id") in pro_ids else 1, ))
    return [opportunite_public(o, user["role"]) for o in docs_sorted]


@api.get("/opportunites/{oid}")
async def get_opportunite(oid: str, user=Depends(get_current_user)):
    o = await db.opportunites.find_one({"id": oid}, {"_id": 0})
    if not o:
        raise HTTPException(status_code=404, detail="Opportunité introuvable")
    user = await _check_and_inc_vues(user)
    return opportunite_public(o, user["role"])


@api.post("/opportunites")
async def create_opportunite(body: OpportuniteIn, user=Depends(get_current_user)):
    if user["role"] != "membre_pro" and user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Réservé aux Membres Pro")
    # Monthly cap 3/month
    month_start = utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    count = await db.opportunites.count_documents({"createur_id": user["id"], "created_at": {"$gte": month_start}})
    if count >= 3 and user["role"] != "admin":
        raise HTTPException(status_code=400, detail="Limite atteinte : 3 opportunités par mois")
    oid = str(uuid.uuid4())
    doc = body.model_dump()
    doc.update({
        "id": oid,
        "createur_id": user["id"],
        "createur_nom": user.get("nom", ""),
        "entreprise_id": user.get("entreprise_id"),
        "statut": "en_attente",
        "created_at": utcnow(),
    })
    await db.opportunites.insert_one(doc)

    # Matching: notify matching entreprises owners
    cursor = db.entreprises.find({
        "secteur": body.secteur,
        "pays": body.pays,
        "statut": "actif",
    }, {"_id": 0, "createur_id": 1, "id": 1})
    async for e in cursor:
        owner_id = e.get("createur_id")
        if owner_id and owner_id != user["id"]:
            await db.notifications.insert_one({
                "id": str(uuid.uuid4()),
                "user_id": owner_id,
                "message": f"Nouvelle opportunité dans votre secteur : {body.titre}",
                "lu": False,
                "created_at": utcnow(),
            })
    return opportunite_public(doc, user["role"])


@api.get("/mes-opportunites")
async def mes_opportunites(user=Depends(get_current_user)):
    docs = await db.opportunites.find({"createur_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [opportunite_public(o, "membre_pro") for o in docs]


@api.post("/opportunites/{oid}/conclure")
async def conclure_opportunite(oid: str, user=Depends(get_current_user)):
    o = await db.opportunites.find_one({"id": oid})
    if not o:
        raise HTTPException(status_code=404, detail="Opportunité introuvable")
    if o.get("statut") == "conclue":
        raise HTTPException(status_code=400, detail="Déjà conclue")
    await db.opportunites.update_one({"id": oid}, {"$set": {"statut": "conclue", "conclue_le": utcnow()}})
    if o.get("entreprise_id"):
        await db.entreprises.update_one({"id": o["entreprise_id"]}, {"$inc": {"nb_deals": 1}})
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()),
        "opportunite_id": oid,
        "entreprise_id": o.get("entreprise_id"),
        "user_id": user["id"],
        "conclue_le": utcnow(),
    })
    await db.users.update_one({"id": user["id"]}, {"$inc": {"points_recompense": 10}})
    return {"ok": True, "points_ajoutes": 10}


# ---- Notifications ----
@api.get("/notifications")
async def my_notifications(user=Depends(get_current_user)):
    docs = await db.notifications.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    for d in docs:
        if isinstance(d.get("created_at"), datetime):
            d["created_at"] = d["created_at"].isoformat()
    return docs


@api.post("/notifications/{nid}/lu")
async def mark_read(nid: str, user=Depends(get_current_user)):
    await db.notifications.update_one({"id": nid, "user_id": user["id"]}, {"$set": {"lu": True}})
    return {"ok": True}


# ---- Admin ----
@api.get("/admin/entreprises-en-attente")
async def kyc_queue(user=Depends(require_admin)):
    docs = await db.entreprises.find({"statut": "en_attente"}, {"_id": 0}).to_list(500)
    return [entreprise_public(e, "admin") for e in docs]


@api.post("/admin/entreprises/{eid}/approuver")
async def kyc_approve(eid: str, user=Depends(require_admin)):
    r = await db.entreprises.update_one({"id": eid}, {"$set": {"statut": "actif", "est_verifie": True}})
    if r.matched_count == 0:
        raise HTTPException(status_code=404, detail="Introuvable")
    e = await db.entreprises.find_one({"id": eid})
    if e and e.get("createur_id"):
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": e["createur_id"],
            "message": "Votre entreprise a été approuvée ✅",
            "lu": False,
            "created_at": utcnow(),
        })
    return {"ok": True}


@api.post("/admin/entreprises/{eid}/rejeter")
async def kyc_reject(eid: str, user=Depends(require_admin)):
    r = await db.entreprises.update_one({"id": eid}, {"$set": {"statut": "rejeté", "est_verifie": False}})
    if r.matched_count == 0:
        raise HTTPException(status_code=404, detail="Introuvable")
    e = await db.entreprises.find_one({"id": eid})
    if e and e.get("createur_id"):
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": e["createur_id"],
            "message": "Votre entreprise a été rejetée. Veuillez corriger les informations.",
            "lu": False,
            "created_at": utcnow(),
        })
    return {"ok": True}


@api.get("/admin/utilisateurs")
async def list_users(user=Depends(require_admin)):
    docs = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for d in docs:
        if isinstance(d.get("created_at"), datetime):
            d["created_at"] = d["created_at"].isoformat()
    return docs


@api.post("/admin/activer")
async def activer_membre(body: ActivationIn, user=Depends(require_admin)):
    if body.role not in ("visiteur", "membre_business", "membre_pro"):
        raise HTTPException(status_code=400, detail="Rôle invalide")
    r = await db.users.update_one({"id": body.user_id}, {"$set": {"role": body.role}})
    if r.matched_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": body.user_id,
        "message": f"Votre rôle est maintenant : {body.role.replace('_', ' ').title()} 🎉",
        "lu": False,
        "created_at": utcnow(),
    })
    return {"ok": True}


@api.post("/admin/push")
async def push_global(body: PushIn, user=Depends(require_admin)):
    cursor = db.users.find({}, {"_id": 0, "id": 1})
    count = 0
    async for u in cursor:
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": u["id"],
            "message": f"{body.titre} — {body.message}",
            "lu": False,
            "created_at": utcnow(),
        })
        count += 1
    return {"ok": True, "envoyes": count}


@api.post("/admin/parametres")
async def set_param(body: ParamIn, user=Depends(require_admin)):
    await db.parametres.update_one({"cle": body.cle}, {"$set": {"valeur": body.valeur}}, upsert=True)
    return {"ok": True}


@api.get("/admin/stats")
async def admin_stats(user=Depends(require_admin)):
    return {
        "utilisateurs": await db.users.count_documents({}),
        "visiteurs": await db.users.count_documents({"role": "visiteur"}),
        "business": await db.users.count_documents({"role": "membre_business"}),
        "pro": await db.users.count_documents({"role": "membre_pro"}),
        "entreprises_actives": await db.entreprises.count_documents({"statut": "actif"}),
        "entreprises_en_attente": await db.entreprises.count_documents({"statut": "en_attente"}),
        "opportunites": await db.opportunites.count_documents({}),
        "transactions": await db.transactions.count_documents({}),
    }


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
