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

export function CreateTaskScreen() {
  const navigation = useNavigation<any>();
  const authUser = useAuthStore((state) => state.user);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedAssignedToId, setSelectedAssignedToId] = useState("");

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [improving, setImproving] = useState(false);

  const isMember = authUser?.role === "MEMBER";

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
        error?.response?.data?.message || "Failed to load data"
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

  async function handleImproveWriting() {
    if (!title.trim()) {
      Alert.alert("Validation", "Please enter a task title first.");
      return;
    }

    try {
      setImproving(true);

      const response = await api.post("/ai/improve-writing", {
        title: title.trim(),
        description: description.trim(),
      });

      setTitle(response.data.title || title);
      setDescription(response.data.description || description);

      Alert.alert("Success", "Task writing improved.");
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to improve writing"
      );
    } finally {
      setImproving(false);
    }
  }

  async function handleCreateTask() {
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle) {
      Alert.alert("Validation", "Task title is required.");
      return;
    }

    if (!selectedProjectId) {
      Alert.alert("Validation", "Please select a project.");
      return;
    }

    try {
      setLoading(true);

      const body: {
        title: string;
        description: string;
        projectId: string;
        assignedToId?: string;
      } = {
        title: cleanTitle,
        description: cleanDescription,
        projectId: selectedProjectId,
      };

      if (selectedAssignedToId) {
        body.assignedToId = selectedAssignedToId;
      }

      await api.post("/tasks", body);

      Alert.alert("Success", "Task created successfully.", [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to create task"
      );
    } finally {
      setLoading(false);
    }
  }

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading form...</Text>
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
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={loading}
            >
              <Text style={styles.backButtonText}>‹</Text>
            </TouchableOpacity>

            <View style={styles.headerTextWrap}>
              <Text style={styles.eyebrow}>Task setup</Text>
              <Text style={styles.screenTitle}>Create Task</Text>
              <Text style={styles.subtitle}>
                Add a task, improve writing with AI and assign it to the right
                project.
              </Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            <View>
              <Text style={styles.heroLabel}>New task</Text>
              <Text style={styles.heroTitle}>
                {title.trim() || "Untitled task"}
              </Text>
              <Text style={styles.heroText}>
                {selectedProject
                  ? `Project: ${selectedProject.name}`
                  : "Select a project to continue"}
              </Text>
            </View>

            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>{authUser?.role}</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Task details</Text>
              <Text style={styles.sectionSubtitle}>
                Write a clear title and description for daily tracking.
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Task title</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter task title"
                placeholderTextColor={COLORS.muted}
                value={title}
                onChangeText={setTitle}
                editable={!loading && !improving}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter task description"
                placeholderTextColor={COLORS.muted}
                value={description}
                onChangeText={setDescription}
                multiline
                editable={!loading && !improving}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.aiButton, improving && styles.disabledButton]}
              onPress={handleImproveWriting}
              disabled={improving || loading}
            >
              {improving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.aiButtonText}>AI Improve Writing</Text>
                  <Text style={styles.aiButtonSubtext}>
                    Improve title and description
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Select project</Text>
              <Text style={styles.sectionSubtitle}>
                Choose where this task belongs.
              </Text>
            </View>

            {projects.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No projects found</Text>
                <Text style={styles.emptyText}>
                  Create or assign a project before creating tasks.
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
          </View>

          {!isMember ? (
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Assign to</Text>
                <Text style={styles.sectionSubtitle}>
                  Select who will own this task. Your account is selected by
                  default.
                </Text>
              </View>

              {assignOptions.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>No users found</Text>
                  <Text style={styles.emptyText}>
                    Add users first before assigning tasks.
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
          ) : (
            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>Member task</Text>
              <Text style={styles.infoText}>
                This task will be created for your own account. Members cannot
                assign tasks to other users.
              </Text>
            </View>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.submitButton, loading && styles.disabledButton]}
            onPress={handleCreateTask}
            disabled={loading || improving}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Save Task</Text>
            )}
          </TouchableOpacity>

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
    color: COLORS.primary,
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
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.5,
    marginTop: 7,
    maxWidth: 230,
  },
  heroText: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    marginTop: 6,
    maxWidth: 250,
  },
  heroBadge: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginLeft: 10,
  },
  heroBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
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
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: -0.3,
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
  textArea: {
    minHeight: 110,
    textAlignVertical: "top",
  },

  aiButton: {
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
  aiButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  aiButtonSubtext: {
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

  infoBox: {
    backgroundColor: COLORS.successSoft,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    marginBottom: 14,
  },
  infoTitle: {
    color: COLORS.success,
    fontSize: 14,
    fontWeight: "900",
  },
  infoText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    marginTop: 5,
  },

  emptyBox: {
    backgroundColor: COLORS.warningSoft,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    fontWeight: "600",
  },

  submitButton: {
    height: 56,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 9 },
    elevation: 4,
  },
  disabledButton: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 0.3,
  },

  bottomSpace: {
    height: 20,
  },
});