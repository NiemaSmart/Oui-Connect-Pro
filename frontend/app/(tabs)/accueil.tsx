import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/auth";
import { api } from "../../src/api";
import { COLORS, RADIUS, SPACING } from "../../src/theme";
import { RoleBadge } from "../../src/components/Badges";
import { PaywallModal } from "../../src/components/Paywall";

export default function Accueil() {
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({ nb_entreprises: 0, nb_deals: 0, nb_opportunites: 0, nb_membres: 0 });
  const [params, setParams] = useState({});
  const [notifCount, setNotifCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paywall, setPaywall] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, p, n] = await Promise.all([
        api.get("/stats"),
        api.get("/parametres"),
        api.get("/notifications"),
      ]);
      setStats(s);
      setParams(p);
      setNotifCount(n.filter(x => !x.lu).length);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Bonjour,</Text>
            <Text style={styles.name} numberOfLines={1}>{user?.nom || "Utilisateur"} 👋</Text>
            <View style={styles.headerMeta}>
              <Ionicons name="location" size={12} color={COLORS.textMuted} />
              <Text style={styles.headerMetaT}>{user?.pays}</Text>
              <RoleBadge role={user?.role} />
            </View>
          </View>
          <TouchableOpacity style={styles.bell} onPress={() => router.push("/(tabs)/requetes")} testID="notif-bell-btn">
            <Ionicons name="notifications" size={22} color={COLORS.textPrimary} />
            {notifCount > 0 && <View style={styles.dot}><Text style={styles.dotT}>{notifCount}</Text></View>}
          </TouchableOpacity>
        </View>

        {/* Admin Banner */}
        {params.banniere_img ? (
          <TouchableOpacity style={styles.banner} activeOpacity={0.9} testID="promo-banner">
            <Image source={{ uri: params.banniere_img }} style={styles.bannerImg} resizeMode="cover" />
            <View style={styles.bannerOverlay} />
          </TouchableOpacity>
        ) : (
          <View style={styles.bannerFallback} testID="promo-banner-fallback">
            <View style={styles.bannerIcon}>
              <Ionicons name="sparkles" size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>Bienvenue sur Oui Connect Pro</Text>
              <Text style={styles.bannerSub}>Le réseau B2B fermé de l'Afrique de l'Ouest</Text>
            </View>
          </View>
        )}

        {/* Visiteur paywall CTA */}
        {user?.role === "visiteur" && (
          <TouchableOpacity style={styles.upsell} onPress={() => setPaywall(true)} testID="accueil-upsell-btn">
            <View style={styles.upsellLeft}>
              <Ionicons name="shield-checkmark" size={24} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.upsellTitle}>Débloquez Oui Connect Pro</Text>
              <Text style={styles.upsellSub}>Accédez à tous les contacts et opportunités vérifiés</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Stats grid */}
        <Text style={styles.section}>L'écosystème en temps réel</Text>
        <View style={styles.statsGrid}>
          <StatCard icon="business" color={COLORS.primary} value={stats.nb_entreprises} label="Entreprises actives" />
          <StatCard icon="checkmark-done-circle" color={COLORS.success} value={stats.nb_deals} label="Deals conclus" />
          <StatCard icon="briefcase" color={COLORS.info} value={stats.nb_opportunites} label="Opportunités" />
          <StatCard icon="people" color={COLORS.warning} value={stats.nb_membres} label="Membres" />
        </View>

        {/* Quick actions */}
        <Text style={styles.section}>Actions rapides</Text>
        <View style={styles.actions}>
          <QuickAction icon="people" label="Explorer l'annuaire" color={COLORS.primary} onPress={() => router.push("/(tabs)/annuaire")} testID="qa-annuaire" />
          <QuickAction icon="briefcase" label="Voir les opportunités" color={COLORS.info} onPress={() => router.push("/(tabs)/opportunites")} testID="qa-opportunites" />
          {(user?.role === "membre_business" || user?.role === "membre_pro" || user?.role === "admin") && (
            <QuickAction icon="business" label={user?.entreprise_id ? "Gérer mon entreprise" : "Créer mon entreprise"} color={COLORS.success} onPress={() => router.push("/mon-entreprise")} testID="qa-mon-entreprise" />
          )}
          {user?.role === "membre_pro" && (
            <QuickAction icon="add-circle" label="Publier une opportunité" color={COLORS.warning} onPress={() => router.push("/opportunite-nouveau")} testID="qa-nouvelle-opp" />
          )}
          {user?.role === "admin" && (
            <QuickAction icon="shield" label="Panneau Admin" color={COLORS.danger} onPress={() => router.push("/(tabs)/admin")} testID="qa-admin" />
          )}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      <PaywallModal visible={paywall} onClose={() => setPaywall(false)} frais={{ business: params.frais_adhesion_business, pro: params.frais_adhesion_pro }} devise={params.devise} />
    </SafeAreaView>
  );
}

function StatCard({ icon, color, value, label }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: color + "22" }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({ icon, label, color, onPress, testID }) {
  return (
    <TouchableOpacity style={styles.action} onPress={onPress} testID={testID}>
      <View style={[styles.actionIcon, { backgroundColor: color + "1f" }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: SPACING.md, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "flex-start", marginBottom: 16, paddingTop: 4 },
  hello: { color: COLORS.textSecondary, fontSize: 13 },
  name: { fontSize: 22, fontWeight: "900", color: COLORS.textPrimary, marginTop: 2 },
  headerMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  headerMetaT: { color: COLORS.textMuted, fontSize: 12, marginRight: 6 },
  bell: { width: 44, height: 44, borderRadius: 12, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.border, position: "relative" },
  dot: { position: "absolute", top: -4, right: -4, backgroundColor: COLORS.primary, borderRadius: 10, minWidth: 18, height: 18, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  dotT: { color: "#fff", fontSize: 10, fontWeight: "800" },
  banner: { height: 120, borderRadius: RADIUS.lg, overflow: "hidden", marginBottom: 16 },
  bannerImg: { width: "100%", height: "100%" },
  bannerOverlay: { position: "absolute", inset: 0, backgroundColor: "rgba(0,0,0,0.1)" },
  bannerFallback: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: 16, marginBottom: 16 },
  bannerIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  bannerTitle: { color: "#fff", fontSize: 16, fontWeight: "800" },
  bannerSub: { color: "rgba(255,255,255,0.85)", fontSize: 12, marginTop: 2 },
  upsell: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: COLORS.textPrimary, borderRadius: RADIUS.lg, padding: 14, marginBottom: 20 },
  upsellLeft: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center" },
  upsellTitle: { color: "#fff", fontWeight: "800", fontSize: 15 },
  upsellSub: { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2 },
  section: { fontSize: 14, fontWeight: "800", color: COLORS.textPrimary, marginTop: 4, marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  stat: { flexBasis: "48%", flexGrow: 1, backgroundColor: "#fff", borderRadius: RADIUS.lg, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  statValue: { fontSize: 22, fontWeight: "900", color: COLORS.textPrimary },
  statLabel: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  actions: { gap: 10 },
  action: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: RADIUS.md, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  actionIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  actionLabel: { flex: 1, fontSize: 14, fontWeight: "700", color: COLORS.textPrimary },
});
