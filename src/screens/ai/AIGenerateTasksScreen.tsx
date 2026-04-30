import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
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

function getPriorityMeta(priority: GeneratedTask["priority"]) {
  if (priority === "HIGH") {
    return {
      bg: COLORS.dangerSoft,
      color: COLORS.danger,
    };
  }

  if (priority === "LOW") {
    return {
      bg: COLORS.successSoft,
      color: COLORS.success,
    };
  }

  return {
    bg: COLORS.warningSoft,
    color: COLORS.warning,
  };
}

function ProjectSelectCard({
  project,
  selected,
  onPress,
}: {
  project: Project;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.selectCard, selected && styles.selectedCard]}
      onPress={onPress}
    >
      <View style={[styles.projectIcon, selected && styles.selectedIcon]}>
        <Text style={[styles.projectIconText, selected && styles.selectedIconText]}>
          {project.name?.slice(0, 2).toUpperCase() || "PR"}
        </Text>
      </View>

      <View style={styles.selectInfo}>
        <Text style={styles.selectName}>{project.name}</Text>
        <Text style={styles.selectDescription} numberOfLines={2}>
          {project.description || "No description added."}
        </Text>
      </View>

      <View style={[styles.checkCircle, selected && styles.checkCircleActive]}>
        {selected ? <Text style={styles.checkText}>✓</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

function UserSelectCard({
  user,
  selected,
  onPress,
}: {
  user: User;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.selectCard, selected && styles.selectedCard]}
      onPress={onPress}
    >
      <View style={[styles.avatar, selected && styles.selectedIcon]}>
        <Text style={[styles.avatarText, selected && styles.selectedIconText]}>
          {getInitials(user.name)}
        </Text>
      </View>

      <View style={styles.selectInfo}>
        <Text style={styles.selectName}>{user.name}</Text>
        <Text style={styles.selectDescription}>{user.email}</Text>
      </View>

      <View style={styles.rolePill}>
        <Text style={styles.rolePillText}>{user.role}</Text>
      </View>
    </TouchableOpacity>
  );
}

