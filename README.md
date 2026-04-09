# JudgeFlow - Event Evaluation & Scoring Platform

> **Made by Harsh Parmar by using Gemini AI and Claude Code**

JudgeFlow is a comprehensive, real-time evaluation and scoring platform designed for hackathons, project showcases, and competitions. It streamlines the entire process from team registration to judge evaluation and final leaderboard generation.

## 🌟 Features

- **Event Management**: Create and manage multiple events seamlessly.
- **Dynamic Scoring Rubrics**: Define custom scoring parameters, weights, and detailed descriptions for judges.
- **Public Team Registration**: Generate QR codes and shareable links for teams to self-register.
- **Judge Assignment**: Assign specific teams to specific judges to distribute the workload.
- **Intuitive Judge Panel**: A mobile-friendly interface for judges to input scores, view rubrics, and leave feedback.
- **Real-Time Leaderboard**: Live calculation of scores, weights, and rankings.
- **Role-Based Access Control**: Secure access for Global Admins, Event Admins, and Judges.

---

## 📂 Folder Structure

The application is built using React, TypeScript, Vite, Tailwind CSS, and Firebase.

```text
src/
├── components/         # Reusable UI components (Sidebar, PageHeader, etc.)
├── lib/                # Utility functions (e.g., Tailwind class merging)
├── pages/              # Application routes and main views
│   ├── admin/          # Admin dashboard (Overview, Events, Teams, Users, Parameters)
│   ├── JudgeScoring.tsx# The main evaluation interface for judges
│   ├── PublicRegistration.tsx # Public-facing form for team sign-ups
│   ├── TeamResults.tsx # Leaderboard and detailed scoring breakdowns
│   └── Login.tsx       # Authentication and landing page
├── store/              # Zustand state management and Firebase listeners (useStore.ts)
├── App.tsx             # Main application component and React Router setup
├── main.tsx            # React entry point
└── index.css           # Global styles and Tailwind configuration
```

---

## 👑 Admin Guide: How to Create and Manage an Event

As an administrator, follow these steps to set up a new competition:

### 1. Create the Event
1. Log in to the platform.
2. Navigate to the **Events** tab in the sidebar.
3. Click **Create Event**, fill in the event name and details, and set it as the "Active" event.

### 2. Define Scoring Parameters (Rubric)
1. Navigate to the **Parameters** tab.
2. Add the criteria judges will use to evaluate teams (e.g., "Design", "Technical Complexity", "Innovation").
3. Set the maximum score and weight for each parameter.
4. **Important:** Add a detailed **Description** for each parameter. This acts as the rubric (e.g., "1 = Poor, 3 = Average, 5 = Excellent") and will be visible to judges.

### 3. Register Teams
1. Navigate to the **Teams** tab.
2. You can manually add teams, OR click **QR Code / Link** to share the public registration form.
3. Participants can scan the QR code to fill out their details (Team Name, Leader, Project Idea, etc.).
4. Approve pending teams from the dashboard.

### 4. Assign Judges
1. Navigate to the **Users** tab.
2. Ensure your judges have logged in at least once so they appear in the system.
3. Change their role to **Judge** for the current event.
4. Click **Assign Teams** next to a judge's name to allocate specific teams for them to evaluate.

---

## ⚖️ Judge Guide: How to Evaluate Teams

If you have been assigned as a judge, the process is simple and mobile-friendly:

1. **Log In**: Sign in using your registered Google account.
2. **Select the Event**: Ensure you are in the correct active event.
3. **Go to Evaluate**: Click on the **Evaluate** tab in the sidebar.
4. **Select a Team**: Choose the Round and the Team you are currently judging. (You will only see teams assigned to you, or all teams if the admin hasn't restricted it).
5. **View the Rubric**: Next to each scoring parameter, click the small **"i" (info) icon**. This will drop down a detailed description explaining exactly what criteria to use for scoring (e.g., what constitutes a 1 vs. a 5).
6. **Input Scores**: Tap the numbers to assign a score for each category.
7. **Leave Feedback**: Provide constructive written feedback in the text box at the bottom.
8. **Submit**: Click **Submit Evaluation**. You can then immediately select the next team.

*(Note: If you have a conflict of interest with a team, you can check the "Abstain" box to skip scoring them without penalizing their average).*

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Framer Motion (Animations), Lucide React (Icons)
- **Backend/Database**: Firebase (Firestore, Authentication)
- **State Management**: Zustand
- **Routing**: React Router DOM
