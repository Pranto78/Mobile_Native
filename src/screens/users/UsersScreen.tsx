import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";

import { api } from "../../api/client";
import { useAuthStore } from "../../store/auth.store";

type UserRole = "ADMIN" | "LEADER" | "MEMBER";

type User = {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  leader?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  } | null;
};

const COLORS = {
  bg: "#F6F8FC",
  card: "#FFFFFF",
  text: "#0F172A",
  muted: "#64748B",
  border: "#E2E8F0",
  soft: "#F8FAFC",

  primary: "#2563EB",
  primarySoft: "#DBEAFE",

  success: "#16A34A",
  successSoft: "#DCFCE7",

  warning: "#F59E0B",
  warningSoft: "#FEF3C7",

  danger: "#DC2626",
  dangerSoft: "#FEE2E2",

  purple: "#7C3AED",
  purpleSoft: "#EDE9FE",

  dark: "#111827",
};

function getInitials(name?: string) {
  if (!name) {
    return "U";
  }

  const parts = name.trim().split(" ");

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getRoleMeta(role: UserRole) {
  if (role === "ADMIN") {
    return {
      label: "Admin",
      bg: COLORS.dangerSoft,
      color: COLORS.danger,
    };
  }

  if (role === "LEADER") {
    return {
      label: "Leader",
      bg: COLORS.primarySoft,
      color: COLORS.primary,
    };
  }

  return {
    label: "Member",
    bg: COLORS.successSoft,
    color: COLORS.success,
  };
}

function UserCard({ item }: { item: User }) {
  const roleMeta = getRoleMeta(item.role);

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
        </View>

        <View style={styles.userInfo}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.email}>{item.email}</Text>
        </View>

        <View style={[styles.roleBadge, { backgroundColor: roleMeta.bg }]}>
          <Text style={[styles.roleBadgeText, { color: roleMeta.color }]}>
            {roleMeta.label}
          </Text>
        </View>
      </View>

      {item.leader ? (
        <View style={styles.leaderBox}>
          <Text style={styles.leaderLabel}>Assigned Leader</Text>
          <Text style={styles.leaderName}>{item.leader.name}</Text>
          <Text style={styles.leaderEmail}>{item.leader.email}</Text>
        </View>
      ) : (
        <View style={styles.noLeaderBox}>
          <Text style={styles.noLeaderText}>
            {item.role === "MEMBER"
              ? "No leader assigned"
              : "Leader assignment not required"}
          </Text>
        </View>
      )}
    </View>
  );
}

