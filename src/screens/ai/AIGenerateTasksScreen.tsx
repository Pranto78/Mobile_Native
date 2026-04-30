import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";

import { api } from "../../api/client";
import { useAuthStore } from "../../store/auth.store";

type Project = {
  _id: string;
  name: string;
  description?: string;
};

type User = {
  _id: string;
  name: string;
  email: string;
  role: "ADMIN" | "LEADER" | "MEMBER";
};

type GeneratedTask = {
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  estimateHours: number;
  selected: boolean;
};

export function AIGenerateTasksScreen() {
  const navigation = useNavigation<any>();
  const authUser = useAuthStore((state) => state.user);

  const [groqApiKey, setGroqApiKey] = useState("");
  const [prompt, setPrompt] = useState(
    "Create tasks for building a team report manager app with users, projects, tasks, reports, dashboard stats, and carry-over logic."
  );
  const [maxTasks, setMaxTasks] = useState("8");

  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedAssignedToId, setSelectedAssignedToId] = useState("");

  const [generatedTasks, setGeneratedTasks] = useState<GeneratedTask[]>([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const assignOptions = useMemo(() => {
    if (!authUser) return users;

    const selfUser: User = {
      _id: authUser.id,
      name: `${authUser.name} (Me)`,
      email: authUser.email,
      role: authUser.role,
    };

    const withoutDuplicate = users.filter((user) => user._id !== authUser.id);

    return [selfUser, ...withoutDuplicate];
  }, [authUser, users]);

  const loadData = useCallback(async () => {
    try {
      const projectsResponse = await api.get("/projects");
      setProjects(projectsResponse.data.projects || []);

      if (authUser?.role !== "MEMBER") {
        const usersResponse = await api.get("/users");
        setUsers(usersResponse.data.users || []);
      }

      if (authUser?.id) {
        setSelectedAssignedToId(authUser.id);
      }
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to load form data"
      );
    } finally {
      setInitialLoading(false);
    }
  }, [authUser?.id, authUser?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function updateGeneratedTask(
    index: number,
    field: "title" | "description",
    value: string
  ) {
    setGeneratedTasks((prev) =>
      prev.map((task, taskIndex) =>
        taskIndex === index
          ? {
              ...task,
              [field]: value,
            }
          : task
      )
    );
  }

  function toggleTask(index: number) {
    setGeneratedTasks((prev) =>
      prev.map((task, taskIndex) =>
        taskIndex === index
          ? {
              ...task,
              selected: !task.selected,
            }
          : task
      )
    );
  }

  async function handleGenerateTasks() {
    if (!prompt.trim() || prompt.trim().length < 10) {
      Alert.alert("Validation", "Prompt must be at least 10 characters.");
      return;
    }

    const parsedMaxTasks = Number(maxTasks);

    if (!parsedMaxTasks || parsedMaxTasks < 1 || parsedMaxTasks > 50) {
      Alert.alert("Validation", "Max tasks must be between 1 and 50.");
      return;
    }

    try {
      setGenerating(true);

      const body: any = {
        prompt,
        maxTasks: parsedMaxTasks,
      };

      if (groqApiKey.trim()) {
        body.groqApiKey = groqApiKey.trim();
      }

      const response = await api.post("/ai/generate-tasks", body);

      const tasks = response.data.tasks || [];

      setGeneratedTasks(
        tasks.map((task: any) => ({
          title: task.title || "",
          description: task.description || "",
          priority: task.priority || "MEDIUM",
          estimateHours: task.estimateHours || 1,
          selected: true,
        }))
      );

      Alert.alert("Success", `${tasks.length} tasks generated.`);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to generate tasks"
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveTasks() {
    if (!selectedProjectId) {
      Alert.alert("Validation", "Please select a project.");
      return;
    }

    if (!selectedAssignedToId) {
      Alert.alert("Validation", "Please select assigned user.");
      return;
    }

    const selectedTasks = generatedTasks.filter((task) => task.selected);

    if (selectedTasks.length === 0) {
      Alert.alert("Validation", "Please select at least one task to save.");
      return;
    }

    try {
      setSaving(true);

      for (const task of selectedTasks) {
        await api.post("/tasks", {
          title: task.title,
          description: `${task.description}\n\nPriority: ${task.priority}\nEstimate: ${task.estimateHours} hour(s)`,
          projectId: selectedProjectId,
          assignedToId: selectedAssignedToId,
        });
      }

      Alert.alert("Success", "Generated tasks saved successfully.", [
        {
          text: "OK",
          onPress: () => navigation.navigate("Tasks"),
        },
      ]);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to save generated tasks"
      );
    } finally {
      setSaving(false);
    }
  }

  if (initialLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading AI form...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>AI Bulk Task Generation</Text>

      <Text style={styles.label}>Groq API Key</Text>
      <TextInput
        style={styles.input}
        placeholder="Paste Groq key or leave empty if backend .env has it"
        value={groqApiKey}
        onChangeText={setGroqApiKey}
        autoCapitalize="none"
        secureTextEntry
      />

      <Text style={styles.label}>Prompt</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Describe what tasks you want"
        value={prompt}
        onChangeText={setPrompt}
        multiline
      />

      <Text style={styles.label}>Max Tasks</Text>
      <TextInput
        style={styles.input}
        value={maxTasks}
        onChangeText={setMaxTasks}
        keyboardType="number-pad"
      />

      <TouchableOpacity
        style={styles.generateButton}
        onPress={handleGenerateTasks}
        disabled={generating}
      >
        {generating ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>GENERATE TASKS</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Select Project</Text>

      {projects.length === 0 ? (
        <Text style={styles.helperText}>No projects found.</Text>
      ) : (
        projects.map((project) => (
          <TouchableOpacity
            key={project._id}
            style={[
              styles.selectCard,
              selectedProjectId === project._id && styles.selectedCard,
            ]}
            onPress={() => setSelectedProjectId(project._id)}
          >
            <Text style={styles.selectName}>{project.name}</Text>
            {project.description ? <Text>{project.description}</Text> : null}
          </TouchableOpacity>
        ))
      )}

      <Text style={styles.sectionTitle}>Assign To</Text>

      {assignOptions.map((user) => (
        <TouchableOpacity
          key={user._id}
          style={[
            styles.selectCard,
            selectedAssignedToId === user._id && styles.selectedCard,
          ]}
          onPress={() => setSelectedAssignedToId(user._id)}
        >
          <Text style={styles.selectName}>{user.name}</Text>
          <Text>{user.email}</Text>
          <Text>{user.role}</Text>
        </TouchableOpacity>
      ))}

      <Text style={styles.sectionTitle}>Generated Tasks</Text>

      {generatedTasks.length === 0 ? (
        <Text style={styles.helperText}>No generated tasks yet.</Text>
      ) : (
        generatedTasks.map((task, index) => (
          <View key={`${task.title}-${index}`} style={styles.generatedCard}>
            <TouchableOpacity
              style={[
                styles.checkbox,
                task.selected && styles.checkboxSelected,
              ]}
              onPress={() => toggleTask(index)}
            >
              <Text
                style={[
                  styles.checkboxText,
                  task.selected && styles.checkboxTextSelected,
                ]}
              >
                {task.selected ? "SELECTED" : "NOT SELECTED"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.input}
              value={task.title}
              onChangeText={(value) =>
                updateGeneratedTask(index, "title", value)
              }
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textAreaSmall]}
              value={task.description}
              onChangeText={(value) =>
                updateGeneratedTask(index, "description", value)
              }
              multiline
            />

            <Text style={styles.metaText}>Priority: {task.priority}</Text>
            <Text style={styles.metaText}>
              Estimate: {task.estimateHours} hour(s)
            </Text>
          </View>
        ))
      )}

      {generatedTasks.length > 0 ? (
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveTasks}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>SAVE SELECTED TASKS</Text>
          )}
        </TouchableOpacity>
      ) : null}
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
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 6,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 22,
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: "#777",
    padding: 12,
    borderRadius: 4,
    backgroundColor: "#fff",
  },
  textArea: {
    minHeight: 110,
    textAlignVertical: "top",
  },
  textAreaSmall: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  generateButton: {
    backgroundColor: "#673ab7",
    padding: 14,
    borderRadius: 4,
    marginTop: 18,
  },
  saveButton: {
    backgroundColor: "#4caf50",
    padding: 14,
    borderRadius: 4,
    marginTop: 20,
    marginBottom: 30,
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },
  selectCard: {
    padding: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 4,
    marginBottom: 8,
  },
  selectedCard: {
    borderColor: "#2196f3",
    borderWidth: 2,
  },
  selectName: {
    fontWeight: "bold",
    marginBottom: 4,
  },
  generatedCard: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 12,
  },
  checkbox: {
    borderWidth: 1,
    borderColor: "#607d8b",
    padding: 10,
    borderRadius: 4,
    marginBottom: 10,
  },
  checkboxSelected: {
    backgroundColor: "#607d8b",
  },
  checkboxText: {
    color: "#607d8b",
    textAlign: "center",
    fontWeight: "bold",
  },
  checkboxTextSelected: {
    color: "#fff",
  },
  metaText: {
    fontSize: 13,
    color: "#555",
    marginTop: 4,
  },
  helperText: {
    color: "#777",
  },
});