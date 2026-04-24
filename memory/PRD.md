# Oui Connect Pro — PRD

## Vision
Plateforme B2B premium à écosystème fermé pour le secteur formel UEMOA/OHADA (Burkina Faso, Sénégal, Côte d'Ivoire, Mali, Niger, Bénin, Togo, Guinée-Conakry).

## Stack
- **Frontend**: Expo Router (React Native) — French UI, color #b11f20, LinkedIn-style clean pro
- **Backend**: FastAPI + MongoDB (Motor async)
- **Auth**: JWT Bearer via AsyncStorage, bcrypt password hashing

## Roles & Paywall
- **Visiteur** (default): reads only company names/sector/city; contact info blurred with "Débloquer avec le Pass Pro" CTA. Max 5 views/day.
- **Membre Business**: Full access, contact buttons, "Business" badge.
- **Membre Pro**: Business + create up to 3 opportunities/month + priority display + "Certifiée" badge.
- **Admin**: Full access + admin dashboard.

## Core Features
1. Auth with French UI, country picker (UEMOA countries)
2. Home (Accueil): real stats, admin promo banner, role-aware quick actions
3. Directory (Annuaire): filtered by user country, trust score badges, blur overlays for visitors
4. Marketplace (Opportunités): matching by sector+country, WhatsApp deep link
5. My Requests (Mes Requêtes): notifications + my opportunities + "Affaire Conclue" (+10 points)
6. Profile: badges, trust score, rewards points, company management
7. Admin Dashboard: KYC validation, user activation (manual payment), push notifications, banner, fees config, stats

## Trust Score (0-100)
- +30 RCCM, +20 IFU, +20 logo, +20 if 2 photos, +10 if deals ≥ 1
- Badges: gray (0-39), orange (40-69), green (70-100)
- Activity: "Entreprise Active" (deals ≥ 1), "Top Contributeur" (deals ≥ 5)

## Matching Logic
When membre_pro publishes an opportunity, every entreprise with matching secteur+pays receives a notification.

## Seed Data
Admin account auto-seeded at startup. Demo data via `python /app/backend/seed_demo.py`.

## Credentials
See `/app/memory/test_credentials.md`.
