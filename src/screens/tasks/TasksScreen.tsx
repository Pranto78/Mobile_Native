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

function formatSeconds(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${hours}h ${minutes}m ${seconds}s`;
}

function getNextStatuses(status: TaskStatus): TaskStatus[] {
  if (status === "TODO") return ["IN_PROGRESS"];
  if (status === "IN_PROGRESS") return ["PAUSE", "DONE"];
  if (status === "PAUSE") return ["IN_PROGRESS", "DONE"];
  return [];
}

export function TasksScreen() {
  const navigation = useNavigation<any>();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading tasks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => navigation.navigate("CreateTask")}
      >
        <Text style={styles.createButtonText}>CREATE TASK</Text>
      </TouchableOpacity>

      <FlatList
        data={tasks}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No tasks found.</Text>
        }
        renderItem={({ item }) => {
          const nextStatuses = getNextStatuses(item.status);
          const canCarryOver = !item.isLocked && item.status !== "DONE";

          return (
            <View style={styles.card}>
              <Text style={styles.title}>{item.title}</Text>

              {item.description ? (
                <Text style={styles.text}>{item.description}</Text>
              ) : null}

              <View style={styles.badgeRow}>
                <Text style={styles.badge}>{item.status}</Text>

                {item.isLocked ? (
                  <Text style={styles.lockedBadge}>LOCKED</Text>
                ) : null}

                {item.carryOverFrom ? (
                  <Text style={styles.carryBadge}>CARRY OVER</Text>
                ) : null}
              </View>

              <Text style={styles.text}>
                Project: {item.project?.name || "N/A"}
              </Text>

              <Text style={styles.text}>
                Assigned to: {item.assignedTo?.name || "N/A"}
              </Text>

              <Text style={styles.text}>
                Time spent: {formatSeconds(item.timeSpentSeconds || 0)}
              </Text>

              {item.currentStartedAt ? (
                <Text style={styles.runningText}>Timer running...</Text>
              ) : null}

              {item.isLocked ? (
                <Text style={styles.lockedText}>
                  This original task is locked after carry-over.
                </Text>
              ) : null}

              {!item.isLocked && nextStatuses.length > 0 ? (
                <View style={styles.statusRow}>
                  {nextStatuses.map((status) => (
                    <TouchableOpacity
                      key={status}
                      style={styles.statusButton}
                      disabled={updatingId === item._id}
                      onPress={() => updateStatus(item._id, status)}
                    >
                      <Text style={styles.statusButtonText}>
                        {updatingId === item._id ? "..." : status}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}

              {item.status === "DONE" ? (
                <Text style={styles.doneText}>Completed</Text>
              ) : null}

              {canCarryOver ? (
                <TouchableOpacity
                  style={styles.carryOverButton}
                  disabled={updatingId === item._id}
                  onPress={() => handleCarryOver(item)}
                >
                  <Text style={styles.carryOverButtonText}>
                    {updatingId === item._id ? "..." : "CARRY OVER"}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        }}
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
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  text: {
    fontSize: 14,
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 6,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#fff3e0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontWeight: "bold",
  },
  lockedBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#ffcdd2",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontWeight: "bold",
  },
  carryBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#e1bee7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontWeight: "bold",
  },
  runningText: {
    color: "#2e7d32",
    fontWeight: "bold",
    marginBottom: 8,
  },
  lockedText: {
    color: "#c62828",
    fontWeight: "bold",
    marginTop: 8,
  },
  doneText: {
    color: "#2e7d32",
    fontWeight: "bold",
    marginTop: 8,
  },
  statusRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    flexWrap: "wrap",
  },
  statusButton: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 4,
  },
  statusButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 12,
  },
  carryOverButton: {
    backgroundColor: "#607d8b",
    padding: 10,
    borderRadius: 4,
    marginTop: 10,
  },
  carryOverButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 12,
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    fontSize: 16,
  },
});