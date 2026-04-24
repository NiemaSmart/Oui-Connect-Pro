import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { COLORS, RADIUS, trustColors } from "../theme";
import { Ionicons } from "@expo/vector-icons";

export function TrustBadge({ score, size = "md" }) {
  const c = trustColors(score || 0);
  const isSm = size === "sm";
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.fg }, isSm && { paddingVertical: 2, paddingHorizontal: 8 }]}>
      <Ionicons name="shield-checkmark" size={isSm ? 12 : 14} color={c.fg} />
      <Text style={[styles.badgeText, { color: c.fg, fontSize: isSm ? 11 : 13 }]}>{score || 0}/100</Text>
    </View>
  );
}

export function CertifiedBadge({ compact = false }) {
  return (
    <View style={[styles.cert, compact && { paddingVertical: 2, paddingHorizontal: 6 }]}>
      <Ionicons name="ribbon" size={compact ? 11 : 13} color="#fff" />
      {!compact && <Text style={styles.certText}>Certifiée</Text>}
    </View>
  );
}

export function ActivityBadge({ label }) {
  if (!label) return null;
  return (
    <View style={styles.activity}>
      <Ionicons name="flame" size={11} color={COLORS.info} />
      <Text style={styles.activityText}>{label}</Text>
    </View>
  );
}

export function RoleBadge({ role }) {
  const map = {
    visiteur: { label: "Visiteur", bg: "#f3f4f6", fg: "#6b7280" },
    membre_business: { label: "Membre Business", bg: "#eff6ff", fg: "#1d4ed8" },
    membre_pro: { label: "Membre Pro", bg: COLORS.primaryLight, fg: COLORS.primary },
    admin: { label: "Admin", bg: "#fef3c7", fg: "#92400e" },
  };
  const m = map[role] || map.visiteur;
  return (
    <View style={[styles.role, { backgroundColor: m.bg }]}>
      <Text style={[styles.roleText, { color: m.fg }]}>{m.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: RADIUS.full, borderWidth: 1,
  },
  badgeText: { fontWeight: "800" },
  cert: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full,
  },
  certText: { color: "#fff", fontWeight: "700", fontSize: 11 },
  activity: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: COLORS.infoBg,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm,
    borderWidth: 1, borderColor: "#bfdbfe",
  },
  activityText: { color: COLORS.info, fontSize: 11, fontWeight: "700" },
  role: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  roleText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
});
