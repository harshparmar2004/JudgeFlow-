import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { CheckCircle2, ChevronRight, AlertCircle, Search, X, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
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

export default function JudgeScoring() {
  const { teams: allTeams, rounds, parameters, scores, currentUser, addScore } = useStore();
  const teams = allTeams.filter(t => t.status !== 'pending');
  const [selectedRound, setSelectedRound] = useState<string>('');
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [currentScores, setCurrentScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState('');
  const [isAbstained, setIsAbstained] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [openDescriptions, setOpenDescriptions] = useState<Record<string, boolean>>({});

  const judgeId = currentUser?.uid;

  const toggleDescription = (paramId: string) => {
    setOpenDescriptions(prev => ({ ...prev, [paramId]: !prev[paramId] }));
  };

  // Check if current judge has already scored this team in this round
  const hasAlreadyScored = useMemo(() => {
    if (!selectedTeam || !selectedRound || !judgeId) return false;
    return scores.some(
      (s) => s.teamId === selectedTeam && s.roundId === selectedRound && s.judgeId === judgeId
    );
  }, [selectedTeam, selectedRound, judgeId, scores]);

  const filteredTeams = useMemo(() => {
    let availableTeams = teams;
    if (currentUser?.assignedTeams && currentUser.assignedTeams.length > 0) {
      availableTeams = teams.filter(t => currentUser.assignedTeams!.includes(t.id));
    }

    if (!teamSearchQuery.trim()) return availableTeams;
    const query = teamSearchQuery.toLowerCase();
    return availableTeams.filter(team => 
      team.name.toLowerCase().includes(query) || 
      (team.leaderName && team.leaderName.toLowerCase().includes(query)) ||
      (team.idea && team.idea.toLowerCase().includes(query))
    );
  }, [teams, teamSearchQuery, currentUser]);

  const handleScoreChange = (parameterId: string, value: number) => {
    setCurrentScores((prev) => ({ ...prev, [parameterId]: value }));
  };

  const handleSubmit = () => {
    if (!selectedTeam || !selectedRound || !judgeId) return;
    
    // Ensure all parameters are scored unless abstained
    if (!isAbstained && Object.keys(currentScores).length !== parameters.length) {
      alert('Please score all parameters before submitting.');
      return;
    }

    setIsSubmitting(true);
    
    // Simulate network delay for better UX feel
    setTimeout(() => {
      addScore({
        teamId: selectedTeam,
        judgeId,
        roundId: selectedRound,
        scores: isAbstained ? {} : currentScores,
        feedback: feedback.trim(),
        isAbstained,
      });
      
      setIsSubmitting(false);
      setSuccessMessage('Score submitted successfully!');
      
      // Reset form
      setSelectedTeam('');
      setCurrentScores({});
      setFeedback('');
      setIsAbstained(false);
      
      setTimeout(() => setSuccessMessage(''), 3000);
    }, 600);
  };

  const totalCurrentScore = Object.entries(currentScores).reduce((total, [paramId, score]) => {
    const param = parameters.find(p => p.id === paramId);
    const weight = param?.weight ?? 1;
    return total + (Number(score) * weight);
  }, 0);
  
  const maxPossibleScore = parameters.reduce((total, param) => {
    const weight = param.weight ?? 1;
    return total + (param.maxScore * weight);
  }, 0);

  // Group parameters by section
  const groupedParameters = useMemo(() => {
    return parameters.reduce((acc, param) => {
      const section = param.section || 'Uncategorized';
      if (!acc[section]) acc[section] = [];
      acc[section].push(param);
      return acc;
    }, {} as Record<string, typeof parameters>);
  }, [parameters]);

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader 
        title="Evaluate" 
        description="Select a round and team to begin scoring for this event"
      />

      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-xl flex items-center gap-3 text-green-800 dark:text-green-400"
          >
            <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-500" />
            <span className="font-medium">{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Step 1: Select Round */}
        <div className="bg-white dark:bg-[#111111] p-5 rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
          <label className="block text-sm font-semibold text-neutral-900 dark:text-white mb-3">1. Select Round</label>
          <div className="grid grid-cols-2 gap-3">
            {rounds.map((round) => (
              <button
                key={round.id}
                onClick={() => {
                  if (round.isLocked) return;
                  setSelectedRound(round.id);
                  setSelectedTeam('');
                  setCurrentScores({});
                  setFeedback('');
                  setIsAbstained(false);
                }}
                disabled={round.isLocked}
                className={cn(
                  "py-3 px-4 rounded-xl text-sm font-medium transition-all border text-left flex justify-between items-center",
                  selectedRound === round.id
                    ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-md"
                    : round.isLocked
                      ? "bg-neutral-50 dark:bg-neutral-950 text-neutral-400 dark:text-neutral-600 border-neutral-100 dark:border-neutral-800 cursor-not-allowed"
                      : "bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                )}
              >
                <div className="flex items-center gap-2">
                  {round.name}
                  {round.isLocked && <span className="text-[10px] uppercase tracking-wider font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 px-1.5 py-0.5 rounded">Locked</span>}
                </div>
                {selectedRound === round.id && <CheckCircle2 className="w-4 h-4 opacity-70" />}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Select Team */}
        {selectedRound && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-[#111111] p-5 rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]"
          >
            <label className="block text-sm font-semibold text-neutral-900 dark:text-white mb-3">2. Select Team</label>
            
            <div className="mb-4 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
              <input
                type="text"
                placeholder="Search teams by name, leader, or idea..."
                value={teamSearchQuery}
                onChange={(e) => setTeamSearchQuery(e.target.value)}
                className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none transition-all bg-neutral-50 dark:bg-neutral-950 focus:bg-white dark:focus:bg-neutral-900 text-neutral-900 dark:text-white"
              />
              {teamSearchQuery && (
                <button
                  onClick={() => setTeamSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredTeams.length > 0 ? (
                filteredTeams.map((team) => {
                  const isScored = scores.some(s => s.teamId === team.id && s.roundId === selectedRound && s.judgeId === judgeId);
                  return (
                    <button
                      key={team.id}
                      onClick={() => {
                        setSelectedTeam(team.id);
                        setCurrentScores({});
                        setFeedback('');
                        setIsAbstained(false);
                      }}
                      disabled={isScored}
                      className={cn(
                        "p-3 rounded-xl text-xs sm:text-sm font-medium transition-all border text-left flex flex-col gap-1.5",
                        selectedTeam === team.id
                          ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-md"
                          : isScored
                            ? "bg-neutral-50 dark:bg-neutral-950 text-neutral-400 dark:text-neutral-600 border-neutral-100 dark:border-neutral-800 cursor-not-allowed"
                            : "bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600 hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                      )}
                    >
                      <div className="flex justify-between items-start w-full gap-1">
                        <span className="font-bold line-clamp-1" title={team.name}>{team.name}</span>
                        {isScored ? (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 px-1.5 py-0.5 rounded flex-shrink-0">Done</span>
                        ) : selectedTeam === team.id ? (
                          <CheckCircle2 className="w-3.5 h-3.5 opacity-70 flex-shrink-0 mt-0.5" />
                        ) : null}
                      </div>
                      
                      {(team.leaderName || team.idea) && (
                        <div className={cn(
                          "flex flex-col gap-0.5 text-[10px] sm:text-xs mt-0.5",
                          selectedTeam === team.id ? "text-neutral-300 dark:text-neutral-600" : isScored ? "text-neutral-400 dark:text-neutral-600" : "text-neutral-500 dark:text-neutral-400"
                        )}>
                          {team.leaderName && <div className="truncate" title={team.leaderName}><span className="opacity-70">L:</span> {team.leaderName}</div>}
                          {team.idea && <div className="line-clamp-2" title={team.idea}><span className="opacity-70">I:</span> {team.idea}</div>}
                        </div>
                      )}
                    </button>
                  );
                })
              ) : (
                <div className="col-span-full py-8 text-center text-neutral-500 dark:text-neutral-400 text-sm">
                  No teams found matching your search.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Step 3: Scoring */}
        {selectedRound && selectedTeam && !hasAlreadyScored && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-[#111111] p-5 sm:p-6 rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center justify-between w-full sm:w-auto">
                <label className="block text-sm font-semibold text-neutral-900 dark:text-white">3. Input Scores</label>
                {!isAbstained && (
                  <div className="text-right sm:hidden">
                    <span className="text-2xl font-bold text-neutral-900 dark:text-white">{totalCurrentScore}</span>
                    <span className="text-sm font-medium text-neutral-400 dark:text-neutral-500"> / {maxPossibleScore}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <label className="flex items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-500 cursor-pointer bg-amber-50 dark:bg-amber-900/20 p-2 sm:p-0 rounded-lg sm:bg-transparent">
                  <input
                    type="checkbox"
                    checked={isAbstained}
                    onChange={(e) => setIsAbstained(e.target.checked)}
                    className="w-4 h-4 rounded border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-500 focus:ring-amber-500 dark:focus:ring-amber-400 dark:bg-neutral-800"
                  />
                  Abstain (Conflict of Interest)
                </label>
                {!isAbstained && (
                  <div className="text-right hidden sm:block">
                    <span className="text-2xl font-bold text-neutral-900 dark:text-white">{totalCurrentScore}</span>
                    <span className="text-sm font-medium text-neutral-400 dark:text-neutral-500"> / {maxPossibleScore}</span>
                  </div>
                )}
              </div>
            </div>

            {!isAbstained ? (
              <div className="space-y-10">
                {Object.entries(groupedParameters).map(([section, params], sectionIndex) => (
                  <div key={section} className="space-y-6">
                    {section !== 'Uncategorized' && (
                      <h4 className="text-lg font-bold text-neutral-900 dark:text-white uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800 pb-2">
                        {sectionIndex + 1}. {section}
                      </h4>
                    )}
                    <div className="space-y-8">
                      {(params as typeof parameters).map((param, paramIndex) => (
                        <div key={param.id} className="space-y-3">
                          <div className="flex justify-between items-start gap-4">
                            <div className="flex items-start gap-2 flex-1">
                              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300 leading-snug">
                                {toRoman(paramIndex + 1)}. {param.name}
                              </label>
                              {param.description && (
                                <button
                                  onClick={() => toggleDescription(param.id)}
                                  className="text-neutral-400 hover:text-teal-600 dark:hover:text-teal-400 transition-colors mt-0.5 flex-shrink-0"
                                  title="View Rubric/Description"
                                >
                                  <Info className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                            <span className="text-xl font-bold text-teal-600 dark:text-teal-400 w-8 text-right flex-shrink-0">
                              {currentScores[param.id] || 0}
                            </span>
                          </div>
                          
                          <AnimatePresence>
                            {openDescriptions[param.id] && param.description && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-100 dark:border-teal-800/30 rounded-lg p-3 text-sm text-teal-800 dark:text-teal-200 mb-2 whitespace-pre-wrap">
                                  {param.description}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                          
                          {/* Custom Slider / Tap Target */}
                          <div className="flex flex-wrap gap-1 sm:gap-2">
                            {Array.from({ length: param.maxScore + 1 }).map((_, i) => (
                              <button
                                key={i}
                                onClick={() => handleScoreChange(param.id, i)}
                                className={cn(
                                  "flex-1 min-w-[40px] h-10 sm:h-12 rounded-md transition-all flex items-center justify-center text-sm font-medium",
                                  currentScores[param.id] === i
                                    ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 scale-110 shadow-md z-10"
                                    : currentScores[param.id] > i
                                      ? "bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400"
                                      : "bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                                )}
                              >
                                {i}
                              </button>
                            ))}
                          </div>
                          {(param.minLabel || param.maxLabel) && (
                            <div className="flex justify-between text-[10px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mt-1 px-1">
                              <span>{param.minLabel}</span>
                              <span>{param.maxLabel}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl text-amber-800 dark:text-amber-400 text-center">
                <p className="font-medium">You have chosen to abstain from scoring this team.</p>
                <p className="text-sm mt-1 opacity-80">This team will not receive a score from you for this round.</p>
              </div>
            )}

            <div className="mt-8">
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Qualitative Feedback (Optional)</label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Provide constructive feedback for the team..."
                className="w-full h-24 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-4 py-3 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none resize-none"
              />
            </div>

            <div className="mt-8 pt-6 border-t border-neutral-100 dark:border-neutral-800">
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || (!isAbstained && Object.keys(currentScores).length !== parameters.length)}
                className="w-full flex items-center justify-center gap-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 py-4 rounded-xl font-semibold text-lg shadow-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 focus:ring-4 focus:ring-neutral-200 dark:focus:ring-neutral-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <div className="w-6 h-6 border-2 border-white/30 dark:border-neutral-900/30 border-t-white dark:border-t-neutral-900 rounded-full animate-spin" />
                ) : (
                  <>
                    Submit Evaluation
                    <ChevronRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {hasAlreadyScored && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-6 rounded-2xl flex flex-col items-center text-center gap-3"
          >
            <AlertCircle className="w-8 h-8 text-amber-500 dark:text-amber-400" />
            <div>
              <h3 className="text-amber-900 dark:text-amber-400 font-semibold text-lg">Already Evaluated</h3>
              <p className="text-amber-700 dark:text-amber-500 text-sm mt-1">You have already submitted scores for this team in this round.</p>
            </div>
            <button
              onClick={() => setSelectedTeam('')}
              className="mt-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 rounded-lg text-sm font-medium hover:bg-amber-200 dark:hover:bg-amber-800/80 transition-colors"
            >
              Select Another Team
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
