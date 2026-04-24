import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../src/auth";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="entreprise/[id]" options={{ headerShown: true, title: "Entreprise", headerTintColor: "#b11f20" }} />
          <Stack.Screen name="opportunite/[id]" options={{ headerShown: true, title: "Opportunité", headerTintColor: "#b11f20" }} />
          <Stack.Screen name="opportunite-nouveau" options={{ headerShown: true, title: "Nouvelle Opportunité", headerTintColor: "#b11f20" }} />
          <Stack.Screen name="mon-entreprise" options={{ headerShown: true, title: "Mon Entreprise", headerTintColor: "#b11f20" }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
