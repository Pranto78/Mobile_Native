import React, { useState } from "react";
import { Alert, Button, Text, TextInput, View } from "react-native";
import { api } from "../../api/client";
import { useAuthStore } from "../../store/auth.store";

export function LoginScreen() {
  const setAuth = useAuthStore((state: { setAuth: any; }) => state.setAuth);

  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("password123");

  async function handleLogin() {
    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      setAuth(response.data.token, response.data.user);

      Alert.alert("Success", "Login successful");
    } catch (error) {
      console.log(error);
      Alert.alert("Login failed");
    }
  }

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>
        Team Report Manager
      </Text>

      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        style={{ borderWidth: 1, marginBottom: 10, padding: 10 }}
      />

      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={{ borderWidth: 1, marginBottom: 10, padding: 10 }}
      />

      <Button title="Login" onPress={handleLogin} />
    </View>
  );
}