import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { ArrowRight, ShieldCheck, Trophy, Star, Sun, Moon, Linkedin, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { doc, onSnapshot, collectionGroup } from 'firebase/firestore';
import { db } from '../firebase';

export default function Login() {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [totalJudges, setTotalJudges] = useState(0);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const { loginWithGoogle, currentUser, isAuthReady, isDarkMode, toggleDarkMode, events } = useStore();
  const navigate = useNavigate();

  const eventsCount = Object.keys(events).length;

  useEffect(() => {
    // Listen to global user count
    const unsubStats = onSnapshot(doc(db, 'system', 'stats'), (doc) => {
      if (doc.exists()) {
        setTotalJudges(doc.data().totalUsers || 0);
      }
    }, (err) => {
      console.error("Failed to fetch stats:", err);
    });
    
    // Listen to all teams to count participants
    const unsubTeams = onSnapshot(collectionGroup(db, 'teams'), (snapshot) => {
      let count = 0;
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.status !== 'pending') {
          // Try to find a custom field that looks like "number of team members"
          let membersCount = 1; // Default to 1 (leader)
          if (data.customFields) {
            for (const [key, value] of Object.entries(data.customFields)) {
              if (key.toLowerCase().includes('number of') || key.toLowerCase().includes('members')) {
                const parsed = parseInt(value as string, 10);
                if (!isNaN(parsed) && parsed > 0) {
                  membersCount = parsed;
                  break;
                }
              }
            }
          }
          count += membersCount;
        }
      });
      setTotalParticipants(count);
    }, (err) => {
      console.error("Failed to fetch teams:", err);
    });
    
    return () => {
      unsubStats();
      unsubTeams();
    };
  }, []);

  useEffect(() => {
    if (isAuthReady && currentUser) {
      if (currentUser.role === 'admin') {
        navigate('/admin');
      } else if (currentUser.role === 'judge') {
        navigate('/judge');
      }
    }
  }, [isAuthReady, currentUser, navigate]);

  const handleLogin = async () => {
    setError('');
    setIsLoading(true);
    
    try {
      await loginWithGoogle();
    } catch (err: any) {
      if (
        err.code === 'auth/popup-closed-by-user' || 
        err.message?.includes('popup-closed-by-user') ||
        err.code === 'auth/cancelled-popup-request' ||
        err.message?.includes('cancelled-popup-request')
      ) {
        setError(''); // Ignore cancellation
      } else {
        setError(err.message || 'Failed to sign in with Google');
      }
      setIsLoading(false);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-[#050A09] flex items-center justify-center transition-colors duration-300">
        <div className="w-8 h-8 border-4 border-neutral-200 dark:border-neutral-800 border-t-teal-600 dark:border-t-[#00E5C4] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-[#050A09] text-neutral-900 dark:text-[#F0FAF8] font-sans relative overflow-x-hidden selection:bg-teal-200 dark:selection:bg-[#00E5C4] selection:text-black transition-colors duration-300">
      {/* Custom Fonts & Dynamic CSS */}
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap');
        
        .font-syne { font-family: 'Syne', sans-serif; }
        .font-dm { font-family: 'DM Sans', sans-serif; }
        
        .bg-grid-lines {
          background-image:
            linear-gradient(rgba(0,0,0,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px);
          background-size: 80px 80px;
        }
        .dark .bg-grid-lines {
          background-image:
            linear-gradient(rgba(0,229,196,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,229,196,0.025) 1px, transparent 1px);
        }
        
        .hero-title-gradient {
          background: linear-gradient(90deg, #0d9488 0%, #14b8a6 50%, #0d9488 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: shimmer 4s linear infinite;
        }
        .dark .hero-title-gradient {
          background: linear-gradient(90deg, #00E5C4 0%, #7fffd4 50%, #00E5C4 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        
        @keyframes shimmer {
          0% { background-position: 0% center; }
          100% { background-position: 200% center; }
        }
        
        .bg-orb { position: absolute; border-radius: 50%; filter: blur(100px); pointer-events: none; z-index: 0; }
        .bg-orb-1 {
          width: 600px; height: 600px;
          background: radial-gradient(circle, rgba(20,184,166,0.15) 0%, transparent 65%);
          top: -200px; left: -150px;
          animation: orb1 12s ease-in-out infinite;
        }
        .dark .bg-orb-1 {
          background: radial-gradient(circle, rgba(0,229,196,0.1) 0%, transparent 65%);
        }
        .bg-orb-2 {
          width: 500px; height: 500px;
          background: radial-gradient(circle, rgba(13,148,136,0.1) 0%, transparent 65%);
          bottom: -150px; right: -100px;
          animation: orb2 15s ease-in-out infinite;
        }
        .dark .bg-orb-2 {
          background: radial-gradient(circle, rgba(0,180,155,0.07) 0%, transparent 65%);
        }
        
        @keyframes orb1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(30px,25px)} }
        @keyframes orb2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-25px,-20px)} }
      `}} />

      {/* Background Elements */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-grid-lines" />
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 flex items-center justify-between px-4 md:px-16 h-[60px] md:h-[68px] bg-white/80 dark:bg-[#050A09]/75 backdrop-blur-xl border-b border-neutral-200 dark:border-[#00E5C4]/10 transition-colors duration-300">
        <div className="flex items-center gap-2 md:gap-3">
          <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-teal-50 to-teal-100 dark:from-[#0d2e2a] dark:to-[#0a3330] border border-teal-200 dark:border-[#00E5C4]/30 flex items-center justify-center shadow-sm dark:shadow-[0_0_20px_rgba(0,229,196,0.15)]">
            <Trophy className="w-4 h-4 md:w-5 md:h-5 text-teal-600 dark:text-[#00E5C4]" />
          </div>
          <span className="font-syne font-bold text-lg md:text-xl tracking-tight text-neutral-900 dark:text-white">JudgeFlow</span>
        </div>
        
        <ul className="hidden md:flex items-center gap-8">
          <li><a href="#" className="text-sm text-neutral-500 dark:text-[#F0FAF8]/50 hover:text-neutral-900 dark:hover:text-[#F0FAF8] transition-colors font-dm">Features</a></li>
          <li><a href="#" className="text-sm text-neutral-500 dark:text-[#F0FAF8]/50 hover:text-neutral-900 dark:hover:text-[#F0FAF8] transition-colors font-dm">For Organizers</a></li>
          <li><a href="#" className="text-sm text-neutral-500 dark:text-[#F0FAF8]/50 hover:text-neutral-900 dark:hover:text-[#F0FAF8] transition-colors font-dm">Leaderboard</a></li>
          <li><a href="#" className="text-sm text-neutral-500 dark:text-[#F0FAF8]/50 hover:text-neutral-900 dark:hover:text-[#F0FAF8] transition-colors font-dm">Docs</a></li>
        </ul>

        <div className="flex items-center gap-2 md:gap-4">
          <button 
            onClick={toggleDarkMode}
            className="p-1.5 md:p-2 rounded-full bg-neutral-100 dark:bg-white/[0.05] text-neutral-600 dark:text-[#F0FAF8]/70 hover:bg-neutral-200 dark:hover:bg-white/[0.1] transition-colors"
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-1.5 md:gap-2 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full bg-teal-50 dark:bg-[#00E5C4]/10 border border-teal-200 dark:border-[#00E5C4]/20">
            <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-teal-500 dark:bg-[#00E5C4] animate-pulse shadow-[0_0_8px_rgba(20,184,166,0.5)] dark:shadow-[0_0_8px_#00E5C4]" />
            <span className="text-[10px] md:text-xs font-medium text-teal-700 dark:text-[#00E5C4]">Live Now</span>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 md:px-16 pt-8 md:pt-24 pb-20 flex flex-col lg:flex-row gap-12 lg:gap-8 min-h-[calc(100vh-68px-80px)]">
        
        {/* Left Column */}
        <div className="flex-1 flex flex-col justify-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <span className="text-xs font-medium text-teal-600 dark:text-[#00E5C4] tracking-[0.15em] uppercase">Real-Time Evaluation Platform</span>
              <div className="h-px w-12 bg-gradient-to-r from-teal-600 dark:from-[#00E5C4] to-transparent" />
            </div>

            <h1 className="font-syne text-[3rem] sm:text-[4rem] lg:text-[5rem] font-extrabold leading-[0.95] tracking-tight mb-6 text-neutral-900 dark:text-white">
              Evaluate with<br/>
              <span className="hero-title-gradient">Precision</span>
            </h1>

            <p className="text-neutral-500 dark:text-[#F0FAF8]/50 text-lg max-w-md leading-relaxed font-dm mb-12">
              The modern judging platform built for live events, hackathons, and competitions. Score in real-time, rank instantly, run flawless events worldwide.
            </p>

            {/* Stats */}
            <div className="flex flex-row bg-white dark:bg-white/[0.03] border border-neutral-200 dark:border-[#00E5C4]/10 rounded-2xl max-w-lg mb-10 shadow-sm dark:shadow-none divide-x divide-neutral-200 dark:divide-[#00E5C4]/10">
              <div className="flex-1 p-4 sm:p-6 text-center">
                <div className="font-syne text-xl sm:text-3xl font-bold text-teal-600 dark:text-[#00E5C4] mb-1">{totalJudges > 0 ? totalJudges : '0'}</div>
                <div className="text-[9px] sm:text-[11px] text-neutral-400 dark:text-[#F0FAF8]/30 uppercase tracking-wider font-medium">Judges</div>
              </div>
              <div className="flex-1 p-4 sm:p-6 text-center">
                <div className="font-syne text-xl sm:text-3xl font-bold text-teal-600 dark:text-[#00E5C4] mb-1">{eventsCount > 0 ? eventsCount : '0'}</div>
                <div className="text-[9px] sm:text-[11px] text-neutral-400 dark:text-[#F0FAF8]/30 uppercase tracking-wider font-medium">Events</div>
              </div>
              <div className="flex-1 p-4 sm:p-6 text-center">
                <div className="font-syne text-xl sm:text-3xl font-bold text-teal-600 dark:text-[#00E5C4] mb-1">{totalParticipants > 0 ? totalParticipants : '0'}</div>
                <div className="text-[9px] sm:text-[11px] text-neutral-400 dark:text-[#F0FAF8]/30 uppercase tracking-wider font-medium">Participants</div>
              </div>
            </div>

            {/* Pills */}
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {['Real-time scores', 'Multi-judge sync', 'Export results', 'Custom rubrics'].map((pill) => (
                <div key={pill} className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white dark:bg-white/[0.03] border border-neutral-200 dark:border-[#00E5C4]/10 text-xs sm:text-sm text-neutral-600 dark:text-[#F0FAF8]/50 hover:text-neutral-900 dark:hover:text-[#F0FAF8] hover:bg-neutral-50 dark:hover:bg-white/[0.06] hover:border-teal-300 dark:hover:border-[#00E5C4]/30 transition-all cursor-default shadow-sm dark:shadow-none">
                  <div className="w-1.5 h-1.5 rounded-full bg-teal-500 dark:bg-[#00E5C4]/70" />
                  {pill}
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right Column (Auth Card) */}
        <div className="w-full lg:w-[480px] flex flex-col justify-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative w-full bg-white dark:bg-[#050A09] dark:bg-gradient-to-br dark:from-white/[0.05] dark:to-[#00E5C4]/[0.02] border border-neutral-200 dark:border-[#00E5C4]/10 rounded-[32px] p-8 sm:p-10 shadow-xl dark:shadow-[0_0_60px_rgba(0,229,196,0.06),0_20px_60px_rgba(0,0,0,0.4)] overflow-hidden transition-colors duration-300"
          >
            {/* Card Top Glow */}
            <div className="absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-teal-400 dark:via-[#00E5C4]/30 to-transparent" />
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-teal-100 dark:bg-[#00E5C4]/10 blur-3xl rounded-full pointer-events-none" />

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-50 to-teal-100 dark:from-[#0d2e2a] dark:to-[#0a3330] border border-teal-200 dark:border-[#00E5C4]/30 flex items-center justify-center shadow-sm dark:shadow-[0_0_22px_rgba(0,229,196,0.15)] mb-6">
              <Trophy className="w-6 h-6 text-teal-600 dark:text-[#00E5C4]" />
            </div>

            <h2 className="font-syne text-3xl font-bold mb-2 text-neutral-900 dark:text-white">Welcome back</h2>
            <p className="text-neutral-500 dark:text-[#F0FAF8]/50 text-sm mb-8 leading-relaxed">
              Sign in to access your judging dashboard and manage your events.
            </p>

            {currentUser && (currentUser.role === 'pending' || currentUser.role === 'rejected') ? (
              <div className="w-full flex flex-col items-center gap-4">
                <div className="w-full flex items-center justify-center gap-3 px-4 py-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-2xl">
                  <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-500" />
                  <span className="text-sm font-medium text-amber-700 dark:text-amber-500">
                    {currentUser.role === 'rejected' ? 'Access Denied' : 'Pending Approval'}
                  </span>
                </div>
                <button 
                  onClick={() => useStore.getState().logout()} 
                  className="text-sm font-medium text-neutral-500 dark:text-[#F0FAF8]/50 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="w-full flex flex-col">
                <button
                  onClick={handleLogin}
                  disabled={isLoading}
                  className="relative w-full flex items-center justify-center gap-3 bg-neutral-50 dark:bg-white text-neutral-900 border border-neutral-200 dark:border-transparent rounded-2xl py-4 px-6 text-[15px] font-medium hover:-translate-y-0.5 hover:shadow-md dark:hover:shadow-[0_10px_36px_rgba(255,255,255,0.16)] transition-all disabled:opacity-50 disabled:hover:translate-y-0 overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-transparent to-black/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-neutral-300 border-t-black rounded-full animate-spin" />
                  ) : (
                    <>
                      <svg className="w-5 h-5 relative z-10" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                      <span className="relative z-10">Continue with Google</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-4 my-6">
                  <div className="flex-1 h-px bg-neutral-200 dark:bg-[#00E5C4]/10" />
                  <span className="text-[11px] text-neutral-400 dark:text-[#F0FAF8]/30 uppercase tracking-[0.2em]">OR</span>
                  <div className="flex-1 h-px bg-neutral-200 dark:bg-[#00E5C4]/10" />
                </div>

                <button
                  onClick={() => navigate('/leaderboard')}
                  className="relative w-full flex items-center justify-center gap-2 bg-transparent text-teal-600 dark:text-[#00E5C4] border-[1.5px] border-teal-200 dark:border-[#00E5C4]/30 rounded-2xl py-4 px-6 text-[15px] font-medium hover:border-teal-600 dark:hover:border-[#00E5C4] hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(20,184,166,0.15)] dark:hover:shadow-[0_8px_30px_rgba(0,229,196,0.15)] transition-all group overflow-hidden"
                >
                  <div className="absolute inset-0 bg-teal-50 dark:bg-[#00E5C4]/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="relative z-10">View Public Leaderboard</span>
                  <ArrowRight className="w-4 h-4 relative z-10 group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="mt-8">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-3">Public Access</h3>
                  <ul className="space-y-2.5">
                    <li className="flex items-start gap-2 text-[12.5px] text-neutral-600 dark:text-[#F0FAF8]/60">
                      <div className="mt-1 w-1.5 h-1.5 rounded-full bg-teal-500 dark:bg-[#00E5C4] shrink-0" />
                      <span>View live rankings and scores without an account</span>
                    </li>
                    <li className="flex items-start gap-2 text-[12.5px] text-neutral-600 dark:text-[#F0FAF8]/60">
                      <div className="mt-1 w-1.5 h-1.5 rounded-full bg-teal-500 dark:bg-[#00E5C4] shrink-0" />
                      <span>Track your team's performance in real-time</span>
                    </li>
                    <li className="flex items-start gap-2 text-[12.5px] text-neutral-600 dark:text-[#F0FAF8]/60">
                      <div className="mt-1 w-1.5 h-1.5 rounded-full bg-teal-500 dark:bg-[#00E5C4] shrink-0" />
                      <span>See detailed scoring breakdowns per category</span>
                    </li>
                  </ul>
                </div>

                {error && (
                  <div className="mt-4 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-center">
                    <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-neutral-200 dark:border-[#00E5C4]/10 bg-white/80 dark:bg-[#050A09]/80 backdrop-blur-md py-6 px-6 md:px-16 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors duration-300">
        <span className="text-[11.5px] text-neutral-500 dark:text-[#F0FAF8]/30 font-light">
          © {new Date().getFullYear()} JudgeFlow. All rights reserved to the creators.
        </span>
        <div className="flex items-center gap-6">
          <a href="#" className="text-[11.5px] text-neutral-500 dark:text-[#F0FAF8]/30 hover:text-teal-600 dark:hover:text-[#00E5C4] transition-colors">Privacy</a>
          <a href="#" className="text-[11.5px] text-neutral-500 dark:text-[#F0FAF8]/30 hover:text-teal-600 dark:hover:text-[#00E5C4] transition-colors">Terms</a>
          <a href="#" className="text-[11.5px] text-neutral-500 dark:text-[#F0FAF8]/30 hover:text-teal-600 dark:hover:text-[#00E5C4] transition-colors">Contact</a>
          <a href="#" className="text-[11.5px] text-neutral-500 dark:text-[#F0FAF8]/30 hover:text-teal-600 dark:hover:text-[#00E5C4] transition-colors">Status</a>
          <div className="w-px h-3 bg-neutral-300 dark:bg-[#00E5C4]/20 hidden sm:block" />
          <a 
            href="https://www.linkedin.com/in/harsh-parmar-3b1160350?utm_source=share_via&utm_content=profile&utm_medium=member_android" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-neutral-500 dark:text-[#F0FAF8]/30 hover:text-[#0A66C2] dark:hover:text-[#0A66C2] transition-colors"
            title="Connect with Harsh Parmar on LinkedIn"
          >
            <Linkedin className="w-4 h-4" />
          </a>
        </div>
      </footer>
    </div>
  );
}
