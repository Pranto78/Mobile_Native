import React, { useEffect, useMemo, useState } from "react";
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

type Role = "LEADER" | "MEMBER";

type Leader = {
  _id: string;
  name: string;
  email: string;
};

const COLORS = {
  bg: "#F6F8FC",
  card: "#FFFFFF",
  text: "#0F172A",
  muted: "#64748B",
  border: "#E2E8F0",
  soft: "#F8FAFC",

  primary: "#2563EB",
  primaryDark: "#1D4ED8",
  primarySoft: "#DBEAFE",

  success: "#16A34A",
  successSoft: "#DCFCE7",

  warning: "#F59E0B",
  warningSoft: "#FEF3C7",

  danger: "#DC2626",
  dangerSoft: "#FEE2E2",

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

export function CreateUserScreen() {
  const navigation = useNavigation<any>();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("password123");
  const [role, setRole] = useState<Role>("LEADER");
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [selectedLeaderId, setSelectedLeaderId] = useState("");

  const [loading, setLoading] = useState(false);
  const [leadersLoading, setLeadersLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const selectedLeader = useMemo(
    () => leaders.find((leader) => leader._id === selectedLeaderId),
    [leaders, selectedLeaderId]
  );

  async function fetchLeaders() {
    try {
      setLeadersLoading(true);

      const response = await api.get("/users/leaders");
      setLeaders(response.data.leaders || []);
    } catch (error) {
      console.log("Failed to fetch leaders", error);
    } finally {
      setLeadersLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    fetchLeaders();
  }, []);

  function onRefresh() {
    setRefreshing(true);
    fetchLeaders();
  }

  function selectRole(nextRole: Role) {
    setRole(nextRole);

    if (nextRole === "LEADER") {
      setSelectedLeaderId("");
    }
  }

  async function handleCreateUser() {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanName || !cleanEmail || !cleanPassword) {
      Alert.alert("Validation", "Please fill all required fields.");
      return;
    }

    if (role === "MEMBER" && !selectedLeaderId) {
      Alert.alert("Validation", "Please select a leader for this member.");
      return;
    }

    try {
      setLoading(true);

      const body: {
        name: string;
        email: string;
        password: string;
        role: Role;
        leaderId?: string;
      } = {
        name: cleanName,
        email: cleanEmail,
        password: cleanPassword,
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
              <Text style={styles.eyebrow}>Admin action</Text>
              <Text style={styles.title}>Create User</Text>
              <Text style={styles.subtitle}>
                Add a leader or member account with role-based access.
              </Text>
            </View>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <Text style={styles.summaryIconText}>
                {role === "LEADER" ? "L" : "M"}
              </Text>
            </View>

            <View style={styles.summaryTextWrap}>
              <Text style={styles.summaryTitle}>
                Creating a {role.toLowerCase()} account
              </Text>
              <Text style={styles.summaryText}>
                {role === "LEADER"
                  ? "Leaders can manage assigned members, projects, tasks and reports."
                  : "Members are linked to a leader and manage only their own tasks and reports."}
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Account details</Text>
              <Text style={styles.sectionSubtitle}>
                Enter basic login information.
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter full name"
                placeholderTextColor={COLORS.muted}
                value={name}
                onChangeText={setName}
                editable={!loading}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor={COLORS.muted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                editable={!loading}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Temporary password</Text>

              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter password"
                  placeholderTextColor={COLORS.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  editable={!loading}
                />

                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.showButton}
                  onPress={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                >
                  <Text style={styles.showButtonText}>
                    {showPassword ? "Hide" : "Show"}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.helperText}>
                You can change this default password before saving.
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Role</Text>
              <Text style={styles.sectionSubtitle}>
                Select what this user can access.
              </Text>
            </View>

            <View style={styles.roleRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.roleButton,
                  role === "LEADER" && styles.activeRoleButton,
                ]}
                onPress={() => selectRole("LEADER")}
                disabled={loading}
              >
                <View
                  style={[
                    styles.roleDot,
                    role === "LEADER" && styles.activeRoleDot,
                  ]}
                />
                <Text
                  style={[
                    styles.roleButtonText,
                    role === "LEADER" && styles.activeRoleButtonText,
                  ]}
                >
                  Leader
                </Text>
                <Text
                  style={[
                    styles.roleHint,
                    role === "LEADER" && styles.activeRoleHint,
                  ]}
                >
                  Team access
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.roleButton,
                  role === "MEMBER" && styles.activeRoleButton,
                ]}
                onPress={() => selectRole("MEMBER")}
                disabled={loading}
              >
                <View
                  style={[
                    styles.roleDot,
                    role === "MEMBER" && styles.activeRoleDot,
                  ]}
                />
                <Text
                  style={[
                    styles.roleButtonText,
                    role === "MEMBER" && styles.activeRoleButtonText,
                  ]}
                >
                  Member
                </Text>
                <Text
                  style={[
                    styles.roleHint,
                    role === "MEMBER" && styles.activeRoleHint,
                  ]}
                >
                  Self access
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {role === "MEMBER" ? (
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Assign leader</Text>
                <Text style={styles.sectionSubtitle}>
                  A member must belong to one leader.
                </Text>
              </View>

              {leadersLoading && !refreshing ? (
                <View style={styles.loadingLeadersBox}>
                  <ActivityIndicator color={COLORS.primary} />
                  <Text style={styles.loadingLeadersText}>Loading leaders...</Text>
                </View>
              ) : leaders.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>No leaders found</Text>
                  <Text style={styles.emptyText}>
                    Create a leader first, then return here to create a member.
                  </Text>
                </View>
              ) : (
                <View style={styles.leaderList}>
                  {leaders.map((leader) => {
                    const selected = selectedLeaderId === leader._id;

                    return (
                      <TouchableOpacity
                        key={leader._id}
                        activeOpacity={0.85}
                        style={[
                          styles.leaderCard,
                          selected && styles.selectedLeaderCard,
                        ]}
                        onPress={() => setSelectedLeaderId(leader._id)}
                        disabled={loading}
                      >
                        <View
                          style={[
                            styles.avatar,
                            selected && styles.selectedAvatar,
                          ]}
                        >
                          <Text
                            style={[
                              styles.avatarText,
                              selected && styles.selectedAvatarText,
                            ]}
                          >
                            {getInitials(leader.name)}
                          </Text>
                        </View>

                        <View style={styles.leaderInfo}>
                          <Text style={styles.leaderName}>{leader.name}</Text>
                          <Text style={styles.leaderEmail}>{leader.email}</Text>
                        </View>

                        <View
                          style={[
                            styles.radioOuter,
                            selected && styles.radioOuterSelected,
                          ]}
                        >
                          {selected ? <View style={styles.radioInner} /> : null}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {selectedLeader ? (
                <View style={styles.selectedInfoBox}>
                  <Text style={styles.selectedInfoTitle}>Selected leader</Text>
                  <Text style={styles.selectedInfoText}>
                    {selectedLeader.name} will manage this member.
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleCreateUser}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Save User</Text>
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
  title: {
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

  summaryCard: {
    backgroundColor: COLORS.dark,
    borderRadius: 28,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  summaryIcon: {
    width: 54,
    height: 54,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  summaryIconText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
  },
  summaryTextWrap: {
    flex: 1,
  },
  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
  summaryText: {
    color: "#CBD5E1",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    fontWeight: "600",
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
    height: 52,
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 15,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "600",
  },
  passwordWrap: {
    height: 52,
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  passwordInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 15,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "600",
  },
  showButton: {
    height: "100%",
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  showButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "900",
  },
  helperText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    marginTop: 7,
  },

  roleRow: {
    flexDirection: "row",
    gap: 12,
  },
  roleButton: {
    flex: 1,
    minHeight: 118,
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 14,
  },
  activeRoleButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleDot: {
    width: 28,
    height: 28,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    marginBottom: 12,
  },
  activeRoleDot: {
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  roleButtonText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
  },
  activeRoleButtonText: {
    color: "#FFFFFF",
  },
  roleHint: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  activeRoleHint: {
    color: "#DBEAFE",
  },

  loadingLeadersBox: {
    backgroundColor: COLORS.soft,
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadingLeadersText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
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
  leaderList: {
    gap: 10,
  },
  leaderCard: {
    backgroundColor: COLORS.soft,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
  },
  selectedLeaderCard: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectedAvatar: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  selectedAvatarText: {
    color: "#FFFFFF",
  },
  leaderInfo: {
    flex: 1,
  },
  leaderName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
  },
  leaderEmail: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  radioOuterSelected: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  selectedInfoBox: {
    backgroundColor: COLORS.successSoft,
    borderRadius: 16,
    padding: 13,
    marginTop: 14,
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
  submitButtonDisabled: {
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