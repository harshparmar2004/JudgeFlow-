import { useMemo } from 'react';
import { useStore } from '../store/useStore';
import { Trophy, Medal, TrendingUp, FileSpreadsheet } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { PageHeader } from '../components/PageHeader';

export default function Leaderboard() {
  const { teams: allTeams, scores, rounds, currentUser, events, currentEventId } = useStore();
  const teams = allTeams.filter(t => t.status !== 'pending');
  
  const currentEvent = currentEventId ? events[currentEventId] : null;
  const eventName = currentEvent?.name || 'Current Event';

  const isAdmin = currentUser?.role === 'admin';
  const visibleRounds = useMemo(() => {
    if (isAdmin) return rounds;
    return rounds.filter(r => r.isPublished);
  }, [rounds, isAdmin]);

  const leaderboardData = useMemo(() => {
    return teams.map((team) => {
      const teamScores = scores.filter((s) => s.teamId === team.id);
      
      // Calculate round averages
      const roundAverages: Record<string, number> = {};
      visibleRounds.forEach((round) => {
        const roundScores = teamScores.filter((s) => s.roundId === round.id && !s.isAbstained);
        if (roundScores.length > 0) {
          const sum = roundScores.reduce((acc, curr) => acc + curr.totalScore, 0);
          roundAverages[round.id] = sum / roundScores.length;
        } else {
          roundAverages[round.id] = 0;
        }
      });

      // Final score is average of all round averages (that have scores)
      const validRounds = Object.values(roundAverages).filter(avg => avg > 0);
      const finalScore = validRounds.length > 0 
        ? validRounds.reduce((a, b) => a + b, 0) / validRounds.length 
        : 0;

      return {
        ...team,
        roundAverages,
        finalScore,
        evaluationsCount: teamScores.filter(s => visibleRounds.some(vr => vr.id === s.roundId)).length,
      };
    }).sort((a, b) => b.finalScore - a.finalScore);
  }, [teams, scores, visibleRounds]);

  const handleExportCSV = () => {
    const rows = [
      ['Rank', 'Team', 'Leader', 'Evaluations', ...visibleRounds.map(r => r.name), 'Final Score']
    ];

    leaderboardData.forEach((team, index) => {
      const roundScores = visibleRounds.map(r => team.roundAverages[r.id]?.toFixed(1) || '0.0');
      
      rows.push([
        (index + 1).toString(),
        `"${team.name.replace(/"/g, '""')}"`,
        `"${(team.leaderName || '').replace(/"/g, '""')}"`,
        team.evaluationsCount.toString(),
        ...roundScores,
        team.finalScore.toFixed(1)
      ]);
    });

    const csvContent = rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'leaderboard.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader 
        title="Live Leaderboard" 
        description="Real-time rankings based on judge evaluations"
        actions={
          <button
            onClick={handleExportCSV}
            className="text-xs md:text-sm font-medium text-neutral-900 dark:text-white bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-1.5 md:px-4 md:py-2 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors flex items-center gap-2 shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 md:w-4 md:h-4" />
            Export CSV
          </button>
        }
      />

      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 -mt-6 flex items-center justify-center relative z-10"
      >
        <div className="inline-flex items-center gap-2.5 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border border-neutral-200 dark:border-neutral-800 shadow-sm rounded-full px-4 py-1.5">
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
          </div>
          <span className="text-xs sm:text-sm font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
            Event: <strong className="text-neutral-900 dark:text-white font-bold ml-1">{eventName}</strong>
          </span>
        </div>
      </motion.div>

      {/* Top 3 Podium */}
      <div className="grid grid-cols-3 gap-3 sm:gap-6 mb-12 items-end h-72 sm:h-80 mt-8">
        {[1, 0, 2].map((index) => {
          const team = leaderboardData[index];
          if (!team) return <div key={index} className="flex-1" />;
          
          const isFirst = index === 0;
          const colors = isFirst 
            ? 'bg-gradient-to-t from-yellow-100 to-yellow-50 dark:from-yellow-900/40 dark:to-yellow-800/20 border-yellow-400 dark:border-yellow-600 shadow-[0_-10px_40px_rgba(234,179,8,0.15)] dark:shadow-[0_-10px_40px_rgba(234,179,8,0.05)]' 
            : index === 1 
              ? 'bg-gradient-to-t from-slate-100 to-slate-50 dark:from-slate-800/60 dark:to-slate-800/30 border-slate-300 dark:border-slate-600 shadow-[0_-10px_40px_rgba(148,163,184,0.1)] dark:shadow-[0_-10px_40px_rgba(148,163,184,0.05)]'
              : 'bg-gradient-to-t from-orange-100 to-orange-50 dark:from-orange-900/40 dark:to-orange-800/20 border-orange-300 dark:border-orange-700 shadow-[0_-10px_40px_rgba(251,146,60,0.1)] dark:shadow-[0_-10px_40px_rgba(251,146,60,0.05)]';
              
          return (
            <motion.div 
              key={team.id}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative flex flex-col items-center justify-end h-full w-full"
            >
              <div className="flex flex-col items-center mb-3 sm:mb-4 z-10 w-full px-2">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3 + index * 0.1, type: "spring" }}
                  className={cn(
                    "flex items-center justify-center rounded-full mb-2 sm:mb-3 shadow-md",
                    isFirst ? "w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-yellow-100 to-yellow-200 dark:from-yellow-600 dark:to-yellow-500 border-2 border-yellow-400 dark:border-yellow-300" : 
                    index === 1 ? "w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-600 dark:to-slate-500 border-2 border-slate-300 dark:border-slate-400" : 
                    "w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-orange-100 to-orange-200 dark:from-orange-700 dark:to-orange-600 border-2 border-orange-300 dark:border-orange-500"
                  )}
                >
                  {isFirst ? (
                    <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-yellow-600 dark:text-yellow-100" />
                  ) : (
                    <Medal className={cn("w-6 h-6 sm:w-7 sm:h-7", index === 1 ? "text-slate-600 dark:text-slate-100" : "text-orange-600 dark:text-orange-100")} />
                  )}
                </motion.div>
                <div className="font-bold text-neutral-900 dark:text-white text-sm sm:text-lg text-center truncate w-full">
                  {team.name}
                </div>
                <div className="font-mono font-bold text-neutral-700 dark:text-neutral-200 text-xs sm:text-sm bg-white dark:bg-neutral-800 px-2.5 py-1 rounded-full mt-1.5 shadow-sm border border-neutral-200 dark:border-neutral-700">
                  {team.finalScore.toFixed(1)} pts
                </div>
              </div>
              <div 
                className={cn("w-full rounded-t-2xl border-t-2 border-x-2 flex justify-center pt-4 sm:pt-6 relative overflow-hidden", colors)}
                style={{ height: isFirst ? '75%' : index === 1 ? '50%' : '35%' }}
              >
                <div className="absolute inset-0 bg-gradient-to-b from-white/40 dark:from-white/10 to-transparent" />
                <span className={cn(
                  "font-black text-5xl sm:text-7xl opacity-20 relative z-10",
                  isFirst ? "text-yellow-900 dark:text-yellow-300" : index === 1 ? "text-slate-900 dark:text-slate-300" : "text-orange-900 dark:text-orange-300"
                )}>
                  {index === 0 ? '1' : index === 1 ? '2' : '3'}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Full Table */}
      <div className="bg-white dark:bg-[#111111] rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-neutral-500 dark:text-neutral-400 uppercase bg-neutral-50 dark:bg-neutral-800/50 border-b border-neutral-200 dark:border-neutral-800">
              <tr>
                <th className="px-4 py-3 font-semibold w-16 text-center">Rank</th>
                <th className="px-4 py-3 font-semibold">Team</th>
                {visibleRounds.map(r => (
                  <th key={r.id} className="px-4 py-3 font-semibold text-right hidden sm:table-cell">
                    {r.name} Avg
                    {!r.isPublished && isAdmin && (
                      <span className="block text-[8px] text-amber-500 font-normal">Draft</span>
                    )}
                  </th>
                ))}
                <th className="px-4 py-3 font-semibold text-right">Final Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/50">
              {leaderboardData.map((team, index) => (
                <motion.tr 
                  key={team.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                >
                  <td className="px-4 py-4 text-center">
                    <span className={cn(
                      "inline-flex items-center justify-center w-6 h-6 rounded-full font-bold text-xs",
                      index === 0 ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-500" :
                      index === 1 ? "bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300" :
                      index === 2 ? "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-500" :
                      "text-neutral-500 dark:text-neutral-400"
                    )}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-4 py-4 font-medium text-neutral-900 dark:text-white">
                    <div className="flex flex-col gap-0.5">
                      <span>{team.name}</span>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-neutral-500 dark:text-neutral-400 font-normal mt-0.5">
                        <span className="sm:hidden">{team.evaluationsCount} evals</span>
                        {team.leaderName && (
                          <span className="hidden sm:inline-block bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-600 dark:text-neutral-300">
                            Leader: {team.leaderName}
                          </span>
                        )}
                        {team.idea && (
                          <span className="hidden sm:inline-block text-neutral-400 dark:text-neutral-500 truncate max-w-[200px]" title={team.idea}>
                            Idea: {team.idea}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  {visibleRounds.map(r => (
                    <td key={r.id} className="px-4 py-4 text-right text-neutral-600 dark:text-neutral-400 font-mono hidden sm:table-cell">
                      {team.roundAverages[r.id] > 0 ? team.roundAverages[r.id].toFixed(1) : '-'}
                    </td>
                  ))}
                  <td className="px-4 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5 bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 rounded-md font-mono font-bold text-neutral-900 dark:text-white">
                      {team.finalScore > 0 ? team.finalScore.toFixed(2) : '0.00'}
                      {index === 0 && team.finalScore > 0 && <TrendingUp className="w-3 h-3 text-green-500" />}
                    </div>
                  </td>
                </motion.tr>
              ))}
              {leaderboardData.length === 0 && (
                <tr>
                  <td colSpan={visibleRounds.length + 3} className="px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">
                    No teams available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
