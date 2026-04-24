import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Linking, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { COLORS, RADIUS, SPACING } from "../../src/theme";
import { BlurredText, PaywallModal } from "../../src/components/Paywall";

export default function Opportunites() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paywall, setPaywall] = useState(false);
  const [params, setParams] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [d, p] = await Promise.all([api.get("/opportunites"), api.get("/parametres")]);
      setData(d); setParams(p);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const isPro = user?.role === "membre_pro" || user?.role === "admin";

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Opportunités</Text>
          <Text style={styles.sub}>{user?.pays} · Marché actif</Text>
        </View>
        {isPro && (
          <TouchableOpacity style={styles.addBtn} onPress={() => router.push("/opportunite-nouveau")} testID="new-opp-btn">
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}
        ListEmptyComponent={!loading ? (
          <View style={styles.empty}>
            <Ionicons name="briefcase-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyT}>Aucune opportunité disponible</Text>
            <Text style={styles.emptyS}>Revenez plus tard — les Membres Pro publient régulièrement de nouvelles affaires.</Text>
          </View>
        ) : null}
        renderItem={({ item }) => (
          <OppCard
            item={item}
            devise={params.devise || "FCFA"}
            locked={item.locked}
            onPress={() => router.push(`/opportunite/${item.id}`)}
            onUnlock={() => setPaywall(true)}
            onWhatsApp={() => {
              const nom = user?.nom || "Utilisateur";
              const msg = encodeURIComponent(`${nom} via Oui Connect Pro | Objet : ${item.titre}`);
              Linking.openURL(`https://wa.me/?text=${msg}`);
            }}
          />
        )}
      />

      <PaywallModal visible={paywall} onClose={() => setPaywall(false)} frais={{ business: params.frais_adhesion_business, pro: params.frais_adhesion_pro }} devise={params.devise} />
    </SafeAreaView>
  );
}

function OppCard({ item, devise, locked, onPress, onUnlock, onWhatsApp }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} testID={`opp-card-${item.id}`}>
      <View style={styles.cardHead}>
        <View style={styles.secPill}><Text style={styles.secTxt}>{item.secteur}</Text></View>
        {item.createur_nom && <Text style={styles.creator}>par {item.createur_nom}</Text>}
      </View>
      <Text style={styles.oppTitle} numberOfLines={2}>{item.titre}</Text>
      <View style={{ marginTop: 8 }}>
        <BlurredText
          locked={locked}
          text={item.description || "—"}
          onUnlock={onUnlock}
          testID={`opp-desc-${item.id}`}
        />
      </View>
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="cash" size={14} color={COLORS.textMuted} />
          {locked
            ? <Text style={styles.metaBlurred}>•••••••</Text>
            : <Text style={styles.metaTxt}>{Number(item.budget || 0).toLocaleString("fr-FR")} {devise}</Text>}
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="location" size={14} color={COLORS.textMuted} />
          <Text style={styles.metaTxt}>{item.pays}</Text>
        </View>
      </View>
      {!locked && (
        <TouchableOpacity style={styles.waBtn} onPress={onWhatsApp} testID={`opp-wa-${item.id}`}>
          <Ionicons name="logo-whatsapp" size={18} color="#fff" />
          <Text style={styles.waTxt}>Contacter via WhatsApp</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: SPACING.md, paddingTop: 8, paddingBottom: 8, gap: 12 },
  title: { fontSize: 26, fontWeight: "900", color: COLORS.textPrimary },
  sub: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  addBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center" },
  card: { backgroundColor: "#fff", borderRadius: RADIUS.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  secPill: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  secTxt: { color: COLORS.primary, fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  creator: { color: COLORS.textMuted, fontSize: 11 },
  oppTitle: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary, marginTop: 4 },
  metaRow: { flexDirection: "row", gap: 14, marginTop: 10 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaTxt: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "600" },
  metaBlurred: { color: "#9ca3af", letterSpacing: 2, fontWeight: "900" },
  waBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.whatsapp, borderRadius: RADIUS.md, paddingVertical: 10, marginTop: 12 },
  waTxt: { color: "#fff", fontWeight: "800" },
  empty: { alignItems: "center", padding: 40 },
  emptyT: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary, marginTop: 12 },
  emptyS: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4, textAlign: "center" },
});
