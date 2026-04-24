import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/auth";
import { api } from "../../src/api";
import { COLORS, RADIUS, SPACING } from "../../src/theme";
import { RoleBadge, TrustBadge } from "../../src/components/Badges";
import { PaywallModal } from "../../src/components/Paywall";

export default function Profil() {
  const { user, logout, refresh } = useAuth();
  const router = useRouter();
  const [ent, setEnt] = useState(null);
  const [params, setParams] = useState({});
  const [paywall, setPaywall] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [e, p] = await Promise.all([
        user?.role !== "visiteur" ? api.get("/mon-entreprise") : Promise.resolve(null),
        api.get("/parametres"),
      ]);
      setEnt(e); setParams(p);
      await refresh();
    } catch (_) {}
    setLoading(false);
  }, [user?.role]);

  useEffect(() => { load(); }, [load]);

  const onLogout = () => {
    Alert.alert("Déconnexion", "Voulez-vous vraiment vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Se déconnecter", style: "destructive", onPress: async () => { await logout(); router.replace("/login"); } },
    ]);
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarT}>{(user?.nom || "?").slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user?.nom}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={{ marginTop: 10 }}><RoleBadge role={user?.role} /></View>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}><Ionicons name="location" size={14} color={COLORS.textMuted} /><Text style={styles.metaT}>{user?.pays}</Text></View>
          </View>
        </View>

        {/* Points */}
        <View style={styles.pointsCard}>
          <View style={styles.pointsLeft}>
            <Ionicons name="trophy" size={28} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pointsV}>{user?.points_recompense || 0} pts</Text>
            <Text style={styles.pointsL}>Points de récompense</Text>
          </View>
        </View>

        {user?.role === "visiteur" && (
          <TouchableOpacity style={styles.upsell} onPress={() => setPaywall(true)} testID="profil-upgrade-btn">
            <Ionicons name="rocket" size={22} color="#fff" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.upsellT}>Passer au Pass Pro</Text>
              <Text style={styles.upsellS}>Débloquez tout l'écosystème</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </TouchableOpacity>
        )}

        {(user?.role === "membre_business" || user?.role === "membre_pro" || user?.role === "admin") && (
          <View style={styles.section}>
            <Text style={styles.sectionT}>Mon Entreprise</Text>
            {ent ? (
              <TouchableOpacity style={styles.entCard} onPress={() => router.push("/mon-entreprise")} testID="ent-edit-btn">
                <View style={{ flex: 1 }}>
                  <Text style={styles.entName} numberOfLines={1}>{ent.nom}</Text>
                  <Text style={styles.entMeta}>{ent.secteur} · {ent.ville}</Text>
                  <View style={{ flexDirection: "row", gap: 6, marginTop: 8, alignItems: "center" }}>
                    <TrustBadge score={ent.score_confiance} size="sm" />
                    <View style={[styles.statusPill, ent.statut === "actif" && { backgroundColor: "#dcfce7" }, ent.statut === "rejeté" && { backgroundColor: "#fee2e2" }]}>
                      <Text style={[styles.statusT, ent.statut === "actif" && { color: COLORS.success }, ent.statut === "rejeté" && { color: COLORS.danger }]}>
                        {ent.statut === "actif" ? "Actif" : ent.statut === "rejeté" ? "Rejeté" : "En attente KYC"}
                      </Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.entCreate} onPress={() => router.push("/mon-entreprise")} testID="ent-create-btn">
                <Ionicons name="add-circle" size={22} color={COLORS.primary} />
                <Text style={styles.entCreateT}>Créer mon entreprise</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionT}>Compte</Text>
          <TouchableOpacity style={styles.row} onPress={onLogout} testID="logout-btn">
            <Ionicons name="log-out" size={20} color={COLORS.danger} />
            <Text style={[styles.rowT, { color: COLORS.danger }]}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Oui Connect Pro · v1.0</Text>
      </ScrollView>

      <PaywallModal visible={paywall} onClose={() => setPaywall(false)} frais={{ business: params.frais_adhesion_business, pro: params.frais_adhesion_pro }} devise={params.devise} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  card: { backgroundColor: "#fff", borderRadius: RADIUS.lg, padding: 20, alignItems: "center", borderWidth: 1, borderColor: COLORS.border, marginBottom: 12 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  avatarT: { fontSize: 32, fontWeight: "900", color: COLORS.primary },
  name: { fontSize: 20, fontWeight: "900", color: COLORS.textPrimary },
  email: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  metaRow: { flexDirection: "row", gap: 16, marginTop: 10 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaT: { color: COLORS.textSecondary, fontSize: 12 },
  pointsCard: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.textPrimary, borderRadius: RADIUS.lg, padding: 16, marginBottom: 12 },
  pointsLeft: { width: 48, height: 48, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center", marginRight: 12 },
  pointsV: { color: "#fff", fontSize: 22, fontWeight: "900" },
  pointsL: { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2 },
  upsell: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: 16, marginBottom: 12 },
  upsellT: { color: "#fff", fontSize: 16, fontWeight: "800" },
  upsellS: { color: "rgba(255,255,255,0.8)", fontSize: 12, marginTop: 2 },
  section: { marginTop: 8, marginBottom: 4 },
  sectionT: { fontSize: 13, fontWeight: "800", color: COLORS.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8, paddingHorizontal: 4 },
  entCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: RADIUS.md, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  entName: { fontSize: 15, fontWeight: "800", color: COLORS.textPrimary },
  entMeta: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  entCreate: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, padding: 14, borderWidth: 1, borderColor: COLORS.primary, borderStyle: "dashed" },
  entCreateT: { color: COLORS.primary, fontWeight: "800" },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm, backgroundColor: "#fef3c7" },
  statusT: { fontSize: 10, fontWeight: "800", color: "#92400e", textTransform: "uppercase" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: RADIUS.md, padding: 14, borderWidth: 1, borderColor: COLORS.border, marginBottom: 8 },
  rowT: { fontSize: 14, fontWeight: "700", color: COLORS.textPrimary, flex: 1 },
  footer: { textAlign: "center", color: COLORS.textMuted, fontSize: 12, marginTop: 16 },
});
