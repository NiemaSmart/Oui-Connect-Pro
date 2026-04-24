import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, Modal, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, RADIUS, SPACING } from "../../src/theme";
import { RoleBadge, TrustBadge } from "../../src/components/Badges";

export default function Admin() {
  const [tab, setTab] = useState("kyc");
  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.adminBadge}><Ionicons name="shield" size={14} color="#fff" /><Text style={styles.adminBadgeT}>ADMINISTRATION</Text></View>
        <Text style={styles.title}>Panneau Admin</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        <TabBtn active={tab === "kyc"} icon="checkmark-done" label="Validation KYC" onPress={() => setTab("kyc")} testID="admin-tab-kyc" />
        <TabBtn active={tab === "users"} icon="people" label="Membres" onPress={() => setTab("users")} testID="admin-tab-users" />
        <TabBtn active={tab === "push"} icon="megaphone" label="Push Global" onPress={() => setTab("push")} testID="admin-tab-push" />
        <TabBtn active={tab === "banner"} icon="image" label="Bannière" onPress={() => setTab("banner")} testID="admin-tab-banner" />
        <TabBtn active={tab === "config"} icon="settings" label="Frais" onPress={() => setTab("config")} testID="admin-tab-config" />
        <TabBtn active={tab === "stats"} icon="bar-chart" label="Stats" onPress={() => setTab("stats")} testID="admin-tab-stats" />
      </ScrollView>

      <View style={{ flex: 1 }}>
        {tab === "kyc" && <KycPanel />}
        {tab === "users" && <UsersPanel />}
        {tab === "push" && <PushPanel />}
        {tab === "banner" && <BannerPanel />}
        {tab === "config" && <ConfigPanel />}
        {tab === "stats" && <StatsPanel />}
      </View>
    </SafeAreaView>
  );
}

function TabBtn({ active, icon, label, onPress, testID }) {
  return (
    <TouchableOpacity style={[styles.tab, active && styles.tabA]} onPress={onPress} testID={testID}>
      <Ionicons name={icon} size={14} color={active ? "#fff" : COLORS.textSecondary} />
      <Text style={[styles.tabT, active && { color: "#fff" }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function KycPanel() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { setList(await api.get("/admin/entreprises-en-attente")); } catch (_) {}
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const action = async (id, type) => {
    try {
      await api.post(`/admin/entreprises/${id}/${type === "ok" ? "approuver" : "rejeter"}`);
      load();
    } catch (e) { Alert.alert("Erreur", e.message); }
  };

  return (
    <FlatList
      data={list}
      keyExtractor={(i) => i.id}
      contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}
      ListEmptyComponent={!loading ? <Text style={styles.empty}>Aucune entreprise en attente</Text> : null}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <Text style={styles.cardT}>{item.nom}</Text>
            <TrustBadge score={item.score_confiance} size="sm" />
          </View>
          <Text style={styles.cardM}>{item.secteur} · {item.ville} · {item.pays}</Text>
          <View style={{ flexDirection: "row", gap: 12, marginTop: 6 }}>
            <Text style={styles.kv}>📞 {item.telephone || "—"}</Text>
            <Text style={styles.kv}>✉️ {item.email || "—"}</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <Text style={styles.kycTag}>{item.rccm_b64 ? "✓ RCCM" : "✗ RCCM"}</Text>
            <Text style={styles.kycTag}>{item.ifu_b64 ? "✓ IFU" : "✗ IFU"}</Text>
            <Text style={styles.kycTag}>{item.logo_b64 ? "✓ Logo" : "✗ Logo"}</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.success }]} onPress={() => action(item.id, "ok")} testID={`kyc-approve-${item.id}`}>
              <Ionicons name="checkmark" size={16} color="#fff" /><Text style={styles.btnT}>Approuver</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.danger }]} onPress={() => action(item.id, "ko")} testID={`kyc-reject-${item.id}`}>
              <Ionicons name="close" size={16} color="#fff" /><Text style={styles.btnT}>Rejeter</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    />
  );
}

