import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { motion } from 'motion/react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export function PublicRegistration() {
  const { eventId } = useParams<{ eventId: string }>();
  const { registerTeam, events } = useStore();
  
  const [name, setName] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [idea, setIdea] = useState('');
  const [customFields, setCustomFields] = useState<Record<string, string>>({});
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const event = eventId ? events[eventId] : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId || !name.trim()) return;

    // Validate required custom fields
    if (event?.teamCustomFields) {
      for (const field of event.teamCustomFields) {
        if (field.required && (!customFields[field.id] || !customFields[field.id].trim())) {
          setError(`Please fill out the required field: ${field.label}`);
          return;
        }
      }
    }

    setIsSubmitting(true);
    setError('');

    try {
      // Map custom field IDs to their labels for storage
      const customFieldsToStore: Record<string, string> = {};
      if (event?.teamCustomFields) {
        event.teamCustomFields.forEach(field => {
          if (customFields[field.id]?.trim()) {
            customFieldsToStore[field.label] = customFields[field.id].trim();
          }
        });
      }

      await registerTeam(eventId, name.trim(), leaderName.trim(), idea.trim(), customFieldsToStore);
      setIsSuccess(true);
    } catch (err) {
      console.error(err);
      setError('Failed to register team. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 py-8 px-4 flex flex-col items-center overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-neutral-900 p-6 sm:p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-neutral-200 dark:border-neutral-800 my-auto"
        >
          <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">Registration Submitted!</h2>
          <p className="text-neutral-600 dark:text-neutral-400 mb-6">
            Your team "{name}" has been successfully registered for {event?.name || 'the event'} and is pending approval by the organizers.
          </p>
          <button
            onClick={() => {
              setIsSuccess(false);
              setName('');
              setLeaderName('');
              setIdea('');
              setCustomFields({});
            }}
            className="w-full py-3 px-4 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white rounded-xl font-medium transition-colors"
          >
            Register Another Team
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 py-8 px-4 flex flex-col items-center overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-neutral-900 p-6 sm:p-8 rounded-2xl shadow-xl max-w-md w-full border border-neutral-200 dark:border-neutral-800 my-auto"
      >
        <div className="text-center mb-8">
          {event && (
            <h1 className="text-3xl font-bold text-teal-600 dark:text-teal-400 mb-2">{event.name}</h1>
          )}
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-3">Team Registration</h2>
          <p className="text-neutral-600 dark:text-neutral-400">Fill out the details below to register your team for the event.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3 text-red-800 dark:text-red-300">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Team Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent dark:text-white transition-all"
              placeholder="Enter your team name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Leader Name
            </label>
            <input
              type="text"
              value={leaderName}
              onChange={(e) => setLeaderName(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent dark:text-white transition-all"
              placeholder="Who is leading the team?"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Project Idea / Description
            </label>
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent dark:text-white transition-all resize-none"
              placeholder="Briefly describe what you're building..."
            />
          </div>

          {event?.teamCustomFields?.map((field) => (
            <div key={field.id}>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                {field.label} {field.required && '*'}
              </label>
              <input
                type="text"
                required={field.required}
                value={customFields[field.id] || ''}
                onChange={(e) => setCustomFields({ ...customFields, [field.id]: e.target.value })}
                className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent dark:text-white transition-all"
                placeholder={`Enter ${field.label.toLowerCase()}`}
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {isSubmitting ? 'Submitting...' : 'Register Team'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
