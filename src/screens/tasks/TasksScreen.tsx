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

type TaskStatus = "TODO" | "IN_PROGRESS" | "PAUSE" | "DONE";

type Task = {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  timeSpentSeconds: number;
  currentStartedAt?: string | null;
  isLocked: boolean;
  carryOverFrom?: string | null;
  project?: {
    _id: string;
    name: string;
  };
  assignedTo?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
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

  cyan: "#0891B2",
  cyanSoft: "#CFFAFE",

  dark: "#111827",
};

function formatSeconds(totalSeconds: number) {
  const safeSeconds = Number.isFinite(totalSeconds) ? totalSeconds : 0;
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
}

function getNextStatuses(status: TaskStatus): TaskStatus[] {
  if (status === "TODO") return ["IN_PROGRESS"];
  if (status === "IN_PROGRESS") return ["PAUSE", "DONE"];
  if (status === "PAUSE") return ["IN_PROGRESS", "DONE"];
  return [];
}

function formatStatus(status: TaskStatus) {
  if (status === "TODO") return "Todo";
  if (status === "IN_PROGRESS") return "In Progress";
  if (status === "PAUSE") return "Paused";
  return "Done";
}

function getStatusMeta(status: TaskStatus) {
  if (status === "DONE") {
    return {
      bg: COLORS.successSoft,
      color: COLORS.success,
    };
  }

  if (status === "IN_PROGRESS") {
    return {
      bg: COLORS.primarySoft,
      color: COLORS.primary,
    };
  }

  if (status === "PAUSE") {
    return {
      bg: COLORS.warningSoft,
      color: COLORS.warning,
    };
  }

  return {
    bg: COLORS.purpleSoft,
    color: COLORS.purple,
  };
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "primary" | "success" | "warning" | "danger" | "purple";
}) {
  const meta = {
    primary: {
      bg: COLORS.primarySoft,
      color: COLORS.primary,
    },
    success: {
      bg: COLORS.successSoft,
      color: COLORS.success,
    },
    warning: {
      bg: COLORS.warningSoft,
      color: COLORS.warning,
    },
    danger: {
      bg: COLORS.dangerSoft,
      color: COLORS.danger,
    },
    purple: {
      bg: COLORS.purpleSoft,
      color: COLORS.purple,
    },
  }[tone];

  return (
    <View style={styles.summaryCard}>
      <View style={[styles.summaryIcon, { backgroundColor: meta.bg }]}>
        <View style={[styles.summaryDot, { backgroundColor: meta.color }]} />
      </View>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const meta = getStatusMeta(status);

  return (
    <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
      <Text style={[styles.statusBadgeText, { color: meta.color }]}>
        {formatStatus(status)}
      </Text>
    </View>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function TaskCard({
  task,
  updatingId,
  onUpdateStatus,
  onCarryOver,
}: {
  task: Task;
  updatingId: string | null;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onCarryOver: (task: Task) => void;
}) {
  const nextStatuses = getNextStatuses(task.status);
  const canCarryOver = !task.isLocked && task.status !== "DONE";
  const isUpdating = updatingId === task._id;

  return (
    <View style={styles.taskCard}>
      <View style={styles.taskTop}>
        <View style={styles.taskIcon}>
          <Text style={styles.taskIconText}>
            {task.title?.slice(0, 2).toUpperCase() || "TK"}
          </Text>
        </View>

        <View style={styles.taskTitleWrap}>
          <Text style={styles.taskTitle}>{task.title}</Text>
          <Text style={styles.taskMeta}>
            {task.project?.name || "No project"} •{" "}
            {task.assignedTo?.name || "Unassigned"}
          </Text>
        </View>
      </View>

      {task.description ? (
        <Text style={styles.description}>{task.description}</Text>
      ) : (
        <Text style={styles.descriptionMuted}>No description added.</Text>
      )}

      <View style={styles.badgeRow}>
        <StatusBadge status={task.status} />

        {task.currentStartedAt ? (
          <View style={styles.runningBadge}>
            <Text style={styles.runningBadgeText}>Timer Running</Text>
          </View>
        ) : null}

        {task.isLocked ? (
          <View style={styles.lockedBadge}>
            <Text style={styles.lockedBadgeText}>Locked</Text>
          </View>
        ) : null}

        {task.carryOverFrom ? (
          <View style={styles.carryBadge}>
            <Text style={styles.carryBadgeText}>Carry Over</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.detailBox}>
        <InfoRow label="Project" value={task.project?.name || "N/A"} />
        <InfoRow label="Assigned to" value={task.assignedTo?.name || "N/A"} />
        <InfoRow
          label="Time spent"
          value={formatSeconds(task.timeSpentSeconds || 0)}
        />
      </View>

      {task.isLocked ? (
        <View style={styles.warningBox}>
          <Text style={styles.warningTitle}>Original task locked</Text>
          <Text style={styles.warningText}>
            This task was locked after carry-over. Continue work from the new
            copied task.
          </Text>
        </View>
      ) : null}

      {task.status === "DONE" ? (
        <View style={styles.doneBox}>
          <Text style={styles.doneTitle}>Completed</Text>
          <Text style={styles.doneText}>This task is finished.</Text>
        </View>
      ) : null}

      {!task.isLocked && nextStatuses.length > 0 ? (
        <View style={styles.actionSection}>
          <Text style={styles.actionLabel}>Update status</Text>

          <View style={styles.statusActionRow}>
            {nextStatuses.map((status) => {
              const meta = getStatusMeta(status);

              return (
                <TouchableOpacity
                  key={status}
                  activeOpacity={0.85}
                  style={[
                    styles.statusButton,
                    { backgroundColor: meta.color },
                    isUpdating && styles.disabledButton,
                  ]}
                  disabled={isUpdating}
                  onPress={() => onUpdateStatus(task._id, status)}
                >
                  <Text style={styles.statusButtonText}>
                    {isUpdating ? "Updating..." : formatStatus(status)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {canCarryOver ? (
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.carryOverButton, isUpdating && styles.disabledButton]}
          disabled={isUpdating}
          onPress={() => onCarryOver(task)}
        >
          <Text style={styles.carryOverButtonText}>
            {isUpdating ? "Processing..." : "Carry Over Task"}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function TasksScreen() {
  const navigation = useNavigation<any>();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const summary = useMemo(() => {
    return {
      total: tasks.length,
      todo: tasks.filter((task) => task.status === "TODO").length,
      inProgress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
      paused: tasks.filter((task) => task.status === "PAUSE").length,
      done: tasks.filter((task) => task.status === "DONE").length,
      carryOver: tasks.filter((task) => !!task.carryOverFrom).length,
      locked: tasks.filter((task) => task.isLocked).length,
    };
  }, [tasks]);

  const completionRate = useMemo(() => {
    if (summary.total === 0) {
      return 0;
    }

    return Math.round((summary.done / summary.total) * 100);
  }, [summary.done, summary.total]);

  const fetchTasks = useCallback(async () => {
    try {
      const response = await api.get("/tasks");
      setTasks(response.data.tasks || []);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to fetch tasks"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchTasks();
    }, [fetchTasks])
  );

  function onRefresh() {
    setRefreshing(true);
    fetchTasks();
  }

  async function updateStatus(taskId: string, status: TaskStatus) {
    try {
      setUpdatingId(taskId);

      await api.patch(`/tasks/${taskId}/status`, {
        status,
      });

      await fetchTasks();
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to update status"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function handleCarryOver(task: Task) {
    Alert.alert(
      "Carry Over Task",
      "This will lock the original task and create a new TODO task for today.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Carry Over",
          onPress: async () => {
            try {
              setUpdatingId(task._id);

              await api.post(`/tasks/${task._id}/carry-over`);

              Alert.alert("Success", "Task carried over successfully.");
              await fetchTasks();
            } catch (error: any) {
              Alert.alert(
                "Error",
                error?.response?.data?.message || "Failed to carry over task"
              );
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading tasks...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <FlatList
        data={tasks}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            updatingId={updatingId}
            onUpdateStatus={updateStatus}
            onCarryOver={handleCarryOver}
          />
        )}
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
              <Text style={styles.eyebrow}>Daily work tracker</Text>
              <Text style={styles.screenTitle}>Tasks</Text>
              <Text style={styles.subtitle}>
                Manage task status flow, timers, completion and carry-over work.
              </Text>
            </View>

            <View style={styles.heroCard}>
              <View>
                <Text style={styles.heroLabel}>Completion</Text>
                <Text style={styles.heroValue}>{completionRate}%</Text>
                <Text style={styles.heroText}>
                  {summary.done} done from {summary.total} total tasks
                </Text>
              </View>

              <View style={styles.heroProgressCircle}>
                <Text style={styles.heroProgressText}>{summary.inProgress}</Text>
                <Text style={styles.heroProgressLabel}>active</Text>
              </View>
            </View>

            <View style={styles.summaryGrid}>
              <SummaryCard label="Todo" value={summary.todo} tone="purple" />
              <SummaryCard
                label="Progress"
                value={summary.inProgress}
                tone="primary"
              />
              <SummaryCard label="Paused" value={summary.paused} tone="warning" />
              <SummaryCard label="Done" value={summary.done} tone="success" />
              <SummaryCard
                label="Carry Over"
                value={summary.carryOver}
                tone="danger"
              />
              <SummaryCard label="Locked" value={summary.locked} tone="danger" />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.createButton}
              onPress={() => navigation.navigate("CreateTask")}
            >
              <View>
                <Text style={styles.createButtonText}>Create Task</Text>
                <Text style={styles.createButtonSubtext}>
                  Add a new task and assign it to a project
                </Text>
              </View>

              <View style={styles.createIcon}>
                <Text style={styles.createIconText}>+</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Task list</Text>
              <Text style={styles.sectionSubtitle}>
                Pull down to refresh latest task updates.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>T</Text>
            </View>
            <Text style={styles.emptyTitle}>No tasks found</Text>
            <Text style={styles.emptyText}>
              Create your first task and start tracking progress.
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
  screenTitle: {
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
    alignItems: "center",
    justifyContent: "space-between",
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
  heroProgressCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  heroProgressText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
  },
  heroProgressLabel: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 1,
  },

  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  summaryCard: {
    width: "48%",
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    minHeight: 128,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  summaryDot: {
    width: 13,
    height: 13,
    borderRadius: 999,
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 13,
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

  taskCard: {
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
  taskTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  taskIcon: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  taskIconText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "900",
  },
  taskTitleWrap: {
    flex: 1,
  },
  taskTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "900",
  },
  taskMeta: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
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

  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 14,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "900",
  },
  runningBadge: {
    backgroundColor: COLORS.cyanSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  runningBadgeText: {
    color: COLORS.cyan,
    fontSize: 11,
    fontWeight: "900",
  },
  lockedBadge: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  lockedBadgeText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: "900",
  },
  carryBadge: {
    backgroundColor: COLORS.purpleSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  carryBadgeText: {
    color: COLORS.purple,
    fontSize: 11,
    fontWeight: "900",
  },

  detailBox: {
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 6,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  infoLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  infoValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "900",
    maxWidth: "58%",
    textAlign: "right",
  },

  warningBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#FECACA",
    marginTop: 12,
  },
  warningTitle: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: "900",
  },
  warningText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 4,
  },
  doneBox: {
    backgroundColor: COLORS.successSoft,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    marginTop: 12,
  },
  doneTitle: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: "900",
  },
  doneText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 4,
  },

  actionSection: {
    marginTop: 14,
  },
  actionLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 9,
  },
  statusActionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  statusButton: {
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginRight: 8,
    marginBottom: 8,
  },
  statusButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },

  carryOverButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  carryOverButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  disabledButton: {
    opacity: 0.65,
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