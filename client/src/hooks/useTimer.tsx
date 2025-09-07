import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';

interface TimerSession {
  id: string;
  label: string;
  description?: string;
  startTime: number;
  endTime: number;
  duration: number;
  createdAt: string;
  meetingId?: string;
  meetingTitle?: string;
  category?: 'meeting' | 'task' | 'break' | 'focus' | 'other';
}

interface TimerState {
  isRunning: boolean;
  isPaused: boolean;
  time: number;
  startTime: number | null;
  targetDuration: number | null; // Target duration in seconds
  sessions: TimerSession[];
  resetKey: number; // Force re-render key
}

interface TimerContextType {
  // Timer state
  isRunning: boolean;
  isPaused: boolean;
  time: number;
  startTime: number | null;
  targetDuration: number | null;
  sessions: TimerSession[];
  resetKey: number;
  
  // Timer actions
  startTimer: () => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => void;
  resetTimer: () => void;
  adjustTimer: (minutes: number) => void;
  setTargetDuration: (seconds: number | null) => void;
  saveTimerSession: (label: string, description?: string, meetingId?: string, category?: 'meeting' | 'task' | 'break' | 'focus' | 'other') => void;
  deleteSession: (sessionId: string) => void;
  forceSync: () => void;
  
  // Utility
  formatTime: (seconds: number) => string;
  getRemainingTime: () => number;
  getProgress: () => number;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

const STORAGE_KEY = 'persistent-timer-state';
const SESSIONS_KEY = 'timer-sessions';

export function TimerProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Initialize state from localStorage
  const [timerState, setTimerState] = useState<TimerState>(() => {
    try {
      const savedState = localStorage.getItem(STORAGE_KEY);
      const savedSessions = localStorage.getItem(SESSIONS_KEY);
      
      if (savedState) {
        const parsed = JSON.parse(savedState);
        // If timer was running, calculate elapsed time since last save
        if (parsed.isRunning && !parsed.isPaused && parsed.startTime) {
          const now = Date.now();
          const elapsedSinceStart = Math.floor((now - parsed.startTime) / 1000);
          parsed.time = Math.max(0, elapsedSinceStart);
        }
        
        return {
          ...parsed,
          sessions: savedSessions ? JSON.parse(savedSessions) : [],
          resetKey: parsed.resetKey || Date.now()
        };
      }
    } catch (error) {
      console.error('Failed to load timer state:', error);
    }
    
    return {
      isRunning: false,
      isPaused: false,
      time: 0,
      startTime: null,
      targetDuration: null,
      sessions: [],
      resetKey: Date.now()
    };
  });

  // Save state to localStorage whenever it changes
  useEffect(() => {
    const stateToSave = {
      isRunning: timerState.isRunning,
      isPaused: timerState.isPaused,
      time: timerState.time,
      startTime: timerState.startTime,
      targetDuration: timerState.targetDuration
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(timerState.sessions));
    
    // Log state changes for debugging
    console.log('Timer state updated:', stateToSave);
  }, [timerState]);

