import React, { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { Parameter, Score } from '../types';
import { Search, Trophy, ChevronDown, ChevronUp, Star, MessageSquare, Download, X, AlertCircle, FileSpreadsheet, Pencil } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PageHeader } from '../components/PageHeader';

const toRoman = (num: number): string => {
  const map: Record<string, number> = {
    M: 1000, CM: 900, D: 500, CD: 400, C: 100, XC: 90, L: 50, XL: 40, X: 10, IX: 9, V: 5, IV: 4, I: 1
  };
  let result = '';
  for (const key in map) {
    while (num >= map[key]) {
      result += key;
      num -= map[key];
    }
  }
  return result;
};

export default function TeamResults() {
  const { teams: allTeams, rounds, parameters, scores, currentUser, updateScore } = useStore();
  const teams = allTeams.filter(t => t.status !== 'pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  
  const [editingScore, setEditingScore] = useState<Score | null>(null);
  const [editScoreValues, setEditScoreValues] = useState<Record<string, number>>({});
  const [editFeedback, setEditFeedback] = useState('');

  const isAdmin = currentUser?.role === 'admin';
  const visibleRounds = useMemo(() => {
    if (isAdmin) return rounds;
    return rounds.filter(r => r.isResultsPublished);
  }, [rounds, isAdmin]);

  const filteredTeams = useMemo(() => {
    let availableTeams = teams;
    if (!isAdmin && currentUser?.assignedTeams && currentUser.assignedTeams.length > 0) {
      availableTeams = teams.filter(t => currentUser.assignedTeams!.includes(t.id));
    }
    return availableTeams.filter(t => 
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.leaderName?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [teams, searchQuery, isAdmin, currentUser]);

  const selectedTeam = teams.find(t => t.id === selectedTeamId);
  const [activeRoundId, setActiveRoundId] = useState<string | null>(null);

  const teamResults = useMemo(() => {
    if (!selectedTeamId) return [];
    const teamScores = scores.filter(s => s.teamId === selectedTeamId);
    
    return visibleRounds.map(round => {
      const roundScores = teamScores.filter(s => s.roundId === round.id);
      const sortedEvaluations = [...roundScores].sort((a, b) => b.timestamp - a.timestamp);
      return {
        round,
        evaluations: sortedEvaluations
      };
    });
  }, [selectedTeamId, visibleRounds, scores]);

  // Set initial active round when a team is selected
  useMemo(() => {
    if (selectedTeamId && !activeRoundId && visibleRounds.length > 0) {
      setActiveRoundId(visibleRounds[0].id);
    }
  }, [selectedTeamId, visibleRounds]);

  const activeResult = teamResults.find(r => r.round.id === activeRoundId);
  const [selectedJudgeId, setSelectedJudgeId] = useState<string | null>(null);

  // Reset selected judge when round changes
  useMemo(() => {
    setSelectedJudgeId(null);
  }, [activeRoundId]);

  const evaluationsToShow = useMemo(() => {
    if (!activeResult) return [];
    if (!selectedJudgeId) return activeResult.evaluations;
    return activeResult.evaluations.filter(e => e.id === selectedJudgeId);
  }, [activeResult, selectedJudgeId]);

  const groupedParameters = useMemo(() => {
    const groups: Record<string, Parameter[]> = {};
    parameters.forEach(p => {
      const section = p.section || 'General';
      if (!groups[section]) groups[section] = [];
      groups[section].push(p);
    });
    return groups;
  }, [parameters]);

  const handleExportCSV = () => {
    if (!selectedTeam || !activeResult) return;

    const rows = [
      ['Team', 'Round', 'Judge', 'Date', 'Section', 'Parameter', 'Score', 'Max Score', 'Weight', 'Total Score', 'Feedback']
    ];

    teamResults.forEach(result => {
      result.evaluations.forEach(evaluation => {
        const date = new Date(evaluation.timestamp).toLocaleString();
        const judgeName = evaluation.judgeName || 'Unknown Judge';
        const feedback = evaluation.feedback ? `"${evaluation.feedback.replace(/"/g, '""')}"` : '';
        const totalScore = evaluation.totalScore.toString();

        parameters.forEach(param => {
          const score = evaluation.scores[param.id];
          if (score !== undefined) {
            rows.push([
              `"${selectedTeam.name.replace(/"/g, '""')}"`,
              `"${result.round.name.replace(/"/g, '""')}"`,
              `"${judgeName.replace(/"/g, '""')}"`,
              `"${date}"`,
              `"${(param.section || 'General').replace(/"/g, '""')}"`,
              `"${param.name.replace(/"/g, '""')}"`,
              score.toString(),
              param.maxScore.toString(),
              (param.weight ?? 1).toString(),
              totalScore,
              feedback
            ]);
          }
        });
      });
    });

    const csvContent = rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedTeam.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_results.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveEdit = async () => {
    if (!editingScore) return;
    await updateScore(editingScore.id, {
      scores: editScoreValues,
      feedback: editFeedback
    });
    setEditingScore(null);
  };

  const handleExportAllCSV = () => {
    const rows = [
      ['Team', 'Round', 'Judge', 'Date', 'Section', 'Parameter', 'Score', 'Max Score', 'Weight', 'Total Score', 'Feedback']
    ];

    teams.forEach(team => {
      const teamEvals = scores.filter(e => e.teamId === team.id);
      
      visibleRounds.forEach(round => {
        const roundEvals = teamEvals.filter(e => e.roundId === round.id);
        
        roundEvals.forEach(evaluation => {
          const date = new Date(evaluation.timestamp).toLocaleString();
          const judgeName = evaluation.judgeName || 'Unknown Judge';
          const feedback = evaluation.feedback ? `"${evaluation.feedback.replace(/"/g, '""')}"` : '';
          const totalScore = evaluation.totalScore.toString();

          parameters.forEach(param => {
            const score = evaluation.scores[param.id];
            if (score !== undefined) {
              rows.push([
                `"${team.name.replace(/"/g, '""')}"`,
                `"${round.name.replace(/"/g, '""')}"`,
                `"${judgeName.replace(/"/g, '""')}"`,
                `"${date}"`,
                `"${(param.section || 'General').replace(/"/g, '""')}"`,
                `"${param.name.replace(/"/g, '""')}"`,
                score.toString(),
                param.maxScore.toString(),
                (param.weight ?? 1).toString(),
                totalScore,
                feedback
              ]);
            }
          });
        });
      });
    });

    const csvContent = rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'all_teams_results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 md:space-y-8 print:max-w-none print:space-y-4">
      <AnimatePresence>
        {editingScore && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-2xl w-full shadow-xl border border-neutral-200 dark:border-neutral-800 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3 text-teal-600 dark:text-teal-500">
                  <Pencil className="w-6 h-6" />
                  <h3 className="text-lg font-bold">Edit Evaluation</h3>
                </div>
                <button onClick={() => setEditingScore(null)} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-6">
                {Object.keys(groupedParameters).map((section) => (
                  <div key={section} className="space-y-4">
                    <h4 className="text-sm font-bold text-neutral-900 dark:text-white uppercase tracking-widest">{section}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {groupedParameters[section].map((param) => (
                        <div key={param.id} className="space-y-2">
                          <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{param.name}</label>
                          <input
                            type="number"
                            min="0"
                            max={param.maxScore}
                            value={editScoreValues[param.id] || 0}
                            onChange={(e) => setEditScoreValues({ ...editScoreValues, [param.id]: Number(e.target.value) })}
                            className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="space-y-2">
                  <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">Feedback</label>
                  <textarea
                    value={editFeedback}
                    onChange={(e) => setEditFeedback(e.target.value)}
                    rows={4}
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-8">
                <button
                  onClick={() => setEditingScore(null)}
                  className="px-4 py-2 rounded-xl font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-4 py-2 rounded-xl font-medium text-white bg-teal-600 hover:bg-teal-700 transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="print:hidden">
          <PageHeader 
            title="Team Results Portal" 
            description="Search for your team to view your detailed scores and feedback from the judges for this event"
            actions={
              isAdmin ? (
                <button
                  onClick={handleExportAllCSV}
                  className="text-xs md:text-sm font-medium text-neutral-900 dark:text-white bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-1.5 md:px-4 md:py-2 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors flex items-center gap-2 shadow-sm"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Export All Results
                </button>
              ) : undefined
            }
          />
        </div>

        {!selectedTeam ? (
          <div className="bg-white dark:bg-[#111111] rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.08)] border border-neutral-300 dark:border-teal-500/30 dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] p-4 md:p-6 transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by team name or leader..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-12 py-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white focus:border-transparent outline-none transition-all dark:text-white text-sm md:text-base"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
              {filteredTeams.length > 0 ? (
                filteredTeams.map(team => (
                  <button
                    key={team.id}
                    onClick={() => {
                      setSelectedTeamId(team.id);
                      if (rounds.length > 0) setActiveRoundId(rounds[0].id);
                    }}
                    className="w-full text-left p-3 md:p-4 rounded-xl border border-neutral-100 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-all flex justify-between items-center group"
                  >
                    <div>
                      <h3 className="font-semibold text-neutral-900 dark:text-white text-sm md:text-base">{team.name}</h3>
                      {team.leaderName && (
                        <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400">Leader: {team.leaderName}</p>
                      )}
                    </div>
                    <ChevronDown className="w-5 h-5 text-neutral-300 dark:text-neutral-600 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors -rotate-90" />
                  </button>
                ))
              ) : (
                <div className="text-center py-8 text-neutral-500 dark:text-neutral-400 text-sm">
                  No teams found matching "{searchQuery}"
                </div>
              )}
            </div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 md:space-y-6"
          >
            <div className="flex items-center justify-between px-1">
              <button
                onClick={() => setSelectedTeamId(null)}
                className="text-xs md:text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors flex items-center gap-1 print:hidden"
              >
                <ChevronDown className="w-4 h-4 rotate-90" />
                Back to Search
              </button>
              <button
                onClick={handleExportCSV}
                className="text-xs md:text-sm font-medium text-neutral-900 dark:text-white bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-1.5 md:px-4 md:py-2 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors flex items-center gap-2 print:hidden shadow-sm disabled:opacity-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 md:w-4 md:h-4" />
                Export CSV
              </button>
            </div>

            <div className="bg-white dark:bg-[#111111] rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.08)] border border-neutral-300 dark:border-teal-500/30 dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] p-4 md:p-8 print:shadow-none print:border-0 print:p-0 transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
              <div className="mb-6 md:mb-8">
                <h2 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">{selectedTeam.name}</h2>
                {selectedTeam.idea && (
                  <p className="text-sm md:text-base text-neutral-600 dark:text-neutral-300 mt-2">{selectedTeam.idea}</p>
                )}
              </div>

              {/* Round Tabs (Day Selection) */}
              <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl mb-6 md:mb-8 overflow-x-auto no-scrollbar print:hidden">
                {visibleRounds.map((round) => (
                  <button
                    key={round.id}
                    onClick={() => setActiveRoundId(round.id)}
                    className={`flex-1 min-w-[100px] py-2 px-4 rounded-lg text-xs md:text-sm font-bold transition-all ${
                      activeRoundId === round.id
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                    }`}
                  >
                    {round.name}
                    {!round.isResultsPublished && isAdmin && (
                      <span className="ml-2 text-[8px] bg-amber-100 text-amber-600 px-1 rounded">Draft</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="space-y-6 md:space-y-8">
                {activeResult && (
                  <div key={activeResult.round.id} className="space-y-6 md:space-y-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="text-xl md:text-2xl font-bold text-neutral-900 dark:text-white uppercase tracking-tight">{activeResult.round.name}</h3>
                        <p className="text-[10px] md:text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                          {activeResult.evaluations.length} {activeResult.evaluations.length === 1 ? 'Evaluation' : 'Evaluations'}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-3 md:gap-4">
                        {activeResult.evaluations.filter(e => !e.isAbstained).length > 0 && (
                          <div className="flex items-center gap-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-100 dark:border-yellow-900/30 px-3 py-1 md:px-4 md:py-1.5 rounded-xl">
                            <Star className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-500 fill-yellow-500" />
                            <span className="text-xs md:text-sm font-black text-yellow-700 dark:text-yellow-500">
                              Avg: {(activeResult.evaluations.filter(e => !e.isAbstained).reduce((acc, curr) => acc + curr.totalScore, 0) / activeResult.evaluations.filter(e => !e.isAbstained).length).toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Judge Selector (Pages for each judge) */}
                    {activeResult.evaluations.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 print:hidden">
                        <button
                          onClick={() => setSelectedJudgeId(null)}
                          className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-[10px] md:text-xs font-bold transition-all border ${
                            selectedJudgeId === null
                              ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                              : 'bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800'
                          }`}
                        >
                          All Judges
                        </button>
                        {activeResult.evaluations.map((evaluation) => (
                          <button
                            key={evaluation.id}
                            onClick={() => setSelectedJudgeId(evaluation.id)}
                            className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-[10px] md:text-xs font-bold transition-all border ${
                              selectedJudgeId === evaluation.id
                                ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                                : 'bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800'
                            }`}
                          >
                            {evaluation.judgeName || 'Judge'}
                          </button>
                        ))}
                      </div>
                    )}
                    
                    {evaluationsToShow.length > 0 ? (
                      <div className="space-y-6 md:space-y-8">
                        {evaluationsToShow.map((evaluation) => (
                          <div key={evaluation.id} className="bg-white dark:bg-[#111111] rounded-2xl border border-neutral-300 dark:border-teal-500/30 overflow-hidden shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)] break-inside-avoid">
                            <div className="bg-neutral-50 dark:bg-neutral-800/50 p-3 md:p-5 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center overflow-hidden border border-white dark:border-neutral-900 shadow-sm">
                                  {evaluation.judgePhoto ? (
                                    <img src={evaluation.judgePhoto} alt={evaluation.judgeName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  ) : (
                                    <Star className="w-4 h-4 text-neutral-400" />
                                  )}
                                </div>
                                <div>
                                  <h4 className="text-xs md:text-sm font-bold text-neutral-900 dark:text-white">{evaluation.judgeName || 'Judge'}</h4>
                                  <p className="text-[9px] md:text-[10px] text-neutral-500 dark:text-neutral-400">
                                    {new Date(evaluation.timestamp).toLocaleDateString()} at {new Date(evaluation.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {isAdmin && (
                                  <button
                                    onClick={() => {
                                      setEditingScore(evaluation);
                                      setEditScoreValues(evaluation.scores);
                                      setEditFeedback(evaluation.feedback || '');
                                    }}
                                    className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors px-2 py-1 flex items-center gap-1"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    Edit
                                  </button>
                                )}
                                <div className="flex items-center gap-2 bg-neutral-900 dark:bg-white px-3 py-1 md:px-4 md:py-1.5 rounded-lg shadow-md">
                                  <Star className="w-3 h-3 md:w-4 md:h-4 text-yellow-400 fill-yellow-400" />
                                  <span className="text-base md:text-xl font-black text-white dark:text-neutral-900">
                                    {evaluation.totalScore.toFixed(1)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="p-4 md:p-6 space-y-6 md:space-y-8">
                              {evaluation.isAbstained ? (
                                <div className="p-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl text-amber-800 dark:text-amber-400 text-center">
                                  <p className="font-medium">This judge abstained from scoring this team.</p>
                                  <p className="text-sm mt-1 opacity-80">Conflict of Interest</p>
                                </div>
                              ) : (
                                <>
                                  {Object.keys(groupedParameters).map((section, sIdx) => {
                                    const sectionParams = groupedParameters[section];
                                    return (
                                      <div key={section} className="space-y-3 md:space-y-4">
                                        <div className="flex items-center gap-2 md:gap-3">
                                          <span className="flex items-center justify-center w-5 h-5 md:w-6 md:h-6 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[9px] md:text-[10px] font-black">
                                            {sIdx + 1}
                                          </span>
                                          <h5 className="text-[10px] md:text-xs font-black text-neutral-900 dark:text-white uppercase tracking-widest">{section}</h5>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                          {sectionParams.map((param, pIdx) => {
                                            const score = evaluation.scores[param.id];
                                            if (score === undefined) return null;
                                            return (
                                              <div key={param.id} className="flex items-center justify-between p-2.5 md:p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-100 dark:border-neutral-800 hover:border-neutral-200 dark:hover:border-neutral-700 transition-colors">
                                                <div className="space-y-0.5 min-w-0 flex-1">
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="text-[8px] md:text-[9px] font-bold text-neutral-400 dark:text-neutral-500 tabular-nums">
                                                      {toRoman(pIdx + 1)}.
                                                    </span>
                                                    <p className="text-[9px] md:text-[10px] font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wide truncate">{param.name}</p>
                                                  </div>
                                                  {param.description && <p className="text-[8px] md:text-[9px] text-neutral-400 dark:text-neutral-500 line-clamp-1 pl-4 md:pl-5">{param.description}</p>}
                                                </div>
                                                <div className="flex items-baseline gap-1 bg-white dark:bg-neutral-900 px-1.5 py-0.5 md:px-2 md:py-1 rounded-md border border-neutral-100 dark:border-neutral-800 shadow-sm ml-2">
                                                  <span className="text-xs md:text-sm font-black text-neutral-900 dark:text-white">{score}</span>
                                                  <span className="text-[8px] md:text-[9px] text-neutral-400 dark:text-neutral-500 font-bold">/ {param.maxScore}</span>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    );
                                  })}

                                  {evaluation.feedback && (
                                    <div className="space-y-2 md:space-y-3 pt-4 md:pt-6 border-t border-neutral-100 dark:border-neutral-800">
                                      <h5 className="text-[9px] md:text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest flex items-center gap-2">
                                        <MessageSquare className="w-3 h-3" />
                                        Judge Feedback
                                      </h5>
                                      <div className="bg-neutral-50 dark:bg-neutral-950 p-3 md:p-4 rounded-xl border border-neutral-100 dark:border-neutral-800 relative">
                                        <span className="absolute -top-1 -left-1 text-xl md:text-2xl text-neutral-200 dark:text-neutral-800 font-serif opacity-50">"</span>
                                        <p className="text-neutral-700 dark:text-neutral-300 italic text-[10px] md:text-xs leading-relaxed relative z-10">
                                          {evaluation.feedback}
                                        </p>
                                        <span className="absolute -bottom-3 -right-1 text-xl md:text-2xl text-neutral-200 dark:text-neutral-800 font-serif opacity-50">"</span>
                                      </div>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-neutral-50 dark:bg-neutral-950 p-8 md:p-12 rounded-2xl md:rounded-3xl border-2 border-dashed border-neutral-200 dark:border-neutral-800 text-center">
                        <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400 font-medium italic">No evaluations submitted for this round yet.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
    </div>
  );
}


