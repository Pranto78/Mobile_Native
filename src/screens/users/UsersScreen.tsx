import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import { api } from "../../api/client";
import { useAuthStore } from "../../store/auth.store";

type User = {
  _id: string;
  name: string;
  email: string;
  role: "ADMIN" | "LEADER" | "MEMBER";
  leader?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  } | null;
};

export function UsersScreen() {
  const navigation = useNavigation<any>();
  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = authUser?.role === "ADMIN";
  const isLeader = authUser?.role === "LEADER";

  const fetchUsers = useCallback(async () => {
    try {
      const response = await api.get("/users");
      setUsers(response.data.users || []);
    } catch (error: any) {
      console.log(error);

      if (error?.response?.status === 401) {
        Alert.alert("Session expired", "Please login again.");
        logout();
        return;
      }

      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to fetch users"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [logout]);

  useFocusEffect(
    useCallback(() => {
      fetchUsers();
    }, [fetchUsers])
  );

  function onRefresh() {
    setRefreshing(true);
    fetchUsers();
  }

  if (!isAdmin && !isLeader) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied</Text>
        <Text>Members cannot access user management.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading users...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {isAdmin ? (
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate("CreateUser")}
        >
          <Text style={styles.createButtonText}>CREATE USER</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Showing your assigned members only.
          </Text>
        </View>
      )}

      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {isLeader ? "No assigned members found." : "No users found."}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.text}>{item.email}</Text>
            <Text style={styles.badge}>{item.role}</Text>

            {item.leader ? (
              <Text style={styles.text}>Leader: {item.leader.name}</Text>
            ) : null}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f3f3f3",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
  },
  createButton: {
    backgroundColor: "#2196f3",
    padding: 14,
    borderRadius: 4,
    marginBottom: 16,
  },
  createButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },
  infoBox: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  infoText: {
    color: "#555",
    fontSize: 14,
  },
  card: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  name: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  text: {
    fontSize: 14,
    marginBottom: 4,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#eee",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 6,
    fontWeight: "bold",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    fontSize: 16,
  },
});