import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { Users, ClipboardList, Layers, Settings, BarChart3, Download, Check } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';
import { PageHeader } from '../../components/PageHeader';

export default function AdminOverview() {
  const { teams: allTeams, users, rounds, parameters, scores, isDarkMode, createEvent, currentEventId, setActiveEvent } = useStore();
  const teams = allTeams.filter(t => t.status !== 'pending');

  const [confirmSaveEvent, setConfirmSaveEvent] = useState(false);
  const [isSettingLive, setIsSettingLive] = useState(false);

  const handleSaveAndCreateNewEvent = async () => {
    await createEvent("New Event");
    setConfirmSaveEvent(false);
  };

  const handleSetLive = async () => {
    if (currentEventId) {
      setIsSettingLive(true);
      await setActiveEvent(currentEventId);
      setTimeout(() => setIsSettingLive(false), 2000);
    }
  };

  const validScores = scores.filter(s => 
    teams.some(t => t.id === s.teamId) && 
    rounds.some(r => r.id === s.roundId)
  );

  const submissionsPerRound = rounds.map(r => ({
    name: r.name,
    count: validScores.filter(s => s.roundId === r.id).length
  }));

  const activeJudges = users.filter(u => u.role === 'judge').length;

  const statsCards = [
    { label: 'Total Teams', value: teams.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Judges', value: activeJudges, icon: ClipboardList, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Total Submissions', value: validScores.length, icon: Layers, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Scoring Parameters', value: parameters.length, icon: Settings, color: 'text-orange-600', bg: 'bg-orange-50' },
  ];

  // Light multicolored palette for the bar chart
  const barColors = ['#93c5fd', '#c4b5fd', '#86efac', '#fca5a5', '#fde047', '#f9a8d4', '#5eead4'];

  const handleExportData = () => {
    // Generate CSV
    const headers = ['Team Name', 'Leader Name', 'Idea'];
    rounds.forEach(r => headers.push(`${r.name} Avg Score`));
    headers.push('Final Score');

    const csvRows = [headers.join(',')];

    teams.forEach(team => {
      const teamScores = scores.filter(s => s.teamId === team.id);
      
      const roundAverages: Record<string, number> = {};
      rounds.forEach(round => {
        const roundScores = teamScores.filter(s => s.roundId === round.id && !s.isAbstained);
        if (roundScores.length > 0) {
          const sum = roundScores.reduce((acc, curr) => acc + curr.totalScore, 0);
          roundAverages[round.id] = sum / roundScores.length;
        } else {
          roundAverages[round.id] = 0;
        }
      });

      const validRounds = Object.values(roundAverages).filter(avg => avg > 0);
      const finalScore = validRounds.length > 0 
        ? validRounds.reduce((a, b) => a + b, 0) / validRounds.length 
        : 0;

      const row = [
        `"${team.name.replace(/"/g, '""')}"`,
        `"${(team.leaderName || '').replace(/"/g, '""')}"`,
        `"${(team.idea || '').replace(/"/g, '""')}"`,
      ];

      rounds.forEach(r => {
        row.push(roundAverages[r.id] > 0 ? roundAverages[r.id].toFixed(2) : '0');
      });

      row.push(finalScore.toFixed(2));
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'judgeflow_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {confirmSaveEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-md w-full shadow-xl border border-neutral-200 dark:border-neutral-800"
            >
              <div className="flex items-center gap-3 text-teal-600 dark:text-teal-500 mb-4">
                <Check className="w-6 h-6" />
                <h3 className="text-lg font-bold">Save Event?</h3>
              </div>
              <p className="text-neutral-600 dark:text-neutral-400 mb-6 text-sm">
                Are you sure you want to save this event? A new event will be created automatically.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmSaveEvent(false)}
                  className="flex-1 py-2 rounded-xl font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAndCreateNewEvent}
                  className="flex-1 py-2 rounded-xl font-medium text-white bg-teal-600 hover:bg-teal-700 transition-colors"
                >
                  Save & Create New
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <PageHeader 
        title="Overview" 
        description="Monitor event progress and quick statistics for each section"
        actions={
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <button
              onClick={handleExportData}
              className="flex items-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-2 rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              Export Data
            </button>
            <button 
              onClick={handleSetLive}
              disabled={isSettingLive}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm ${
                isSettingLive 
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 cursor-default' 
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {isSettingLive ? <Check className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
              {isSettingLive ? 'Live Now!' : 'Set as Live Event'}
            </button>
            <button 
              onClick={() => setConfirmSaveEvent(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm"
            >
              <Check className="w-4 h-4" />
              Save Event
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statsCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="bg-white dark:bg-[#111111] p-3 rounded-xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] flex items-center gap-3 transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${stat.bg} dark:bg-opacity-10`}>
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div>
                <div className="text-xl font-bold text-neutral-900 dark:text-white leading-none">{stat.value}</div>
                <div className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mt-1">{stat.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111111] p-5 rounded-xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
            Submissions per Round
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={submissionsPerRound} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#404040' : '#e5e5e5'} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#737373' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#737373' }} />
                <Tooltip 
                  cursor={{ fill: isDarkMode ? '#262626' : '#f5f5f5' }}
                  contentStyle={{ 
                    borderRadius: '8px', 
                    border: isDarkMode ? '1px solid #404040' : '1px solid #e5e5e5', 
                    backgroundColor: isDarkMode ? '#171717' : '#ffffff',
                    color: isDarkMode ? '#ffffff' : '#000000',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', 
                    fontSize: '12px' 
                  }}
                  itemStyle={{ color: isDarkMode ? '#e5e5e5' : '#525252' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {submissionsPerRound.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={barColors[index % barColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111111] p-5 rounded-xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] flex flex-col transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white mb-4 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
            Judge Progress
          </h3>
          <div className="flex-1 overflow-y-auto pr-2 space-y-4">
            {users.filter(u => u.role === 'judge').length > 0 ? (
              users.filter(u => u.role === 'judge').map(judge => {
                const judgeScores = validScores.filter(s => s.judgeId === judge.uid);
                
                return (
                  <div key={judge.uid} className="bg-neutral-50 dark:bg-neutral-950 p-4 rounded-xl border border-neutral-100 dark:border-neutral-800 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center overflow-hidden border border-white dark:border-neutral-900 shadow-sm">
                        {judge.photoURL ? (
                          <img src={judge.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <Users className="w-4 h-4 text-neutral-400" />
                        )}
                      </div>
                      <span className="font-bold text-sm text-neutral-900 dark:text-white">{judge.displayName}</span>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-3">
                      {rounds.map(round => {
                        const roundScoresCount = judgeScores.filter(s => s.roundId === round.id).length;
                        const totalPossible = judge.assignedTeams && judge.assignedTeams.length > 0 ? judge.assignedTeams.length : teams.length;
                        const progress = totalPossible > 0 ? Math.min(100, Math.round((roundScoresCount / totalPossible) * 100)) : 0;
                        
                        return (
                          <div key={round.id} className="space-y-1.5">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="font-black text-neutral-500 dark:text-neutral-400 uppercase tracking-widest">{round.name}</span>
                              <span className="font-mono font-bold text-neutral-700 dark:text-neutral-300">
                                {roundScoresCount} / {totalPossible} {progress === 100 && '✓'}
                              </span>
                            </div>
                            <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-1.5 overflow-hidden">
                              <div 
                                className={cn(
                                  "h-full transition-all duration-700 ease-out",
                                  progress === 100 
                                    ? "bg-green-500" 
                                    : progress > 0 
                                      ? "bg-neutral-900 dark:bg-white" 
                                      : "bg-neutral-300 dark:bg-neutral-700"
                                )} 
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-neutral-500 dark:text-neutral-400">
                No active judges found.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
