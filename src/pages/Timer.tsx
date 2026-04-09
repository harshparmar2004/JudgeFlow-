import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Maximize, Minimize, Settings } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { PageHeader } from '../components/PageHeader';

export default function Timer() {
  const [time, setTime] = useState(300); // Default 5 minutes
  const [initialTime, setInitialTime] = useState(300);
  const [isRunning, setIsRunning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [inputMinutes, setInputMinutes] = useState(5);
  const [inputSeconds, setInputSeconds] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning && time > 0) {
      interval = setInterval(() => {
        setTime((prev) => prev - 1);
      }, 1000);
    } else if (time === 0) {
      setIsRunning(false);
    }
    return () => clearInterval(interval);
  }, [isRunning, time]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await containerRef.current?.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const handleSetTime = (e: React.FormEvent) => {
    e.preventDefault();
    const newTime = (inputMinutes * 60) + inputSeconds;
    setTime(newTime);
    setInitialTime(newTime);
    setShowSettings(false);
    setIsRunning(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = ((initialTime - time) / initialTime) * 100;
  
  // Color changes based on time remaining
  const isWarning = time <= 60 && time > 10; // Last minute
  const isDanger = time <= 10; // Last 10 seconds

  return (
    <div 
      ref={containerRef}
      className={cn(
        "flex flex-col items-center bg-neutral-50 dark:bg-neutral-950 transition-colors duration-500",
        isFullscreen ? "h-screen w-screen p-4 justify-center" : "p-4 md:p-8 pt-0 md:pt-0",
        isDanger && isRunning ? "bg-red-50 dark:bg-red-950/30" : ""
      )}
    >
      <div className={cn(
        "w-full max-w-4xl flex flex-col items-center",
        isFullscreen ? "scale-125" : ""
      )}>
        
        {!isFullscreen && (
          <div className="w-full">
            <PageHeader 
              title="Pitch Timer" 
              description="Keep track of presentation time for each team"
              className="mb-4 md:mb-6"
              actions={
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="p-3 rounded-full text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    title="Settings"
                  >
                    <Settings className="w-6 h-6" />
                  </button>
                  <button
                    onClick={toggleFullscreen}
                    className="p-3 rounded-full text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    title="Toggle Fullscreen"
                  >
                    {isFullscreen ? <Minimize className="w-6 h-6" /> : <Maximize className="w-6 h-6" />}
                  </button>
                </div>
              }
            />
          </div>
        )}

        {isFullscreen && (
          <div className="flex items-center justify-between w-full mb-6 md:mb-12">
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white tracking-tight">Pitch Timer</h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-3 rounded-full text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                title="Settings"
              >
                <Settings className="w-6 h-6" />
              </button>
              <button
                onClick={toggleFullscreen}
                className="p-3 rounded-full text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? <Minimize className="w-6 h-6" /> : <Maximize className="w-6 h-6" />}
              </button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {showSettings && (
            <motion.form
              initial={{ opacity: 0, y: -20, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -20, height: 0 }}
              onSubmit={handleSetTime}
              className="w-full max-w-md bg-white dark:bg-[#111111] p-6 rounded-2xl shadow-lg border border-neutral-300 dark:border-teal-500/30 dark:shadow-[0_0_15px_rgba(20,184,166,0.15)] mb-12 overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.12)] hover:dark:shadow-[0_0_20px_rgba(20,184,166,0.25)]"
            >
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Set Timer Duration</h3>
              <div className="flex gap-4 mb-6">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Minutes</label>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={inputMinutes}
                    onChange={(e) => setInputMinutes(Number(e.target.value))}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-lg font-medium text-neutral-900 dark:text-white outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Seconds</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={inputSeconds}
                    onChange={(e) => setInputSeconds(Number(e.target.value))}
                    className="w-full bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-lg font-medium text-neutral-900 dark:text-white outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="flex-1 py-3 rounded-xl font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl font-medium text-white bg-neutral-900 dark:bg-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                >
                  Set Timer
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="relative flex items-center justify-center mb-6 md:mb-10">
          {/* Circular Progress */}
          <svg 
            viewBox="0 0 100 100" 
            className="w-[200px] h-[200px] sm:w-[280px] sm:h-[280px] md:w-[380px] md:h-[380px] transform -rotate-90"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              className="stroke-neutral-200 dark:stroke-neutral-800 fill-none"
              strokeWidth="4"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              className={cn(
                "fill-none transition-all duration-1000 ease-linear",
                isDanger ? "stroke-red-500" : isWarning ? "stroke-amber-500" : "stroke-neutral-900 dark:stroke-white"
              )}
              strokeWidth="4"
              strokeDasharray="282.743"
              strokeDashoffset={`${(progress / 100) * 282.743}`}
              strokeLinecap="round"
            />
          </svg>

          {/* Time Display */}
          <div className="absolute flex flex-col items-center justify-center inset-0">
            <span className={cn(
              "font-mono font-black tracking-tighter tabular-nums transition-colors duration-300",
              isFullscreen ? "text-[6rem] sm:text-[12rem]" : "text-5xl sm:text-7xl md:text-8xl",
              isDanger ? "text-red-600 dark:text-red-500" : isWarning ? "text-amber-600 dark:text-amber-500" : "text-neutral-900 dark:text-white"
            )}>
              {formatTime(time)}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4 md:gap-6 pb-8">
          <button
            onClick={() => {
              setTime(initialTime);
              setIsRunning(false);
            }}
            className="p-3 md:p-4 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-colors shadow-sm"
            title="Reset"
          >
            <RotateCcw className="w-5 h-5 md:w-6 md:h-6" />
          </button>
          
          <button
            onClick={() => setIsRunning(!isRunning)}
            disabled={time === 0}
            className={cn(
              "p-5 md:p-6 rounded-full text-white shadow-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100",
              isRunning 
                ? "bg-amber-500 hover:bg-amber-600" 
                : "bg-neutral-900 dark:bg-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200"
            )}
          >
            {isRunning ? <Pause className="w-8 h-8 md:w-10 md:h-10 fill-current" /> : <Play className="w-8 h-8 md:w-10 md:h-10 fill-current ml-1" />}
          </button>
        </div>

      </div>
    </div>
  );
}
