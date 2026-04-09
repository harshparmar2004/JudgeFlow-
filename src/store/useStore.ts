import { create } from 'zustand';
import { Team, Round, Parameter, Score, EventData, User } from '../types';
import { auth, db, googleProvider } from '../firebase';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, getDoc, getDocs, writeBatch, increment } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface AppState {
  events: Record<string, EventData>;
  currentEventId: string;
  
  teams: Team[];
  rounds: Round[];
  parameters: Parameter[];
  scores: Score[];
  users: User[]; // Event users
  globalUsers: User[]; // All users in DB
  eventRoles: Record<string, 'admin' | 'judge' | 'pending' | 'rejected'>;
  eventAssignedTeams: Record<string, string[]>;
  
  currentUser: User | null;
  isAuthReady: boolean;
  
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  
  // Event actions
  switchEvent: (eventId: string) => void;
  setActiveEvent: (eventId: string) => Promise<void>;
  createEvent: (name: string) => Promise<void>;
  updateEventName: (id: string, name: string) => Promise<void>;
  updateEventCustomFields: (id: string, fields: { id: string; label: string; required?: boolean }[]) => Promise<void>;
  archiveEvent: (id: string, isArchived: boolean) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;

  addScore: (scoreData: Omit<Score, 'id' | 'timestamp' | 'totalScore'>) => Promise<void>;
  updateScore: (id: string, scoreData: Partial<Score>) => Promise<void>;
  
  // Admin actions
  addTeam: (name: string, leaderName?: string, idea?: string, customFields?: Record<string, string>) => Promise<void>;
  registerTeam: (eventId: string, name: string, leaderName?: string, idea?: string, customFields?: Record<string, string>) => Promise<void>;
  approveTeam: (id: string) => Promise<void>;
  addTeamsBulk: (teams: {name: string, leaderName?: string, idea?: string, customFields?: Record<string, string>}[]) => Promise<void>;
  updateTeam: (id: string, name: string, leaderName?: string, idea?: string, customFields?: Record<string, string>) => Promise<void>;
  removeTeam: (id: string) => Promise<void>;
  
  addRound: (name: string, isLocked?: boolean, isPublished?: boolean, isResultsPublished?: boolean) => Promise<void>;
  updateRound: (id: string, name: string, isLocked?: boolean, isPublished?: boolean, isResultsPublished?: boolean) => Promise<void>;
  removeRound: (id: string) => Promise<void>;
  
  addParameter: (name: string, maxScore: number, section?: string, weight?: number, description?: string, minLabel?: string, maxLabel?: string) => Promise<void>;
  updateParameter: (id: string, name: string, maxScore: number, section?: string, weight?: number, description?: string, minLabel?: string, maxLabel?: string) => Promise<void>;
  removeParameter: (id: string) => Promise<void>;
  
  updateUserRole: (uid: string, role: 'admin' | 'judge' | 'pending' | 'rejected') => Promise<void>;
  assignTeamsToJudge: (uid: string, teamIds: string[]) => Promise<void>;
  removeUserFromEvent: (uid: string) => Promise<void>;
  
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

export const useStore = create<AppState>()((set, get) => ({
  events: {},
  currentEventId: '',
  teams: [],
  rounds: [],
  parameters: [],
  scores: [],
  users: [],
  globalUsers: [],
  eventRoles: {},
  eventAssignedTeams: {},
  currentUser: null,
  isAuthReady: false,
  isDarkMode: localStorage.getItem('darkMode') !== null 
    ? localStorage.getItem('darkMode') === 'true' 
    : window.matchMedia('(prefers-color-scheme: dark)').matches,

  toggleDarkMode: () => {
    set((state) => {
      const newMode = !state.isDarkMode;
      localStorage.setItem('darkMode', String(newMode));
      if (newMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return { isDarkMode: newMode };
    });
  },

  loginWithGoogle: async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        // Create new user profile
        const isHardcodedAdmin = user.email === 'harshparma007@gmail.com' || user.email === 'op0816@gmail.com';
        const globalRole = isHardcodedAdmin ? 'admin' : 'user';
        const newUser: User = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'Unknown',
          photoURL: user.photoURL || '',
          globalRole,
          role: globalRole === 'admin' ? 'admin' : 'pending',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'users', user.uid), newUser);
        
        // Increment global user count
        try {
          const statsRef = doc(db, 'system', 'stats');
          const statsDoc = await getDoc(statsRef);
          if (!statsDoc.exists()) {
            await setDoc(statsRef, { totalUsers: 1 });
          } else {
            await updateDoc(statsRef, { totalUsers: increment(1) });
          }
        } catch (e) {
          console.error('Failed to update global stats', e);
        }
      }
    } catch (error: any) {
      if (
        error.code === 'auth/popup-closed-by-user' || 
        error.message?.includes('popup-closed-by-user') ||
        error.code === 'auth/cancelled-popup-request' ||
        error.message?.includes('cancelled-popup-request')
      ) {
        console.log('Login cancelled by user');
      } else {
        console.error('Login error:', error);
      }
      throw error;
    }
  },

  logout: async () => {
    await signOut(auth);
  },

  switchEvent: (eventId: string) => {
    set({ currentEventId: eventId });
    const state = get();
    const isGlobalAdmin = state.currentUser?.globalRole === 'admin' || state.currentUser?.email === 'harshparma007@gmail.com' || state.currentUser?.email === 'op0816@gmail.com';
    if (isGlobalAdmin) {
      state.setActiveEvent(eventId);
    }
  },

  setActiveEvent: async (eventId: string) => {
    try {
      await setDoc(doc(db, 'system', 'settings'), { activeEventId: eventId }, { merge: true });
    } catch (error) {
      console.error("Failed to set active event:", error);
    }
  },

  createEvent: async (name: string) => {
    const newEventId = Math.random().toString(36).substring(2, 9);
    const newEvent: EventData = {
      id: newEventId,
      name,
      createdBy: auth.currentUser?.uid || '',
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'events', newEventId), newEvent);
      set({ currentEventId: newEventId });
      const state = get();
      state.setActiveEvent(newEventId);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${newEventId}`);
    }
  },

  updateEventName: async (id: string, name: string) => {
    if (!id) return;
    try {
      await updateDoc(doc(db, 'events', id), { name });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${id}`);
    }
  },

  updateEventCustomFields: async (id: string, fields: { id: string; label: string; required?: boolean }[]) => {
    if (!id) return;
    try {
      await updateDoc(doc(db, 'events', id), { teamCustomFields: fields });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${id}`);
    }
  },

  archiveEvent: async (id: string, isArchived: boolean) => {
    if (!id) return;
    try {
      await updateDoc(doc(db, 'events', id), { isArchived });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${id}`);
    }
  },

  deleteEvent: async (id: string) => {
    if (!id) return;
    try {
      await deleteDoc(doc(db, 'events', id));
      // Fallback to another event if current is deleted
      const state = get();
      if (state.currentEventId === id) {
        const remainingEvents = Object.keys(state.events).filter(eId => eId !== id);
        if (remainingEvents.length > 0) {
          set({ currentEventId: remainingEvents[0] });
          state.setActiveEvent(remainingEvents[0]);
        } else {
          set({ currentEventId: '' });
          state.setActiveEvent('');
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `events/${id}`);
    }
  },

  addScore: async (scoreData) => {
    const state = get();
    if (!state.currentEventId) return;
    
    let totalScore = 0;
    if (!scoreData.isAbstained) {
      Object.entries(scoreData.scores).forEach(([paramId, score]) => {
        const param = state.parameters.find(p => p.id === paramId);
        const weight = param?.weight ?? 1;
        totalScore += Number(score) * weight;
      });
    }

    const id = `${scoreData.teamId}_${scoreData.roundId}_${scoreData.judgeId}`;
    const newScore: Score = {
      ...scoreData,
      judgeName: state.currentUser?.displayName || 'Unknown Judge',
      judgePhoto: state.currentUser?.photoURL || '',
      feedback: scoreData.feedback || "",
      id,
      totalScore,
      timestamp: Date.now(),
    };
    try {
      await setDoc(doc(db, `events/${state.currentEventId}/scores`, id), newScore);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${state.currentEventId}/scores/${id}`);
    }
  },

  updateScore: async (id, scoreData) => {
    const state = get();
    if (!state.currentEventId) return;

    const currentScore = state.scores.find(s => s.id === id);
    if (!currentScore) return;

    let totalScore = 0;
    const isAbstained = scoreData.isAbstained !== undefined ? scoreData.isAbstained : currentScore.isAbstained;
    const scores = scoreData.scores || currentScore.scores;

    if (!isAbstained) {
      Object.entries(scores).forEach(([paramId, score]) => {
        const param = state.parameters.find(p => p.id === paramId);
        const weight = param?.weight ?? 1;
        totalScore += Number(score) * weight;
      });
    }

    try {
      await updateDoc(doc(db, `events/${state.currentEventId}/scores`, id), {
        ...scoreData,
        totalScore,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${state.currentEventId}/scores/${id}`);
    }
  },

  addTeam: async (name, leaderName = '', idea = '', customFields = {}) => {
    const state = get();
    if (!state.currentEventId) return;
    const id = Math.random().toString(36).substring(2, 9);
    try {
      await setDoc(doc(db, `events/${state.currentEventId}/teams`, id), { id, name, leaderName, idea, customFields, status: 'approved', createdAt: Date.now() });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${state.currentEventId}/teams/${id}`);
    }
  },

  registerTeam: async (eventId, name, leaderName = '', idea = '', customFields = {}) => {
    const id = Math.random().toString(36).substring(2, 9);
    try {
      await setDoc(doc(db, `events/${eventId}/teams`, id), { id, name, leaderName, idea, customFields, status: 'pending', createdAt: Date.now() });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${eventId}/teams/${id}`);
    }
  },

  approveTeam: async (id) => {
    const state = get();
    if (!state.currentEventId) return;
    try {
      await updateDoc(doc(db, `events/${state.currentEventId}/teams`, id), { status: 'approved' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${state.currentEventId}/teams/${id}`);
    }
  },

  addTeamsBulk: async (teamsToAdd) => {
    const state = get();
    if (!state.currentEventId) return;
    
    try {
      const batch = writeBatch(db);
      const now = Date.now();
      teamsToAdd.forEach((team, index) => {
        const id = Math.random().toString(36).substring(2, 9);
        const teamRef = doc(db, `events/${state.currentEventId}/teams`, id);
        batch.set(teamRef, { 
          id, 
          name: team.name, 
          leaderName: team.leaderName || '', 
          idea: team.idea || '', 
          customFields: team.customFields || {},
          status: 'approved',
          createdAt: now + index 
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${state.currentEventId}/teams`);
    }
  },
  
  updateTeam: async (id, name, leaderName = '', idea = '', customFields = {}) => {
    const state = get();
    if (!state.currentEventId || !id) return;
    try {
      await updateDoc(doc(db, `events/${state.currentEventId}/teams`, id), { name, leaderName, idea, customFields });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${state.currentEventId}/teams/${id}`);
    }
  },
  
  removeTeam: async (id) => {
    const state = get();
    if (!state.currentEventId || !id) return;
    try {
      await deleteDoc(doc(db, `events/${state.currentEventId}/teams`, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `events/${state.currentEventId}/teams/${id}`);
    }
  },

  addRound: async (name, isLocked = false, isPublished = false, isResultsPublished = false) => {
    const state = get();
    if (!state.currentEventId) return;
    const id = Math.random().toString(36).substring(2, 9);
    try {
      await setDoc(doc(db, `events/${state.currentEventId}/rounds`, id), { id, name, isLocked, isPublished, isResultsPublished, createdAt: Date.now() });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${state.currentEventId}/rounds/${id}`);
    }
  },
  
  updateRound: async (id, name, isLocked, isPublished, isResultsPublished) => {
    const state = get();
    if (!state.currentEventId || !id) return;
    try {
      const updateData: any = { name };
      if (isLocked !== undefined) updateData.isLocked = isLocked;
      if (isPublished !== undefined) updateData.isPublished = isPublished;
      if (isResultsPublished !== undefined) updateData.isResultsPublished = isResultsPublished;
      await updateDoc(doc(db, `events/${state.currentEventId}/rounds`, id), updateData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${state.currentEventId}/rounds/${id}`);
    }
  },
  
  removeRound: async (id) => {
    const state = get();
    if (!state.currentEventId || !id) return;
    try {
      await deleteDoc(doc(db, `events/${state.currentEventId}/rounds`, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `events/${state.currentEventId}/rounds/${id}`);
    }
  },

  addParameter: async (name, maxScore, section = 'Uncategorized', weight = 1, description = '', minLabel = '', maxLabel = '') => {
    const state = get();
    if (!state.currentEventId) return;
    const id = Math.random().toString(36).substring(2, 9);
    try {
      await setDoc(doc(db, `events/${state.currentEventId}/parameters`, id), { id, name, maxScore, section, weight, description, minLabel, maxLabel, createdAt: Date.now() });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${state.currentEventId}/parameters/${id}`);
    }
  },
  
  updateParameter: async (id, name, maxScore, section = 'Uncategorized', weight = 1, description = '', minLabel = '', maxLabel = '') => {
    const state = get();
    if (!state.currentEventId || !id) return;
    try {
      await updateDoc(doc(db, `events/${state.currentEventId}/parameters`, id), {
        name,
        maxScore,
        section,
        weight,
        description,
        minLabel,
        maxLabel
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${state.currentEventId}/parameters/${id}`);
    }
  },
  
  removeParameter: async (id) => {
    const state = get();
    if (!state.currentEventId || !id) return;
    try {
      await deleteDoc(doc(db, `events/${state.currentEventId}/parameters`, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `events/${state.currentEventId}/parameters/${id}`);
    }
  },

  updateUserRole: async (uid: string, role: 'admin' | 'judge' | 'pending' | 'rejected') => {
    const state = get();
    if (!uid || !state.currentEventId) return;
    try {
      const currentRole = state.eventRoles[uid];
      await setDoc(doc(db, `events/${state.currentEventId}/users`, uid), { uid, role }, { merge: true });
      
      // Update judgesCount on the event document
      if (currentRole !== 'judge' && role === 'judge') {
        await updateDoc(doc(db, `events/${state.currentEventId}`), {
          judgesCount: increment(1)
        });
      } else if (currentRole === 'judge' && role !== 'judge') {
        await updateDoc(doc(db, `events/${state.currentEventId}`), {
          judgesCount: increment(-1)
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${state.currentEventId}/users/${uid}`);
    }
  },

  assignTeamsToJudge: async (uid: string, teamIds: string[]) => {
    const state = get();
    if (!uid || !state.currentEventId) return;
    try {
      await setDoc(doc(db, `events/${state.currentEventId}/users`, uid), { assignedTeams: teamIds }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${state.currentEventId}/users/${uid}`);
    }
  },

  removeUserFromEvent: async (uid: string) => {
    const state = get();
    if (!uid || !state.currentEventId) return;
    try {
      await state.updateUserRole(uid, 'rejected');
    } catch (error) {
      console.error("Failed to remove user:", error);
    }
  }
}));

// Setup Firebase Listeners
let unsubEvents: () => void;
let unsubSettings: () => void;
let unsubTeams: () => void;
let unsubRounds: () => void;
let unsubParams: () => void;
let unsubScores: () => void;
let unsubUsers: () => void;
let unsubEventRoles: () => void;
let unsubCurrentUser: () => void;

// Listen to system settings for active event
if (!unsubSettings) {
  unsubSettings = onSnapshot(doc(db, 'system', 'settings'), (docSnapshot) => {
    if (docSnapshot.exists()) {
      const data = docSnapshot.data();
      if (data.activeEventId) {
        const state = useStore.getState();
        if (state.currentEventId !== data.activeEventId) {
          useStore.setState({ currentEventId: data.activeEventId });
        }
      }
    }
  }, (error) => console.error("Failed to fetch system settings:", error));
}

// Listen to events globally so public can see leaderboard
if (!unsubEvents) {
  unsubEvents = onSnapshot(collection(db, 'events'), (snapshot) => {
    const events: Record<string, EventData> = {};
    snapshot.forEach(doc => {
      events[doc.id] = doc.data() as EventData;
    });
    useStore.setState({ events });
    
    // Set default event if none selected
    const state = useStore.getState();
    if (!state.currentEventId && snapshot.docs.length > 0) {
      useStore.setState({ currentEventId: snapshot.docs[0].id });
    }
  }, (error) => handleFirestoreError(error, OperationType.GET, 'events'));
}

onAuthStateChanged(auth, (user) => {
  if (user) {
    // Listen to current user profile
    if (unsubCurrentUser) unsubCurrentUser();
    unsubCurrentUser = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data() as User;
        const state = useStore.getState();
        const eventRole = state.eventRoles[user.uid];
        
        // Hardcoded admin check for harshparma007@gmail.com and op0816@gmail.com
        const isHardcodedAdmin = userData.email === 'harshparma007@gmail.com' || userData.email === 'op0816@gmail.com';
        const isGlobalAdmin = userData.globalRole === 'admin' || isHardcodedAdmin;
        
        // Auto-update profile if globalRole is missing for the hardcoded admin
        if (isHardcodedAdmin && userData.globalRole !== 'admin') {
          updateDoc(doc(db, 'users', user.uid), { globalRole: 'admin' }).catch(console.error);
        }
        
        // Effective role: admin stays admin, others depend on eventRole
        const effectiveRole = isGlobalAdmin ? 'admin' : (eventRole || 'pending');
        
        useStore.setState({ 
          currentUser: { ...userData, role: effectiveRole, globalRole: isGlobalAdmin ? 'admin' : userData.globalRole }, 
          isAuthReady: true 
        });
      } else {
        useStore.setState({ currentUser: null, isAuthReady: true });
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, `users/${user.uid}`));
  } else {
    useStore.setState({ currentUser: null, isAuthReady: true });
    if (unsubUsers) unsubUsers();
    if (unsubCurrentUser) unsubCurrentUser();
    unsubUsers = undefined as any;
    unsubCurrentUser = undefined as any;
  }
});

// Listen to subcollections when currentEventId or currentUser changes
useStore.subscribe((state, prevState) => {
  const eventChanged = state.currentEventId !== prevState.currentEventId;
  const userChanged = state.currentUser?.uid !== prevState.currentUser?.uid || 
                    state.currentUser?.globalRole !== prevState.currentUser?.globalRole ||
                    state.currentUser?.role !== prevState.currentUser?.role;
  
  if (eventChanged || userChanged) {
    const eventId = state.currentEventId;
    const currentUser = state.currentUser;
    
    // Cleanup old listeners
    if (eventChanged) {
      if (unsubTeams) unsubTeams();
      if (unsubRounds) unsubRounds();
      if (unsubParams) unsubParams();
      if (unsubScores) unsubScores();
    }
    
    if (eventChanged || userChanged) {
      if (unsubEventRoles) unsubEventRoles();
      
      const isGlobalAdmin = currentUser?.globalRole === 'admin' || currentUser?.email === 'harshparma007@gmail.com' || currentUser?.email === 'op0816@gmail.com';
      
      // Manage global users listener based on current role
      if (isGlobalAdmin) {
        if (!unsubUsers) {
          unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
            const globalUsers: User[] = [];
            snapshot.forEach(doc => {
              globalUsers.push(doc.data() as User);
            });
            useStore.setState({ globalUsers });
            
            // Sync global stats
            try {
              const statsRef = doc(db, 'system', 'stats');
              setDoc(statsRef, { totalUsers: globalUsers.length }, { merge: true });
            } catch (e) {
              console.error("Failed to sync stats", e);
            }
          }, (error) => handleFirestoreError(error, OperationType.GET, 'users'));
        }
      } else {
        if (unsubUsers) {
          unsubUsers();
          unsubUsers = undefined as any;
          useStore.setState({ globalUsers: [] });
        }
      }
    }
    
    if (eventId) {
      // Event Role Listener
      if (currentUser) {
        if (currentUser.role === 'admin') {
          // Admin listens to all roles in this event
          unsubEventRoles = onSnapshot(collection(db, `events/${eventId}/users`), (snapshot) => {
            const eventRoles: Record<string, 'admin' | 'judge' | 'pending' | 'rejected'> = {};
            const eventAssignedTeams: Record<string, string[]> = {};
            const eventUsers: User[] = [];
            
            snapshot.forEach(doc => {
              const data = doc.data();
              eventRoles[doc.id] = data.role;
              if (data.assignedTeams) {
                eventAssignedTeams[doc.id] = data.assignedTeams;
              }
              
              eventUsers.push({
                uid: doc.id,
                email: data.email || '',
                displayName: data.displayName || 'Unknown User',
                photoURL: data.photoURL || '',
                role: data.role,
                assignedTeams: data.assignedTeams || [],
                createdAt: data.createdAt || new Date().toISOString()
              });
            });
            
            // Ensure admin is in the event roles and has info
            const currentAdminData = eventUsers.find(u => u.uid === currentUser.uid);
            if (!eventRoles[currentUser.uid] || (currentAdminData && (!currentAdminData.email || !currentAdminData.displayName))) {
              setDoc(doc(db, `events/${eventId}/users`, currentUser.uid), { 
                uid: currentUser.uid, 
                role: 'admin',
                email: currentUser.email,
                displayName: currentUser.displayName,
                photoURL: currentUser.photoURL
              }, { merge: true }).catch(console.error);
            }
            
            const currentState = useStore.getState();
            const isGlobalAdmin = currentState.currentUser?.globalRole === 'admin' || currentState.currentUser?.email === 'harshparma007@gmail.com' || currentState.currentUser?.email === 'op0816@gmail.com';
            
            let updatedUsers = eventUsers;
            
            if (isGlobalAdmin) {
              updatedUsers = eventUsers.map(u => {
                const globalUser = currentState.globalUsers.find(gu => gu.uid === u.uid);
                const isUserGlobalAdmin = globalUser?.globalRole === 'admin' || u.email === 'harshparma007@gmail.com' || u.email === 'op0816@gmail.com';
                return {
                  ...u,
                  role: isUserGlobalAdmin ? 'admin' : u.role
                };
              });
            }
            
            useStore.setState({ eventRoles, eventAssignedTeams, users: updatedUsers });
          }, (error) => handleFirestoreError(error, OperationType.GET, `events/${eventId}/users`));
        } else {
          // Judge/User listens only to their own role in this event
          unsubEventRoles = onSnapshot(doc(db, `events/${eventId}/users`, currentUser.uid), (docSnap) => {
            const eventRoles: Record<string, 'admin' | 'judge' | 'pending' | 'rejected'> = {};
            const eventAssignedTeams: Record<string, string[]> = {};
            if (docSnap.exists()) {
              const data = docSnap.data();
              eventRoles[currentUser.uid] = data.role;
              if (data.assignedTeams) {
                eventAssignedTeams[currentUser.uid] = data.assignedTeams;
              }
              // Update user info in event if missing
              if (!data.email || !data.displayName) {
                setDoc(doc(db, `events/${eventId}/users`, currentUser.uid), { 
                  email: currentUser.email,
                  displayName: currentUser.displayName,
                  photoURL: currentUser.photoURL
                }, { merge: true }).catch(console.error);
              }
            } else {
              // Auto-join the event as pending
              setDoc(doc(db, `events/${eventId}/users`, currentUser.uid), { 
                uid: currentUser.uid, 
                role: 'pending',
                email: currentUser.email,
                displayName: currentUser.displayName,
                photoURL: currentUser.photoURL
              }, { merge: true }).catch(console.error);
            }
            
            const currentState = useStore.getState();
            const isGlobalAdmin = currentState.currentUser?.globalRole === 'admin' || currentState.currentUser?.email === 'harshparma007@gmail.com' || currentState.currentUser?.email === 'op0816@gmail.com';
            const updatedUser = currentState.currentUser ? {
              ...currentState.currentUser,
              role: isGlobalAdmin ? 'admin' : (eventRoles[currentUser.uid] || 'pending'),
              assignedTeams: eventAssignedTeams[currentUser.uid] || []
            } : null;
            
            useStore.setState({ eventRoles, eventAssignedTeams, currentUser: updatedUser });
          }, (error) => handleFirestoreError(error, OperationType.GET, `events/${eventId}/users/${currentUser.uid}`));
        }
      }

      if (eventChanged) {
        unsubTeams = onSnapshot(collection(db, `events/${eventId}/teams`), (snapshot) => {
          const teams: Team[] = [];
          snapshot.forEach(doc => teams.push(doc.data() as Team));
          teams.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          useStore.setState({ teams });
        }, (error) => handleFirestoreError(error, OperationType.GET, `events/${eventId}/teams`));
        
        unsubRounds = onSnapshot(collection(db, `events/${eventId}/rounds`), (snapshot) => {
          const rounds: Round[] = [];
          snapshot.forEach(doc => rounds.push(doc.data() as Round));
          rounds.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          useStore.setState({ rounds });
        }, (error) => handleFirestoreError(error, OperationType.GET, `events/${eventId}/rounds`));
        
        unsubParams = onSnapshot(collection(db, `events/${eventId}/parameters`), (snapshot) => {
          const parameters: Parameter[] = [];
          snapshot.forEach(doc => parameters.push(doc.data() as Parameter));
          parameters.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          useStore.setState({ parameters });
        }, (error) => handleFirestoreError(error, OperationType.GET, `events/${eventId}/parameters`));
        
        unsubScores = onSnapshot(collection(db, `events/${eventId}/scores`), (snapshot) => {
          const scores: Score[] = [];
          snapshot.forEach(doc => scores.push(doc.data() as Score));
          useStore.setState({ scores });
        }, (error) => handleFirestoreError(error, OperationType.GET, `events/${eventId}/scores`));
      }
    } else {
      if (eventChanged) {
        useStore.setState({ teams: [], rounds: [], parameters: [], scores: [], eventRoles: {} });
      }
    }
  }
});
