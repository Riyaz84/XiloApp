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
}

interface TimerContextType {
  // Timer state
  isRunning: boolean;
  isPaused: boolean;
  time: number;
  startTime: number | null;
  targetDuration: number | null;
  sessions: TimerSession[];
  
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
          sessions: savedSessions ? JSON.parse(savedSessions) : []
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
      sessions: []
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
    
    // Dispatch custom event for cross-tab synchronization
    window.dispatchEvent(new CustomEvent('timer-state-changed', {
      detail: { state: stateToSave, sessions: timerState.sessions }
    }));
  }, [timerState]);

  // Listen for cross-tab timer state changes
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const newState = JSON.parse(e.newValue);
          const sessionsData = localStorage.getItem(SESSIONS_KEY);
          const sessions = sessionsData ? JSON.parse(sessionsData) : [];
          
          // Only update if this is a different tab
          if (e.storageArea === localStorage) {
            setTimerState(prev => ({
              ...newState,
              sessions
            }));
          }
        } catch (error) {
          console.error('Failed to sync timer state from storage:', error);
        }
      }
    };

    const handleCustomTimerEvent = (e: CustomEvent) => {
      // Don't sync if this event was triggered by this same tab
      if (e.detail && typeof e.detail === 'object') {
        // Add a small delay to prevent race conditions
        setTimeout(() => {
          setTimerState(prev => {
            const newState = e.detail.state;
            const sessions = e.detail.sessions || [];
            
            // Only update if state actually changed
            if (JSON.stringify(prev) !== JSON.stringify({ ...newState, sessions })) {
              return { ...newState, sessions };
            }
            return prev;
          });
        }, 50);
      }
    };

    // Listen for storage events (cross-tab) and custom events (same page)
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('timer-state-changed', handleCustomTimerEvent as EventListener);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('timer-state-changed', handleCustomTimerEvent as EventListener);
    };
  }, []);

  // Timer tick effect
  useEffect(() => {
    if (timerState.isRunning && !timerState.isPaused) {
      intervalRef.current = setInterval(() => {
        setTimerState(prev => ({
          ...prev,
          time: prev.time + 1
        }));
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
  }, [timerState.isRunning, timerState.isPaused]);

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
    setTimerState(prev => ({
      ...prev,
      isRunning: false,
      isPaused: false,
      time: 0,
      startTime: null
    }));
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
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    resetTimer,
    adjustTimer,
    setTargetDuration,
    saveTimerSession,
    deleteSession,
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