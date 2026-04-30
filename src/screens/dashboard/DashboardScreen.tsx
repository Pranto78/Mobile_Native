import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import Svg, { Circle } from "react-native-svg";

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

const COLORS = {
  bg: "#F6F8FC",
  card: "#FFFFFF",
  text: "#0F172A",
  muted: "#64748B",
  border: "#E2E8F0",
  soft: "#F1F5F9",

  primary: "#2563EB",
  primarySoft: "#DBEAFE",

  success: "#16A34A",
  successSoft: "#DCFCE7",

  warning: "#F59E0B",
  warningSoft: "#FEF3C7",

  danger: "#EF4444",
  dangerSoft: "#FEE2E2",

  purple: "#7C3AED",
  purpleSoft: "#EDE9FE",

  dark: "#111827",
};

const EMPTY_STATS: DashboardStats = {
  totalTasks: 0,
  todoTasks: 0,
  inProgressTasks: 0,
  pausedTasks: 0,
  completedTasks: 0,
  carryOverTasks: 0,
  completionRate: 0,
  memberSummary: [],
};

function clampPercent(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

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

function ProgressBar({
  value,
  color = COLORS.primary,
}: {
  value: number;
  color?: string;
}) {
  return (
    <View style={styles.progressTrack}>
      <View
        style={[
          styles.progressFill,
          {
            width: `${clampPercent(value)}%`,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

function DonutChart({ stats }: { stats: DashboardStats }) {
  const size = 168;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    {
      key: "completed",
      label: "Done",
      value: stats.completedTasks,
      color: COLORS.success,
    },
    {
      key: "progress",
      label: "Progress",
      value: stats.inProgressTasks,
      color: COLORS.primary,
    },
    {
      key: "paused",
      label: "Paused",
      value: stats.pausedTasks,
      color: COLORS.warning,
    },
    {
      key: "todo",
      label: "Todo",
      value: stats.todoTasks,
      color: COLORS.purple,
    },
  ];

  const chartTotal = segments.reduce((sum, item) => sum + item.value, 0);
  let offset = 0;

  return (
    <View style={styles.donutSection}>
      <View style={styles.donutWrap}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={COLORS.soft}
            strokeWidth={strokeWidth}
            fill="transparent"
          />

          {chartTotal > 0 &&
            segments.map((item) => {
              if (item.value <= 0) {
                return null;
              }

              const dashLength = (item.value / chartTotal) * circumference;
              const dashOffset = -offset;
              offset += dashLength;

              return (
                <Circle
                  key={item.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  fill="transparent"
                  strokeLinecap="round"
                  strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                  strokeDashoffset={dashOffset}
                  originX={size / 2}
                  originY={size / 2}
                  rotation="-90"
                />
              );
            })}
        </Svg>

        <View style={styles.donutCenter}>
          <Text style={styles.donutValue}>{clampPercent(stats.completionRate)}%</Text>
          <Text style={styles.donutText}>done</Text>
        </View>
      </View>

      <View style={styles.legendGrid}>
        {segments.map((item) => (
          <View key={item.key} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={styles.legendLabel}>{item.label}</Text>
            <Text style={styles.legendValue}>{item.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function StatCard({
  title,
  value,
  caption,
  color,
  bg,
}: {
  title: string;
  value: number | string;
  caption: string;
  color: string;
  bg: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <View style={[styles.statIconInner, { backgroundColor: color }]} />
      </View>

      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statCaption}>{caption}</Text>
    </View>
  );
}

function ActionCard({
  title,
  caption,
  onPress,
}: {
  title: string;
  caption: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity activeOpacity={0.85} style={styles.actionCard} onPress={onPress}>
      <View style={styles.actionTextWrap}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionCaption}>{caption}</Text>
      </View>

      <View style={styles.actionArrowCircle}>
        <Text style={styles.actionArrow}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

function DistributionGraph({ stats }: { stats: DashboardStats }) {
  const items = [
    {
      label: "Done",
      value: stats.completedTasks,
      color: COLORS.success,
    },
    {
      label: "Prog",
      value: stats.inProgressTasks,
      color: COLORS.primary,
    },
    {
      label: "Pause",
      value: stats.pausedTasks,
      color: COLORS.warning,
    },
    {
      label: "Todo",
      value: stats.todoTasks,
      color: COLORS.purple,
    },
    {
      label: "Carry",
      value: stats.carryOverTasks,
      color: COLORS.danger,
    },
  ];

  const maxValue = Math.max(...items.map((item) => item.value), 1);

  return (
    <View style={styles.graphCard}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardTitle}>Task distribution</Text>
          <Text style={styles.cardSubtitle}>Current workload by status</Text>
        </View>
      </View>

      <View style={styles.barGraph}>
        {items.map((item) => {
          const height = Math.max(10, (item.value / maxValue) * 96);

          return (
            <View key={item.label} style={styles.barItem}>
              <Text style={styles.barValue}>{item.value}</Text>

              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height,
                      backgroundColor: item.color,
                    },
                  ]}
                />
              </View>

              <Text style={styles.barLabel}>{item.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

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

  const dashboardStats = stats ?? EMPTY_STATS;

  const roleTitle = useMemo(() => {
    if (isAdmin) {
      return "Admin Dashboard";
    }

    if (isLeader) {
      return "Leader Dashboard";
    }

    return "Member Dashboard";
  }, [isAdmin, isLeader]);

  const roleDescription = useMemo(() => {
    if (isAdmin) {
      return "Full system access for users, projects, tasks, reports and AI tools.";
    }

    if (isLeader) {
      return "Manage assigned members, projects, tasks and team reports.";
    }

    return "Track your assigned projects, own tasks and daily reports.";
  }, [isAdmin, isLeader]);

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

  function confirmLogout() {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: logout,
      },
    ]);
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.eyebrow}>Team Report Manager</Text>
            <Text style={styles.title}>{roleTitle}</Text>
            <Text style={styles.subtitle}>
              Welcome back{user?.name ? `, ${user.name}` : ""}.
            </Text>
          </View>

          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{user?.role}</Text>
          </View>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.decorCircleOne} />
          <View style={styles.decorCircleTwo} />

          <View style={styles.heroContent}>
            <Text style={styles.heroLabel}>Overall completion</Text>
            <Text style={styles.heroValue}>
              {clampPercent(dashboardStats.completionRate)}%
            </Text>
            <Text style={styles.heroText}>
              {dashboardStats.completedTasks} completed from{" "}
              {dashboardStats.totalTasks} total tasks.
            </Text>

            <View style={styles.heroProgressWrap}>
              <ProgressBar value={dashboardStats.completionRate} color={COLORS.success} />
            </View>
          </View>
        </View>

        <View style={styles.roleInfoCard}>
          <View style={styles.roleInfoTop}>
            <Text style={styles.roleInfoTitle}>{roleTitle}</Text>
            <Text style={styles.roleInfoPill}>{user?.role}</Text>
          </View>
          <Text style={styles.roleInfoText}>{roleDescription}</Text>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>Progress overview</Text>
              <Text style={styles.cardSubtitle}>Donut chart by task status</Text>
            </View>
          </View>

          <DonutChart stats={dashboardStats} />
        </View>

        <DistributionGraph stats={dashboardStats} />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Task summary</Text>
          <Text style={styles.sectionSubtitle}>Quick status cards</Text>
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            title="Total Tasks"
            value={dashboardStats.totalTasks}
            caption="All visible tasks"
            color={COLORS.dark}
            bg={COLORS.soft}
          />

          <StatCard
            title="Completed"
            value={dashboardStats.completedTasks}
            caption="Finished work"
            color={COLORS.success}
            bg={COLORS.successSoft}
          />

          <StatCard
            title="In Progress"
            value={dashboardStats.inProgressTasks}
            caption="Currently active"
            color={COLORS.primary}
            bg={COLORS.primarySoft}
          />

          <StatCard
            title="Paused"
            value={dashboardStats.pausedTasks}
            caption="Temporarily held"
            color={COLORS.warning}
            bg={COLORS.warningSoft}
          />

          <StatCard
            title="Todo"
            value={dashboardStats.todoTasks}
            caption="Not started yet"
            color={COLORS.purple}
            bg={COLORS.purpleSoft}
          />

          <StatCard
            title="Carry Over"
            value={dashboardStats.carryOverTasks}
            caption="Moved forward"
            color={COLORS.danger}
            bg={COLORS.dangerSoft}
          />
        </View>

        {(isAdmin || isLeader) && dashboardStats.memberSummary?.length ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Member summary</Text>
              <Text style={styles.sectionSubtitle}>Team progress snapshot</Text>
            </View>

            <View style={styles.memberList}>
              {dashboardStats.memberSummary.map((member) => {
                const rate =
                  member.total > 0
                    ? clampPercent((member.completed / member.total) * 100)
                    : 0;

                return (
                  <View key={member.userId} style={styles.memberCard}>
                    <View style={styles.memberTop}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{getInitials(member.name)}</Text>
                      </View>

                      <View style={styles.memberInfo}>
                        <Text style={styles.memberName}>{member.name}</Text>
                        <Text style={styles.memberEmail}>{member.email}</Text>
                      </View>

                      <View style={styles.memberRatePill}>
                        <Text style={styles.memberRateText}>{rate}%</Text>
                      </View>
                    </View>

                    <View style={styles.memberStatsRow}>
                      <Text style={styles.memberSmallText}>{member.completed} done</Text>
                      <Text style={styles.memberSmallText}>{member.total} total</Text>
                    </View>

                    <ProgressBar value={rate} color={COLORS.success} />

                    <View style={styles.memberChipRow}>
                      <View style={styles.memberChip}>
                        <Text style={styles.memberChipText}>Todo {member.todo}</Text>
                      </View>
                      <View style={styles.memberChip}>
                        <Text style={styles.memberChipText}>
                          Progress {member.inProgress}
                        </Text>
                      </View>
                      <View style={styles.memberChip}>
                        <Text style={styles.memberChipText}>Paused {member.paused}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick actions</Text>
          <Text style={styles.sectionSubtitle}>Role based navigation</Text>
        </View>

        <View style={styles.actionList}>
          {isAdmin ? (
            <ActionCard
              title="Manage Users"
              caption="Create and manage leaders or members"
              onPress={() => navigation.navigate("Users")}
            />
          ) : null}

          {isLeader ? (
            <ActionCard
              title="My Members"
              caption="View your assigned members"
              onPress={() => navigation.navigate("Users")}
            />
          ) : null}

          {isAdmin || isLeader || isMember ? (
            <ActionCard
              title="Projects"
              caption="View assigned and active projects"
              onPress={() => navigation.navigate("Projects")}
            />
          ) : null}

          {isAdmin || isLeader || isMember ? (
            <ActionCard
              title="Tasks"
              caption="Manage daily work and status flow"
              onPress={() => navigation.navigate("Tasks")}
            />
          ) : null}

          {isAdmin || isLeader ? (
            <ActionCard
              title="AI Task Generator"
              caption="Generate task lists using AI"
              onPress={() => navigation.navigate("AIGenerateTasks")}
            />
          ) : null}

          {isAdmin || isLeader || isMember ? (
            <ActionCard
              title="Reports"
              caption="View and share daily reports"
              onPress={() => navigation.navigate("Reports")}
            />
          ) : null}

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.logoutButton}
            onPress={confirmLogout}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    padding: 18,
    paddingBottom: 32,
    backgroundColor: COLORS.bg,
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
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 12,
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
    marginTop: 6,
    lineHeight: 20,
  },
  roleBadge: {
    backgroundColor: COLORS.dark,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  roleBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  heroCard: {
    backgroundColor: COLORS.dark,
    borderRadius: 30,
    padding: 22,
    overflow: "hidden",
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  decorCircleOne: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(37, 99, 235, 0.32)",
    right: -42,
    top: -48,
  },
  decorCircleTwo: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(22, 163, 74, 0.22)",
    right: 54,
    bottom: -56,
  },
  heroContent: {
    position: "relative",
    zIndex: 2,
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
    fontSize: 54,
    fontWeight: "900",
    letterSpacing: -1.5,
    marginTop: 8,
  },
  heroText: {
    color: "#CBD5E1",
    fontSize: 14,
    lineHeight: 21,
    maxWidth: 260,
  },
  heroProgressWrap: {
    marginTop: 18,
  },

  roleInfoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  roleInfoTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  roleInfoTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
  },
  roleInfoPill: {
    backgroundColor: COLORS.primarySoft,
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "900",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: "hidden",
  },
  roleInfoText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    fontWeight: "600",
  },

  chartCard: {
    backgroundColor: COLORS.card,
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  cardHeader: {
    marginBottom: 16,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 3,
    fontWeight: "600",
  },

  donutSection: {
    alignItems: "center",
  },
  donutWrap: {
    width: 168,
    height: 168,
    alignItems: "center",
    justifyContent: "center",
  },
  donutCenter: {
    position: "absolute",
    alignItems: "center",
  },
  donutValue: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: "900",
  },
  donutText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2,
  },
  legendGrid: {
    width: "100%",
    marginTop: 18,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  legendItem: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.soft,
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    marginRight: 8,
  },
  legendLabel: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  legendValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "900",
  },

  graphCard: {
    backgroundColor: COLORS.card,
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  barGraph: {
    height: 150,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  barItem: {
    flex: 1,
    alignItems: "center",
  },
  barValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 6,
  },
  barTrack: {
    height: 100,
    width: 22,
    backgroundColor: COLORS.soft,
    borderRadius: 999,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: {
    width: "100%",
    borderRadius: 999,
  },
  barLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 8,
  },

  sectionHeader: {
    marginTop: 10,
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

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: "48%",
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    minHeight: 144,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  statIconInner: {
    width: 14,
    height: 14,
    borderRadius: 999,
  },
  statValue: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  statTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 4,
  },
  statCaption: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
    fontWeight: "600",
  },

  progressTrack: {
    height: 10,
    backgroundColor: COLORS.soft,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },

  memberList: {
    marginBottom: 4,
  },
  memberCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  memberTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 17,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
  },
  memberEmail: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  memberRatePill: {
    backgroundColor: COLORS.successSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  memberRateText: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: "900",
  },
  memberStatsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
    marginBottom: 8,
  },
  memberSmallText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  memberChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
  },
  memberChip: {
    backgroundColor: COLORS.soft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  memberChipText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "800",
  },

  actionList: {
    marginBottom: 10,
  },
  actionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  actionTextWrap: {
    flex: 1,
  },
  actionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
  },
  actionCaption: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 3,
  },
  actionArrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  actionArrow: {
    color: COLORS.primary,
    fontSize: 27,
    fontWeight: "600",
    marginTop: -2,
  },
  logoutButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  logoutText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  bottomSpace: {
    height: 20,
  },
});