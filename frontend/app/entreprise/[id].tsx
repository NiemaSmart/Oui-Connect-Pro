import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Linking, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { COLORS, RADIUS, SPACING } from "../../src/theme";
import { TrustBadge, CertifiedBadge, ActivityBadge } from "../../src/components/Badges";
import { BlurredText, PaywallModal } from "../../src/components/Paywall";

export default function EntrepriseDetail() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const router = useRouter();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paywall, setPaywall] = useState(false);
  const [params, setParams] = useState({});
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try {
      const [d, p] = await Promise.all([api.get(`/entreprises/${id}`), api.get("/parametres")]);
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
  if (!item) return <View style={styles.center}><Text>Introuvable</Text></View>;

  const openWhatsApp = () => {
    if (!item.whatsapp) return;
    const msg = encodeURIComponent(`${user?.nom} via Oui Connect Pro | Objet : ${item.nom}`);
    const num = item.whatsapp.replace(/[^0-9]/g, "");
    Linking.openURL(`https://wa.me/${num}?text=${msg}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
        {/* Cover */}
        {item.photos && item.photos[0] ? (
          <Image source={{ uri: item.photos[0] }} style={styles.cover} />
        ) : <View style={[styles.cover, { backgroundColor: COLORS.primaryLight }]} />}

        {/* Header */}
        <View style={styles.head}>
          {item.logo_b64 ? (
            <Image source={{ uri: item.logo_b64 }} style={styles.logo} />
          ) : (
            <View style={[styles.logo, { alignItems: "center", justifyContent: "center", backgroundColor: "#fff" }]}>
              <Text style={{ fontWeight: "900", color: COLORS.primary, fontSize: 26 }}>{(item.nom || "?").slice(0, 2).toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1, paddingTop: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Text style={styles.name}>{item.nom}</Text>
              {item.est_verifie && <CertifiedBadge compact />}
            </View>
            <Text style={styles.meta}>{item.secteur} · {item.ville}, {item.pays}</Text>
            <View style={{ flexDirection: "row", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
              <TrustBadge score={item.score_confiance} />
              {item.badge_activite && <ActivityBadge label={item.badge_activite} />}
            </View>
          </View>
        </View>

        {/* Contacts */}
        <Section title="Contacts">
          <ContactRow icon="call" label="Téléphone" locked={item.locked} value={item.telephone} onUnlock={() => setPaywall(true)} />
          <ContactRow icon="logo-whatsapp" label="WhatsApp" locked={item.locked} value={item.whatsapp} onUnlock={() => setPaywall(true)} />
          <ContactRow icon="mail" label="Email" locked={item.locked} value={item.email} onUnlock={() => setPaywall(true)} />
        </Section>

        {!item.locked && item.whatsapp && (
          <TouchableOpacity style={styles.waBtn} onPress={openWhatsApp} testID="ent-wa-cta">
            <Ionicons name="logo-whatsapp" size={20} color="#fff" />
            <Text style={styles.waT}>Contacter via WhatsApp</Text>
          </TouchableOpacity>
        )}

        {/* Photos */}
        {item.photos && item.photos.length > 0 && (
          <Section title="Photos">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {item.photos.map((p, i) => <Image key={i} source={{ uri: p }} style={styles.photo} />)}
            </ScrollView>
          </Section>
        )}

        {/* Trust details */}
        <Section title="Score de confiance">
          <TrustRow ok={!!item.rccm_b64} label="Document RCCM fourni" points={30} />
          <TrustRow ok={!!item.ifu_b64} label="Document IFU fourni" points={20} />
          <TrustRow ok={!!item.logo_b64} label="Logo de l'entreprise" points={20} />
          <TrustRow ok={(item.photos || []).length >= 2} label="2 photos d'illustration" points={20} />
          <TrustRow ok={(item.nb_deals || 0) >= 1} label="Au moins 1 deal conclu" points={10} />
          <View style={styles.scoreFooter}>
            <Text style={styles.scoreL}>Total</Text>
            <Text style={styles.scoreV}>{item.score_confiance}/100</Text>
          </View>
        </Section>
      </ScrollView>

      <PaywallModal visible={paywall} onClose={() => setPaywall(false)} frais={{ business: params.frais_adhesion_business, pro: params.frais_adhesion_pro }} devise={params.devise} />
    </View>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionT}>{title}</Text>
      <View style={styles.sectionC}>{children}</View>
    </View>
  );
}
function ContactRow({ icon, label, locked, value, onUnlock }) {
  return (
    <View style={styles.cRow}>
      <View style={styles.cIcon}><Ionicons name={icon} size={16} color={COLORS.primary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cLabel}>{label}</Text>
        <BlurredText locked={locked} text={value || "—"} onUnlock={onUnlock} />
      </View>
    </View>
  );
}
function TrustRow({ ok, label, points }) {
  return (
    <View style={styles.tRow}>
      <Ionicons name={ok ? "checkmark-circle" : "close-circle"} size={18} color={ok ? COLORS.success : COLORS.textMuted} />
      <Text style={[styles.tLabel, !ok && { color: COLORS.textMuted }]}>{label}</Text>
      <Text style={[styles.tPts, ok && { color: COLORS.success }]}>+{points}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg, padding: 24 },
  cover: { height: 140, backgroundColor: COLORS.primaryLight },
  head: { flexDirection: "row", gap: 12, paddingHorizontal: SPACING.md, marginTop: -32 },
  logo: { width: 76, height: 76, borderRadius: 16, backgroundColor: "#fff", borderWidth: 3, borderColor: "#fff", shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  name: { fontSize: 22, fontWeight: "900", color: COLORS.textPrimary, flexShrink: 1 },
  meta: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  section: { marginTop: 16, paddingHorizontal: SPACING.md },
  sectionT: { fontSize: 13, fontWeight: "800", color: COLORS.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  sectionC: { backgroundColor: "#fff", borderRadius: RADIUS.lg, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  cRow: { flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 8 },
  cIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center" },
  cLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 },
  waBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.whatsapp, borderRadius: RADIUS.md, paddingVertical: 14, marginHorizontal: SPACING.md, marginTop: 12 },
  waT: { color: "#fff", fontWeight: "800", fontSize: 15 },
  photo: { width: 240, height: 140, borderRadius: RADIUS.md, backgroundColor: COLORS.bg },
  tRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  tLabel: { flex: 1, fontSize: 13, color: COLORS.textPrimary },
  tPts: { color: COLORS.textMuted, fontWeight: "800", fontSize: 12 },
  scoreFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  scoreL: { fontSize: 14, fontWeight: "700", color: COLORS.textSecondary },
  scoreV: { fontSize: 20, fontWeight: "900", color: COLORS.primary },
  errT: { marginTop: 12, textAlign: "center", color: COLORS.textPrimary, fontWeight: "700" },
  errBtn: { marginTop: 16, backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: RADIUS.md },
  errBtnT: { color: "#fff", fontWeight: "800" },
});
