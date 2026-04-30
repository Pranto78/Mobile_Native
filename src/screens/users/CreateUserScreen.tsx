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

type Role = "LEADER" | "MEMBER";

type Leader = {
  _id: string;
  name: string;
  email: string;
};

export function CreateUserScreen() {
  const navigation = useNavigation<any>();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("password123");
  const [role, setRole] = useState<Role>("LEADER");
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [selectedLeaderId, setSelectedLeaderId] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchLeaders() {
    try {
      const response = await api.get("/users/leaders");
      setLeaders(response.data.leaders || []);
    } catch (error) {
      console.log("Failed to fetch leaders", error);
    }
  }

  useEffect(() => {
    fetchLeaders();
  }, []);

  async function handleCreateUser() {
    if (!name || !email || !password || !role) {
      Alert.alert("Validation", "Please fill all required fields.");
      return;
    }

    if (role === "MEMBER" && !selectedLeaderId) {
      Alert.alert("Validation", "Please select a leader for the member.");
      return;
    }

    try {
      setLoading(true);

      const body: any = {
        name,
        email,
        password,
        role,
      };

      if (role === "MEMBER") {
        body.leaderId = selectedLeaderId;
      }

      await api.post("/users", body);

      Alert.alert("Success", "User created successfully.", [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to create user"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Create User</Text>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter name"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Text style={styles.label}>Password</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <Text style={styles.label}>Role</Text>

      <View style={styles.roleRow}>
        <TouchableOpacity
          style={[
            styles.roleButton,
            role === "LEADER" && styles.activeRoleButton,
          ]}
          onPress={() => {
            setRole("LEADER");
            setSelectedLeaderId("");
          }}
        >
          <Text
            style={[
              styles.roleButtonText,
              role === "LEADER" && styles.activeRoleButtonText,
            ]}
          >
            LEADER
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.roleButton,
            role === "MEMBER" && styles.activeRoleButton,
          ]}
          onPress={() => setRole("MEMBER")}
        >
          <Text
            style={[
              styles.roleButtonText,
              role === "MEMBER" && styles.activeRoleButtonText,
            ]}
          >
            MEMBER
          </Text>
        </TouchableOpacity>
      </View>

      {role === "MEMBER" ? (
        <View>
          <Text style={styles.label}>Select Leader</Text>

          {leaders.length === 0 ? (
            <Text style={styles.helperText}>
              No leaders found. Create a leader first.
            </Text>
          ) : (
            leaders.map((leader) => (
              <TouchableOpacity
                key={leader._id}
                style={[
                  styles.leaderCard,
                  selectedLeaderId === leader._id && styles.selectedLeaderCard,
                ]}
                onPress={() => setSelectedLeaderId(leader._id)}
              >
                <Text style={styles.leaderName}>{leader.name}</Text>
                <Text>{leader.email}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      ) : null}

      <TouchableOpacity
        style={styles.submitButton}
        onPress={handleCreateUser}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>SAVE USER</Text>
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
  input: {
    borderWidth: 1,
    borderColor: "#777",
    padding: 12,
    borderRadius: 4,
    backgroundColor: "#fff",
  },
  roleRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  roleButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#2196f3",
    padding: 12,
    borderRadius: 4,
    alignItems: "center",
  },
  activeRoleButton: {
    backgroundColor: "#2196f3",
  },
  roleButtonText: {
    color: "#2196f3",
    fontWeight: "bold",
  },
  activeRoleButtonText: {
    color: "#fff",
  },
  leaderCard: {
    padding: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 4,
    marginBottom: 8,
  },
  selectedLeaderCard: {
    borderColor: "#2196f3",
    borderWidth: 2,
  },
  leaderName: {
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