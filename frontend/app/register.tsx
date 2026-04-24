import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView, Modal, FlatList } from "react-native";
import { Link, useRouter } from "expo-router";
import { useAuth } from "../src/auth";
import { COLORS, RADIUS, SPACING, PAYS_LIST } from "../src/theme";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pays, setPays] = useState("Burkina Faso");
  const [paysOpen, setPaysOpen] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!nom || !email || !password) { setErr("Tous les champs sont requis"); return; }
    if (password.length < 6) { setErr("Le mot de passe doit avoir au moins 6 caractères"); return; }
    setLoading(true); setErr("");
    try {
      await register(nom.trim(), email.trim().toLowerCase(), password, pays);
      router.replace("/(tabs)/accueil");
    } catch (e) { setErr(e.message || "Erreur"); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.c}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} style={styles.back} testID="back-btn">
            <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.title}>Créer un compte</Text>
          <Text style={styles.subtitle}>Rejoignez l'écosystème pro UEMOA/OHADA</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Nom complet</Text>
            <TextInput style={styles.input} placeholder="Kouassi Jean" placeholderTextColor={COLORS.textMuted} value={nom} onChangeText={setNom} testID="register-name-input" />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Adresse email</Text>
            <TextInput style={styles.input} placeholder="vous@entreprise.com" placeholderTextColor={COLORS.textMuted} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} testID="register-email-input" />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput style={styles.input} placeholder="Min. 6 caractères" placeholderTextColor={COLORS.textMuted} secureTextEntry value={password} onChangeText={setPassword} testID="register-password-input" />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Pays</Text>
            <TouchableOpacity style={styles.select} onPress={() => setPaysOpen(true)} testID="register-pays-picker">
              <Text style={styles.selectText}>{pays}</Text>
              <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {err ? <Text style={styles.err} testID="register-error">{err}</Text> : null}

          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={onSubmit} disabled={loading} testID="register-submit-btn">
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Créer mon compte</Text>}
          </TouchableOpacity>

          <Link href="/login" asChild>
            <TouchableOpacity style={styles.link} testID="go-to-login-btn">
              <Text style={styles.linkText}>Déjà un compte ? <Text style={{ color: COLORS.primary, fontWeight: "700" }}>Se connecter</Text></Text>
            </TouchableOpacity>
          </Link>

          <View style={styles.info}>
            <Ionicons name="shield-checkmark" size={16} color={COLORS.primary} />
            <Text style={styles.infoText}>Votre compte sera créé en tant que Visiteur. Contactez un administrateur pour activer votre adhésion.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={paysOpen} transparent animationType="slide" onRequestClose={() => setPaysOpen(false)}>
        <TouchableOpacity style={styles.modalBd} activeOpacity={1} onPress={() => setPaysOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Choisir un pays</Text>
            <FlatList
              data={PAYS_LIST}
              keyExtractor={(i) => i}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.row}
                  onPress={() => { setPays(item); setPaysOpen(false); }}
                  testID={`pays-option-${item}`}
                >
                  <Text style={[styles.rowT, pays === item && { color: COLORS.primary, fontWeight: "800" }]}>{item}</Text>
                  {pays === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: SPACING.lg, flexGrow: 1 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center", marginLeft: -8 },
  title: { fontSize: 28, fontWeight: "900", color: "#111827", marginTop: 8 },
  subtitle: { color: COLORS.textSecondary, marginTop: 4, marginBottom: 20 },
  field: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.textPrimary, backgroundColor: COLORS.bg },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: COLORS.bg },
  selectText: { fontSize: 15, color: COLORS.textPrimary },
  err: { color: COLORS.danger, fontSize: 13, marginBottom: 8, fontWeight: "600" },
  btn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  link: { marginTop: 16, alignItems: "center" },
  linkText: { color: COLORS.textSecondary, fontSize: 14 },
  info: { flexDirection: "row", gap: 8, marginTop: 24, padding: 12, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md },
  infoText: { color: COLORS.textSecondary, fontSize: 12, flex: 1, lineHeight: 17 },
  modalBd: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: "70%" },
  modalTitle: { fontSize: 18, fontWeight: "800", marginBottom: 12, color: COLORS.textPrimary, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rowT: { fontSize: 15, color: COLORS.textPrimary },
});
