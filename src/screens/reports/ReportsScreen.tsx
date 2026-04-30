import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Share,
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

type ReportTask = {
  id: string;
  title: string;
  description?: string;
  status: "TODO" | "IN_PROGRESS" | "PAUSE" | "DONE";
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

 const fetchReport = useCallback(
  async (selectedGroupBy?: GroupBy) => {
    try {
      const finalGroupBy = selectedGroupBy || groupBy;

      const response = await api.get(
        `/reports/daily?groupBy=${finalGroupBy}`
      );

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
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading report...</Text>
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
      <Text style={styles.title}>Daily Report</Text>

      <Text style={styles.text}>Date: {report?.date}</Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={[
            styles.groupButton,
            groupBy === "project" && styles.activeGroupButton,
          ]}
          onPress={() => changeGroupBy("project")}
        >
          <Text
            style={[
              styles.groupButtonText,
              groupBy === "project" && styles.activeGroupButtonText,
            ]}
          >
            BY PROJECT
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.groupButton,
            groupBy === "user" && styles.activeGroupButton,
          ]}
          onPress={() => changeGroupBy("user")}
        >
          <Text
            style={[
              styles.groupButtonText,
              groupBy === "user" && styles.activeGroupButtonText,
            ]}
          >
            BY USER
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Summary</Text>
        <Text style={styles.text}>Total Tasks: {report?.summary.totalTasks}</Text>
        <Text style={styles.text}>
          Completed: {report?.summary.completedTasks}
        </Text>
        <Text style={styles.text}>
          Completion: {report?.summary.completionRate}%
        </Text>
        <Text style={styles.text}>
          Total Time: {report?.summary.totalTimeSpentText}
        </Text>
      </View>

      <View style={styles.row}>
        <TouchableOpacity style={styles.copyButton} onPress={copyWhatsAppText}>
          <Text style={styles.actionButtonText}>COPY WHATSAPP</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.shareButton} onPress={shareWhatsAppText}>
          <Text style={styles.actionButtonText}>SHARE</Text>
        </TouchableOpacity>
      </View>

      {user?.role === "ADMIN" || user?.role === "LEADER" ? (
  <View style={styles.emailCard}>
    <Text style={styles.summaryTitle}>Send Email Report</Text>

    <Text style={styles.label}>To</Text>
    <TextInput
      style={styles.input}
      placeholder="recipient@example.com"
      value={toEmail}
      onChangeText={setToEmail}
      autoCapitalize="none"
      keyboardType="email-address"
    />

    <Text style={styles.label}>CC</Text>
    <TextInput
      style={styles.input}
      placeholder="optional"
      value={ccEmail}
      onChangeText={setCcEmail}
      autoCapitalize="none"
      keyboardType="email-address"
    />

    <Text style={styles.label}>Subject</Text>
    <TextInput
      style={styles.input}
      placeholder="Daily Team Report"
      value={emailSubject}
      onChangeText={setEmailSubject}
    />

    <TouchableOpacity
      style={styles.emailButton}
      onPress={sendEmailReport}
      disabled={sendingEmail}
    >
      {sendingEmail ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.actionButtonText}>SEND EMAIL REPORT</Text>
      )}
    </TouchableOpacity>
  </View>
) : null}

      <Text style={styles.sectionTitle}>Groups</Text>

      {!report?.groups || report.groups.length === 0 ? (
        <Text style={styles.emptyText}>No tasks found for today.</Text>
      ) : (
        report.groups.map((group) => (
          <View key={group.key} style={styles.groupCard}>
            <Text style={styles.groupTitle}>{group.title}</Text>

            <Text style={styles.text}>Tasks: {group.totalTasks}</Text>
            <Text style={styles.text}>Done: {group.completedTasks}</Text>
            <Text style={styles.text}>Time: {group.totalTimeSpentText}</Text>

            {group.tasks.map((task) => (
              <View key={task.id} style={styles.taskCard}>
                <Text style={styles.taskTitle}>{task.title}</Text>
                <Text style={styles.status}>{task.status}</Text>
                <Text style={styles.text}>Time: {task.timeSpentText}</Text>

                {groupBy === "project" ? (
                  <Text style={styles.text}>
                    Assigned: {task.assignedTo?.name || "N/A"}
                  </Text>
                ) : (
                  <Text style={styles.text}>
                    Project: {task.project?.name || "N/A"}
                  </Text>
                )}
              </View>
            ))}
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>WhatsApp Preview</Text>

      <View style={styles.previewBox}>
        <Text style={styles.previewText}>{report?.whatsappText}</Text>
      </View>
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
    fontWeight: "bold",
    marginBottom: 8,
  },
  text: {
    fontSize: 14,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    marginBottom: 12,
  },
  groupButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#2196f3",
    padding: 12,
    borderRadius: 4,
    alignItems: "center",
  },
  activeGroupButton: {
    backgroundColor: "#2196f3",
  },
  groupButtonText: {
    color: "#2196f3",
    fontWeight: "bold",
  },
  activeGroupButtonText: {
    color: "#fff",
  },
  summaryCard: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    marginTop: 8,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 6,
  },
  copyButton: {
    flex: 1,
    backgroundColor: "#4caf50",
    padding: 12,
    borderRadius: 4,
  },
  shareButton: {
    flex: 1,
    backgroundColor: "#ff9800",
    padding: 12,
    borderRadius: 4,
  },
  actionButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 18,
    marginBottom: 10,
  },
  groupCard: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 12,
  },
  groupTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 6,
  },
  taskCard: {
    backgroundColor: "#f8f8f8",
    padding: 10,
    borderRadius: 4,
    marginTop: 8,
  },
  taskTitle: {
    fontWeight: "bold",
    marginBottom: 4,
  },
  status: {
    alignSelf: "flex-start",
    backgroundColor: "#eee",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 4,
    fontWeight: "bold",
  },
  emptyText: {
    color: "#777",
  },
  previewBox: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 30,
  },
  previewText: {
    fontSize: 13,
    lineHeight: 20,
  },

  emailCard: {
  backgroundColor: "#fff",
  padding: 14,
  borderRadius: 6,
  borderWidth: 1,
  borderColor: "#ddd",
  marginTop: 8,
  marginBottom: 12,
},
label: {
  fontSize: 14,
  fontWeight: "bold",
  marginBottom: 6,
  marginTop: 10,
},
input: {
  borderWidth: 1,
  borderColor: "#777",
  padding: 12,
  borderRadius: 4,
  backgroundColor: "#fff",
},
emailButton: {
  backgroundColor: "#3f51b5",
  padding: 12,
  borderRadius: 4,
  marginTop: 14,
},
});