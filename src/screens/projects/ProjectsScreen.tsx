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

import { useAuthStore } from "../../store/auth.store";

import { api } from "../../api/client";

type UserMini = {
  _id: string;
  name: string;
  email: string;
  role: string;
};

type Project = {
  _id: string;
  name: string;
  description?: string;
  status: "ACTIVE" | "ARCHIVED";
  isVisible: boolean;
  createdBy?: UserMini;
  assignedLeaders?: UserMini[];
  assignedMembers?: UserMini[];
};

export function ProjectsScreen() {
  const navigation = useNavigation<any>();

  const authUser = useAuthStore((state) => state.user);
const canCreateProject =
  authUser?.role === "ADMIN" || authUser?.role === "LEADER";

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function fetchProjects() {
    try {
      const response = await api.get("/projects");
      setProjects(response.data.projects || []);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to fetch projects"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchProjects();
    }, [])
  );

  function onRefresh() {
    setRefreshing(true);
    fetchProjects();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading projects...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {canCreateProject ? (
  <TouchableOpacity
    style={styles.createButton}
    onPress={() => navigation.navigate("CreateProject")}
  >
    <Text style={styles.createButtonText}>CREATE PROJECT</Text>
  </TouchableOpacity>
) : (
  <View style={styles.infoBox}>
    <Text style={styles.infoText}>Showing your assigned projects only.</Text>
  </View>
)}

      <FlatList
        data={projects}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No projects found.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.name}</Text>

            {item.description ? (
              <Text style={styles.text}>{item.description}</Text>
            ) : null}

            <Text style={styles.badge}>{item.status}</Text>

            <Text style={styles.text}>
              Visible: {item.isVisible ? "Yes" : "No"}
            </Text>

            {item.createdBy ? (
              <Text style={styles.text}>Created by: {item.createdBy.name}</Text>
            ) : null}

            <Text style={styles.text}>
              Leaders:{" "}
              {item.assignedLeaders && item.assignedLeaders.length > 0
                ? item.assignedLeaders.map((leader) => leader.name).join(", ")
                : "None"}
            </Text>

            <Text style={styles.text}>
              Members:{" "}
              {item.assignedMembers && item.assignedMembers.length > 0
                ? item.assignedMembers.map((member) => member.name).join(", ")
                : "None"}
            </Text>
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
    backgroundColor: "#e8f5e9",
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
});