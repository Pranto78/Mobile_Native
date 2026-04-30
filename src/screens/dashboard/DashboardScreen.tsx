import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import { api } from "../../api/client";
import { useAuthStore } from "../../store/auth.store";

type MemberSummary = {
  userId: string;
  name: string;
  email: string;
  total: number;
  completed: number;
  inProgress: number;
  paused: number;
  todo: number;
};

type DashboardStats = {
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  pausedTasks: number;
  completedTasks: number;
  carryOverTasks: number;
  completionRate: number;
  memberSummary: MemberSummary[];
};

export function DashboardScreen() {
  const navigation = useNavigation<any>();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = user?.role === "ADMIN";
  const isLeader = user?.role === "LEADER";
  const isMember = user?.role === "MEMBER";

  const fetchStats = useCallback(async () => {
  try {
    const response = await api.get("/dashboard/stats");
    setStats(response.data.stats);
  } catch (error: any) {
    console.log(error);

    if (error?.response?.status === 401) {
      Alert.alert("Session expired", "Please login again.");
      logout();
      return;
    }

    Alert.alert(
      "Error",
      error?.response?.data?.message || "Failed to fetch dashboard stats"
    );
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
}, [logout]);

useFocusEffect(
  useCallback(() => {
    fetchStats();
  }, [fetchStats])
);

  function onRefresh() {
    setRefreshing(true);
    fetchStats();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.title}>Dashboard</Text>

      <Text style={styles.text}>Welcome: {user?.name}</Text>
      <Text style={styles.text}>Role: {user?.role}</Text>

      <View style={styles.roleBox}>
        <Text style={styles.roleTitle}>
          {isAdmin
            ? "Admin Panel"
            : isLeader
            ? "Leader Panel"
            : "Member Panel"}
        </Text>
        <Text style={styles.roleText}>
          {isAdmin
            ? "Full system access."
            : isLeader
            ? "You can manage your assigned members, projects, tasks and reports."
            : "You can view assigned projects, manage your own tasks and view your own reports."}
        </Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.totalTasks ?? 0}</Text>
          <Text style={styles.statLabel}>Total Tasks</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.completedTasks ?? 0}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.inProgressTasks ?? 0}</Text>
          <Text style={styles.statLabel}>In Progress</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.pausedTasks ?? 0}</Text>
          <Text style={styles.statLabel}>Paused</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.todoTasks ?? 0}</Text>
          <Text style={styles.statLabel}>Todo</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.carryOverTasks ?? 0}</Text>
          <Text style={styles.statLabel}>Carry Over</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats?.completionRate ?? 0}%</Text>
          <Text style={styles.statLabel}>Completion</Text>
        </View>
      </View>

      {(isAdmin || isLeader) && stats?.memberSummary?.length ? (
        <>
          <Text style={styles.sectionTitle}>Member Summary</Text>

          {stats.memberSummary.map((member) => (
            <View key={member.userId} style={styles.memberCard}>
              <Text style={styles.memberName}>{member.name}</Text>
              <Text style={styles.text}>{member.email}</Text>
              <Text style={styles.text}>Total: {member.total}</Text>
              <Text style={styles.text}>Done: {member.completed}</Text>
              <Text style={styles.text}>In Progress: {member.inProgress}</Text>
              <Text style={styles.text}>Paused: {member.paused}</Text>
              <Text style={styles.text}>Todo: {member.todo}</Text>
            </View>
          ))}
        </>
      ) : null}

      {isAdmin ? (
        <TouchableOpacity
          style={styles.usersButton}
          onPress={() => navigation.navigate("Users")}
        >
          <Text style={styles.buttonText}>MANAGE USERS</Text>
        </TouchableOpacity>
      ) : null}

      {isLeader ? (
        <TouchableOpacity
          style={styles.usersButton}
          onPress={() => navigation.navigate("Users")}
        >
          <Text style={styles.buttonText}>MY MEMBERS</Text>
        </TouchableOpacity>
      ) : null}

      {(isAdmin || isLeader || isMember) ? (
        <TouchableOpacity
          style={styles.projectsButton}
          onPress={() => navigation.navigate("Projects")}
        >
          <Text style={styles.buttonText}>PROJECTS</Text>
        </TouchableOpacity>
      ) : null}

      {(isAdmin || isLeader || isMember) ? (
        <TouchableOpacity
          style={styles.tasksButton}
          onPress={() => navigation.navigate("Tasks")}
        >
          <Text style={styles.buttonText}>TASKS</Text>
        </TouchableOpacity>
      ) : null}

      {(isAdmin || isLeader) ? (
        <TouchableOpacity
          style={styles.aiButton}
          onPress={() => navigation.navigate("AIGenerateTasks")}
        >
          <Text style={styles.buttonText}>AI TASK GENERATOR</Text>
        </TouchableOpacity>
      ) : null}

      {(isAdmin || isLeader || isMember) ? (
        <TouchableOpacity
          style={styles.reportsButton}
          onPress={() => navigation.navigate("Reports")}
        >
          <Text style={styles.buttonText}>REPORTS</Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.buttonText}>LOGOUT</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#f3f3f3",
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 26,
    marginBottom: 10,
    fontWeight: "bold",
  },
  text: {
    fontSize: 14,
    marginBottom: 4,
  },
  roleBox: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    marginTop: 12,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  roleText: {
    fontSize: 13,
    color: "#555",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 16,
  },
  statCard: {
    backgroundColor: "#fff",
    width: "48%",
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 13,
    color: "#555",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 24,
    marginBottom: 10,
  },
  memberCard: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 10,
  },
  memberName: {
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 4,
  },
  usersButton: {
    backgroundColor: "#4caf50",
    padding: 14,
    borderRadius: 4,
    marginTop: 16,
  },
  projectsButton: {
    backgroundColor: "#ff9800",
    padding: 14,
    borderRadius: 4,
    marginTop: 12,
  },
  tasksButton: {
    backgroundColor: "#9c27b0",
    padding: 14,
    borderRadius: 4,
    marginTop: 12,
  },
  aiButton: {
    backgroundColor: "#673ab7",
    padding: 14,
    borderRadius: 4,
    marginTop: 12,
  },
  reportsButton: {
    backgroundColor: "#607d8b",
    padding: 14,
    borderRadius: 4,
    marginTop: 12,
  },
  logoutButton: {
    backgroundColor: "#2196f3",
    padding: 14,
    borderRadius: 4,
    marginTop: 12,
    marginBottom: 24,
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },
});