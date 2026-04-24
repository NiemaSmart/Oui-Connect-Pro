import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { COLORS, RADIUS, SPACING } from "../../src/theme";
import { BlurredText, PaywallModal } from "../../src/components/Paywall";

export default function OpportuniteDetail() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [params, setParams] = useState({});
  const [loading, setLoading] = useState(true);
  const [paywall, setPaywall] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try {
      const [d, p] = await Promise.all([api.get(`/opportunites/${id}`), api.get("/parametres")]);
      setItem(d); setParams(p);
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={COLORS.primary} size="large" /></View>;
  if (err) return (
    <View style={styles.center}>
      <Ionicons name="lock-closed" size={48} color={COLORS.primary} />
      <Text style={styles.errT}>{err}</Text>
      <TouchableOpacity style={styles.errBtn} onPress={() => setPaywall(true)} testID="err-upsell-btn">
        <Text style={styles.errBtnT}>Débloquer avec le Pass Pro</Text>
      </TouchableOpacity>
      <PaywallModal visible={paywall} onClose={() => setPaywall(false)} frais={{ business: params.frais_adhesion_business, pro: params.frais_adhesion_pro }} devise={params.devise} />
    </View>
  );
  if (!item) return null;

  const openWA = () => {
    const nom = user?.nom || "Utilisateur";
    const msg = encodeURIComponent(`${nom} via Oui Connect Pro | Objet : ${item.titre}`);
    Linking.openURL(`https://wa.me/?text=${msg}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }}>
        <View style={styles.card}>
          <View style={styles.pill}><Text style={styles.pillT}>{item.secteur}</Text></View>
          <Text style={styles.title}>{item.titre}</Text>
          <Text style={styles.creator}>Publiée par {item.createur_nom || "—"} · {new Date(item.created_at).toLocaleDateString("fr-FR")}</Text>

          <View style={{ marginTop: 14 }}>
            <Text style={styles.label}>Description</Text>
            <View style={{ marginTop: 4 }}>
              <BlurredText locked={item.locked} text={item.description || "—"} onUnlock={() => setPaywall(true)} />
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 16, marginTop: 16 }}>
            <View style={styles.info}>
              <Text style={styles.label}>Budget</Text>
              {item.locked
                ? <Text style={styles.blur}>••••••••</Text>
                : <Text style={styles.val}>{Number(item.budget || 0).toLocaleString("fr-FR")} {params.devise || "FCFA"}</Text>}
            </View>
            <View style={styles.info}>
              <Text style={styles.label}>Pays</Text>
              <Text style={styles.val}>{item.pays}</Text>
            </View>
          </View>

          {!item.locked && (
            <TouchableOpacity style={styles.waBtn} onPress={openWA} testID="opp-wa-cta">
              <Ionicons name="logo-whatsapp" size={20} color="#fff" />
              <Text style={styles.waT}>Contacter via WhatsApp</Text>
            </TouchableOpacity>
          )}
          {item.locked && (
            <TouchableOpacity style={styles.lockedBtn} onPress={() => setPaywall(true)} testID="opp-lock-cta">
              <Ionicons name="lock-closed" size={16} color="#fff" />
              <Text style={styles.waT}>Débloquer avec le Pass Pro</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
      <PaywallModal visible={paywall} onClose={() => setPaywall(false)} frais={{ business: params.frais_adhesion_business, pro: params.frais_adhesion_pro }} devise={params.devise} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg, padding: 24 },
  card: { backgroundColor: "#fff", borderRadius: RADIUS.lg, padding: 18, borderWidth: 1, borderColor: COLORS.border },
  pill: { alignSelf: "flex-start", backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full, marginBottom: 8 },
  pillT: { color: COLORS.primary, fontWeight: "800", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 },
  title: { fontSize: 22, fontWeight: "900", color: COLORS.textPrimary },
  creator: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
  label: { color: COLORS.textMuted, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  info: { flex: 1, backgroundColor: COLORS.bg, padding: 12, borderRadius: RADIUS.md },
  val: { fontSize: 15, fontWeight: "800", color: COLORS.textPrimary, marginTop: 2 },
  blur: { color: "#9ca3af", letterSpacing: 2, fontWeight: "900", marginTop: 2 },
  waBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.whatsapp, borderRadius: RADIUS.md, paddingVertical: 14, marginTop: 20 },
  lockedBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 14, marginTop: 20 },
  waT: { color: "#fff", fontWeight: "800", fontSize: 15 },
  errT: { marginTop: 12, textAlign: "center", color: COLORS.textPrimary, fontWeight: "700" },
  errBtn: { marginTop: 16, backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: RADIUS.md },
  errBtnT: { color: "#fff", fontWeight: "800" },
});
