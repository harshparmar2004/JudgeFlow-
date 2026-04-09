export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'admin' | 'judge' | 'pending' | 'rejected'; // Effective role for current event
  globalRole?: 'admin' | 'user';
  assignedTeams?: string[]; // Array of team IDs assigned to this judge for the current event
  createdAt: string;
}

export interface EventUser {
  uid: string;
  role: 'admin' | 'judge' | 'pending' | 'rejected';
}

export interface Team {
  id: string;
  name: string;
  leaderName?: string;
  idea?: string;
  customFields?: Record<string, string>;
  status?: 'pending' | 'approved';
  createdAt?: number;
}

export interface Round {
  id: string;
  name: string;
  isLocked?: boolean;
  isPublished?: boolean;
  isResultsPublished?: boolean;
  createdAt?: number;
}

export interface Parameter {
  id: string;
  name: string;
  maxScore: number;
  weight?: number;
  description?: string;
  section?: string;
  minLabel?: string;
  maxLabel?: string;
  createdAt?: number;
}

export interface Score {
  id: string;
  teamId: string;
  judgeId: string;
  judgeName?: string;
  judgePhoto?: string;
  roundId: string;
  scores: Record<string, number>; // parameterId -> score
  feedback?: string;
  isAbstained?: boolean;
  totalScore: number;
  timestamp: number;
}

export interface EventData {
  id: string;
  name: string;
  createdBy?: string;
  teamCustomFields?: { id: string; label: string; required?: boolean }[];
  createdAt?: string;
  isArchived?: boolean;
  judgesCount?: number;
}
