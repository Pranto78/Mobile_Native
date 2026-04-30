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

  const [improving, setImproving] = useState(false);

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
      error?.response?.data?.message || "Failed to load data"
    );
  } finally {
    setInitialLoading(false);
  }
}, [authUser?.id, authUser?.role]);

useEffect(() => {
  loadData();
}, [loadData]);


async function handleImproveWriting() {
  if (!title.trim()) {
    Alert.alert("Validation", "Please enter a task title first.");
    return;
  }

  try {
    setImproving(true);

    const response = await api.post("/ai/improve-writing", {
      title,
      description,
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
    if (!title.trim()) {
      Alert.alert("Validation", "Task title is required.");
      return;
    }

    if (!selectedProjectId) {
      Alert.alert("Validation", "Please select a project.");
      return;
    }

    try {
      setLoading(true);

      const body: any = {
        title,
        description,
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
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading form...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Create Task</Text>

      <Text style={styles.label}>Task Title</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter task title"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Enter description"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <TouchableOpacity
  style={styles.aiButton}
  onPress={handleImproveWriting}
  disabled={improving}
>
  {improving ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Text style={styles.aiButtonText}>AI IMPROVE TITLE & DESCRIPTION</Text>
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

      {authUser?.role !== "MEMBER" ? (
        <>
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
        </>
      ) : null}

      <TouchableOpacity
        style={styles.submitButton}
        onPress={handleCreateTask}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>SAVE TASK</Text>
        )}
      </TouchableOpacity>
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
    marginTop: 18,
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
    minHeight: 90,
    textAlignVertical: "top",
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
  helperText: {
    color: "#777",
    marginBottom: 10,
  },
  submitButton: {
    marginTop: 24,
    backgroundColor: "#2196f3",
    padding: 14,
    borderRadius: 4,
  },
  submitButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },

  aiButton: {
  backgroundColor: "#673ab7",
  padding: 12,
  borderRadius: 4,
  marginTop: 12,
},
aiButtonText: {
  color: "#fff",
  textAlign: "center",
  fontWeight: "bold",
},
});
