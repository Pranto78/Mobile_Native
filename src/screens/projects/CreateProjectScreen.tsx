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

function UserSelectCard({
  user,
  selected,
  onPress,
  badge,
}: {
  user: User;
  selected: boolean;
  onPress: () => void;
  badge: "Leader" | "Member";
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.selectCard, selected && styles.selectedCard]}
      onPress={onPress}
    >
      <View style={[styles.avatar, selected && styles.selectedAvatar]}>
        <Text style={[styles.avatarText, selected && styles.selectedAvatarText]}>
          {getInitials(user.name)}
        </Text>
      </View>

      <View style={styles.selectInfo}>
        <Text style={styles.selectName}>{user.name}</Text>
        <Text style={styles.selectEmail}>{user.email}</Text>
      </View>

      <View>
        <View
          style={[
            styles.smallBadge,
            badge === "Leader" ? styles.leaderBadge : styles.memberBadge,
          ]}
        >
          <Text
            style={[
              styles.smallBadgeText,
              badge === "Leader" ? styles.leaderBadgeText : styles.memberBadgeText,
            ]}
          >
            {badge}
          </Text>
        </View>

        <View style={[styles.checkCircle, selected && styles.checkCircleActive]}>
          {selected ? <Text style={styles.checkText}>✓</Text> : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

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
  const [refreshing, setRefreshing] = useState(false);

  const leaders = useMemo(
    () => users.filter((user) => user.role === "LEADER"),
    [users]
  );

  const members = useMemo(
    () => users.filter((user) => user.role === "MEMBER"),
    [users]
  );

  const isAdmin = authUser?.role === "ADMIN";

  const fetchUsers = useCallback(async () => {
    try {
      setUsersLoading(true);

      const response = await api.get("/users");
      setUsers(response.data.users || []);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to fetch users"
      );
    } finally {
      setUsersLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  function onRefresh() {
    setRefreshing(true);
    fetchUsers();
  }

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
    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (!cleanName) {
      Alert.alert("Validation", "Project name is required.");
      return;
    }

    try {
      setLoading(true);

      await api.post("/projects", {
        name: cleanName,
        description: cleanDescription,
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
              <Text style={styles.eyebrow}>Project setup</Text>
              <Text style={styles.title}>Create Project</Text>
              <Text style={styles.subtitle}>
                Add a project, control visibility and assign the right team.
              </Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            <View>
              <Text style={styles.heroLabel}>New project</Text>
              <Text style={styles.heroTitle}>
                {name.trim() || "Untitled project"}
              </Text>
              <Text style={styles.heroText}>
                {selectedLeaderIds.length} leader selected •{" "}
                {selectedMemberIds.length} member selected
              </Text>
            </View>

            <View
              style={[
                styles.visibilityPill,
                isVisible ? styles.visiblePill : styles.hiddenPill,
              ]}
            >
              <Text
                style={[
                  styles.visibilityPillText,
                  isVisible ? styles.visiblePillText : styles.hiddenPillText,
                ]}
              >
                {isVisible ? "Visible" : "Hidden"}
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Project details</Text>
              <Text style={styles.sectionSubtitle}>
                Basic information that appears in project lists.
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Project name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter project name"
                placeholderTextColor={COLORS.muted}
                value={name}
                onChangeText={setName}
                editable={!loading}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Write a short project description"
                placeholderTextColor={COLORS.muted}
                value={description}
                onChangeText={setDescription}
                multiline
                editable={!loading}
              />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Visibility</Text>
              <Text style={styles.sectionSubtitle}>
                Choose whether this project should appear for assigned users.
              </Text>
            </View>

            <View style={styles.visibilityRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.visibilityOption,
                  isVisible && styles.activeVisibilityOption,
                ]}
                onPress={() => setIsVisible(true)}
                disabled={loading}
              >
                <View
                  style={[
                    styles.visibilityIcon,
                    isVisible && styles.activeVisibilityIcon,
                  ]}
                >
                  <Text
                    style={[
                      styles.visibilityIconText,
                      isVisible && styles.activeVisibilityIconText,
                    ]}
                  >
                    ✓
                  </Text>
                </View>

                <Text
                  style={[
                    styles.visibilityTitle,
                    isVisible && styles.activeVisibilityTitle,
                  ]}
                >
                  Visible
                </Text>
                <Text
                  style={[
                    styles.visibilityText,
                    isVisible && styles.activeVisibilityText,
                  ]}
                >
                  Show to assigned users
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.visibilityOption,
                  !isVisible && styles.activeVisibilityOption,
                ]}
                onPress={() => setIsVisible(false)}
                disabled={loading}
              >
                <View
                  style={[
                    styles.visibilityIcon,
                    !isVisible && styles.activeVisibilityIcon,
                  ]}
                >
                  <Text
                    style={[
                      styles.visibilityIconText,
                      !isVisible && styles.activeVisibilityIconText,
                    ]}
                  >
                    –
                  </Text>
                </View>

                <Text
                  style={[
                    styles.visibilityTitle,
                    !isVisible && styles.activeVisibilityTitle,
                  ]}
                >
                  Hidden
                </Text>
                <Text
                  style={[
                    styles.visibilityText,
                    !isVisible && styles.activeVisibilityText,
                  ]}
                >
                  Keep private for now
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {usersLoading && !refreshing ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading users...</Text>
            </View>
          ) : (
            <>
              {isAdmin ? (
                <View style={styles.card}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Assign leaders</Text>
                    <Text style={styles.sectionSubtitle}>
                      Select leaders who can access or manage this project.
                    </Text>
                  </View>

                  {leaders.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <Text style={styles.emptyTitle}>No leaders found</Text>
                      <Text style={styles.emptyText}>
                        Create a leader first, then assign them to this project.
                      </Text>
                    </View>
                  ) : (
                    <View>
                      {leaders.map((leader) => (
                        <UserSelectCard
                          key={leader._id}
                          user={leader}
                          badge="Leader"
                          selected={selectedLeaderIds.includes(leader._id)}
                          onPress={() => toggleLeader(leader._id)}
                        />
                      ))}
                    </View>
                  )}
                </View>
              ) : null}

              <View style={styles.card}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Assign members</Text>
                  <Text style={styles.sectionSubtitle}>
                    Members selected here will see this project in their list.
                  </Text>
                </View>

                {members.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyTitle}>No members found</Text>
                    <Text style={styles.emptyText}>
                      Create members first, then assign them to projects.
                    </Text>
                  </View>
                ) : (
                  <View>
                    {members.map((member) => (
                      <UserSelectCard
                        key={member._id}
                        user={member}
                        badge="Member"
                        selected={selectedMemberIds.includes(member._id)}
                        onPress={() => toggleMember(member._id)}
                      />
                    ))}
                  </View>
                )}
              </View>
            </>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleCreateProject}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Save Project</Text>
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
  },
  visibilityPill: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginLeft: 10,
  },
  visiblePill: {
    backgroundColor: "rgba(22, 163, 74, 0.18)",
  },
  hiddenPill: {
    backgroundColor: "rgba(245, 158, 11, 0.18)",
  },
  visibilityPillText: {
    fontSize: 11,
    fontWeight: "900",
  },
  visiblePillText: {
    color: "#BBF7D0",
  },
  hiddenPillText: {
    color: "#FDE68A",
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

  visibilityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  visibilityOption: {
    width: "48%",
    minHeight: 128,
    backgroundColor: COLORS.soft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 14,
  },
  activeVisibilityOption: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  visibilityIcon: {
    width: 32,
    height: 32,
    borderRadius: 13,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  activeVisibilityIcon: {
    backgroundColor: "rgba(255,255,255,0.24)",
  },
  visibilityIconText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "900",
  },
  activeVisibilityIconText: {
    color: "#FFFFFF",
  },
  visibilityTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
  },
  activeVisibilityTitle: {
    color: "#FFFFFF",
  },
  visibilityText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "700",
    marginTop: 4,
  },
  activeVisibilityText: {
    color: "#DBEAFE",
  },

  loadingCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    marginBottom: 14,
  },
  loadingText: {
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
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 17,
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
  selectInfo: {
    flex: 1,
  },
  selectName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
  },
  selectEmail: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  smallBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: "flex-end",
    marginBottom: 8,
  },
  leaderBadge: {
    backgroundColor: COLORS.primarySoft,
  },
  memberBadge: {
    backgroundColor: COLORS.successSoft,
  },
  smallBadgeText: {
    fontSize: 10,
    fontWeight: "900",
  },
  leaderBadgeText: {
    color: COLORS.primary,
  },
  memberBadgeText: {
    color: COLORS.success,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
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