function UsersPanel() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setList(await api.get("/admin/utilisateurs")); } catch (_) {}
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const activate = async (role) => {
    try {
      await api.post("/admin/activer", { user_id: sel.id, role });
      setSel(null);
      Alert.alert("✓ Activé", "L'utilisateur a été mis à jour.");
      load();
    } catch (e) { Alert.alert("Erreur", e.message); }
  };

  return (
    <>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.userRow} onPress={() => setSel(item)} testID={`user-row-${item.id}`}>
            <View style={{ flex: 1 }}>
              <Text style={styles.userN}>{item.nom}</Text>
              <Text style={styles.userE}>{item.email} · {item.pays}</Text>
            </View>
            <RoleBadge role={item.role} />
          </TouchableOpacity>
        )}
      />
      <Modal visible={!!sel} transparent animationType="slide" onRequestClose={() => setSel(null)}>
        <TouchableOpacity style={styles.modalBd} activeOpacity={1} onPress={() => setSel(null)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalT}>Activer un rôle</Text>
            <Text style={styles.modalS}>{sel?.nom} · {sel?.email}</Text>
            {["visiteur", "membre_business", "membre_pro"].map(r => (
              <TouchableOpacity key={r} style={styles.roleOpt} onPress={() => activate(r)} testID={`activate-${r}`}>
                <RoleBadge role={r} />
                <Text style={styles.roleOptT}>Définir comme {r.replace("_", " ")}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setSel(null)} testID="activate-cancel-btn">
              <Text style={styles.cancelT}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

function PushPanel() {
  const [titre, setTitre] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const send = async () => {
    if (!titre || !message) { Alert.alert("Erreur", "Titre et message requis"); return; }
    setLoading(true);
    try {
      const r = await api.post("/admin/push", { titre, message });
      Alert.alert("✓ Envoyé", `Notification envoyée à ${r.envoyes} utilisateurs`);
      setTitre(""); setMessage("");
    } catch (e) { Alert.alert("Erreur", e.message); }
    setLoading(false);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
      <Text style={styles.panelT}>Envoyer une notification à tous les utilisateurs</Text>
      <TextInput style={styles.input} placeholder="Titre" placeholderTextColor={COLORS.textMuted} value={titre} onChangeText={setTitre} testID="push-titre-input" />
      <TextInput style={[styles.input, { height: 100, textAlignVertical: "top" }]} placeholder="Message..." placeholderTextColor={COLORS.textMuted} multiline value={message} onChangeText={setMessage} testID="push-message-input" />
      <TouchableOpacity style={[styles.bigBtn, loading && { opacity: 0.6 }]} onPress={send} disabled={loading} testID="push-send-btn">
        {loading ? <ActivityIndicator color="#fff" /> : <><Ionicons name="send" size={18} color="#fff" /><Text style={styles.bigBtnT}>Envoyer à tous</Text></>}
      </TouchableOpacity>
    </ScrollView>
  );
}

function BannerPanel() {
  const [img, setImg] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { (async () => {
    try { const p = await api.get("/parametres"); setImg(p.banniere_img || ""); setUrl(p.banniere_url || ""); } catch (_) {}
  })(); }, []);
  const save = async () => {
    setLoading(true);
    try {
      await api.post("/admin/parametres", { cle: "banniere_img", valeur: img });
      await api.post("/admin/parametres", { cle: "banniere_url", valeur: url });
      Alert.alert("✓ Enregistré", "Bannière mise à jour");
    } catch (e) { Alert.alert("Erreur", e.message); }
    setLoading(false);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
      <Text style={styles.panelT}>Bannière promotionnelle (affichée sur l'accueil)</Text>
      <Text style={styles.label}>Image (URL)</Text>
      <TextInput style={styles.input} placeholder="https://..." placeholderTextColor={COLORS.textMuted} value={img} onChangeText={setImg} autoCapitalize="none" testID="banner-img-input" />
      <Text style={styles.label}>Lien cible (URL)</Text>
      <TextInput style={styles.input} placeholder="https://..." placeholderTextColor={COLORS.textMuted} value={url} onChangeText={setUrl} autoCapitalize="none" testID="banner-url-input" />
      <TouchableOpacity style={[styles.bigBtn, loading && { opacity: 0.6 }]} onPress={save} disabled={loading} testID="banner-save-btn">
        {loading ? <ActivityIndicator color="#fff" /> : <><Ionicons name="save" size={18} color="#fff" /><Text style={styles.bigBtnT}>Enregistrer</Text></>}
      </TouchableOpacity>
    </ScrollView>
  );
}

function ConfigPanel() {
  const [biz, setBiz] = useState("");
  const [pro, setPro] = useState("");
  const [devise, setDevise] = useState("FCFA");
  useEffect(() => { (async () => {
    try {
      const p = await api.get("/parametres");
      setBiz(p.frais_adhesion_business || ""); setPro(p.frais_adhesion_pro || ""); setDevise(p.devise || "FCFA");
    } catch (_) {}
  })(); }, []);
  const save = async () => {
    try {
      await api.post("/admin/parametres", { cle: "frais_adhesion_business", valeur: String(biz) });
      await api.post("/admin/parametres", { cle: "frais_adhesion_pro", valeur: String(pro) });
      await api.post("/admin/parametres", { cle: "devise", valeur: devise });
      Alert.alert("✓ Enregistré", "Frais mis à jour");
    } catch (e) { Alert.alert("Erreur", e.message); }
  };
  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
      <Text style={styles.panelT}>Frais d'adhésion</Text>
      <Text style={styles.label}>Frais Pass Business</Text>
      <TextInput style={styles.input} placeholder="49000" placeholderTextColor={COLORS.textMuted} keyboardType="numeric" value={biz} onChangeText={setBiz} testID="fees-biz-input" />
      <Text style={styles.label}>Frais Pass Pro</Text>
      <TextInput style={styles.input} placeholder="120000" placeholderTextColor={COLORS.textMuted} keyboardType="numeric" value={pro} onChangeText={setPro} testID="fees-pro-input" />
      <Text style={styles.label}>Devise</Text>
      <TextInput style={styles.input} placeholder="FCFA" placeholderTextColor={COLORS.textMuted} value={devise} onChangeText={setDevise} testID="fees-devise-input" />
      <TouchableOpacity style={styles.bigBtn} onPress={save} testID="fees-save-btn">
        <Ionicons name="save" size={18} color="#fff" /><Text style={styles.bigBtnT}>Enregistrer</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function StatsPanel() {
  const [s, setS] = useState(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { setS(await api.get("/admin/stats")); } catch (_) {}
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  const items = s ? [
    { l: "Utilisateurs", v: s.utilisateurs, i: "people" },
    { l: "Visiteurs", v: s.visiteurs, i: "eye" },
    { l: "Membres Business", v: s.business, i: "ribbon" },
    { l: "Membres Pro", v: s.pro, i: "star" },
    { l: "Entreprises actives", v: s.entreprises_actives, i: "business" },
    { l: "KYC en attente", v: s.entreprises_en_attente, i: "time" },
    { l: "Opportunités", v: s.opportunites, i: "briefcase" },
    { l: "Deals conclus", v: s.transactions, i: "checkmark-circle" },
  ] : [];
  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.md }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}>
      <Text style={styles.panelT}>Vue d'ensemble</Text>
      <View style={styles.grid}>
        {items.map(it => (
          <View key={it.l} style={styles.statBox}>
            <Ionicons name={it.i} size={20} color={COLORS.primary} />
            <Text style={styles.statV}>{it.v}</Text>
            <Text style={styles.statL}>{it.l}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.md, paddingTop: 8, paddingBottom: 4 },
  adminBadge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: COLORS.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.sm, marginBottom: 6 },
  adminBadgeT: { color: "#fff", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  title: { fontSize: 26, fontWeight: "900", color: COLORS.textPrimary },
  tabs: { paddingHorizontal: SPACING.md, paddingVertical: 10, gap: 6 },
  tab: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.full, backgroundColor: "#fff", borderWidth: 1, borderColor: COLORS.border },
  tabA: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabT: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },
  empty: { textAlign: "center", color: COLORS.textMuted, padding: 32 },
  card: { backgroundColor: "#fff", padding: 14, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, marginBottom: 10 },
  cardT: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary, flexShrink: 1 },
  cardM: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  kv: { color: COLORS.textSecondary, fontSize: 12 },
  kycTag: { backgroundColor: COLORS.bg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.sm, fontSize: 11, color: COLORS.textSecondary, fontWeight: "700" },
  btn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 10, borderRadius: RADIUS.md },
  btnT: { color: "#fff", fontWeight: "800" },
  userRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", padding: 14, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, marginBottom: 8 },
  userN: { fontWeight: "800", color: COLORS.textPrimary, fontSize: 14 },
  userE: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  modalBd: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalT: { fontSize: 18, fontWeight: "900", color: COLORS.textPrimary, textAlign: "center" },
  modalS: { color: COLORS.textSecondary, fontSize: 13, textAlign: "center", marginTop: 4, marginBottom: 16 },
  roleOpt: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.bg, marginBottom: 8 },
  roleOptT: { fontSize: 14, fontWeight: "700", color: COLORS.textPrimary, textTransform: "capitalize" },
  cancelBtn: { padding: 14, alignItems: "center", marginTop: 4 },
  cancelT: { color: COLORS.textSecondary, fontWeight: "700" },
  panelT: { fontSize: 14, fontWeight: "800", color: COLORS.textSecondary, marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.5 },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginBottom: 6, marginTop: 10, textTransform: "uppercase", letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.textPrimary, backgroundColor: "#fff", marginBottom: 8 },
  bigBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 14, marginTop: 16 },
  bigBtnT: { color: "#fff", fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statBox: { flexBasis: "48%", flexGrow: 1, backgroundColor: "#fff", padding: 14, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  statV: { fontSize: 22, fontWeight: "900", color: COLORS.textPrimary, marginTop: 6 },
  statL: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
});