  // Enhanced cross-tab synchronization with forced reset handling
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        try {
          // Handle complete reset (when newValue exists and shows reset state)
          if (e.newValue) {
            const newState = JSON.parse(e.newValue);
            const sessionsData = localStorage.getItem(SESSIONS_KEY);
            const sessions = sessionsData ? JSON.parse(sessionsData) : [];
            
            console.log('Storage sync - new state:', newState);
            
            // Clear any running intervals if reset
            if (!newState.isRunning && intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
            
            // Update state from other tab
            setTimerState(() => {
              // If timer was running, recalculate current time based on startTime
              if (newState.isRunning && !newState.isPaused && newState.startTime) {
                const now = Date.now();
                const elapsedSinceStart = Math.floor((now - newState.startTime) / 1000);
                newState.time = Math.max(0, elapsedSinceStart);
              }
              
              return {
                ...newState,
                sessions
              };
            });
          } else if (e.newValue === null) {
            // Handle localStorage clear (complete reset)
            console.log('Storage cleared - forcing reset');
            
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
            
            setTimerState({
              isRunning: false,
              isPaused: false,
              time: 0,
              startTime: null,
              targetDuration: null,
              sessions: [],
              resetKey: Date.now()
            });
          }
        } catch (error) {
          console.error('Failed to sync timer state from storage:', error);
        }
      }
    };

    // Listen for storage events (cross-tab synchronization)
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);
  
  // Force state sync on window focus (when switching between tabs)
  useEffect(() => {
    const handleFocus = () => {
      try {
        const savedState = localStorage.getItem(STORAGE_KEY);
        const savedSessions = localStorage.getItem(SESSIONS_KEY);
        
        if (savedState) {
          const parsed = JSON.parse(savedState);
          const sessions = savedSessions ? JSON.parse(savedSessions) : [];
          
          // If timer was running, recalculate current time
          if (parsed.isRunning && !parsed.isPaused && parsed.startTime) {
            const now = Date.now();
            const elapsedSinceStart = Math.floor((now - parsed.startTime) / 1000);
            parsed.time = Math.max(0, elapsedSinceStart);
          }
          
          console.log('Window focus, syncing timer state:', parsed);
          
          setTimerState(prev => {
            // Only update if there's actually a difference
            const currentStateJson = JSON.stringify(prev);
            const newStateJson = JSON.stringify({ ...parsed, sessions });
            
            if (currentStateJson !== newStateJson) {
              return { ...parsed, sessions };
            }
            return prev;
          });
        }
      } catch (error) {
        console.error('Failed to sync on focus:', error);
      }
    };
    
    window.addEventListener('focus', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Timer tick effect with periodic sync and auto-stop
  useEffect(() => {
    if (timerState.isRunning && !timerState.isPaused) {
      intervalRef.current = setInterval(() => {
        setTimerState(prev => {
          let newTime = prev.time;
          
          // Calculate accurate time based on start time rather than incrementing
          if (prev.startTime) {
            const now = Date.now();
            const elapsedSinceStart = Math.floor((now - prev.startTime) / 1000);
            newTime = Math.max(0, elapsedSinceStart);
          } else {
            // Fallback to increment if no start time
            newTime = prev.time + 1;
          }

          // Check if target duration is reached and auto-stop
          if (prev.targetDuration && newTime >= prev.targetDuration) {
            // Stop the timer automatically
            toast({
              title: "Timer Complete!",
              description: `Target time of ${Math.floor(prev.targetDuration / 60)}:${(prev.targetDuration % 60).toString().padStart(2, '0')} reached`,
            });
            
            return {
              ...prev,
              isRunning: false,
              isPaused: false,
              time: prev.targetDuration // Set to exact target time
            };
          }
          
          return {
            ...prev,
            time: newTime
          };
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [timerState.isRunning, timerState.isPaused, toast]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startTimer = () => {
    const now = Date.now();
    setTimerState(prev => ({
      ...prev,
      isRunning: true,
      isPaused: false,
      startTime: prev.startTime || now
    }));
    
    toast({
      title: "Timer Started",
      description: "Your timer session has begun",
    });
  };

  const pauseTimer = () => {
    setTimerState(prev => ({ ...prev, isPaused: true }));
    toast({
      title: "Timer Paused",
      description: "Timer session paused",
    });
  };

  const resumeTimer = () => {
    setTimerState(prev => ({ ...prev, isPaused: false }));
    toast({
      title: "Timer Resumed",
      description: "Timer session resumed",
    });
  };

  const stopTimer = () => {
    setTimerState(prev => ({
      ...prev,
      isRunning: false,
      isPaused: false
    }));
  };

  const resetTimer = () => {
    // Clear any existing interval immediately
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    // Generate new reset key to force complete re-render
    const resetKey = Date.now();
    
    // Clear all timer-related localStorage - be more selective
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem('timerManualScale');
    
    const resetState = {
      isRunning: false,
      isPaused: false,
      time: 0,
      startTime: null,
      targetDuration: null,
      resetKey
    };
    
    console.log('FORCE RESET TIMER - Complete reset with key:', resetKey);
    
    // Force immediate state update with reset key
    setTimerState({
      ...resetState,
      sessions: []
    });
    
    // Update localStorage with fresh state
    localStorage.setItem(STORAGE_KEY, JSON.stringify(resetState));
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([]));
    
    // Force storage event to sync all tabs
    window.dispatchEvent(new StorageEvent('storage', {
      key: STORAGE_KEY,
      newValue: JSON.stringify(resetState),
      storageArea: localStorage
    }));
    
    toast({
      title: "Timer Reset",
      description: "Timer completely reset to 00:00",
    });
  };

  const saveTimerSession = (
    label: string, 
    description?: string, 
    meetingId?: string, 
    category: 'meeting' | 'task' | 'break' | 'focus' | 'other' = 'task'
  ) => {
    if (!timerState.startTime) return;

    const endTime = Date.now();
    const session: TimerSession = {
      id: `session-${endTime}`,
      label: label.trim(),
      description: description?.trim(),
      startTime: timerState.startTime,
      endTime,
      duration: timerState.time,
      createdAt: new Date().toISOString(),
      meetingId: meetingId !== 'none' ? meetingId : undefined,
      category
    };

    setTimerState(prev => ({
      ...prev,
      sessions: [session, ...prev.sessions],
      isRunning: false,
      isPaused: false,
      time: 0,
      startTime: null
    }));

    toast({
      title: "Session Saved",
      description: `Timer session "${label}" has been saved (${formatTime(timerState.time)})`,
    });
  };

  const deleteSession = (sessionId: string) => {
    setTimerState(prev => ({
      ...prev,
      sessions: prev.sessions.filter(s => s.id !== sessionId)
    }));
    
    toast({
      title: "Session Deleted",
      description: "Timer session has been removed",
    });
  };

  const adjustTimer = (minutes: number) => {
    const secondsToAdd = minutes * 60;
    
    setTimerState(prev => {
      const newTime = Math.max(0, prev.time + secondsToAdd);
      
      // If timer is running, we need to adjust the start time to maintain consistency
      let newStartTime = prev.startTime;
      if (prev.isRunning && prev.startTime) {
        newStartTime = prev.startTime - (secondsToAdd * 1000);
      }
      
      return {
        ...prev,
        time: newTime,
        startTime: newStartTime
      };
    });

    toast({
      title: "Timer Adjusted",
      description: `Timer ${minutes > 0 ? 'increased' : 'decreased'} by ${Math.abs(minutes)} minute(s)`,
    });
  };

  const setTargetDuration = (seconds: number | null) => {
    setTimerState(prev => ({
      ...prev,
      targetDuration: seconds
    }));
  };
  
  const forceSync = () => {
    try {
      // Simple force sync - just trigger a storage event
      const currentState = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      console.log('Manual sync triggered:', currentState);
      
      // Force storage event to all tabs
      window.dispatchEvent(new StorageEvent('storage', {
        key: STORAGE_KEY,
        newValue: JSON.stringify(currentState),
        storageArea: localStorage
      }));
      
      toast({
        title: "Manual Sync",
        description: "Timer synchronized across all tabs",
      });
    } catch (error) {
      console.error('Manual sync failed:', error);
      toast({
        title: "Sync Error",
        description: "Failed to sync timer",
        variant: "destructive"
      });
    }
  };

  const getRemainingTime = () => {
    if (!timerState.targetDuration) return 0;
    return Math.max(0, timerState.targetDuration - timerState.time);
  };

  const getProgress = () => {
    if (!timerState.targetDuration || timerState.targetDuration === 0) return 0;
    return Math.min(100, (timerState.time / timerState.targetDuration) * 100);
  };

  const contextValue: TimerContextType = {
    isRunning: timerState.isRunning,
    isPaused: timerState.isPaused,
    time: timerState.time,
    startTime: timerState.startTime,
    targetDuration: timerState.targetDuration,
    sessions: timerState.sessions,
    resetKey: timerState.resetKey,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    resetTimer,
    adjustTimer,
    setTargetDuration,
    saveTimerSession,
    deleteSession,
    forceSync,
    formatTime,
    getRemainingTime,
    getProgress
  };

  return (
    <TimerContext.Provider value={contextValue}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (context === undefined) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
}