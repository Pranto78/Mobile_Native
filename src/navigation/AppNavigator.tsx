import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { LoginScreen } from "../screens/auth/LoginScreen";
import { DashboardScreen } from "../screens/dashboard/DashboardScreen";
import { UsersScreen } from "../screens/users/UsersScreen";
import { CreateUserScreen } from "../screens/users/CreateUserScreen";
import { useAuthStore } from "../store/auth.store";
import { ProjectsScreen } from "../screens/projects/ProjectsScreen";
import { CreateProjectScreen } from "../screens/projects/CreateProjectScreen";

import { TasksScreen } from "../screens/tasks/TasksScreen";
import { CreateTaskScreen } from "../screens/tasks/CreateTaskScreen";

import { ReportsScreen } from "../screens/reports/ReportsScreen";

import { AIGenerateTasksScreen } from "../screens/ai/AIGenerateTasksScreen";

type RootStackParamList = {
  Login: undefined;
  Dashboard: undefined;
  Users: undefined;
  CreateUser: undefined;
  Projects: undefined;
  CreateProject: undefined;
  Tasks: undefined;
  CreateTask: undefined;
  Reports: undefined;
  AIGenerateTasks: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const token = useAuthStore((state) => state.token);

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!token ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Dashboard"
              component={DashboardScreen}
              options={{ title: "Dashboard" }}
            />
            <Stack.Screen
              name="Users"
              component={UsersScreen}
              options={{ title: "Users" }}
            />
            <Stack.Screen
              name="CreateUser"
              component={CreateUserScreen}
              options={{ title: "Create User" }}
            />
            <Stack.Screen
  name="Projects"
  component={ProjectsScreen}
  options={{ title: "Projects" }}
/>

<Stack.Screen
  name="CreateProject"
  component={CreateProjectScreen}
  options={{ title: "Create Project" }}
/>

<Stack.Screen
  name="Tasks"
  component={TasksScreen}
  options={{ title: "Tasks" }}
/>

<Stack.Screen
  name="CreateTask"
  component={CreateTaskScreen}
  options={{ title: "Create Task" }}
/>

<Stack.Screen
  name="Reports"
  component={ReportsScreen}
  options={{ title: "Reports" }}
/>

<Stack.Screen
  name="AIGenerateTasks"
  component={AIGenerateTasksScreen}
  options={{ title: "AI Tasks" }}
/>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
