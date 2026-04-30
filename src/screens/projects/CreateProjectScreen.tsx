import React, { useEffect, useState } from "react";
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

type User = {
  _id: string;
  name: string;
  email: string;
  role: "ADMIN" | "LEADER" | "MEMBER";
};

export function CreateProjectScreen() {
  const navigation = useNavigation<any>();
  const authUser = useAuthStore((state) => state.user);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isVisible, setIsVisible] = useState(true);

  const [users, setUsers] = useState<User[]>([]);
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<string[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(true);

  const leaders = users.filter((user) => user.role === "LEADER");
  const members = users.filter((user) => user.role === "MEMBER");

  async function fetchUsers() {
    try {
      const response = await api.get("/users");
      setUsers(response.data.users || []);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to fetch users"
      );
    } finally {
      setUsersLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  function toggleLeader(id: string) {
    setSelectedLeaderIds((prev) =>
      prev.includes(id)
        ? prev.filter((leaderId) => leaderId !== id)
        : [...prev, id]
    );
  }

  function toggleMember(id: string) {
    setSelectedMemberIds((prev) =>
      prev.includes(id)
        ? prev.filter((memberId) => memberId !== id)
        : [...prev, id]
    );
  }

  async function handleCreateProject() {
    if (!name.trim()) {
      Alert.alert("Validation", "Project name is required.");
      return;
    }

    try {
      setLoading(true);

      await api.post("/projects", {
        name,
        description,
        isVisible,
        assignedLeaderIds: selectedLeaderIds,
        assignedMemberIds: selectedMemberIds,
      });

      Alert.alert("Success", "Project created successfully.", [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to create project"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Create Project</Text>

      <Text style={styles.label}>Project Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter project name"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Enter description"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.label}>Visibility</Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={[
            styles.optionButton,
            isVisible && styles.activeOptionButton,
          ]}
          onPress={() => setIsVisible(true)}
        >
          <Text
            style={[
              styles.optionButtonText,
              isVisible && styles.activeOptionButtonText,
            ]}
          >
            VISIBLE
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.optionButton,
            !isVisible && styles.activeOptionButton,
          ]}
          onPress={() => setIsVisible(false)}
        >
          <Text
            style={[
              styles.optionButtonText,
              !isVisible && styles.activeOptionButtonText,
            ]}
          >
            HIDDEN
          </Text>
        </TouchableOpacity>
      </View>

      {usersLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator />
          <Text>Loading users...</Text>
        </View>
      ) : (
        <>
          {authUser?.role === "ADMIN" ? (
            <>
              <Text style={styles.sectionTitle}>Assign Leaders</Text>

              {leaders.length === 0 ? (
                <Text style={styles.helperText}>No leaders found.</Text>
              ) : (
                leaders.map((leader) => (
                  <TouchableOpacity
                    key={leader._id}
                    style={[
                      styles.selectCard,
                      selectedLeaderIds.includes(leader._id) &&
                        styles.selectedCard,
                    ]}
                    onPress={() => toggleLeader(leader._id)}
                  >
                    <Text style={styles.selectName}>{leader.name}</Text>
                    <Text>{leader.email}</Text>
                  </TouchableOpacity>
                ))
              )}
            </>
          ) : null}

          <Text style={styles.sectionTitle}>Assign Members</Text>

          {members.length === 0 ? (
            <Text style={styles.helperText}>No members found.</Text>
          ) : (
            members.map((member) => (
              <TouchableOpacity
                key={member._id}
                style={[
                  styles.selectCard,
                  selectedMemberIds.includes(member._id) && styles.selectedCard,
                ]}
                onPress={() => toggleMember(member._id)}
              >
                <Text style={styles.selectName}>{member.name}</Text>
                <Text>{member.email}</Text>
              </TouchableOpacity>
            ))
          )}
        </>
      )}

      <TouchableOpacity
        style={styles.submitButton}
        onPress={handleCreateProject}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>SAVE PROJECT</Text>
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
  row: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  optionButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#2196f3",
    padding: 12,
    borderRadius: 4,
    alignItems: "center",
  },
  activeOptionButton: {
    backgroundColor: "#2196f3",
  },
  optionButtonText: {
    color: "#2196f3",
    fontWeight: "bold",
  },
  activeOptionButtonText: {
    color: "#fff",
  },
  loadingBox: {
    marginTop: 20,
    alignItems: "center",
    gap: 8,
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
});