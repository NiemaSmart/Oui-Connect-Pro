import React, { useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../src/auth";
import { COLORS } from "../src/theme";

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) router.replace("/(tabs)/accueil");
    else router.replace("/login");
  }, [user, loading, router]);

  return (
    <View style={styles.c} testID="splash-screen">
      <Text style={styles.brand}>Oui Connect <Text style={{ color: COLORS.primary }}>Pro</Text></Text>
      <Text style={styles.sub}>L'écosystème B2B de l'Afrique de l'Ouest</Text>
      <ActivityIndicator color={COLORS.primary} style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", padding: 24 },
  brand: { fontSize: 32, fontWeight: "900", color: "#111827", letterSpacing: -0.5 },
  sub: { marginTop: 8, color: COLORS.textSecondary, fontSize: 14 },
});
