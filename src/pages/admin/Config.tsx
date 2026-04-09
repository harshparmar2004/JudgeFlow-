import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { Plus, Trash2, Settings, Clock, Pencil, Check, X, Calendar, Lock, Unlock, Eye, EyeOff, AlertCircle, FileSpreadsheet, FileCheck, FileLock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Round, Parameter } from '../../types';
import { PageHeader } from '../../components/PageHeader';
import { confirmDoubleDelete } from '../../lib/utils';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';

export default function AdminConfig() {
  const { 
    rounds, parameters, addRound, updateRound, removeRound, 
    addParameter, updateParameter, removeParameter,
    events, currentEventId, updateEventName, deleteEvent, updateEventCustomFields
  } = useStore();
  
  const currentEvent = events[currentEventId];

  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    itemName: string;
    action: () => void;
  }>({ isOpen: false, itemName: '', action: () => {} });

  const [newRoundName, setNewRoundName] = useState('');
  const [newParamName, setNewParamName] = useState('');
  const [newParamSection, setNewParamSection] = useState('');
  const [newParamMax, setNewParamMax] = useState(5);
  const [newParamWeight, setNewParamWeight] = useState(1);
  const [newParamDesc, setNewParamDesc] = useState('');
  const [newParamMinLabel, setNewParamMinLabel] = useState('');
  const [newParamMaxLabel, setNewParamMaxLabel] = useState('');

  const [editingRoundId, setEditingRoundId] = useState<string | null>(null);
  const [editRoundName, setEditRoundName] = useState('');

  const [editingParamId, setEditingParamId] = useState<string | null>(null);
  const [editParamName, setEditParamName] = useState('');
  const [editParamSection, setEditParamSection] = useState('');
  const [editParamMax, setEditParamMax] = useState(5);
  const [editParamWeight, setEditParamWeight] = useState(1);
  const [editParamDesc, setEditParamDesc] = useState('');
  const [editParamMinLabel, setEditParamMinLabel] = useState('');
  const [editParamMaxLabel, setEditParamMaxLabel] = useState('');

  const [isEditingEventName, setIsEditingEventName] = useState(false);
  const [editEventName, setEditEventName] = useState('');

  const handleSaveEventName = () => {
    if (editEventName.trim()) {
      updateEventName(currentEventId, editEventName.trim());
      setIsEditingEventName(false);
    }
  };

  const handleDeleteEvent = () => {
    if (Object.keys(events).length <= 1) {
      alert("You cannot delete the only remaining event.");
      return;
    }
    setDeleteModalState({
      isOpen: true,
      itemName: currentEvent?.name || 'Event',
      action: () => {
        deleteEvent(currentEventId);
        setDeleteModalState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddRound = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRoundName.trim()) {
      addRound(newRoundName.trim());
      setNewRoundName('');
    }
  };

  const startEditRound = (round: Round) => {
    setEditingRoundId(round.id);
    setEditRoundName(round.name);
  };

  const handleSaveRound = (id: string) => {
    if (editRoundName.trim()) {
      updateRound(id, editRoundName.trim());
      setEditingRoundId(null);
    }
  };

  const handleAddParam = (e: React.FormEvent) => {
    e.preventDefault();
    if (newParamName.trim() && newParamMax > 0) {
      addParameter(newParamName.trim(), newParamMax, newParamSection.trim() || undefined, newParamWeight, newParamDesc.trim() || undefined, newParamMinLabel.trim() || undefined, newParamMaxLabel.trim() || undefined);
      setNewParamName('');
      setNewParamMax(5);
      setNewParamWeight(1);
      setNewParamDesc('');
      setNewParamMinLabel('');
      setNewParamMaxLabel('');
    }
  };

  const startEditParam = (param: Parameter) => {
    setEditingParamId(param.id);
    setEditParamName(param.name);
    setEditParamSection(param.section || '');
    setEditParamMax(param.maxScore);
    setEditParamWeight(param?.weight ?? 1);
    setEditParamDesc(param?.description || '');
    setEditParamMinLabel(param?.minLabel || '');
    setEditParamMaxLabel(param?.maxLabel || '');
  };

  const handleSaveParam = (id: string) => {
    if (editParamName.trim() && editParamMax > 0) {
      updateParameter(id, editParamName.trim(), editParamMax, editParamSection.trim() || undefined, editParamWeight, editParamDesc.trim() || undefined, editParamMinLabel.trim() || undefined, editParamMaxLabel.trim() || undefined);
      setEditingParamId(null);
    }
  };

  // Group parameters by section
  const groupedParameters = parameters.reduce((acc, param) => {
    const section = param.section || 'Uncategorized';
    if (!acc[section]) acc[section] = [];
    acc[section].push(param);
    return acc;
  }, {} as Record<string, typeof parameters>);

  const [confirmPublishRoundId, setConfirmPublishRoundId] = useState<string | null>(null);
  const [confirmPublishResultsRoundId, setConfirmPublishResultsRoundId] = useState<string | null>(null);
  const [confirmLockRoundId, setConfirmLockRoundId] = useState<string | null>(null);

  const handleTogglePublish = (round: Round) => {
    if (!round.isPublished) {
      setConfirmPublishRoundId(round.id);
    } else {
      updateRound(round.id, round.name, round.isLocked, false, round.isResultsPublished);
    }
  };

  const handleTogglePublishResults = (round: Round) => {
    if (!round.isResultsPublished) {
      setConfirmPublishResultsRoundId(round.id);
    } else {
      updateRound(round.id, round.name, round.isLocked, round.isPublished, false);
    }
  };

  const handleToggleLock = (round: Round) => {
    if (!round.isLocked) {
      setConfirmLockRoundId(round.id);
    } else {
      updateRound(round.id, round.name, false, round.isPublished, round.isResultsPublished);
    }
  };

  const handleDeleteRound = (roundId: string, roundName: string) => {
    setDeleteModalState({
      isOpen: true,
      itemName: roundName,
      action: () => {
        removeRound(roundId);
        setDeleteModalState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleDeleteParameter = (paramId: string, paramName: string) => {
    setDeleteModalState({
      isOpen: true,
      itemName: paramName,
      action: () => {
        removeParameter(paramId);
        setDeleteModalState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const confirmPublish = () => {
    if (confirmPublishRoundId) {
      const round = rounds.find(r => r.id === confirmPublishRoundId);
      if (round) {
        updateRound(round.id, round.name, round.isLocked, true, round.isResultsPublished);
      }
      setConfirmPublishRoundId(null);
    }
  };

  const confirmPublishResults = () => {
    if (confirmPublishResultsRoundId) {
      const round = rounds.find(r => r.id === confirmPublishResultsRoundId);
      if (round) {
        updateRound(round.id, round.name, round.isLocked, round.isPublished, true);
      }
      setConfirmPublishResultsRoundId(null);
    }
  };

  const confirmLock = () => {
    if (confirmLockRoundId) {
      const round = rounds.find(r => r.id === confirmLockRoundId);
      if (round) {
        updateRound(round.id, round.name, true, round.isPublished, round.isResultsPublished);
      }
      setConfirmLockRoundId(null);
    }
  };

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {confirmPublishRoundId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#111111] rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.08)] border border-neutral-300 dark:border-teal-500/30 dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] p-6 max-w-md w-full transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]"
            >
              <div className="flex items-center gap-3 text-amber-600 dark:text-amber-500 mb-4">
                <AlertCircle className="w-6 h-6" />
                <h3 className="text-lg font-bold">Publish Leaderboard?</h3>
              </div>
              <p className="text-neutral-600 dark:text-neutral-400 mb-6 text-sm">
                Are you sure you want to publish the leaderboard for <strong>{rounds.find(r => r.id === confirmPublishRoundId)?.name}</strong>? 
                Once published, this round's scores will be visible on the public leaderboard.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmPublishRoundId(null)}
                  className="flex-1 py-2 rounded-xl font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmPublish}
                  className="flex-1 py-2 rounded-xl font-medium text-white bg-neutral-900 dark:bg-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                >
                  Confirm & Publish
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {confirmPublishResultsRoundId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#111111] rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.08)] border border-neutral-300 dark:border-teal-500/30 dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] p-6 max-w-md w-full transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]"
            >
              <div className="flex items-center gap-3 text-amber-600 dark:text-amber-500 mb-4">
                <AlertCircle className="w-6 h-6" />
                <h3 className="text-lg font-bold">Publish Detailed Results?</h3>
              </div>
              <p className="text-neutral-600 dark:text-neutral-400 mb-6 text-sm">
                Are you sure you want to publish the detailed results for <strong>{rounds.find(r => r.id === confirmPublishResultsRoundId)?.name}</strong>? 
                Once published, teams will be able to see exactly how many marks each judge gave them.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmPublishResultsRoundId(null)}
                  className="flex-1 py-2 rounded-xl font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmPublishResults}
                  className="flex-1 py-2 rounded-xl font-medium text-white bg-neutral-900 dark:bg-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                >
                  Confirm & Publish
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {confirmLockRoundId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#111111] rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.08)] border border-neutral-300 dark:border-teal-500/30 dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] p-6 max-w-md w-full transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]"
            >
              <div className="flex items-center gap-3 text-red-600 dark:text-red-500 mb-4">
                <Lock className="w-6 h-6" />
                <h3 className="text-lg font-bold">Lock Round?</h3>
              </div>
              <p className="text-neutral-600 dark:text-neutral-400 mb-6 text-sm">
                Are you sure you want to lock <strong>{rounds.find(r => r.id === confirmLockRoundId)?.name}</strong>? 
                Once locked, judges will no longer be able to submit or edit scores for this round.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmLockRoundId(null)}
                  className="flex-1 py-2 rounded-xl font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmLock}
                  className="flex-1 py-2 rounded-xl font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
                >
                  Confirm & Lock
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <PageHeader 
        title="Configuration" 
        description="Manage event settings, evaluation rounds, and scoring parameters for this event"
      />

      {/* Event Management */}
      <div className="bg-white dark:bg-[#111111] rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] overflow-hidden flex flex-col transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
        <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-4">
          <h3 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-neutral-500 dark:text-neutral-400" /> 
            Event Settings
          </h3>
        </div>
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Event Name</label>
            {isEditingEventName ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editEventName}
                  onChange={(e) => setEditEventName(e.target.value)}
                  className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                  autoFocus
                />
                <button onClick={handleSaveEventName} className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-3 py-2 rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors">
                  Save
                </button>
                <button onClick={() => setIsEditingEventName(false)} className="bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 px-3 py-2 rounded-lg text-sm font-medium hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors">
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-lg font-medium text-neutral-900 dark:text-white">{currentEvent?.name}</span>
                <button 
                  onClick={() => {
                    setEditEventName(currentEvent?.name || '');
                    setIsEditingEventName(true);
                  }} 
                  className="text-neutral-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors p-1"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
          <div className="flex items-end">
            <button 
              onClick={handleDeleteEvent}
              disabled={Object.keys(events).length <= 1}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg text-sm font-medium hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              Delete Event
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {/* Rounds Config */}
        <div className="bg-white dark:bg-[#111111] rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] overflow-hidden flex flex-col transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
          <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-4">
            <h3 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-neutral-500 dark:text-neutral-400" /> 
              Manage Rounds
            </h3>
            <form onSubmit={handleAddRound} className="flex w-full gap-2">
              <input
                type="text"
                value={newRoundName}
                onChange={(e) => setNewRoundName(e.target.value)}
                placeholder="Round Name (e.g. Day 1)"
                className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
              />
              <button type="submit" disabled={!newRoundName.trim()} className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-3 py-2 rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 flex items-center gap-1 transition-colors">
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>
          </div>
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800 flex-1 overflow-y-auto">
            {rounds.map(round => (
              <li key={round.id} className="p-4 flex justify-between items-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                {editingRoundId === round.id ? (
                  <div className="flex w-full gap-2">
                    <input
                      type="text"
                      value={editRoundName}
                      onChange={(e) => setEditRoundName(e.target.value)}
                      className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-1 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                      autoFocus
                    />
                    <button onClick={() => handleSaveRound(round.id)} className="text-green-600 dark:text-green-500 hover:text-green-700 dark:hover:text-green-400 p-1 rounded-md hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditingRoundId(null)} className="text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-neutral-900 dark:text-white">{round.name}</span>
                      {round.isLocked && <Lock className="w-3 h-3 text-red-500 dark:text-red-400" />}
                    </div>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => handleTogglePublish(round)} 
                        className={`p-2 rounded-md transition-colors ${round.isPublished ? 'text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30' : 'text-neutral-400 dark:text-neutral-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30'}`}
                        title={round.isPublished ? "Unpublish Leaderboard" : "Publish Leaderboard"}
                      >
                        {round.isPublished ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button 
                        onClick={() => handleTogglePublishResults(round)} 
                        className={`p-2 rounded-md transition-colors ${round.isResultsPublished ? 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30' : 'text-neutral-400 dark:text-neutral-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30'}`}
                        title={round.isResultsPublished ? "Unpublish Detailed Results" : "Publish Detailed Results"}
                      >
                        {round.isResultsPublished ? <FileCheck className="w-4 h-4" /> : <FileLock className="w-4 h-4" />}
                      </button>
                      <button 
                        onClick={() => handleToggleLock(round)} 
                        className={`p-2 rounded-md transition-colors ${round.isLocked ? 'text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30' : 'text-neutral-400 dark:text-neutral-500 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30'}`}
                        title={round.isLocked ? "Unlock Round" : "Lock Round"}
                      >
                        {round.isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                      </button>
                      <button onClick={() => startEditRound(round)} className="text-neutral-400 dark:text-neutral-500 hover:text-blue-500 dark:hover:text-blue-400 p-2 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteRound(round.id, round.name)} className="text-neutral-400 dark:text-neutral-500 hover:text-red-500 dark:hover:text-red-400 p-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
            {rounds.length === 0 && <li className="p-8 text-center text-neutral-500 dark:text-neutral-400 text-sm">No rounds added yet.</li>}
          </ul>
        </div>

        {/* Parameters Config */}
        <div className="bg-white dark:bg-[#111111] rounded-2xl border border-neutral-300 dark:border-teal-500/30 shadow-[0_0_15px_rgba(0,0,0,0.08)] dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] overflow-hidden flex flex-col transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]">
          <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-4">
            <h3 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <Settings className="w-5 h-5 text-neutral-500 dark:text-neutral-400" /> 
              Scoring Parameters (Updated)
            </h3>
            <form onSubmit={handleAddParam} className="flex flex-col gap-3 bg-neutral-50 dark:bg-neutral-900/30 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Section (Optional)</label>
                  <input
                    type="text"
                    value={newParamSection}
                    onChange={(e) => setNewParamSection(e.target.value)}
                    placeholder="e.g. Problem Statement"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Parameter Name *</label>
                  <input
                    type="text"
                    value={newParamName}
                    onChange={(e) => setNewParamName(e.target.value)}
                    placeholder="e.g. Context"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                  />
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Rubric / Description (Optional)</label>
                  <input
                    type="text"
                    value={newParamDesc}
                    onChange={(e) => setNewParamDesc(e.target.value)}
                    placeholder="What should judges look for?"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                  />
                </div>
                <div className="flex gap-3">
                  <div className="flex flex-col gap-1.5 w-20">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Max Score</label>
                    <input
                      type="number"
                      value={newParamMax}
                      onChange={(e) => setNewParamMax(Number(e.target.value))}
                      min={1}
                      max={100}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 w-20">
                    <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Weight</label>
                    <input
                      type="number"
                      value={newParamWeight}
                      onChange={(e) => setNewParamWeight(Number(e.target.value))}
                      min={0.1}
                      step={0.1}
                      className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Min Score Label (Optional)</label>
                  <input
                    type="text"
                    value={newParamMinLabel}
                    onChange={(e) => setNewParamMinLabel(e.target.value)}
                    placeholder="e.g. Very Poor"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Max Score Label (Optional)</label>
                  <input
                    type="text"
                    value={newParamMaxLabel}
                    onChange={(e) => setNewParamMaxLabel(e.target.value)}
                    placeholder="e.g. Excellent"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                  />
                </div>
              </div>
              
              <div className="flex justify-end mt-1">
                <button type="submit" disabled={!newParamName.trim()} className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-2 rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 flex items-center gap-2 transition-colors">
                  <Plus className="w-4 h-4" /> Add Parameter
                </button>
              </div>
            </form>
          </div>
          <div className="flex-1 overflow-y-auto">
            {Object.entries(groupedParameters).map(([section, params]) => (
              <div key={section} className="mb-2">
                {section !== 'Uncategorized' && (
                  <div className="px-4 py-2 bg-neutral-100 dark:bg-neutral-800 text-xs font-bold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider sticky top-0">
                    {section}
                  </div>
                )}
                <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {params.map(param => (
                    <li key={param.id} className="p-4 flex justify-between items-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                      {editingParamId === param.id ? (
                        <div className="flex flex-col w-full gap-3 bg-neutral-50 dark:bg-neutral-800/50 p-3 rounded-xl border border-neutral-200 dark:border-neutral-700">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1.5">
                              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Section</label>
                              <input
                                type="text"
                                value={editParamSection}
                                onChange={(e) => setEditParamSection(e.target.value)}
                                placeholder="Section"
                                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                              />
                            </div>
                            <div className="flex flex-col gap-1.5">
                              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Name</label>
                              <input
                                type="text"
                                value={editParamName}
                                onChange={(e) => setEditParamName(e.target.value)}
                                placeholder="Name"
                                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                                autoFocus
                              />
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-3">
                            <div className="flex flex-col gap-1.5 flex-1">
                              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Rubric / Description</label>
                              <input
                                type="text"
                                value={editParamDesc}
                                onChange={(e) => setEditParamDesc(e.target.value)}
                                placeholder="Rubric / Description"
                                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                              />
                            </div>
                            <div className="flex gap-3">
                              <div className="flex flex-col gap-1.5 w-20">
                                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Max</label>
                                <input
                                  type="number"
                                  value={editParamMax}
                                  onChange={(e) => setEditParamMax(Number(e.target.value))}
                                  min={1}
                                  max={100}
                                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                                />
                              </div>
                              <div className="flex flex-col gap-1.5 w-20">
                                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Weight</label>
                                <input
                                  type="number"
                                  value={editParamWeight}
                                  onChange={(e) => setEditParamWeight(Number(e.target.value))}
                                  min={0.1}
                                  step={0.1}
                                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                                />
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-3">
                            <div className="flex flex-col gap-1.5 flex-1">
                              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Min Score Label</label>
                              <input
                                type="text"
                                value={editParamMinLabel}
                                onChange={(e) => setEditParamMinLabel(e.target.value)}
                                placeholder="e.g. Very Poor"
                                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                              />
                            </div>
                            <div className="flex flex-col gap-1.5 flex-1">
                              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Max Score Label</label>
                              <input
                                type="text"
                                value={editParamMaxLabel}
                                onChange={(e) => setEditParamMaxLabel(e.target.value)}
                                placeholder="e.g. Excellent"
                                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white px-3 py-2 text-sm focus:border-neutral-900 dark:focus:border-white focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 mt-1">
                            <button onClick={() => setEditingParamId(null)} className="px-3 py-1.5 text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors flex items-center gap-1.5">
                              <X className="w-4 h-4" /> Cancel
                            </button>
                            <button onClick={() => handleSaveParam(param.id)} disabled={!editParamName.trim()} className="px-3 py-1.5 text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 rounded-lg disabled:opacity-50 transition-colors flex items-center gap-1.5">
                              <Check className="w-4 h-4" /> Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col w-full">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2 sm:gap-4">
                            <div className="flex flex-col">
                              <span className="font-medium text-neutral-900 dark:text-white">{param.name}</span>
                              {param.description && (
                                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{param.description}</p>
                              )}
                              {(param.minLabel || param.maxLabel) && (
                                <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1 uppercase tracking-wider">
                                  {param.minLabel && `0: ${param.minLabel}`}
                                  {param.minLabel && param.maxLabel && ' • '}
                                  {param.maxLabel && `${param.maxScore}: ${param.maxLabel}`}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 sm:gap-3 self-start sm:self-auto mt-2 sm:mt-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-mono bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700">Max: {param.maxScore}</span>
                                <span className="text-xs font-mono bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded border border-blue-200 dark:border-blue-800/50">Wt: {param.weight ?? 1}x</span>
                              </div>
                              <div className="flex gap-1 ml-auto sm:ml-2">
                                <button onClick={() => startEditParam(param)} className="text-neutral-400 dark:text-neutral-500 hover:text-blue-500 dark:hover:text-blue-400 p-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeleteParameter(param.id, param.name)} className="text-neutral-400 dark:text-neutral-500 hover:text-red-500 dark:hover:text-red-400 p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {parameters.length === 0 && <div className="p-8 text-center text-neutral-500 dark:text-neutral-400 text-sm">No parameters added yet.</div>}
          </div>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={deleteModalState.isOpen}
        itemName={deleteModalState.itemName}
        onConfirm={deleteModalState.action}
        onCancel={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
