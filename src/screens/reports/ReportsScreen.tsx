import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";
import { useFocusEffect } from "@react-navigation/native";

import { api } from "../../api/client";
import { useAuthStore } from "../../store/auth.store";

type GroupBy = "project" | "user";

type TaskStatus = "TODO" | "IN_PROGRESS" | "PAUSE" | "DONE";

type ReportTask = {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  timeSpentText: string;
  project?: {
    id: string;
    name: string;
  } | null;
  assignedTo?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
};

type ReportGroup = {
  key: string;
  title: string;
  totalTasks: number;
  completedTasks: number;
  totalTimeSpentText: string;
  tasks: ReportTask[];
};

type DailyReport = {
  date: string;
  groupBy: GroupBy;
  summary: {
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    totalTimeSpentText: string;
  };
  groups: ReportGroup[];
  whatsappText: string;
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

function clampPercent(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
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

function SummaryCard({
  label,
  value,
  caption,
  tone,
}: {
  label: string;
  value: string | number;
  caption: string;
  tone: "primary" | "success" | "warning" | "purple";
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
    purple: {
      bg: COLORS.purpleSoft,
      color: COLORS.purple,
    },
  }[tone];

  return (
    <View style={styles.summaryStatCard}>
      <View style={[styles.summaryIcon, { backgroundColor: meta.bg }]}>
        <View style={[styles.summaryDot, { backgroundColor: meta.color }]} />
      </View>

      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryCaption}>{caption}</Text>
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

function ReportTaskCard({
  task,
  groupBy,
}: {
  task: ReportTask;
  groupBy: GroupBy;
}) {
  return (
    <View style={styles.taskCard}>
      <View style={styles.taskTop}>
        <View style={styles.taskInfo}>
          <Text style={styles.taskTitle}>{task.title}</Text>
          <Text style={styles.taskMeta}>
            {groupBy === "project"
              ? `Assigned: ${task.assignedTo?.name || "N/A"}`
              : `Project: ${task.project?.name || "N/A"}`}
          </Text>
        </View>

        <StatusBadge status={task.status} />
      </View>

      {task.description ? (
        <Text style={styles.taskDescription}>{task.description}</Text>
      ) : null}

      <View style={styles.timePill}>
        <Text style={styles.timePillText}>Time: {task.timeSpentText}</Text>
      </View>
    </View>
  );
}

function ReportGroupCard({
  group,
  groupBy,
}: {
  group: ReportGroup;
  groupBy: GroupBy;
}) {
  const groupCompletion =
    group.totalTasks > 0
      ? clampPercent((group.completedTasks / group.totalTasks) * 100)
      : 0;

  return (
    <View style={styles.groupCard}>
      <View style={styles.groupTop}>
        <View style={styles.groupIcon}>
          <Text style={styles.groupIconText}>
            {group.title?.slice(0, 2).toUpperCase() || "RP"}
          </Text>
        </View>

        <View style={styles.groupInfo}>
          <Text style={styles.groupTitle}>{group.title}</Text>
          <Text style={styles.groupMeta}>
            {group.completedTasks} done from {group.totalTasks} tasks
          </Text>
        </View>

        <View style={styles.groupRatePill}>
          <Text style={styles.groupRateText}>{groupCompletion}%</Text>
        </View>
      </View>

      <View style={styles.groupProgressBlock}>
        <View style={styles.groupProgressHeader}>
          <Text style={styles.groupProgressLabel}>Completion</Text>
          <Text style={styles.groupTimeText}>{group.totalTimeSpentText}</Text>
        </View>
        <ProgressBar value={groupCompletion} color={COLORS.success} />
      </View>

      {group.tasks.map((task) => (
        <ReportTaskCard key={task.id} task={task} groupBy={groupBy} />
      ))}
    </View>
  );
}

export function ReportsScreen() {
  const [groupBy, setGroupBy] = useState<GroupBy>("project");
  const [report, setReport] = useState<DailyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const user = useAuthStore((state) => state.user);

  const [toEmail, setToEmail] = useState("");
  const [ccEmail, setCcEmail] = useState("");
  const [emailSubject, setEmailSubject] = useState("Daily Team Report");
  const [sendingEmail, setSendingEmail] = useState(false);

  const canSendEmail = user?.role === "ADMIN" || user?.role === "LEADER";

  const reportSummary = useMemo(() => {
    return {
      total: report?.summary.totalTasks || 0,
      completed: report?.summary.completedTasks || 0,
      completionRate: report?.summary.completionRate || 0,
      totalTime: report?.summary.totalTimeSpentText || "0h 0m",
      groups: report?.groups?.length || 0,
    };
  }, [report]);

  const fetchReport = useCallback(
    async (selectedGroupBy?: GroupBy) => {
      try {
        const finalGroupBy = selectedGroupBy || groupBy;

        const response = await api.get(`/reports/daily?groupBy=${finalGroupBy}`);

        setReport(response.data.report);
      } catch (error: any) {
        Alert.alert(
          "Error",
          error?.response?.data?.message || "Failed to fetch report"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [groupBy]
  );

  useFocusEffect(
    useCallback(() => {
      fetchReport();
    }, [fetchReport])
  );

  function onRefresh() {
    setRefreshing(true);
    fetchReport();
  }

  function changeGroupBy(value: GroupBy) {
    setGroupBy(value);
    setLoading(true);
    fetchReport(value);
  }

  function copyWhatsAppText() {
    if (!report?.whatsappText) {
      Alert.alert("No report", "No WhatsApp text available.");
      return;
    }

    Clipboard.setString(report.whatsappText);
    Alert.alert("Copied", "WhatsApp report copied to clipboard.");
  }

  async function shareWhatsAppText() {
    if (!report?.whatsappText) {
      Alert.alert("No report", "No WhatsApp text available.");
      return;
    }

    await Share.share({
      message: report.whatsappText,
    });
  }

  async function sendEmailReport() {
    if (!toEmail.trim()) {
      Alert.alert("Validation", "Recipient email is required.");
      return;
    }

    try {
      setSendingEmail(true);

      await api.post("/email/send-daily-report", {
        to: toEmail.trim(),
        cc: ccEmail.trim(),
        subject: emailSubject.trim() || "Daily Team Report",
      });

      Alert.alert("Success", "Daily report email sent successfully.");
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to send email report"
      );
    } finally {
      setSendingEmail(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading report...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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
            <Text style={styles.eyebrow}>Daily reporting</Text>
            <Text style={styles.screenTitle}>Daily Report</Text>
            <Text style={styles.subtitle}>
              Review daily task progress, copy WhatsApp updates and send team
              email reports.
            </Text>
          </View>

          <View style={styles.heroCard}>
            <View>
              <Text style={styles.heroLabel}>Completion</Text>
              <Text style={styles.heroValue}>
                {clampPercent(reportSummary.completionRate)}%
              </Text>
              <Text style={styles.heroText}>
                {reportSummary.completed} completed from {reportSummary.total} tasks
              </Text>
            </View>

            <View style={styles.heroDatePill}>
              <Text style={styles.heroDateLabel}>Date</Text>
              <Text style={styles.heroDateText}>{report?.date || "Today"}</Text>
            </View>
          </View>

          <View style={styles.segmentCard}>
            <Text style={styles.segmentTitle}>Group report by</Text>

            <View style={styles.segmentRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.segmentButton,
                  groupBy === "project" && styles.activeSegmentButton,
                ]}
                onPress={() => changeGroupBy("project")}
              >
                <Text
                  style={[
                    styles.segmentButtonText,
                    groupBy === "project" && styles.activeSegmentButtonText,
                  ]}
                >
                  Project
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.segmentButton,
                  groupBy === "user" && styles.activeSegmentButton,
                ]}
                onPress={() => changeGroupBy("user")}
              >
                <Text
                  style={[
                    styles.segmentButtonText,
                    groupBy === "user" && styles.activeSegmentButtonText,
                  ]}
                >
                  User
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.summaryGrid}>
            <SummaryCard
              label="Total Tasks"
              value={reportSummary.total}
              caption="Today"
              tone="primary"
            />
            <SummaryCard
              label="Completed"
              value={reportSummary.completed}
              caption="Finished"
              tone="success"
            />
            <SummaryCard
              label="Groups"
              value={reportSummary.groups}
              caption={groupBy === "project" ? "Projects" : "Users"}
              tone="purple"
            />
            <SummaryCard
              label="Total Time"
              value={reportSummary.totalTime}
              caption="Tracked"
              tone="warning"
            />
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.copyButton}
              onPress={copyWhatsAppText}
            >
              <Text style={styles.actionButtonTitle}>Copy WhatsApp</Text>
              <Text style={styles.actionButtonSubtitle}>Clipboard ready</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.shareButton}
              onPress={shareWhatsAppText}
            >
              <Text style={styles.actionButtonTitle}>Share</Text>
              <Text style={styles.actionButtonSubtitle}>System share</Text>
            </TouchableOpacity>
          </View>

          {canSendEmail ? (
            <View style={styles.emailCard}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Send email report</Text>
                <Text style={styles.sectionSubtitle}>
                  Email sending is available for admins and leaders.
                </Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>To</Text>
                <TextInput
                  style={styles.input}
                  placeholder="recipient@example.com"
                  placeholderTextColor={COLORS.muted}
                  value={toEmail}
                  onChangeText={setToEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  editable={!sendingEmail}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CC</Text>
                <TextInput
                  style={styles.input}
                  placeholder="optional"
                  placeholderTextColor={COLORS.muted}
                  value={ccEmail}
                  onChangeText={setCcEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  editable={!sendingEmail}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Subject</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Daily Team Report"
                  placeholderTextColor={COLORS.muted}
                  value={emailSubject}
                  onChangeText={setEmailSubject}
                  editable={!sendingEmail}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.emailButton, sendingEmail && styles.disabledButton]}
                onPress={sendEmailReport}
                disabled={sendingEmail}
              >
                {sendingEmail ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.emailButtonText}>Send Email Report</Text>
                    <Text style={styles.emailButtonSubtext}>
                      Uses configured SMTP settings
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.memberInfoBox}>
              <Text style={styles.memberInfoTitle}>Member report view</Text>
              <Text style={styles.memberInfoText}>
                Members can copy and share their report, but email sending is
                restricted to admins and leaders.
              </Text>
            </View>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Groups</Text>
            <Text style={styles.sectionSubtitle}>
              {groupBy === "project"
                ? "Tasks grouped by project."
                : "Tasks grouped by assigned user."}
            </Text>
          </View>

          {!report?.groups || report.groups.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No tasks found for today</Text>
              <Text style={styles.emptyText}>
                Daily report groups will appear when tasks are available.
              </Text>
            </View>
          ) : (
            report.groups.map((group) => (
              <ReportGroupCard key={group.key} group={group} groupBy={groupBy} />
            ))
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>WhatsApp preview</Text>
            <Text style={styles.sectionSubtitle}>
              This is the formatted report copied or shared from this screen.
            </Text>
          </View>

          <View style={styles.previewBox}>
            <Text style={styles.previewText}>
              {report?.whatsappText || "No preview available."}
            </Text>
          </View>

          <View style={styles.bottomSpace} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: 18,
    paddingBottom: 32,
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
    alignItems: "flex-start",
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
    fontSize: 52,
    fontWeight: "900",
    letterSpacing: -1.2,
    marginTop: 5,
  },
  heroText: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    maxWidth: 220,
  },
  heroDatePill: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginLeft: 12,
    alignItems: "center",
  },
  heroDateLabel: {
    color: "#CBD5E1",
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heroDateText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    marginTop: 3,
  },

  segmentCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  segmentTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
    marginBottom: 12,
  },
  segmentRow: {
    flexDirection: "row",
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentButton: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
  },
  activeSegmentButton: {
    backgroundColor: COLORS.primary,
  },
  segmentButtonText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: "900",
  },
  activeSegmentButtonText: {
    color: "#FFFFFF",
  },

  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  summaryStatCard: {
    width: "48%",
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    minHeight: 134,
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
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  summaryLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "900",
    marginTop: 4,
  },
  summaryCaption: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },

  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  copyButton: {
    width: "48%",
    backgroundColor: COLORS.success,
    borderRadius: 20,
    padding: 15,
    shadowColor: COLORS.success,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  shareButton: {
    width: "48%",
    backgroundColor: COLORS.warning,
    borderRadius: 20,
    padding: 15,
    shadowColor: COLORS.warning,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  actionButtonTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    textAlign: "center",
  },
  actionButtonSubtitle: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 3,
  },

  emailCard: {
    backgroundColor: COLORS.card,
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  sectionHeader: {
    marginBottom: 14,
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
    lineHeight: 19,
    fontWeight: "600",
    marginTop: 4,
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 8,
  },
  input: {
    minHeight: 52,
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 13,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "600",
  },
  emailButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOpacity: 0.24,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
    marginTop: 2,
  },
  emailButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  emailButtonSubtext: {
    color: "#DBEAFE",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  disabledButton: {
    opacity: 0.7,
  },

  memberInfoBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    marginBottom: 14,
  },
  memberInfoTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  memberInfoText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    marginTop: 5,
  },

  groupCard: {
    backgroundColor: COLORS.card,
    borderRadius: 26,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  groupTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  groupIcon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  groupIconText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  groupInfo: {
    flex: 1,
  },
  groupTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
  },
  groupMeta: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },
  groupRatePill: {
    backgroundColor: COLORS.successSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 10,
  },
  groupRateText: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: "900",
  },
  groupProgressBlock: {
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 14,
    marginBottom: 4,
  },
  groupProgressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  groupProgressLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "900",
  },
  groupTimeText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  progressTrack: {
    height: 9,
    backgroundColor: "#E2E8F0",
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },

  taskCard: {
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10,
  },
  taskTop: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  taskInfo: {
    flex: 1,
    paddingRight: 8,
  },
  taskTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "900",
  },
  taskMeta: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },
  taskDescription: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 9,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "900",
  },
  timePill: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.card,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timePillText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "900",
  },

  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    marginBottom: 14,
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

  previewBox: {
    backgroundColor: COLORS.dark,
    borderRadius: 24,
    padding: 16,
    marginBottom: 10,
  },
  previewText: {
    color: "#E5E7EB",
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
  },

  bottomSpace: {
    height: 20,
  },
});