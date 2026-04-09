import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { LogOut, LayoutDashboard, ClipboardList, Trophy, Users, Settings, Menu, X, Calendar, Plus, ShieldCheck, Edit2, Trash2, Moon, Sun, Search, Clock, ChevronDown, Check, Archive, ArchiveRestore } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export default function Layout() {
  const { currentUser, logout, events, currentEventId, switchEvent, createEvent, deleteEvent, updateEventName, archiveEvent, isDarkMode, toggleDarkMode } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newEventName, setNewEventName] = useState('');
  
  // Custom dropdown state
  const [isEventDropdownOpen, setIsEventDropdownOpen] = useState(false);
  const [eventSearchQuery, setEventSearchQuery] = useState('');
  const [showArchivedEvents, setShowArchivedEvents] = useState(false);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.event-dropdown-container')) {
        setIsEventDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newEventName.trim()) {
      try {
        if (isEditingEvent && currentEventId) {
          await updateEventName(currentEventId, newEventName.trim());
        } else {
          await createEvent(newEventName.trim());
        }
        setNewEventName('');
        setIsCreatingEvent(false);
        setIsEditingEvent(false);
      } catch (err) {
        console.error("Failed to save event:", err);
        setError("Failed to save event. Please check your permissions.");
      }
    }
  };

  const handleDeleteEvent = async () => {
    setError(null);
    if (currentEventId) {
      try {
        await deleteEvent(currentEventId);
      } catch (err) {
        console.error("Failed to delete event:", err);
        setError("Failed to delete event. Please check your permissions.");
      }
    }
  };

  const pageTransition = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: { duration: 0.2, ease: "easeInOut" }
  };

  if (!currentUser) {
    return (
      <div className="flex flex-col h-[100dvh] bg-neutral-50 dark:bg-neutral-950 overflow-hidden">
        <header className="h-14 sm:h-16 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between px-4 sm:px-6 flex-shrink-0 pt-safe">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-neutral-900 dark:bg-white rounded-lg flex items-center justify-center flex-shrink-0">
              <Trophy className="w-3 h-3 sm:w-4 sm:h-4 text-white dark:text-neutral-900" />
            </div>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-neutral-900 dark:text-white truncate">JudgeFlow</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden md:flex items-center bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg">
              <Link 
                to="/leaderboard" 
                className={cn(
                  "px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all", 
                  location.pathname === '/leaderboard' 
                    ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm" 
                    : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                )}
              >
                Leaderboard
              </Link>
              <Link 
                to="/results" 
                className={cn(
                  "px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all", 
                  location.pathname === '/results' 
                    ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm" 
                    : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                )}
              >
                Results
              </Link>
            </div>
            <button
              onClick={toggleDarkMode}
              className="p-1.5 sm:p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800 transition-colors"
              title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDarkMode ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
            <Link to="/login" className="text-xs sm:text-sm font-medium text-white bg-neutral-900 dark:bg-white dark:text-neutral-900 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors">
              Login
            </Link>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto relative flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial="initial"
              animate="animate"
              exit="exit"
              variants={pageTransition}
              className="flex flex-col pb-28 md:pb-8"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
        
        {/* Mobile Bottom Navigation for Unauthenticated */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 z-30 pb-safe print:hidden">
          <div className="flex items-center justify-around h-16 px-2">
            <Link
              to="/leaderboard"
              className={cn(
                "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                location.pathname === '/leaderboard'
                  ? "text-teal-600 dark:text-teal-400" 
                  : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
              )}
            >
              <Trophy className={cn("w-5 h-5", location.pathname === '/leaderboard' && "fill-current opacity-20")} />
              <span className="text-[10px] font-medium truncate w-full text-center px-1">Leaderboard</span>
            </Link>
            <Link
              to="/results"
              className={cn(
                "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                location.pathname === '/results'
                  ? "text-teal-600 dark:text-teal-400" 
                  : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
              )}
            >
              <Search className={cn("w-5 h-5", location.pathname === '/results' && "fill-current opacity-20")} />
              <span className="text-[10px] font-medium truncate w-full text-center px-1">Results</span>
            </Link>
          </div>
        </nav>
      </div>
    );
  }

  const adminLinks = [
    { path: '/admin', icon: LayoutDashboard, label: 'Overview' },
    { path: '/admin/teams', icon: Users, label: 'Teams' },
    { path: '/admin/users', icon: ShieldCheck, label: 'Manage Users' },
    { path: '/admin/config', icon: Settings, label: 'Configuration' },
  ];

  const judgeLinks = [
    { path: '/judge', icon: ClipboardList, label: 'Evaluate' },
  ];

  const commonLinks = [
    { path: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
    { path: '/results', icon: Search, label: 'Results Portal' },
    { path: '/timer', icon: Clock, label: 'Timer' },
  ];

  const navItems = [
    ...(currentUser.role === 'admin' ? adminLinks : judgeLinks),
    ...commonLinks
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800">
      <div className="p-4 flex items-center gap-3">
        <div className="w-8 h-8 bg-neutral-900 dark:bg-white rounded-lg flex items-center justify-center">
          <Trophy className="w-4 h-4 text-white dark:text-neutral-900" />
        </div>
        <span className="font-bold text-xl tracking-tight text-neutral-900 dark:text-white">JudgeFlow</span>
      </div>
      
      {currentUser.role === 'admin' && (
        <div className="px-4 pb-3 border-b border-neutral-200 dark:border-neutral-800 mb-2">
          <div className="flex items-center justify-between mb-1.5 px-2">
            <div className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Current Event
            </div>
            {currentEventId && !isCreatingEvent && !isEditingEvent && (
              <div className="flex gap-2">
                <button 
                  onClick={() => {
                    const event = events[currentEventId];
                    if (event) {
                      setNewEventName(event.name);
                      setIsEditingEvent(true);
                      setIsCreatingEvent(true);
                    }
                  }}
                  className="text-neutral-400 hover:text-neutral-900"
                  title="Edit Event"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="text-neutral-400 hover:text-red-600"
                  title="Delete Event"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
          
          {error && (
            <div className="mb-4 p-2 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600">
              {error}
            </div>
          )}
          
          {isCreatingEvent ? (
            <form onSubmit={handleCreateEvent} className="flex flex-col gap-2">
              <input
                type="text"
                value={newEventName}
                onChange={(e) => setNewEventName(e.target.value)}
                placeholder="Event Name"
                className="w-full bg-white border border-neutral-300 text-neutral-900 text-sm rounded-lg focus:ring-neutral-900 focus:border-neutral-900 block p-2 outline-none"
                autoFocus
              />
              <div className="flex gap-2">
                <button 
                  type="submit" 
                  disabled={!newEventName.trim()}
                  className="flex-1 bg-neutral-900 text-white text-xs font-medium py-1.5 rounded-md hover:bg-neutral-800 disabled:opacity-50"
                >
                  {isEditingEvent ? 'Save' : 'Create'}
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    setIsCreatingEvent(false);
                    setIsEditingEvent(false);
                    setError(null);
                    setNewEventName('');
                  }}
                  className="flex-1 bg-neutral-100 text-neutral-600 text-xs font-medium py-1.5 rounded-md hover:bg-neutral-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="relative event-dropdown-container">
              <button
                onClick={() => setIsEventDropdownOpen(!isEventDropdownOpen)}
                className="w-full flex items-center justify-between bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white text-sm font-medium rounded-lg p-2.5 outline-none cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
              >
                <span className="truncate pr-2">
                  {currentEventId && events[currentEventId] ? events[currentEventId].name : 'Select Event'}
                </span>
                <ChevronDown className="w-4 h-4 flex-shrink-0 text-neutral-500" />
              </button>

              <AnimatePresence>
                {isEventDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-xl z-50 overflow-hidden flex flex-col"
                  >
                    <div className="p-2 border-b border-neutral-100 dark:border-neutral-800">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                        <input
                          type="text"
                          placeholder="Search events..."
                          value={eventSearchQuery}
                          onChange={(e) => setEventSearchQuery(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 border-none rounded-md text-sm text-neutral-900 dark:text-white focus:ring-1 focus:ring-neutral-300 dark:focus:ring-neutral-600 outline-none"
                        />
                      </div>
                    </div>
                    
                    <div className="max-h-60 overflow-y-auto thin-scrollbar p-1">
                      {Object.values(events)
                        .filter(e => showArchivedEvents ? e.isArchived : !e.isArchived)
                        .filter(e => e.name.toLowerCase().includes(eventSearchQuery.toLowerCase()))
                        .map(event => (
                          <div
                            key={event.id}
                            className="flex items-center justify-between group px-2 py-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md cursor-pointer"
                          >
                            <div 
                              className="flex items-center gap-2 flex-1 min-w-0"
                              onClick={() => {
                                switchEvent(event.id);
                                setIsEventDropdownOpen(false);
                                setEventSearchQuery('');
                              }}
                            >
                              <div className="w-4 flex-shrink-0 flex justify-center">
                                {currentEventId === event.id && <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                              </div>
                              <span className="text-sm text-neutral-700 dark:text-neutral-300 truncate">{event.name}</span>
                            </div>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                archiveEvent(event.id, !event.isArchived);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-opacity"
                              title={event.isArchived ? "Unarchive Event" : "Archive Event"}
                            >
                              {event.isArchived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                      ))}
                      
                      {Object.values(events).filter(e => showArchivedEvents ? e.isArchived : !e.isArchived).length === 0 && (
                        <div className="px-3 py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
                          No {showArchivedEvents ? 'archived' : 'active'} events found.
                        </div>
                      )}
                    </div>
                    
                    <div className="p-1 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50">
                      <button
                        onClick={() => {
                          setIsCreatingEvent(true);
                          setIsEditingEvent(false);
                          setError(null);
                          setNewEventName('');
                          setIsEventDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 rounded-md transition-colors"
                      >
                        <Plus className="w-4 h-4" /> Create New Event
                      </button>
                      
                      <button
                        onClick={() => setShowArchivedEvents(!showArchivedEvents)}
                        className="w-full flex items-center justify-between px-2 py-1.5 mt-1 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
                      >
                        <span>{showArchivedEvents ? 'View Active Events' : 'View Archived Events'}</span>
                        {showArchivedEvents ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      <div className="flex-1 px-4 space-y-0.5 overflow-y-auto thin-scrollbar">
        <div className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-2 px-2">
          Menu
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path === '/admin' && location.pathname === '/admin/');
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive 
                  ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white" 
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive ? "text-neutral-900 dark:text-white" : "text-neutral-400 dark:text-neutral-500")} />
              {item.label}
            </Link>
          );
        })}
      </div>
      
      <div className="p-3 border-t border-neutral-200 dark:border-neutral-800">
        <button
          onClick={toggleDarkMode}
          className="w-full flex items-center justify-between px-3 py-2 mb-1 rounded-lg text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
        >
          <div className="flex items-center gap-3">
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            {isDarkMode ? 'Light Mode' : 'Dark Mode'}
          </div>
        </button>
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          {currentUser.photoURL ? (
            <img src={currentUser.photoURL} alt={currentUser.displayName} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center border border-neutral-200 dark:border-neutral-700">
              <span className="text-xs font-bold text-neutral-600 dark:text-neutral-400">
                {currentUser.displayName?.charAt(0) || 'U'}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-neutral-900 dark:text-white truncate">
              {currentUser.displayName}
            </p>
            <p className="text-[10px] text-neutral-500 dark:text-neutral-400 capitalize">
              {currentUser.role}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        >
          <LogOut className="w-5 h-5 text-red-500" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] bg-neutral-50 dark:bg-neutral-950 overflow-hidden print:bg-white print:text-black print:h-auto print:overflow-visible">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 flex-shrink-0 h-full z-20 print:hidden">
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 z-30 flex items-center justify-between px-4 pt-safe print:hidden">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-neutral-900 dark:bg-white rounded-lg flex items-center justify-center">
            <Trophy className="w-3.5 h-3.5 text-white dark:text-neutral-900" />
          </div>
          <span className="font-bold text-lg tracking-tight text-neutral-900 dark:text-white">JudgeFlow</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-2 -mr-2 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Sidebar Overlay (for extra items) */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div 
            className="fixed inset-0 bg-neutral-900/50 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-4/5 max-w-sm bg-white dark:bg-neutral-900 h-full shadow-2xl flex flex-col">
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg z-10 pt-safe"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="pt-safe h-full">
              <SidebarContent />
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 h-full overflow-y-auto pt-14 md:pt-0 print:pt-0 print:pb-0 print:overflow-visible relative flex flex-col">
        <div className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 max-w-6xl mx-auto print:p-0 print:max-w-none w-full flex flex-col pb-28 md:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial="initial"
              animate="animate"
              exit="exit"
              variants={pageTransition}
              className="flex flex-col"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 z-30 pb-safe print:hidden">
        <div className="flex items-center justify-around h-16 px-2">
          {navItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path === '/admin' && location.pathname === '/admin/');
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                  isActive 
                    ? "text-teal-600 dark:text-teal-400" 
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive && "fill-current opacity-20")} />
                <span className="text-[10px] font-medium truncate w-full text-center px-1">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ConfirmDeleteModal
        isOpen={showDeleteConfirm}
        itemName={events[currentEventId]?.name || 'Event'}
        onConfirm={async () => {
          await handleDeleteEvent();
          setShowDeleteConfirm(false);
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
