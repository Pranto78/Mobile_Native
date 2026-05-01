<div align="center">

# 📱 Team Report Manager — Mobile App

> **React Native CLI · TypeScript · Zustand · Axios · Android**

[![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://developer.android.com)
[![Zustand](https://img.shields.io/badge/Zustand-433E38?style=for-the-badge&logo=react&logoColor=white)](https://github.com/pmndrs/zustand)
[![Axios](https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge&logo=axios&logoColor=white)](https://axios-http.com)

</div>

## 🧪 Demo Credentials
 
 
| Role | Email | Password |
|---|---|---|
| 👑 Admin | `admin@example.com` | `password123` |
| 🏆 Leader | `leader@example.com` | `password123` |
| 👤 Member | `member@example.com` | `password123` |
 
---

APK LINK: https://drive.google.com/file/d/1FtXweIPJgrg0kg6oJTko0rK4WUJC0vJt/view?usp=sharing

---

## 📋 Overview

A React Native CLI mobile app that connects to the **Team Report Manager** backend API, delivering role-based task management, project tracking, AI task generation, and email reporting — all from your Android device.

---

## ⚙️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native CLI |
| Language | TypeScript |
| Navigation | React Navigation |
| State Management | Zustand |
| HTTP Client | Axios |
| Target Platform | Android |

---

## ✨ Features

- 🔐 **Login / logout** with JWT authentication via Zustand store
- 📊 **Role-based dashboard** with stats, visual cards & quick actions
- 👥 **User management** — create and view users by role
- 📁 **Project list** and creation screen
- ✅ **Task management** — create, update status, carry-over, and lock display
- 📝 **Reports screen** — daily reports grouped by project or user
- 💬 **WhatsApp copy** and native share support
- 📧 **Email report sending** for Admin / Leader roles
- 🤖 **AI bulk task generation** and writing improvement via Groq

---

## 🗂️ Project Structure

```
mobile/
├── android/
├── src/
│   ├── api/
│   │   └── client.ts
│   ├── navigation/
│   │   └── AppNavigator.tsx
│   ├── screens/
│   │   ├── ai/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── projects/
│   │   ├── reports/
│   │   ├── tasks/
│   │   └── users/
│   └── store/
│       └── auth.store.ts
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### 1. Install Dependencies

```bash
cd mobile
npm install
```

### 2. Configure Backend URL

Open `src/api/client.ts` and set the correct base URL:

```ts
export const api = axios.create({
  baseURL: "http://10.0.2.2:5000/api", // Android Emulator
  timeout: 15000,
});
```

| Environment | Base URL |
|---|---|
| 🖥️ Android Emulator | `http://10.0.2.2:5000/api` |
| 📱 Real Android Device | `http://<your-local-ip>:5000/api` |

> ℹ️ For a real device, find your computer's local IP (e.g. `192.168.0.105`) and make sure the phone and computer share the same Wi-Fi network.

### 3. Start the Backend First

Ensure the backend is running at:

```
http://localhost:5000
```

### 4. Run on Android

```bash
npx react-native run-android
```

---

## 📱 App Screens

### 🔑 Auth
| Screen | Description |
|---|---|
| `LoginScreen` | Email/password login, stores JWT via Zustand |

### 📊 Dashboard
| Screen | Description |
|---|---|
| `DashboardScreen` | Role-based stats, task completion %, visual cards, quick actions |

### 👥 Users
| Screen | Description |
|---|---|
| `UsersScreen` | List users (scoped by role) |
| `CreateUserScreen` | Admin-only user creation |

### 📁 Projects
| Screen | Description |
|---|---|
| `ProjectsScreen` | View all or assigned projects |
| `CreateProjectScreen` | Admin / Leader project creation |

### ✅ Tasks
| Screen | Description |
|---|---|
| `TasksScreen` | Task list with status, timer state, carry-over & lock display |
| `CreateTaskScreen` | Create tasks (scoped by role) |

### 📝 Reports
| Screen | Description |
|---|---|
| `ReportsScreen` | Daily reports, group by project/user, WhatsApp copy, share, email send |

### 🤖 AI
| Screen | Description |
|---|---|
| `AIGenerateTasksScreen` | Bulk AI task generation — select and save tasks |

---

## 🛡️ Role-Based UI

| Screen / Feature | 👑 Admin | 🏆 Leader | 👤 Member |
|---|:---:|:---:|:---:|
| Dashboard | ✅ | ✅ | ✅ |
| Users | ✅ | Assigned members | ❌ |
| Create User | ✅ | ❌ | ❌ |
| Projects | ✅ | ✅ | Assigned only |
| Create Project | ✅ | ✅ | ❌ |
| Tasks | ✅ | ✅ | Own tasks |
| Create Task | ✅ | ✅ | Self only |
| AI Task Generator | ✅ | ✅ | ❌ |
| Reports | ✅ | ✅ | Own report |
| Send Email Report | ✅ | ✅ | ❌ |

---


## 📦 Build

### Debug APK

```bash
cd mobile
npx react-native run-android
```

### Release APK

```bash
cd mobile/android

# Clean previous build
gradlew clean

# Build release
gradlew assembleRelease
```

Output APK path:

```
mobile/android/app/build/outputs/apk/release/app-release.apk
```

---

## 📡 Real Device Notes

1. Connect your Android phone and computer to the **same Wi-Fi network**
2. Find your computer's local IP address
3. Update `src/api/client.ts`:

```ts
baseURL: "http://192.168.x.x:5000/api"
```

4. Enable **USB Debugging** on your device or run wirelessly via `adb`

---

<div align="center">

Built for teams that move fast. 🚀

</div>
