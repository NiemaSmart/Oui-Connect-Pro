import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, RefreshControl, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { COLORS, RADIUS, SPACING } from "../../src/theme";
import { TrustBadge, CertifiedBadge, ActivityBadge } from "../../src/components/Badges";
import { BlurredText, PaywallModal } from "../../src/components/Paywall";

export default function Annuaire() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [paywall, setPaywall] = useState(false);
  const [params, setParams] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [d, p] = await Promise.all([api.get("/entreprises"), api.get("/parametres")]);
      setData(d); setParams(p);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = data.filter(e => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return e.nom?.toLowerCase().includes(s) || e.secteur?.toLowerCase().includes(s) || e.ville?.toLowerCase().includes(s);
  });

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Annuaire</Text>
        <Text style={styles.sub}>{user?.pays} · {data.length} entreprises vérifiées</Text>
      </View>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.search}
          placeholder="Rechercher une entreprise, un secteur…"
          placeholderTextColor={COLORS.textMuted}
          value={q}
          onChangeText={setQ}
          testID="annuaire-search-input"
        />
      </View>

      {user?.role === "visiteur" && (
        <TouchableOpacity style={styles.limitBanner} onPress={() => setPaywall(true)} testID="annuaire-limit-banner">
          <Ionicons name="eye" size={16} color={COLORS.primary} />
          <Text style={styles.limitText}>Vues restantes aujourd'hui : <Text style={{ fontWeight: "900" }}>{Math.max(0, 5 - (user.vues_aujourd_hui || 0))}/5</Text></Text>
          <Text style={styles.limitCta}>Pass Pro →</Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="business-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyT}>Aucune entreprise pour le moment</Text>
              <Text style={styles.emptyS}>Soyez parmi les premiers à rejoindre l'écosystème !</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <EntrepriseCard
            item={item}
            onPress={() => router.push(`/entreprise/${item.id}`)}
            onUpsell={() => setPaywall(true)}
          />
        )}
      />

      <PaywallModal visible={paywall} onClose={() => setPaywall(false)} frais={{ business: params.frais_adhesion_business, pro: params.frais_adhesion_pro }} devise={params.devise} />
    </SafeAreaView>
  );
}

function EntrepriseCard({ item, onPress, onUpsell }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} testID={`entreprise-card-${item.id}`}>
      <View style={styles.cardTop}>
        {item.logo_b64 ? (
          <Image source={{ uri: item.logo_b64 }} style={styles.logo} />
        ) : (
          <View style={[styles.logo, styles.logoPh]}>
            <Text style={styles.logoTxt}>{(item.nom || "?").slice(0, 2).toUpperCase()}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <Text style={styles.name} numberOfLines={1}>{item.nom}</Text>
            {item.est_verifie && <CertifiedBadge compact />}
          </View>
          <Text style={styles.meta} numberOfLines={1}>{item.secteur} · {item.ville}</Text>
          <View style={styles.badges}>
            <TrustBadge score={item.score_confiance} size="sm" />
            {item.badge_activite && <ActivityBadge label={item.badge_activite} />}
          </View>
        </View>
      </View>

      <View style={styles.contacts}>
        <View style={styles.contactRow}>
          <Ionicons name="call" size={14} color={COLORS.textMuted} />
          <View style={{ flex: 1, marginLeft: 8 }}>
            <BlurredText
              locked={item.locked}
              text={item.telephone || "Non renseigné"}
              onUnlock={onUpsell}
              testID={`ent-tel-${item.id}`}
            />
          </View>
        </View>
        <View style={styles.contactRow}>
          <Ionicons name="logo-whatsapp" size={14} color={COLORS.whatsapp} />
          <View style={{ flex: 1, marginLeft: 8 }}>
            <BlurredText
              locked={item.locked}
              text={item.whatsapp || "Non renseigné"}
              onUnlock={onUpsell}
              testID={`ent-wa-${item.id}`}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.md, paddingTop: 8, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: "900", color: COLORS.textPrimary },
  sub: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff", borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, marginHorizontal: SPACING.md, paddingHorizontal: 12, marginTop: 8, marginBottom: 8 },
  search: { flex: 1, paddingVertical: 12, fontSize: 14, color: COLORS.textPrimary },
  limitBanner: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: SPACING.md, padding: 10, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, marginBottom: 4 },
  limitText: { flex: 1, color: COLORS.textPrimary, fontSize: 12 },
  limitCta: { color: COLORS.primary, fontWeight: "800", fontSize: 12 },
  card: { backgroundColor: "#fff", borderRadius: RADIUS.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  cardTop: { flexDirection: "row", gap: 12, alignItems: "center" },
  logo: { width: 52, height: 52, borderRadius: 12, backgroundColor: COLORS.bg },
  logoPh: { alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.border },
  logoTxt: { fontWeight: "900", color: COLORS.primary, fontSize: 16 },
  name: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary, flexShrink: 1 },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  badges: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  contacts: { marginTop: 10, gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  contactRow: { flexDirection: "row", alignItems: "center" },
  empty: { alignItems: "center", padding: 40 },
  emptyT: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary, marginTop: 12 },
  emptyS: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4, textAlign: "center" },
});
