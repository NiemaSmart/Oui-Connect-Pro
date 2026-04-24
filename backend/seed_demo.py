"""Seed demo data for Oui Connect Pro. Run: python /app/backend/seed_demo.py"""
import asyncio, os, uuid
from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / ".env")
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone
import bcrypt

def hp(pw): return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()
def now(): return datetime.now(timezone.utc)

async def main():
    c = AsyncIOMotorClient(os.environ["MONGO_URL"])
    db = c[os.environ["DB_NAME"]]

    # Demo users
    users = [
        {"nom": "Visiteur Demo", "email": "visiteur@demo.com", "password": "Demo2026!", "role": "visiteur", "pays": "Burkina Faso"},
        {"nom": "Aïcha Business", "email": "business@demo.com", "password": "Demo2026!", "role": "membre_business", "pays": "Burkina Faso"},
        {"nom": "Kouassi Pro", "email": "pro@demo.com", "password": "Demo2026!", "role": "membre_pro", "pays": "Burkina Faso"},
    ]
    user_ids = {}
    for u in users:
        await db.users.delete_one({"email": u["email"]})
        uid = str(uuid.uuid4())
        await db.users.insert_one({
            "id": uid, "nom": u["nom"], "email": u["email"], "password_hash": hp(u["password"]),
            "role": u["role"], "pays": u["pays"], "entreprise_id": None,
            "score_confiance": 0, "points_recompense": 0, "vues_aujourd_hui": 0, "date_vues": None,
            "created_at": now(),
        })
        user_ids[u["email"]] = uid

    # Demo entreprises
    await db.entreprises.delete_many({})
    entreprises = [
        {"nom": "Burkina Textile SARL", "secteur": "Textile", "ville": "Ouagadougou", "createur_id": user_ids["pro@demo.com"],
         "telephone": "+226 70 12 34 56", "whatsapp": "22670123456", "email": "contact@bftextile.bf",
         "logo_b64": "https://via.placeholder.com/100/b11f20/ffffff?text=BT",
         "photos": ["https://via.placeholder.com/400x220/4b5563/ffffff?text=Atelier", "https://via.placeholder.com/400x220/111827/ffffff?text=Produits"],
         "rccm_b64": "rccm.pdf", "ifu_b64": "ifu.pdf", "nb_deals": 3, "est_verifie": True, "statut": "actif"},
        {"nom": "Sahel Agro Services", "secteur": "Agriculture", "ville": "Bobo-Dioulasso", "createur_id": user_ids["business@demo.com"],
         "telephone": "+226 76 98 76 54", "whatsapp": "22676987654", "email": "info@sahelagro.bf",
         "logo_b64": "https://via.placeholder.com/100/22c55e/ffffff?text=SA",
         "photos": ["https://via.placeholder.com/400x220/22c55e/ffffff?text=Ferme"],
         "rccm_b64": "rccm.pdf", "nb_deals": 1, "est_verifie": True, "statut": "actif"},
        {"nom": "BTP Express", "secteur": "BTP & Construction", "ville": "Ouagadougou", "createur_id": user_ids["pro@demo.com"],
         "telephone": "+226 78 00 00 00", "whatsapp": "22678000000", "email": "hello@btpexpress.bf",
         "logo_b64": "", "photos": [], "nb_deals": 0, "est_verifie": False, "statut": "en_attente"},
    ]
    for e in entreprises:
        eid = str(uuid.uuid4())
        e["id"] = eid; e["pays"] = "Burkina Faso"; e["created_at"] = now()
        await db.entreprises.insert_one(e)
        # link first entreprise to pro user
        if e["secteur"] == "Textile":
            await db.users.update_one({"id": user_ids["pro@demo.com"]}, {"$set": {"entreprise_id": eid}})

    # Demo opportunites
    await db.opportunites.delete_many({})
    opp = [
        {"titre": "Recherche fournisseur tissu coton bio 1000m", "secteur": "Textile", "description": "Nous recherchons un fournisseur local de tissu coton biologique pour une commande de 1000m. Livraison Ouagadougou.", "budget": 2500000, "pays": "Burkina Faso", "createur_id": user_ids["pro@demo.com"], "createur_nom": "Kouassi Pro"},
        {"titre": "Mission consulting 3 mois RSE secteur agro", "secteur": "Consulting", "description": "Mission de conseil en responsabilité sociale pour une entreprise agroalimentaire. 3 mois, possibilité d'extension.", "budget": 5000000, "pays": "Burkina Faso", "createur_id": user_ids["pro@demo.com"], "createur_nom": "Kouassi Pro"},
    ]
    for o in opp:
        oid = str(uuid.uuid4())
        o["id"] = oid; o["statut"] = "en_attente"; o["created_at"] = now()
        await db.opportunites.insert_one(o)

    print("✓ Demo data seeded")
    print(f"  Admin: admin@ouiconnect.pro / AdminPro2026!")
    for u in users: print(f"  {u['role']:16} {u['email']} / {u['password']}")

asyncio.run(main())
