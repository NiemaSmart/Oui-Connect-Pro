import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal, FlatList, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { useAuth } from "../src/auth";
import { COLORS, RADIUS, SPACING, SECTEURS } from "../src/theme";

export default function NouvelleOpp() {
  const router = useRouter();
  const { user } = useAuth();
  const [titre, setTitre] = useState("");
  const [secteur, setSecteur] = useState(SECTEURS[0]);
  const [desc, setDesc] = useState("");
  const [budget, setBudget] = useState("");
  const [sectOpen, setSectOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!titre || !desc) { Alert.alert("Erreur", "Titre et description requis"); return; }
    setLoading(true);
    try {
      await api.post("/opportunites", {
        titre: titre.trim(),
        secteur,
        description: desc.trim(),
        budget: Number(budget || 0),
        pays: user?.pays || "Burkina Faso",
      });
      Alert.alert("✓ Publiée", "Votre opportunité est en ligne !");
      router.back();
    } catch (e) { Alert.alert("Erreur", e.message); }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={styles.info}>
          <Ionicons name="information-circle" size={16} color={COLORS.primary} />
          <Text style={styles.infoT}>Réservé aux Membres Pro · 3 opportunités max par mois</Text>
        </View>

        <Text style={styles.label}>Titre</Text>
        <TextInput style={styles.input} placeholder="Ex: Recherche fournisseur ciment Ouaga" placeholderTextColor={COLORS.textMuted} value={titre} onChangeText={setTitre} testID="opp-titre-input" />

        <Text style={styles.label}>Secteur</Text>
        <TouchableOpacity style={styles.select} onPress={() => setSectOpen(true)} testID="opp-secteur-picker">
          <Text style={styles.selectT}>{secteur}</Text>
          <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        <Text style={styles.label}>Description</Text>
        <TextInput style={[styles.input, { height: 140, textAlignVertical: "top" }]} placeholder="Décrivez l'opportunité, le besoin, les conditions…" placeholderTextColor={COLORS.textMuted} multiline value={desc} onChangeText={setDesc} testID="opp-desc-input" />

        <Text style={styles.label}>Budget (optionnel)</Text>
        <TextInput style={styles.input} placeholder="Ex: 500000" placeholderTextColor={COLORS.textMuted} keyboardType="numeric" value={budget} onChangeText={setBudget} testID="opp-budget-input" />

        <Text style={styles.hint}>Pays : {user?.pays} · Sera visible uniquement par les membres de votre pays</Text>

        <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={submit} disabled={loading} testID="opp-submit-btn">
          {loading ? <ActivityIndicator color="#fff" /> : <><Ionicons name="rocket" size={18} color="#fff" /><Text style={styles.btnT}>Publier l'opportunité</Text></>}
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={sectOpen} transparent animationType="slide" onRequestClose={() => setSectOpen(false)}>
        <TouchableOpacity style={styles.modalBd} activeOpacity={1} onPress={() => setSectOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalT}>Choisir un secteur</Text>
            <FlatList
              data={SECTEURS}
              keyExtractor={(i) => i}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.opt} onPress={() => { setSecteur(item); setSectOpen(false); }} testID={`secteur-${item}`}>
                  <Text style={[styles.optT, secteur === item && { color: COLORS.primary, fontWeight: "800" }]}>{item}</Text>
                  {secteur === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  info: { flexDirection: "row", gap: 8, padding: 12, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, alignItems: "center", marginBottom: 12 },
  infoT: { flex: 1, color: COLORS.textPrimary, fontSize: 12, fontWeight: "600" },
  label: { fontSize: 12, fontWeight: "800", color: COLORS.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 10, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.textPrimary, backgroundColor: "#fff" },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: "#fff" },
  selectT: { fontSize: 14, color: COLORS.textPrimary },
  hint: { color: COLORS.textMuted, fontSize: 12, marginTop: 12 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 14, marginTop: 20 },
  btnT: { color: "#fff", fontWeight: "800", fontSize: 15 },
  modalBd: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: "70%" },
  modalT: { fontSize: 18, fontWeight: "800", marginBottom: 12, color: COLORS.textPrimary, textAlign: "center" },
  opt: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  optT: { fontSize: 14, color: COLORS.textPrimary },
});
