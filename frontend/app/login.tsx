import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from "react-native";
import { Link, useRouter } from "expo-router";
import { useAuth } from "../src/auth";
import { COLORS, RADIUS, SPACING } from "../src/theme";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email || !password) { setErr("Veuillez remplir tous les champs"); return; }
    setLoading(true); setErr("");
    try {
      await login(email.trim().toLowerCase(), password);
      router.replace("/(tabs)/accueil");
    } catch (e) {
      setErr(e.message || "Erreur de connexion");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.c}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoBox}>
            <View style={styles.logoCircle}><Ionicons name="business" size={28} color="#fff" /></View>
            <Text style={styles.brand}>Oui Connect <Text style={{ color: COLORS.primary }}>Pro</Text></Text>
            <Text style={styles.tagline}>L'écosystème B2B de l'Afrique de l'Ouest</Text>
          </View>

          <Text style={styles.title}>Connexion</Text>
          <Text style={styles.subtitle}>Accédez à votre compte professionnel</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Adresse email</Text>
            <TextInput
              style={styles.input}
              placeholder="vous@entreprise.com"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              testID="login-email-input"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              testID="login-password-input"
            />
          </View>

          {err ? <Text style={styles.err} testID="login-error">{err}</Text> : null}

          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={onSubmit} disabled={loading} testID="login-submit-btn">
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Se connecter</Text>}
          </TouchableOpacity>

          <Link href="/register" asChild>
            <TouchableOpacity style={styles.link} testID="go-to-register-btn">
              <Text style={styles.linkText}>Pas encore de compte ? <Text style={{ color: COLORS.primary, fontWeight: "700" }}>Créer un compte</Text></Text>
            </TouchableOpacity>
          </Link>

          <View style={styles.info}>
            <Ionicons name="information-circle" size={16} color={COLORS.textSecondary} />
            <Text style={styles.infoText}>Plateforme fermée dédiée au secteur formel UEMOA/OHADA</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: SPACING.lg, flexGrow: 1, justifyContent: "center" },
  logoBox: { alignItems: "center", marginBottom: 32 },
  logoCircle: { width: 64, height: 64, borderRadius: 16, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  brand: { fontSize: 26, fontWeight: "900", color: "#111827", letterSpacing: -0.5 },
  tagline: { color: COLORS.textSecondary, marginTop: 4, fontSize: 13 },
  title: { fontSize: 24, fontWeight: "800", color: "#111827" },
  subtitle: { color: COLORS.textSecondary, marginTop: 4, marginBottom: 24 },
  field: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.textPrimary, backgroundColor: COLORS.bg },
  err: { color: COLORS.danger, fontSize: 13, marginBottom: 8, fontWeight: "600" },
  btn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 15, letterSpacing: 0.3 },
  link: { marginTop: 16, alignItems: "center" },
  linkText: { color: COLORS.textSecondary, fontSize: 14 },
  info: { flexDirection: "row", gap: 6, marginTop: 24, alignItems: "center", justifyContent: "center" },
  infoText: { color: COLORS.textMuted, fontSize: 12 },
});
