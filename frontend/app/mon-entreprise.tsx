import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal, FlatList, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { useAuth } from "../src/auth";
import { COLORS, RADIUS, SPACING, SECTEURS } from "../src/theme";

export default function MonEntreprise() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existing, setExisting] = useState(false);

  const [form, setForm] = useState({
    nom: "", secteur: SECTEURS[0], ville: "", pays: user?.pays || "Burkina Faso",
    whatsapp: "", telephone: "", email: "",
    logo_b64: "", photos: [],
    rccm_b64: "", ifu_b64: "",
  });
  const [sectOpen, setSectOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const e = await api.get("/mon-entreprise");
      if (e) {
        setExisting(true);
        setForm({
          nom: e.nom || "", secteur: e.secteur || SECTEURS[0], ville: e.ville || "",
          pays: e.pays || user?.pays, whatsapp: e.whatsapp || "", telephone: e.telephone || "",
          email: e.email || "", logo_b64: e.logo_b64 || "",
          photos: e.photos || [],
          rccm_b64: e.rccm_b64 || "", ifu_b64: e.ifu_b64 || "",
        });
      }
    } catch (_) {}
    setLoading(false);
  }, [user?.pays]);

  useEffect(() => { load(); }, [load]);

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const setDemoLogo = () => {
    // Use placeholder logo SVG as data URL
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%23b11f20'/><text x='50' y='62' font-size='40' font-weight='900' fill='white' text-anchor='middle' font-family='sans-serif'>${(form.nom || "OC").slice(0, 2).toUpperCase()}</text></svg>`;
    update("logo_b64", `data:image/svg+xml;utf8,${svg.replace(/#/g, "%23")}`);
  };
  const addDemoPhoto = () => {
    const n = form.photos.length + 1;
    const hue = (n * 127) % 360;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'><rect width='160' height='90' fill='hsl(${hue},60%25,50%25)'/><text x='80' y='52' font-size='16' font-weight='700' fill='white' text-anchor='middle' font-family='sans-serif'>Photo ${n}</text></svg>`;
    update("photos", [...form.photos, `data:image/svg+xml;utf8,${svg.replace(/#/g, "%23")}`]);
  };
  const removePhoto = (i) => update("photos", form.photos.filter((_, k) => k !== i));

  const toggleDoc = (k) => {
    if (form[k]) update(k, "");
    else {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23f8f9fa'/><text x='50' y='55' font-size='20' font-weight='700' fill='%23111' text-anchor='middle'>${k.toUpperCase().replace("_B64","")}</text></svg>`;
      update(k, `data:image/svg+xml;utf8,${svg.replace(/#/g, "%23")}`);
    }
  };

  const save = async () => {
    if (!form.nom || !form.ville) { Alert.alert("Erreur", "Nom et ville requis"); return; }
    setSaving(true);
    try {
      await api.post("/entreprises", form);
      Alert.alert("✓ Enregistré", existing ? "Votre entreprise a été mise à jour." : "Entreprise créée. En attente de validation KYC par l'admin.");
      await refresh();
      router.back();
    } catch (e) { Alert.alert("Erreur", e.message); }
    setSaving(false);
  };

  if (loading) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={COLORS.primary} /></View>;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ padding: SPACING.md, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Field label="Nom de l'entreprise *">
          <TextInput style={styles.input} value={form.nom} onChangeText={v => update("nom", v)} placeholder="Ex: Burkina Textile SARL" placeholderTextColor={COLORS.textMuted} testID="ent-nom-input" />
        </Field>

        <Text style={styles.label}>Secteur *</Text>
        <TouchableOpacity style={styles.select} onPress={() => setSectOpen(true)} testID="ent-secteur-picker">
          <Text style={styles.selectT}>{form.secteur}</Text>
          <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        <Field label="Ville *">
          <TextInput style={styles.input} value={form.ville} onChangeText={v => update("ville", v)} placeholder="Ex: Ouagadougou" placeholderTextColor={COLORS.textMuted} testID="ent-ville-input" />
        </Field>
        <Text style={styles.hint}>Pays : {form.pays} (définitif)</Text>

        <Text style={styles.section}>Contacts</Text>
        <Field label="Téléphone">
          <TextInput style={styles.input} value={form.telephone} onChangeText={v => update("telephone", v)} placeholder="+226 70 00 00 00" placeholderTextColor={COLORS.textMuted} keyboardType="phone-pad" testID="ent-tel-input" />
        </Field>
        <Field label="WhatsApp (avec code pays)">
          <TextInput style={styles.input} value={form.whatsapp} onChangeText={v => update("whatsapp", v)} placeholder="22670000000" placeholderTextColor={COLORS.textMuted} keyboardType="phone-pad" testID="ent-wa-input" />
        </Field>
        <Field label="Email professionnel">
          <TextInput style={styles.input} value={form.email} onChangeText={v => update("email", v)} placeholder="contact@entreprise.com" placeholderTextColor={COLORS.textMuted} autoCapitalize="none" keyboardType="email-address" testID="ent-email-input" />
        </Field>

        <Text style={styles.section}>Médias (Score +40)</Text>
        <View style={styles.row}>
          <TouchableOpacity style={[styles.mediaBtn, form.logo_b64 && styles.mediaBtnOn]} onPress={setDemoLogo} testID="ent-logo-btn">
            <Ionicons name={form.logo_b64 ? "checkmark-circle" : "image"} size={18} color={form.logo_b64 ? COLORS.success : COLORS.primary} />
            <Text style={styles.mediaT}>{form.logo_b64 ? "Logo ajouté" : "Ajouter logo"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.mediaBtn, form.photos.length >= 2 && styles.mediaBtnOn]} onPress={addDemoPhoto} disabled={form.photos.length >= 2} testID="ent-photo-btn">
            <Ionicons name={form.photos.length >= 2 ? "checkmark-circle" : "camera"} size={18} color={form.photos.length >= 2 ? COLORS.success : COLORS.primary} />
            <Text style={styles.mediaT}>Photos ({form.photos.length}/2)</Text>
          </TouchableOpacity>
        </View>
        {form.photos.length > 0 && (
          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
            {form.photos.map((_, i) => (
              <TouchableOpacity key={i} style={styles.photoChip} onPress={() => removePhoto(i)} testID={`ent-photo-remove-${i}`}>
                <Text style={styles.photoChipT}>Photo {i + 1}</Text>
                <Ionicons name="close" size={14} color={COLORS.danger} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.section}>Documents KYC (Score +50)</Text>
        <TouchableOpacity style={[styles.docRow, form.rccm_b64 && styles.docOn]} onPress={() => toggleDoc("rccm_b64")} testID="ent-rccm-btn">
          <Ionicons name={form.rccm_b64 ? "checkmark-circle" : "document-text"} size={22} color={form.rccm_b64 ? COLORS.success : COLORS.textMuted} />
          <View style={{ flex: 1 }}>
            <Text style={styles.docT}>Registre du Commerce (RCCM)</Text>
            <Text style={styles.docS}>{form.rccm_b64 ? "Document joint ✓" : "+30 au score de confiance"}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.docRow, form.ifu_b64 && styles.docOn]} onPress={() => toggleDoc("ifu_b64")} testID="ent-ifu-btn">
          <Ionicons name={form.ifu_b64 ? "checkmark-circle" : "document-text"} size={22} color={form.ifu_b64 ? COLORS.success : COLORS.textMuted} />
          <View style={{ flex: 1 }}>
            <Text style={styles.docT}>Identifiant Fiscal Unique (IFU)</Text>
            <Text style={styles.docS}>{form.ifu_b64 ? "Document joint ✓" : "+20 au score de confiance"}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.btn, saving && { opacity: 0.6 }]} onPress={save} disabled={saving} testID="ent-save-btn">
          {saving ? <ActivityIndicator color="#fff" /> : <><Ionicons name="save" size={18} color="#fff" /><Text style={styles.btnT}>{existing ? "Enregistrer les modifications" : "Créer mon entreprise"}</Text></>}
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
                <TouchableOpacity style={styles.opt} onPress={() => { update("secteur", item); setSectOpen(false); }} testID={`ent-sec-${item}`}>
                  <Text style={[styles.optT, form.secteur === item && { color: COLORS.primary, fontWeight: "800" }]}>{item}</Text>
                  {form.secteur === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }) {
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "800", color: COLORS.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 },
  section: { fontSize: 14, fontWeight: "900", color: COLORS.textPrimary, marginTop: 18, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.textPrimary, backgroundColor: "#fff" },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: "#fff" },
  selectT: { fontSize: 14, color: COLORS.textPrimary },
  hint: { color: COLORS.textMuted, fontSize: 12, marginTop: 8 },
  row: { flexDirection: "row", gap: 8 },
  mediaBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: 12, borderRadius: RADIUS.md, backgroundColor: "#fff", borderWidth: 1, borderColor: COLORS.border },
  mediaBtnOn: { borderColor: COLORS.success, backgroundColor: "#f0fdf4" },
  mediaT: { fontSize: 12, fontWeight: "700", color: COLORS.textPrimary },
  photoChip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.full },
  photoChipT: { color: COLORS.primary, fontWeight: "700", fontSize: 11 },
  docRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: RADIUS.md, backgroundColor: "#fff", borderWidth: 1, borderColor: COLORS.border, marginBottom: 8 },
  docOn: { borderColor: COLORS.success, backgroundColor: "#f0fdf4" },
  docT: { fontWeight: "800", color: COLORS.textPrimary },
  docS: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 14, marginTop: 20 },
  btnT: { color: "#fff", fontWeight: "800", fontSize: 15 },
  modalBd: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: "70%" },
  modalT: { fontSize: 18, fontWeight: "800", marginBottom: 12, color: COLORS.textPrimary, textAlign: "center" },
  opt: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  optT: { fontSize: 14, color: COLORS.textPrimary },
});
