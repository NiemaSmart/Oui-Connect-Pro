import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { COLORS, RADIUS, SPACING } from "../../src/theme";

export default function Requetes() {
  const { user, refresh } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState("notifs"); // notifs | mesOpp
  const [notifs, setNotifs] = useState([]);
  const [mesOpp, setMesOpp] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [n, m] = await Promise.all([
        api.get("/notifications"),
        (user?.role === "membre_pro" || user?.role === "admin") ? api.get("/mes-opportunites") : Promise.resolve([]),
      ]);
      setNotifs(n); setMesOpp(m);
    } catch (_) {}
    setLoading(false);
  }, [user?.role]);

  useEffect(() => { load(); }, [load]);

  const markRead = async (nid) => {
    try { await api.post(`/notifications/${nid}/lu`); load(); } catch (_) {}
  };

  const conclure = (oid) => {
    Alert.alert("Affaire conclue ?", "Confirmez que cette opportunité a été conclue. Vous gagnerez 10 points de récompense.", [
      { text: "Annuler", style: "cancel" },
      { text: "Confirmer", onPress: async () => {
        try {
          await api.post(`/opportunites/${oid}/conclure`);
          Alert.alert("Bravo 🎉", "+10 points ajoutés à votre compte !");
          load(); refresh();
        } catch (e) { Alert.alert("Erreur", e.message); }
      } },
    ]);
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes Requêtes</Text>
        <Text style={styles.sub}>Vos notifications et opportunités</Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === "notifs" && styles.tabActive]} onPress={() => setTab("notifs")} testID="tab-notifs">
          <Ionicons name="notifications" size={16} color={tab === "notifs" ? COLORS.primary : COLORS.textMuted} />
          <Text style={[styles.tabT, tab === "notifs" && styles.tabTa]}>Notifications ({notifs.filter(n => !n.lu).length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === "mesOpp" && styles.tabActive]} onPress={() => setTab("mesOpp")} testID="tab-mesopp">
          <Ionicons name="briefcase" size={16} color={tab === "mesOpp" ? COLORS.primary : COLORS.textMuted} />
          <Text style={[styles.tabT, tab === "mesOpp" && styles.tabTa]}>Mes Opportunités ({mesOpp.length})</Text>
        </TouchableOpacity>
      </View>

      {tab === "notifs" ? (
        <FlatList
          data={notifs}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}
          ListEmptyComponent={!loading ? <EmptyBox icon="notifications-off-outline" t="Aucune notification" s="Vous serez notifié des nouvelles opportunités correspondant à votre secteur." /> : null}
          renderItem={({ item }) => (
            <TouchableOpacity style={[styles.notif, !item.lu && styles.notifUnread]} onPress={() => markRead(item.id)} testID={`notif-${item.id}`}>
              <View style={[styles.dot, !item.lu && { backgroundColor: COLORS.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.notifT}>{item.message}</Text>
                <Text style={styles.notifD}>{new Date(item.created_at).toLocaleString("fr-FR")}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      ) : (
        <FlatList
          data={mesOpp}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={COLORS.primary} />}
          ListEmptyComponent={!loading ? <EmptyBox icon="briefcase-outline" t="Aucune opportunité créée" s={(user?.role === "membre_pro" || user?.role === "admin") ? "Publiez votre première opportunité !" : "Réservé aux Membres Pro."} action={(user?.role === "membre_pro" || user?.role === "admin") ? { label: "Publier", onPress: () => router.push("/opportunite-nouveau") } : null} /> : null}
          renderItem={({ item }) => (
            <View style={styles.oppItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.oppT} numberOfLines={1}>{item.titre}</Text>
                <Text style={styles.oppM}>{item.secteur} · {new Date(item.created_at).toLocaleDateString("fr-FR")}</Text>
                <View style={[styles.statusPill, item.statut === "conclue" && { backgroundColor: "#dcfce7" }]}>
                  <Text style={[styles.statusT, item.statut === "conclue" && { color: COLORS.success }]}>
                    {item.statut === "conclue" ? "✓ Conclue" : item.statut === "validee" ? "Validée" : "En attente"}
                  </Text>
                </View>
              </View>
              {item.statut !== "conclue" && (
                <TouchableOpacity style={styles.concBtn} onPress={() => conclure(item.id)} testID={`opp-conclure-${item.id}`}>
                  <Ionicons name="checkmark-circle" size={14} color="#fff" />
                  <Text style={styles.concT}>Affaire Conclue</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function EmptyBox({ icon, t, s, action }) {
  return (
    <View style={{ alignItems: "center", padding: 40 }}>
      <Ionicons name={icon} size={48} color={COLORS.textMuted} />
      <Text style={{ fontSize: 16, fontWeight: "800", color: COLORS.textPrimary, marginTop: 12 }}>{t}</Text>
      <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: 4, textAlign: "center" }}>{s}</Text>
      {action && (
        <TouchableOpacity onPress={action.onPress} style={{ marginTop: 16, backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.md }} testID="empty-action-btn">
          <Text style={{ color: "#fff", fontWeight: "800" }}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.md, paddingTop: 8, paddingBottom: 4 },
  title: { fontSize: 26, fontWeight: "900", color: COLORS.textPrimary },
  sub: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: SPACING.md, paddingVertical: 10 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: RADIUS.md, backgroundColor: "#fff", borderWidth: 1, borderColor: COLORS.border },
  tabActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  tabT: { fontSize: 12, fontWeight: "700", color: COLORS.textMuted },
  tabTa: { color: COLORS.primary },
  notif: { flexDirection: "row", gap: 10, backgroundColor: "#fff", borderRadius: RADIUS.md, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border, alignItems: "flex-start" },
  notifUnread: { borderColor: COLORS.primary, backgroundColor: "#fffafa" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.border, marginTop: 6 },
  notifT: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "600", lineHeight: 19 },
  notifD: { color: COLORS.textMuted, fontSize: 11, marginTop: 4 },
  oppItem: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: RADIUS.md, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  oppT: { color: COLORS.textPrimary, fontWeight: "800", fontSize: 14 },
  oppM: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  statusPill: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm, backgroundColor: "#fef3c7", marginTop: 6 },
  statusT: { fontSize: 10, fontWeight: "800", color: "#92400e", textTransform: "uppercase" },
  concBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: COLORS.success, paddingHorizontal: 10, paddingVertical: 8, borderRadius: RADIUS.md },
  concT: { color: "#fff", fontSize: 11, fontWeight: "800" },
});