export function UsersScreen() {
  const navigation = useNavigation<any>();
  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = authUser?.role === "ADMIN";
  const isLeader = authUser?.role === "LEADER";

  const title = useMemo(() => {
    if (isAdmin) {
      return "User Management";
    }

    if (isLeader) {
      return "My Members";
    }

    return "Users";
  }, [isAdmin, isLeader]);

  const subtitle = useMemo(() => {
    if (isAdmin) {
      return "Create and manage leaders and members across the system.";
    }

    if (isLeader) {
      return "View the members assigned to your team.";
    }

    return "Members cannot access user management.";
  }, [isAdmin, isLeader]);

  const summary = useMemo(() => {
    const admins = users.filter((user) => user.role === "ADMIN").length;
    const leaders = users.filter((user) => user.role === "LEADER").length;
    const members = users.filter((user) => user.role === "MEMBER").length;

    return {
      total: users.length,
      admins,
      leaders,
      members,
    };
  }, [users]);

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
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.accessContainer}>
          <View style={styles.accessIcon}>
            <Text style={styles.accessIconText}>!</Text>
          </View>

          <Text style={styles.accessTitle}>Access denied</Text>
          <Text style={styles.accessText}>
            Members cannot access user management. You can still manage your own
            tasks, projects and reports from the dashboard.
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.backHomeButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backHomeButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading users...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <View style={styles.headerTextWrap}>
                <Text style={styles.eyebrow}>
                  {isAdmin ? "Admin panel" : "Leader panel"}
                </Text>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
              </View>
            </View>

            <View style={styles.heroCard}>
              <View>
                <Text style={styles.heroLabel}>
                  {isAdmin ? "System users" : "Assigned members"}
                </Text>
                <Text style={styles.heroValue}>{summary.total}</Text>
                <Text style={styles.heroText}>
                  {isAdmin
                    ? "Total accounts available in the system."
                    : "Members currently assigned to you."}
                </Text>
              </View>

              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>{authUser?.role}</Text>
              </View>
            </View>

            {isAdmin ? (
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>{summary.admins}</Text>
                  <Text style={styles.summaryLabel}>Admins</Text>
                </View>

                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>{summary.leaders}</Text>
                  <Text style={styles.summaryLabel}>Leaders</Text>
                </View>

                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>{summary.members}</Text>
                  <Text style={styles.summaryLabel}>Members</Text>
                </View>
              </View>
            ) : null}

            {isAdmin ? (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.createButton}
                onPress={() => navigation.navigate("CreateUser")}
              >
                <View>
                  <Text style={styles.createButtonText}>Create User</Text>
                  <Text style={styles.createButtonSubtext}>
                    Add a new leader or member
                  </Text>
                </View>

                <View style={styles.createIcon}>
                  <Text style={styles.createIconText}>+</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>Leader view</Text>
                <Text style={styles.infoText}>
                  Showing your assigned members only. User creation is available
                  to admins.
                </Text>
              </View>
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {isAdmin ? "All users" : "Members"}
              </Text>
              <Text style={styles.sectionSubtitle}>
                Pull down to refresh the latest list.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {isLeader ? "No assigned members found" : "No users found"}
            </Text>
            <Text style={styles.emptyText}>
              {isLeader
                ? "Assigned members will appear here once the admin links them to your account."
                : "Create a new leader or member to get started."}
            </Text>
          </View>
        }
        renderItem={({ item }) => <UserCard item={item} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  listContent: {
    padding: 18,
    paddingBottom: 32,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.bg,
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.muted,
    fontSize: 14,
    fontWeight: "700",
  },

  header: {
    marginBottom: 16,
  },
  headerTextWrap: {
    flex: 1,
  },
  eyebrow: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  title: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.8,
    marginTop: 5,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    marginTop: 6,
  },

  heroCard: {
    backgroundColor: COLORS.dark,
    borderRadius: 28,
    padding: 20,
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  heroLabel: {
    color: "#BFDBFE",
    fontSize: 13,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heroValue: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "900",
    letterSpacing: -1.2,
    marginTop: 6,
  },
  heroText: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    maxWidth: 230,
  },
  heroBadge: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  heroBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  summaryGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  summaryCard: {
    width: "31.5%",
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: "900",
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 4,
  },

  createButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    padding: 16,
    marginBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: COLORS.primary,
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  createButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
  createButtonSubtext: {
    color: "#DBEAFE",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  createIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  createIconText: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "700",
    marginTop: -2,
  },

  infoBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 20,
    padding: 15,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  infoTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  infoText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    marginTop: 4,
  },

  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "900",
  },
  userInfo: {
    flex: 1,
  },
  name: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
  },
  email: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },
  roleBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 10,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  leaderBox: {
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 13,
    marginTop: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  leaderLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  leaderName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "900",
  },
  leaderEmail: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  noLeaderBox: {
    backgroundColor: COLORS.soft,
    borderRadius: 16,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noLeaderText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
  },

  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    marginTop: 10,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "900",
    textAlign: "center",
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 6,
  },

  accessContainer: {
    flex: 1,
    padding: 24,
    backgroundColor: COLORS.bg,
    justifyContent: "center",
    alignItems: "center",
  },
  accessIcon: {
    width: 68,
    height: 68,
    borderRadius: 24,
    backgroundColor: COLORS.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  accessIconText: {
    color: COLORS.danger,
    fontSize: 32,
    fontWeight: "900",
  },
  accessTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: "900",
    marginBottom: 8,
  },
  accessText: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 20,
  },
  backHomeButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 18,
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  backHomeButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },
});