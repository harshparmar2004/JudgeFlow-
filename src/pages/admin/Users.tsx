import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { ShieldCheck, User as UserIcon, Clock, CheckCircle2, Users as UsersIcon, X, Search, Check } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { motion, AnimatePresence } from 'motion/react';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';

export default function AdminUsers() {
  const { users: allUsers, eventRoles, teams: allTeams, updateUserRole, assignTeamsToJudge, removeUserFromEvent } = useStore();
  
  // Filter users to only show those who have interacted with this event or are global admins
  const users = allUsers.filter(u => 
    eventRoles[u.uid] !== 'rejected'
  );
  const teams = allTeams.filter(t => t.status !== 'pending');
  const [selectedJudgeId, setSelectedJudgeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteModalState, setDeleteModalState] = useState<{ isOpen: boolean; itemName: string; action: () => void }>({
    isOpen: false,
    itemName: '',
    action: () => {}
  });

  const handleRoleChange = (uid: string, newRole: 'admin' | 'judge' | 'pending') => {
    updateUserRole(uid, newRole);
  };

  const selectedJudge = users.find(u => u.uid === selectedJudgeId);
  const filteredTeams = teams.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const toggleTeamAssignment = (teamId: string) => {
    if (!selectedJudge) return;
    const currentAssigned = selectedJudge.assignedTeams || [];
    const newAssigned = currentAssigned.includes(teamId)
      ? currentAssigned.filter(id => id !== teamId)
      : [...currentAssigned, teamId];
    assignTeamsToJudge(selectedJudge.uid, newAssigned);
  };

  const assignAllFiltered = () => {
    if (!selectedJudge) return;
    const currentAssigned = selectedJudge.assignedTeams || [];
    const newAssigned = Array.from(new Set([...currentAssigned, ...filteredTeams.map(t => t.id)]));
    assignTeamsToJudge(selectedJudge.uid, newAssigned);
  };

  const unassignAllFiltered = () => {
    if (!selectedJudge) return;
    const currentAssigned = selectedJudge.assignedTeams || [];
    const filteredIds = filteredTeams.map(t => t.id);
    const newAssigned = currentAssigned.filter(id => !filteredIds.includes(id));
    assignTeamsToJudge(selectedJudge.uid, newAssigned);
  };

  return (
    <div className="space-y-6 relative">
      <PageHeader 
        title="Manage Users" 
        description="Approve judges and manage administrator access for this event"
      />

      <div className="bg-white dark:bg-[#111111] rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-neutral-500 dark:text-neutral-400 uppercase bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800">
              <tr>
                <th className="px-6 py-4 font-semibold">User</th>
                <th className="px-6 py-4 font-semibold">Email</th>
                <th className="px-6 py-4 font-semibold">Status / Role</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {users.map((user) => (
                <tr key={user.uid} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt={user.displayName} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center">
                          <UserIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                        </div>
                      )}
                      <div className="flex flex-col">
                        <span className="font-medium text-neutral-900 dark:text-white">{user.displayName}</span>
                        {user.role === 'judge' && (
                          <span className="text-xs text-neutral-500 dark:text-neutral-400">
                            {user.assignedTeams?.length || 0} teams assigned
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-neutral-600 dark:text-neutral-300">
                    {user.email}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      user.role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                      user.role === 'judge' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                    }`}>
                      {user.role === 'admin' && <ShieldCheck className="w-3.5 h-3.5" />}
                      {user.role === 'judge' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {user.role === 'pending' && <Clock className="w-3.5 h-3.5" />}
                      <span className="capitalize">{user.role}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right flex items-center justify-end gap-2">
                    {user.role === 'judge' && (
                      <button
                        onClick={() => setSelectedJudgeId(user.uid)}
                        className="px-3 py-1.5 text-xs font-medium bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/40 transition-colors flex items-center gap-1.5"
                      >
                        <UsersIcon className="w-3.5 h-3.5" />
                        Assign Teams
                      </button>
                    )}
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.uid, e.target.value as any)}
                      disabled={user.email === 'harshparma007@gmail.com' || user.email === 'op0816@gmail.com'}
                      className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white text-sm rounded-lg focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 dark:focus:border-white block w-32 p-2 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="pending">Pending</option>
                      <option value="judge">Judge</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      onClick={() => {
                        setDeleteModalState({
                          isOpen: true,
                          itemName: user.displayName || 'this user',
                          action: () => {
                            removeUserFromEvent(user.uid);
                            setDeleteModalState(prev => ({ ...prev, isOpen: false }));
                          }
                        });
                      }}
                      disabled={user.email === 'harshparma007@gmail.com' || user.email === 'op0816@gmail.com'}
                      className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Remove User"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-neutral-500 dark:text-neutral-400">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {selectedJudgeId && selectedJudge && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSelectedJudgeId(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-[#111111] rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between p-6 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <h3 className="text-xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                    Assign Teams
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                    Select teams for {selectedJudge.displayName} to evaluate
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedJudgeId(null)}
                  className="p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex-1 overflow-y-auto">
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                    <input
                      type="text"
                      placeholder="Search teams..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={assignAllFiltered}
                      className="px-3 py-2 text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                    >
                      Select All
                    </button>
                    <button
                      onClick={unassignAllFiltered}
                      className="px-3 py-2 text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredTeams.map((team) => {
                    const originalIndex = teams.findIndex(t => t.id === team.id) + 1;
                    const isAssigned = (selectedJudge.assignedTeams || []).includes(team.id);
                    return (
                      <button
                        key={team.id}
                        onClick={() => toggleTeamAssignment(team.id)}
                        className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                          isAssigned 
                            ? 'bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-500/30' 
                            : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 hover:border-teal-300 dark:hover:border-teal-700'
                        }`}
                      >
                        <div className="flex flex-col min-w-0">
                          <span className={`font-medium truncate ${isAssigned ? 'text-teal-900 dark:text-teal-100' : 'text-neutral-900 dark:text-white'}`}>
                            {originalIndex}. {team.name}
                          </span>
                          {team.leaderName && (
                            <span className={`text-xs truncate ${isAssigned ? 'text-teal-700 dark:text-teal-400' : 'text-neutral-500 dark:text-neutral-400'}`}>
                              {team.leaderName}
                            </span>
                          )}
                        </div>
                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ml-3 ${
                          isAssigned 
                            ? 'bg-teal-500 border-teal-500 text-white' 
                            : 'border-neutral-300 dark:border-neutral-600'
                        }`}>
                          {isAssigned && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                  {filteredTeams.length === 0 && (
                    <div className="col-span-full py-8 text-center text-neutral-500 dark:text-neutral-400 text-sm">
                      No teams found matching "{searchQuery}"
                    </div>
                  )}
                </div>
              </div>
              
              <div className="p-6 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 rounded-b-2xl flex justify-between items-center">
                <span className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                  {(selectedJudge.assignedTeams || []).length} teams assigned
                </span>
                <button
                  onClick={() => setSelectedJudgeId(null)}
                  className="px-6 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-medium rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDeleteModal
        isOpen={deleteModalState.isOpen}
        itemName={deleteModalState.itemName}
        onConfirm={deleteModalState.action}
        onCancel={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
