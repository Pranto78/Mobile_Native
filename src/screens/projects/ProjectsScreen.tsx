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

function UserChip({ user }: { user: UserMini }) {
  return (
    <View style={styles.userChip}>
      <View style={styles.userChipAvatar}>
        <Text style={styles.userChipAvatarText}>{getInitials(user.name)}</Text>
      </View>
      <Text style={styles.userChipText} numberOfLines={1}>
        {user.name}
      </Text>
    </View>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const leaders = project.assignedLeaders || [];
  const members = project.assignedMembers || [];

  const isActive = project.status === "ACTIVE";

  return (
    <View style={styles.projectCard}>
      <View style={styles.projectTop}>
        <View style={styles.projectIcon}>
          <Text style={styles.projectIconText}>
            {project.name?.slice(0, 2).toUpperCase() || "PR"}
          </Text>
        </View>

        <View style={styles.projectTitleWrap}>
          <Text style={styles.projectName}>{project.name}</Text>

          {project.createdBy ? (
            <Text style={styles.projectMeta}>Created by {project.createdBy.name}</Text>
          ) : (
            <Text style={styles.projectMeta}>Project workspace</Text>
          )}
        </View>

        <View
          style={[
            styles.statusBadge,
            isActive ? styles.activeBadge : styles.archivedBadge,
          ]}
        >
          <Text
            style={[
              styles.statusBadgeText,
              isActive ? styles.activeBadgeText : styles.archivedBadgeText,
            ]}
          >
            {project.status}
          </Text>
        </View>
      </View>

      {project.description ? (
        <Text style={styles.description}>{project.description}</Text>
      ) : (
        <Text style={styles.descriptionMuted}>No description added.</Text>
      )}

      <View style={styles.projectInfoRow}>
        <View
          style={[
            styles.visibilityPill,
            project.isVisible ? styles.visiblePill : styles.hiddenPill,
          ]}
        >
          <Text
            style={[
              styles.visibilityPillText,
              project.isVisible ? styles.visiblePillText : styles.hiddenPillText,
            ]}
          >
            {project.isVisible ? "Visible" : "Hidden"}
          </Text>
        </View>

        <View style={styles.countPill}>
          <Text style={styles.countPillText}>
            {leaders.length} leaders • {members.length} members
          </Text>
        </View>
      </View>

      <View style={styles.assignmentBox}>
        <Text style={styles.assignmentTitle}>Leaders</Text>

        {leaders.length > 0 ? (
          <View style={styles.chipWrap}>
            {leaders.map((leader) => (
              <UserChip key={leader._id} user={leader} />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyAssignmentText}>No leaders assigned.</Text>
        )}
      </View>

      <View style={styles.assignmentBox}>
        <Text style={styles.assignmentTitle}>Members</Text>

        {members.length > 0 ? (
          <View style={styles.chipWrap}>
            {members.map((member) => (
              <UserChip key={member._id} user={member} />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyAssignmentText}>No members assigned.</Text>
        )}
      </View>
    </View>
  );
}

export function ProjectsScreen() {
  const navigation = useNavigation<any>();

  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const canCreateProject =
    authUser?.role === "ADMIN" || authUser?.role === "LEADER";

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const summary = useMemo(() => {
    const active = projects.filter((project) => project.status === "ACTIVE").length;
    const archived = projects.filter(
      (project) => project.status === "ARCHIVED"
    ).length;
    const visible = projects.filter((project) => project.isVisible).length;

    return {
      total: projects.length,
      active,
      archived,
      visible,
    };
  }, [projects]);

  const fetchProjects = useCallback(async () => {
    try {
      const response = await api.get("/projects");
      setProjects(response.data.projects || []);
    } catch (error: any) {
      if (error?.response?.status === 401) {
        Alert.alert("Session expired", "Please login again.");
        logout();
        return;
      }

      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to fetch projects"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [logout]);

  useFocusEffect(
    useCallback(() => {
      fetchProjects();
    }, [fetchProjects])
  );

  function onRefresh() {
    setRefreshing(true);
    fetchProjects();
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading projects...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <FlatList
        data={projects}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <ProjectCard project={item} />}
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
              <Text style={styles.eyebrow}>Project workspace</Text>
              <Text style={styles.title}>Projects</Text>
              <Text style={styles.subtitle}>
                {canCreateProject
                  ? "Create projects, assign users and manage visibility."
                  : "View projects assigned to your account."}
              </Text>
            </View>

            <View style={styles.heroCard}>
              <View>
                <Text style={styles.heroLabel}>Total projects</Text>
                <Text style={styles.heroValue}>{summary.total}</Text>
                <Text style={styles.heroText}>
                  {summary.active} active • {summary.visible} visible
                </Text>
              </View>

              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>{authUser?.role}</Text>
              </View>
            </View>

            <View style={styles.summaryGrid}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryValue}>{summary.active}</Text>
                <Text style={styles.summaryLabel}>Active</Text>
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryValue}>{summary.archived}</Text>
                <Text style={styles.summaryLabel}>Archived</Text>
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryValue}>{summary.visible}</Text>
                <Text style={styles.summaryLabel}>Visible</Text>
              </View>
            </View>

            {canCreateProject ? (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.createButton}
                onPress={() => navigation.navigate("CreateProject")}
              >
                <View>
                  <Text style={styles.createButtonText}>Create Project</Text>
                  <Text style={styles.createButtonSubtext}>
                    Add project and assign team members
                  </Text>
                </View>

                <View style={styles.createIcon}>
                  <Text style={styles.createIconText}>+</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>Member view</Text>
                <Text style={styles.infoText}>
                  Showing your assigned projects only. Project creation is
                  available to admins and leaders.
                </Text>
              </View>
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Project list</Text>
              <Text style={styles.sectionSubtitle}>
                Pull down to refresh latest project data.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>P</Text>
            </View>
            <Text style={styles.emptyTitle}>No projects found</Text>
            <Text style={styles.emptyText}>
              {canCreateProject
                ? "Create your first project and assign leaders or members."
                : "Assigned projects will appear here once available."}
            </Text>
          </View>
        }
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
    paddingBottom: 34,
    backgroundColor: COLORS.bg,
  },

  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 10,
  },

  header: {
    marginBottom: 18,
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
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: -0.8,
    marginTop: 5,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 21,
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
    fontSize: 50,
    fontWeight: "900",
    letterSpacing: -1.2,
    marginTop: 6,
  },
  heroText: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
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

  projectCard: {
    backgroundColor: COLORS.card,
    borderRadius: 26,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  projectTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  projectIcon: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  projectIconText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "900",
  },
  projectTitleWrap: {
    flex: 1,
  },
  projectName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "900",
  },
  projectMeta: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },

  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginLeft: 8,
  },
  activeBadge: {
    backgroundColor: COLORS.successSoft,
  },
  archivedBadge: {
    backgroundColor: COLORS.warningSoft,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  activeBadgeText: {
    color: COLORS.success,
  },
  archivedBadgeText: {
    color: COLORS.warning,
  },

  description: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
    marginTop: 14,
  },
  descriptionMuted: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
    marginTop: 14,
  },

  projectInfoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 14,
  },
  visibilityPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  visiblePill: {
    backgroundColor: COLORS.successSoft,
  },
  hiddenPill: {
    backgroundColor: COLORS.warningSoft,
  },
  visibilityPillText: {
    fontSize: 11,
    fontWeight: "900",
  },
  visiblePillText: {
    color: COLORS.success,
  },
  hiddenPillText: {
    color: COLORS.warning,
  },
  countPill: {
    backgroundColor: COLORS.soft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 8,
  },
  countPillText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "900",
  },

  assignmentBox: {
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 13,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  assignmentTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 10,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  userChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 10,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: "100%",
  },
  userChipAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  userChipAvatarText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: "900",
  },
  userChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "800",
    maxWidth: 150,
  },
  emptyAssignmentText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
  },

  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 26,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    marginTop: 8,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyIconText: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: "900",
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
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
});