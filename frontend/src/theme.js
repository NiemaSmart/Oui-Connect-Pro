/**
 * Theme constants for Oui Connect Pro
 */
export const COLORS = {
  primary: "#b11f20",
  primaryHover: "#8f181a",
  primaryLight: "#fce9e9",
  whatsapp: "#25D366",
  whatsappHover: "#1ebd5c",
  bg: "#f8f9fa",
  card: "#ffffff",
  textPrimary: "#111827",
  textSecondary: "#4b5563",
  textMuted: "#9ca3af",
  border: "#e5e7eb",
  trustLow: "#6b7280",
  trustMedium: "#f97316",
  trustHigh: "#22c55e",
  trustLowBg: "#f3f4f6",
  trustMediumBg: "#fff7ed",
  trustHighBg: "#f0fdf4",
  success: "#22c55e",
  warning: "#f97316",
  danger: "#dc2626",
  info: "#2563eb",
  infoBg: "#eff6ff",
};

export const SPACING = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const RADIUS = { sm: 6, md: 10, lg: 14, xl: 20, full: 999 };

export function trustColors(score) {
  if (score >= 70) return { fg: COLORS.trustHigh, bg: COLORS.trustHighBg, label: "Excellent" };
  if (score >= 40) return { fg: COLORS.trustMedium, bg: COLORS.trustMediumBg, label: "Correct" };
  return { fg: COLORS.trustLow, bg: COLORS.trustLowBg, label: "Faible" };
}

export const PAYS_LIST = [
  "Burkina Faso", "Sénégal", "Niger", "Côte d'Ivoire", "Mali",
  "Bénin", "Togo", "Guinée-Conakry", "Autre",
];

export const SECTEURS = [
  "Agriculture", "Agroalimentaire", "BTP & Construction", "Commerce", "Consulting",
  "Distribution", "Éducation", "Énergie", "Finance & Banque", "Industrie",
  "Informatique & Tech", "Logistique & Transport", "Marketing & Publicité",
  "Mines", "Restauration", "Santé", "Services", "Textile", "Tourisme", "Autre",
];
