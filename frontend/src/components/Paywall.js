import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADIUS, SPACING } from "../theme";

export function LockedOverlay({ onPress, label = "Débloquer avec le Pass Pro", testID }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={styles.overlay}
      testID={testID || "locked-overlay-btn"}
    >
      <View style={styles.pill}>
        <Ionicons name="lock-closed" size={14} color="#fff" />
        <Text style={styles.pillText}>{label}</Text>
      </View>
    </TouchableOpacity>
  );
}

export function BlurredText({ text = "•••• •••• ••••", locked, onUnlock, testID }) {
  if (!locked) return <Text style={styles.clear} testID={testID}>{text}</Text>;
  return (
    <TouchableOpacity onPress={onUnlock} activeOpacity={0.85} testID={testID || "blurred-text-btn"}>
      <View style={styles.blurWrap}>
        <Text style={styles.blurred} numberOfLines={1}>████████████████</Text>
        <View style={styles.mini}>
          <Ionicons name="lock-closed" size={10} color="#fff" />
          <Text style={styles.miniText}>Pass Pro</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function PaywallModal({ visible, onClose, frais, devise = "FCFA" }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.iconBox}>
            <Ionicons name="shield-checkmark" size={36} color={COLORS.primary} />
          </View>
          <Text style={styles.title}>Débloquez Oui Connect Pro</Text>
          <Text style={styles.sub}>Accédez à toutes les entreprises, opportunités et contacts vérifiés de l'écosystème UEMOA/OHADA.</Text>

          <View style={styles.plan}>
            <View style={styles.planHead}>
              <Text style={styles.planName}>Pass Business</Text>
              <Text style={styles.price}>{Number(frais?.business || 49000).toLocaleString("fr-FR")} {devise}</Text>
            </View>
            <View style={styles.feat}><Ionicons name="checkmark-circle" size={16} color={COLORS.success} /><Text style={styles.featT}>Accès complet à l'annuaire</Text></View>
            <View style={styles.feat}><Ionicons name="checkmark-circle" size={16} color={COLORS.success} /><Text style={styles.featT}>Contacts directs (WhatsApp, Email)</Text></View>
            <View style={styles.feat}><Ionicons name="checkmark-circle" size={16} color={COLORS.success} /><Text style={styles.featT}>Badge Membre Business</Text></View>
          </View>

          <View style={[styles.plan, styles.planPro]}>
            <View style={styles.planHead}>
              <Text style={[styles.planName, { color: COLORS.primary }]}>Pass Pro ⭐</Text>
              <Text style={[styles.price, { color: COLORS.primary }]}>{Number(frais?.pro || 120000).toLocaleString("fr-FR")} {devise}</Text>
            </View>
            <View style={styles.feat}><Ionicons name="checkmark-circle" size={16} color={COLORS.primary} /><Text style={styles.featT}>Tout le Pass Business</Text></View>
            <View style={styles.feat}><Ionicons name="checkmark-circle" size={16} color={COLORS.primary} /><Text style={styles.featT}>Publiez jusqu'à 3 opportunités/mois</Text></View>
            <View style={styles.feat}><Ionicons name="checkmark-circle" size={16} color={COLORS.primary} /><Text style={styles.featT}>Affichage prioritaire + badge Certifiée</Text></View>
          </View>

          <View style={styles.note}>
            <Ionicons name="information-circle" size={16} color={COLORS.textSecondary} />
            <Text style={styles.noteText}>Paiement hors-ligne. Contactez l'administrateur pour activer votre abonnement.</Text>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose} testID="paywall-close-btn">
            <Text style={styles.closeTxt}>Fermer</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.55)", borderRadius: RADIUS.lg,
  },
  pill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: RADIUS.full, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  pillText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  blurWrap: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#f3f4f6", paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border,
  },
  blurred: { color: "#9ca3af", letterSpacing: 2, fontWeight: "900", flex: 1 },
  clear: { color: COLORS.textPrimary, fontWeight: "600" },
  mini: {
    flexDirection: "row", alignItems: "center", gap: 3,
    backgroundColor: COLORS.primary, paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  miniText: { color: "#fff", fontSize: 10, fontWeight: "800" },

  backdrop: { flex: 1, backgroundColor: "rgba(17,24,39,0.6)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.lg, paddingTop: 12 },
  handle: { width: 40, height: 4, backgroundColor: "#e5e7eb", borderRadius: 2, alignSelf: "center", marginBottom: 12 },
  iconBox: { alignSelf: "center", backgroundColor: COLORS.primaryLight, padding: 14, borderRadius: RADIUS.full, marginBottom: 12 },
  title: { fontSize: 22, fontWeight: "800", color: COLORS.textPrimary, textAlign: "center" },
  sub: { fontSize: 14, color: COLORS.textSecondary, textAlign: "center", marginTop: 6, marginBottom: 16, lineHeight: 20 },
  plan: { backgroundColor: COLORS.bg, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  planPro: { borderColor: COLORS.primary, borderWidth: 2, backgroundColor: "#fff" },
  planHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  planName: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary },
  price: { fontSize: 16, fontWeight: "900", color: COLORS.textPrimary },
  feat: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  featT: { fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  note: { flexDirection: "row", gap: 6, backgroundColor: "#fffbeb", padding: 10, borderRadius: RADIUS.md, marginTop: 4 },
  noteText: { fontSize: 12, color: COLORS.textSecondary, flex: 1, lineHeight: 17 },
  closeBtn: { marginTop: 14, paddingVertical: 12, alignItems: "center", backgroundColor: "#111827", borderRadius: RADIUS.md },
  closeTxt: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