export function AIGenerateTasksScreen() {
  const navigation = useNavigation<any>();
  const authUser = useAuthStore((state) => state.user);

  const [groqApiKey, setGroqApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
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
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedCount = generatedTasks.filter((task) => task.selected).length;

  const selectedProject = useMemo(
    () => projects.find((project) => project._id === selectedProjectId),
    [projects, selectedProjectId]
  );

  const assignOptions = useMemo(() => {
    if (!authUser) {
      return users;
    }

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
      setRefreshing(false);
    }
  }, [authUser?.id, authUser?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function onRefresh() {
    setRefreshing(true);
    loadData();
  }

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

  function toggleAllTasks() {
    const shouldSelectAll = selectedCount !== generatedTasks.length;

    setGeneratedTasks((prev) =>
      prev.map((task) => ({
        ...task,
        selected: shouldSelectAll,
      }))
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

      const body: {
        prompt: string;
        maxTasks: number;
        groqApiKey?: string;
      } = {
        prompt: prompt.trim(),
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

  if (authUser?.role === "MEMBER") {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.accessContainer}>
          <View style={styles.accessIcon}>
            <Text style={styles.accessIconText}>AI</Text>
          </View>
          <Text style={styles.accessTitle}>Access denied</Text>
          <Text style={styles.accessText}>
            AI task generation is available for admins and leaders only.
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

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.purple} />
          <Text style={styles.loadingText}>Loading AI form...</Text>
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
              tintColor={COLORS.purple}
              colors={[COLORS.purple]}
            />
          }
        >
          <View style={styles.header}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={generating || saving}
            >
              <Text style={styles.backButtonText}>‹</Text>
            </TouchableOpacity>

            <View style={styles.headerTextWrap}>
              <Text style={styles.eyebrow}>AI assistant</Text>
              <Text style={styles.screenTitle}>Bulk Task Generation</Text>
              <Text style={styles.subtitle}>
                Generate structured task ideas, edit them, then save selected
                tasks to a project.
              </Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            <View>
              <Text style={styles.heroLabel}>Generated tasks</Text>
              <Text style={styles.heroValue}>{generatedTasks.length}</Text>
              <Text style={styles.heroText}>
                {selectedCount} selected • Max {maxTasks || "0"} tasks
              </Text>
            </View>

            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>AI</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Generation prompt</Text>
              <Text style={styles.sectionSubtitle}>
                Describe the work clearly. The AI will create editable task
                drafts.
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Groq API Key</Text>

              <View style={styles.secretInputWrap}>
                <TextInput
                  style={styles.secretInput}
                  placeholder="Leave empty to use backend .env key"
                  placeholderTextColor={COLORS.muted}
                  value={groqApiKey}
                  onChangeText={setGroqApiKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry={!showApiKey}
                  editable={!generating && !saving}
                />

                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.showButton}
                  onPress={() => setShowApiKey((prev) => !prev)}
                  disabled={generating || saving}
                >
                  <Text style={styles.showButtonText}>
                    {showApiKey ? "Hide" : "Show"}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.helperText}>
                Do not share real API keys in screenshots or public demos.
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Prompt</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe what tasks you want"
                placeholderTextColor={COLORS.muted}
                value={prompt}
                onChangeText={setPrompt}
                multiline
                editable={!generating && !saving}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Max tasks</Text>
              <TextInput
                style={styles.input}
                value={maxTasks}
                onChangeText={setMaxTasks}
                keyboardType="number-pad"
                editable={!generating && !saving}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.generateButton, generating && styles.disabledButton]}
              onPress={handleGenerateTasks}
              disabled={generating || saving}
            >
              {generating ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.generateButtonText}>Generate Tasks</Text>
                  <Text style={styles.generateButtonSubtext}>
                    Create editable task drafts
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Select project</Text>
              <Text style={styles.sectionSubtitle}>
                Saved generated tasks will be added to this project.
              </Text>
            </View>

            {projects.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No projects found</Text>
                <Text style={styles.emptyText}>
                  Create or assign a project before saving generated tasks.
                </Text>
              </View>
            ) : (
              projects.map((project) => (
                <ProjectSelectCard
                  key={project._id}
                  project={project}
                  selected={selectedProjectId === project._id}
                  onPress={() => setSelectedProjectId(project._id)}
                />
              ))
            )}

            {selectedProject ? (
              <View style={styles.selectedInfoBox}>
                <Text style={styles.selectedInfoTitle}>Selected project</Text>
                <Text style={styles.selectedInfoText}>{selectedProject.name}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Assign to</Text>
              <Text style={styles.sectionSubtitle}>
                Choose who will own the generated tasks.
              </Text>
            </View>

            {assignOptions.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No users found</Text>
                <Text style={styles.emptyText}>
                  Add users before assigning generated tasks.
                </Text>
              </View>
            ) : (
              assignOptions.map((user) => (
                <UserSelectCard
                  key={user._id}
                  user={user}
                  selected={selectedAssignedToId === user._id}
                  onPress={() => setSelectedAssignedToId(user._id)}
                />
              ))
            )}
          </View>

          <View style={styles.generatedHeader}>
            <View>
              <Text style={styles.sectionTitle}>Generated tasks</Text>
              <Text style={styles.sectionSubtitle}>
                Edit titles/descriptions before saving.
              </Text>
            </View>

            {generatedTasks.length > 0 ? (
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.selectAllButton}
                onPress={toggleAllTasks}
                disabled={saving}
              >
                <Text style={styles.selectAllButtonText}>
                  {selectedCount === generatedTasks.length ? "Clear" : "All"}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {generatedTasks.length === 0 ? (
            <View style={styles.emptyGeneratedCard}>
              <View style={styles.emptyGeneratedIcon}>
                <Text style={styles.emptyGeneratedIconText}>AI</Text>
              </View>
              <Text style={styles.emptyTitle}>No generated tasks yet</Text>
              <Text style={styles.emptyText}>
                Write a prompt and tap Generate Tasks to create editable task
                drafts.
              </Text>
            </View>
          ) : (
            generatedTasks.map((task, index) => {
              const priorityMeta = getPriorityMeta(task.priority);

              return (
                <View key={`${task.title}-${index}`} style={styles.generatedCard}>
                  <View style={styles.generatedTop}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={[
                        styles.checkbox,
                        task.selected && styles.checkboxSelected,
                      ]}
                      onPress={() => toggleTask(index)}
                      disabled={saving}
                    >
                      <Text
                        style={[
                          styles.checkboxText,
                          task.selected && styles.checkboxTextSelected,
                        ]}
                      >
                        {task.selected ? "✓" : ""}
                      </Text>
                    </TouchableOpacity>

                    <View style={styles.generatedTitleWrap}>
                      <Text style={styles.generatedNumber}>Task #{index + 1}</Text>
                      <Text style={styles.generatedStatus}>
                        {task.selected ? "Selected for saving" : "Not selected"}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.priorityBadge,
                        { backgroundColor: priorityMeta.bg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityBadgeText,
                          { color: priorityMeta.color },
                        ]}
                      >
                        {task.priority}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Title</Text>
                    <TextInput
                      style={styles.input}
                      value={task.title}
                      onChangeText={(value) =>
                        updateGeneratedTask(index, "title", value)
                      }
                      editable={!saving}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Description</Text>
                    <TextInput
                      style={[styles.input, styles.textAreaSmall]}
                      value={task.description}
                      onChangeText={(value) =>
                        updateGeneratedTask(index, "description", value)
                      }
                      multiline
                      editable={!saving}
                    />
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.metaPill}>
                      <Text style={styles.metaPillText}>
                        Estimate: {task.estimateHours}h
                      </Text>
                    </View>

                    <View style={styles.metaPill}>
                      <Text style={styles.metaPillText}>
                        Priority: {task.priority}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}

          {generatedTasks.length > 0 ? (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.saveButton, saving && styles.disabledButton]}
              onPress={handleSaveTasks}
              disabled={saving || generating}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.saveButtonText}>Save Selected Tasks</Text>
                  <Text style={styles.saveButtonSubtext}>
                    {selectedCount} task{selectedCount === 1 ? "" : "s"} selected
                  </Text>
                </>
              )}
            </TouchableOpacity>
          ) : null}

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
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  backButtonText: {
    color: COLORS.text,
    fontSize: 32,
    lineHeight: 34,
    fontWeight: "500",
    marginTop: -2,
  },
  headerTextWrap: {
    flex: 1,
  },
  eyebrow: {
    color: COLORS.purple,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  screenTitle: {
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
    marginTop: 6,
    fontWeight: "600",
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
    color: "#DDD6FE",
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
  },
  heroBadge: {
    width: 56,
    height: 56,
    borderRadius: 22,
    backgroundColor: "rgba(124,58,237,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroBadgeText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },

  card: {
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
    marginBottom: 16,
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
    marginBottom: 16,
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
  secretInputWrap: {
    minHeight: 52,
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  secretInput: {
    flex: 1,
    minHeight: 52,
    paddingHorizontal: 15,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "600",
  },
  showButton: {
    height: 52,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  showButtonText: {
    color: COLORS.purple,
    fontSize: 13,
    fontWeight: "900",
  },
  textArea: {
    minHeight: 130,
    textAlignVertical: "top",
  },
  textAreaSmall: {
    minHeight: 90,
    textAlignVertical: "top",
  },
  helperText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 7,
  },

  generateButton: {
    backgroundColor: COLORS.purple,
    borderRadius: 20,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.purple,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  generateButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  generateButtonSubtext: {
    color: "#EDE9FE",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },

  selectCard: {
    backgroundColor: COLORS.soft,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  selectedCard: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  projectIcon: {
    width: 46,
    height: 46,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  projectIconText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  selectedIcon: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  selectedIconText: {
    color: "#FFFFFF",
  },
  selectInfo: {
    flex: 1,
  },
  selectName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
  },
  selectDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 3,
  },
  checkCircle: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  checkCircleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  rolePill: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginLeft: 10,
  },
  rolePillText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  selectedInfoBox: {
    backgroundColor: COLORS.successSoft,
    borderRadius: 16,
    padding: 13,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  selectedInfoTitle: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: "900",
  },
  selectedInfoText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "700",
    marginTop: 3,
  },

  generatedHeader: {
    marginTop: 4,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  selectAllButton: {
    backgroundColor: COLORS.purpleSoft,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginLeft: 12,
  },
  selectAllButtonText: {
    color: COLORS.purple,
    fontSize: 12,
    fontWeight: "900",
  },

  generatedCard: {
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
  generatedTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  checkbox: {
    width: 34,
    height: 34,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  checkboxSelected: {
    backgroundColor: COLORS.purple,
    borderColor: COLORS.purple,
  },
  checkboxText: {
    color: COLORS.muted,
    fontSize: 16,
    fontWeight: "900",
  },
  checkboxTextSelected: {
    color: "#FFFFFF",
  },
  generatedTitleWrap: {
    flex: 1,
  },
  generatedNumber: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
  },
  generatedStatus: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  priorityBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
    marginLeft: 10,
  },
  priorityBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  metaPill: {
    backgroundColor: COLORS.soft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaPillText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "900",
  },

  saveButton: {
    backgroundColor: COLORS.success,
    borderRadius: 20,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.success,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
    marginTop: 2,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  saveButtonSubtext: {
    color: "#DCFCE7",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },
  disabledButton: {
    opacity: 0.7,
  },

  emptyBox: {
    backgroundColor: COLORS.warningSoft,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  emptyGeneratedCard: {
    backgroundColor: COLORS.card,
    borderRadius: 26,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    marginBottom: 14,
  },
  emptyGeneratedIcon: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: COLORS.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyGeneratedIconText: {
    color: COLORS.purple,
    fontSize: 18,
    fontWeight: "900",
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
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
    backgroundColor: COLORS.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  accessIconText: {
    color: COLORS.purple,
    fontSize: 20,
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

  bottomSpace: {
    height: 20,
  },
});