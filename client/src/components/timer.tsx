import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ColorPicker } from "@/components/ui/color-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useTimer } from "@/hooks/useTimer";
import { useQuery } from "@tanstack/react-query";
import { 
  Play, 
  Pause, 
  Square, 
  Clock, 
  Timer as TimerIcon,
  Tag,
  Save,
  History,
  Plus,
  Calendar,
  CalendarDays,
  Trash2,
  Filter,
  Minus,
  Users,
  Share2,
  User,
  Moon,
  Sun,
  X,
  RotateCcw,
  Edit3,
  Check,
  Maximize
} from "lucide-react";
import type { MeetingWithClient } from "@shared/schema";
import { useLanguage } from "@/lib/i18n";
import { useLocation } from "wouter";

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

interface NotesItem {
  id: string;
  title: string;
  duration: number; // in minutes
  speaker?: string;
  status: 'pending' | 'active' | 'completed';
}

interface TimerProps {
  className?: string;
}

export function Timer({ className }: TimerProps) {
  const [, navigate] = useLocation();
  const {
    isRunning,
    isPaused,
    time,
    targetDuration,
    sessions,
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
  } = useTimer();
  
  const { t } = useLanguage();
  const { toast } = useToast();
  const [isLabelDialogOpen, setIsLabelDialogOpen] = useState(false);
  const [sessionLabel, setSessionLabel] = useState("");
  const [sessionDescription, setSessionDescription] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<string>("none");
  const [sessionCategory, setSessionCategory] = useState<'meeting' | 'task' | 'break' | 'focus' | 'other'>('task');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [historyView, setHistoryView] = useState<'list' | 'calendar'>('list');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [presenter, setPresenter] = useState(() => {
    return localStorage.getItem('presenterName') || "User";
  });
  const [connectedDevices] = useState(2);
  const [maxDevices] = useState(50);
  const [hasPlayedRedAlert, setHasPlayedRedAlert] = useState(false);
  const [notes, setNotes] = useState<NotesItem[]>([
    { id: '1', title: 'Introduction', duration: 10, speaker: 'Tom', status: 'pending' },
    { id: '2', title: 'Welcome to the Meeting', duration: 10, speaker: 'Leslie', status: 'pending' },
    { id: '3', title: 'Goals of the Evening', duration: 15, speaker: 'Leslie', status: 'pending' },
    { id: '4', title: 'School Project Funding', duration: 12, speaker: 'Donna', status: 'pending' },
    { id: '5', title: 'Parks Department Funding', duration: 18, speaker: 'Leslie', status: 'pending' },
    { id: '6', title: 'Break', duration: 10, speaker: '', status: 'pending' }
  ]);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true' || 
           (!localStorage.getItem('darkMode') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  const [showCurrentTime, setShowCurrentTime] = useState(() => {
    return localStorage.getItem('showCurrentTime') !== 'false';
  });
  const [customBackground, setCustomBackground] = useState(() => {
    return localStorage.getItem('timerBackground') || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  });
  const [customTextColor, setCustomTextColor] = useState(() => {
    return localStorage.getItem('timerTextColor') || '#ffffff';
  });
  const [customDuration, setCustomDuration] = useState<string>('');
  
  // Inline editing states for notes
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<'title' | 'duration' | 'speaker' | null>(null);
  const [editValues, setEditValues] = useState<{
    title: string;
    duration: string;
    speaker: string;
  }>({ title: '', duration: '', speaker: '' });
  const [showDurationInput, setShowDurationInput] = useState<boolean>(false);

  // Fetch meetings for association
  const { data: meetings = [] } = useQuery<MeetingWithClient[]>({
    queryKey: ["/api/meetings"],
    retry: false,
  });

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  
  // Functions for inline editing
  const startEditing = (noteId: string, field: 'title' | 'duration' | 'speaker') => {
    const note = notes.find(n => n.id === noteId);
    if (note) {
      setEditingNote(noteId);
      setEditingField(field);
      setEditValues({
        title: note.title,
        duration: note.duration.toString(),
        speaker: note.speaker || ''
      });
    }
  };
  
  const saveEdit = () => {
    if (!editingNote || !editingField) return;
    
    setNotes(prevNotes => 
      prevNotes.map(note => {
        if (note.id === editingNote) {
          const updatedNote = { ...note };
          if (editingField === 'title') {
            updatedNote.title = editValues.title.trim() || note.title;
          } else if (editingField === 'duration') {
            const duration = parseInt(editValues.duration);
            updatedNote.duration = !isNaN(duration) && duration > 0 ? duration : note.duration;
          } else if (editingField === 'speaker') {
            updatedNote.speaker = editValues.speaker.trim();
          }
          return updatedNote;
        }
        return note;
      })
    );
    
    cancelEdit();
    toast({
      title: "Note Updated",
      description: "Changes saved successfully",
    });
  };
  
  const cancelEdit = () => {
    setEditingNote(null);
    setEditingField(null);
    setEditValues({ title: '', duration: '', speaker: '' });
  };
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  // Sound alert effect when timer turns red (75% progress or completion)
  useEffect(() => {
    if (!isRunning || !targetDuration) {
      setHasPlayedRedAlert(false);
      return;
    }

    const progress = calculateProgress();
    const shouldPlayAlert = progress >= 75 && !hasPlayedRedAlert;
    
    if (shouldPlayAlert) {
      setHasPlayedRedAlert(true);
      // Play alert sound
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const beepTone = (frequency: number, duration: number) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
      };
      
      // Play a three-tone alert
      beepTone(800, 0.2);
      setTimeout(() => beepTone(1000, 0.2), 200);
      setTimeout(() => beepTone(800, 0.4), 400);
    }
  }, [time, isRunning, targetDuration, hasPlayedRedAlert]);


  const shareTimer = () => {
    const url = `${window.location.origin}/timer/shared/${Date.now()}`;
    navigator.clipboard.writeText(url).then(() => {
      toast({
        title: "Timer Link Copied",
        description: "Share this link to let others view the timer",
      });
    });
  };

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    
    if (newDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
    
    toast({
      title: `${newDarkMode ? 'Dark' : 'Light'} Mode Enabled`,
      description: `Switched to ${newDarkMode ? 'dark' : 'light'} theme`,
    });
  };

  const toggleCurrentTime = () => {
    const newShowTime = !showCurrentTime;
    setShowCurrentTime(newShowTime);
    localStorage.setItem('showCurrentTime', newShowTime.toString());
    
    toast({
      title: newShowTime ? 'Current Time Shown' : 'Current Time Hidden',
      description: `Current time display is now ${newShowTime ? 'visible' : 'hidden'}`,
    });
  };

  const handleBackgroundChange = (color: string) => {
    setCustomBackground(color);
    localStorage.setItem('timerBackground', color);
  };

  const handleTextChange = (color: string) => {
    setCustomTextColor(color);
    localStorage.setItem('timerTextColor', color);
  };

  const handleResetTimer = () => {
    resetTimer();
    toast({
      title: "Timer Reset",
      description: "Timer has been reset to 00:00",
    });
  };

  const handleAdjustTime = (minutes: number) => {
    adjustTimer(minutes);
  };

  const handleSetDuration = (minutes: number) => {
    setTargetDuration(minutes * 60);
    toast({
      title: "Target Duration Set",
      description: `Timer target set to ${minutes} minutes`,
    });
  };

  const handleCustomDuration = () => {
    const minutes = parseInt(customDuration);
    if (minutes > 0) {
      handleSetDuration(minutes);
      setCustomDuration('');
      setShowDurationInput(false);
    }
  };

  const clearTargetDuration = () => {
    setTargetDuration(null);
    toast({
      title: "Target Duration Cleared",
      description: "Timer will run without a target",
    });
  };

  // Handle stop timer with session save dialog
  const handleStopTimer = () => {
    if (time > 0) {
      stopTimer();
      setIsLabelDialogOpen(true);
    } else {
      resetTimer();
    }
  };

  const handleSaveTimerSession = () => {
    if (!sessionLabel.trim()) {
      toast({
        title: "Label Required",
        description: "Please enter a label for this timer session",
        variant: "destructive"
      });
      return;
    }

    const meetingId = selectedMeeting === "none" || !selectedMeeting ? undefined : selectedMeeting;

    saveTimerSession(
      sessionLabel.trim(),
      sessionDescription.trim() || undefined,
      meetingId,
      sessionCategory
    );

    // Reset form
    setSessionLabel("");
    setSessionDescription("");
    setSelectedMeeting("none");
    setSessionCategory('task');
    setIsLabelDialogOpen(false);
  };

  const getTimerStatus = () => {
    if (!isRunning) return "idle";
    if (isPaused) return "paused";
    return "running";
  };

  const calculateProgress = () => {
    if (!targetDuration || targetDuration === 0) return 0;
    return Math.min((time / targetDuration) * 100, 100);
  };

  const calculateRemaining = () => {
    if (!targetDuration) return 0;
    return Math.max(targetDuration - time, 0);
  };

  const getStatusColor = () => {
    // Priority: target duration progress colors over status colors
    if (targetDuration) {
      const progress = calculateProgress();
      if (calculateRemaining() === 0) return "text-red-600"; // Red when complete
      if (progress >= 75) return "text-red-600"; // Red after 75%
      if (progress >= 50) return "text-yellow-600"; // Yellow after 50%
    }
    
    // Default status colors
    const status = getTimerStatus();
    switch (status) {
      case "running": return "text-green-600";
      case "paused": return "text-yellow-600";
      default: return "text-gray-600";
    }
  };

  const getStatusBadge = () => {
    const status = getTimerStatus();
    switch (status) {
      case "running": return <Badge className="bg-green-100 text-green-800">Running</Badge>;
      case "paused": return <Badge className="bg-yellow-100 text-yellow-800">Paused</Badge>;
      default: return <Badge className="bg-gray-100 text-gray-800">Idle</Badge>;
    }
  };

  const formatSessionDuration = (duration: number) => {
    const hours = Math.floor(duration / 3600);
    const minutes = Math.floor((duration % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const handleDeleteSession = (sessionId: string) => {
    const sessionToDelete = sessions.find(s => s.id === sessionId);
    if (window.confirm(`Are you sure you want to delete "${sessionToDelete?.label}"? This action cannot be undone.`)) {
      deleteSession(sessionId);
    }
  };

  const clearAllSessions = () => {
    if (window.confirm(`Are you sure you want to delete all ${sessions.length} timer sessions? This action cannot be undone.`)) {
      sessions.forEach(session => deleteSession(session.id));
      toast({
        title: "All Sessions Deleted",
        description: "All timer sessions have been removed",
      });
    }
  };

  const getFilteredSessions = () => {
    const now = new Date();
    const today = now.toDateString();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    return sessions.filter(session => {
      const sessionDate = new Date(session.createdAt);
      
      switch (historyFilter) {
        case 'today':
          return sessionDate.toDateString() === today;
        case 'week':
          return sessionDate >= weekAgo;
        case 'month':
          return sessionDate >= monthAgo;
        default:
          return true;
      }
    });
  };

  const getSessionsByDate = () => {
    const filteredSessions = getFilteredSessions();
    const groupedSessions: { [key: string]: TimerSession[] } = {};
    
    filteredSessions.forEach(session => {
      const date = new Date(session.createdAt).toDateString();
      if (!groupedSessions[date]) {
        groupedSessions[date] = [];
      }
      groupedSessions[date].push(session);
    });
    
    return groupedSessions;
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      meeting: 'bg-blue-100 text-blue-800',
      task: 'bg-green-100 text-green-800',
      break: 'bg-yellow-100 text-yellow-800',
      focus: 'bg-purple-100 text-purple-800',
      other: 'bg-gray-100 text-gray-800',
    };
    return colors[category as keyof typeof colors] || colors.other;
  };

  const getSessionColors = (index: number) => {
    const colorSchemes = [
      {
        bg: 'bg-gradient-to-r from-blue-50 to-indigo-50',
        border: 'border-l-4 border-blue-400',
        labelBg: 'bg-blue-100',
        labelText: 'text-blue-800',
        accent: 'text-blue-600'
      },
      {
        bg: 'bg-gradient-to-r from-green-50 to-emerald-50',
        border: 'border-l-4 border-green-400',
        labelBg: 'bg-green-100',
        labelText: 'text-green-800',
        accent: 'text-green-600'
      },
      {
        bg: 'bg-gradient-to-r from-purple-50 to-violet-50',
        border: 'border-l-4 border-purple-400',
        labelBg: 'bg-purple-100',
        labelText: 'text-purple-800',
        accent: 'text-purple-600'
      },
      {
        bg: 'bg-gradient-to-r from-orange-50 to-amber-50',
        border: 'border-l-4 border-orange-400',
        labelBg: 'bg-orange-100',
        labelText: 'text-orange-800',
        accent: 'text-orange-600'
      },
      {
        bg: 'bg-gradient-to-r from-pink-50 to-rose-50',
        border: 'border-l-4 border-pink-400',
        labelBg: 'bg-pink-100',
        labelText: 'text-pink-800',
        accent: 'text-pink-600'
      },
      {
        bg: 'bg-gradient-to-r from-teal-50 to-cyan-50',
        border: 'border-l-4 border-teal-400',
        labelBg: 'bg-teal-100',
        labelText: 'text-teal-800',
        accent: 'text-teal-600'
      }
    ];
    return colorSchemes[index % colorSchemes.length];
  };

  const handleTabletView = () => {
    navigate('/timer/tablet');
  };

  return (
    <div className={`grid grid-cols-1 xl:grid-cols-3 gap-6 ${className}`}>
      {/* Main Timer Display - Left Side */}
      <div className="xl:col-span-2">
        <Card>
          <CardHeader className="border-b border-secondary-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
                <TimerIcon className="w-5 h-5 mr-2 text-primary-500" />
                Timer
              </CardTitle>
              <div className="flex items-center space-x-2">
                {getStatusBadge()}
                <ColorPicker
                  onBackgroundChange={handleBackgroundChange}
                  onTextChange={handleTextChange}
                  currentBackground={customBackground}
                  currentText={customTextColor}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleDarkMode}
                  data-testid="button-toggle-dark-mode"
                  title={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
                >
                  {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={shareTimer}
                  data-testid="button-share-timer"
                >
                  <Share2 className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHistory(!showHistory)}
                  data-testid="button-timer-history"
                >
                  <History className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleTabletView}
                  data-testid="button-tablet-view"
                  title="Open Tablet View"
                >
                  <Maximize className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-6">
            {/* Current Time Display */}
            {showCurrentTime && (
              <div className="text-center mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="text-lg font-medium text-secondary-600 dark:text-secondary-300">
                  {currentTime.toLocaleTimeString('en-US', {
                    hour12: true,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  })}
                </div>
              </div>
            )}
            
            {/* Duration Setting Controls */}
            {!isRunning && (
              <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-3">{t('timer.setDuration')}</h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  {[5, 10, 15, 20, 25, 30, 45, 60].map(minutes => (
                    <Button
                      key={minutes}
                      onClick={() => handleSetDuration(minutes)}
                      size="sm"
                      variant={targetDuration === minutes * 60 ? "default" : "outline"}
                      className="text-xs"
                      data-testid={`button-set-duration-${minutes}m`}
                    >
                      {minutes}m
                    </Button>
                  ))}
                  <Button
                    onClick={() => setShowDurationInput(!showDurationInput)}
                    size="sm"
                    variant="outline"
                    className="text-xs"
                    data-testid="button-custom-duration"
                  >
{t('timer.custom')}
                  </Button>
                  {targetDuration && (
                    <Button
                      onClick={clearTargetDuration}
                      size="sm"
                      variant="ghost"
                      className="text-xs text-red-600 hover:text-red-700"
                      data-testid="button-clear-duration"
                    >
                      Clear
                    </Button>
                  )}
                </div>
                {showDurationInput && (
                  <div className="flex items-center space-x-2">
                    <Input
                      type="number"
                      placeholder="Minutes"
                      value={customDuration}
                      onChange={(e) => setCustomDuration(e.target.value)}
                      className="w-24"
                      data-testid="input-custom-duration"
                    />
                    <Button
                      onClick={handleCustomDuration}
                      size="sm"
                      data-testid="button-apply-custom-duration"
                    >
                      Set
                    </Button>
                  </div>
                )}
                {targetDuration && (
                  <div className="mt-2 text-sm text-blue-700 dark:text-blue-300">
                    Target: {formatTime(targetDuration)}
                  </div>
                )}
              </div>
            )}

            {/* Show Current Time Toggle */}
            <div className="flex justify-end mb-6">
              <Button
                onClick={toggleCurrentTime}
                size="sm"
                variant="ghost"
                className="text-secondary-500 hover:text-secondary-700"
                data-testid="button-show-current-time"
              >
                <Clock className="w-4 h-4 mr-2" />
                {showCurrentTime ? 'Hide' : 'Show'} Current Time
              </Button>
            </div>

            {/* Timer Display */}
            <div className="text-center mb-8">
              <div 
                className={`text-8xl font-mono font-bold mb-4 cursor-pointer select-none transition-all duration-200 hover:scale-105 hover:opacity-80 group ${getStatusColor()}`}
                onClick={handleTabletView}
                data-testid="timer-display-clickable"
                title="Click to open tablet view"
              >
                <div className="relative inline-block">
                  {formatTime(time)}
                  <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <Maximize className="w-6 h-6 text-gray-500" />
                  </div>
                </div>
              </div>
              {targetDuration && (
                <div className="flex items-center justify-center space-x-6 mb-3">
                  <div className="text-lg font-medium text-blue-600 dark:text-blue-400">
                    Target: {formatTime(targetDuration)}
                  </div>
                  <div className={`text-lg font-medium ${(() => {
                    const progress = calculateProgress();
                    if (calculateRemaining() === 0) return "text-red-600 dark:text-red-400";
                    if (progress >= 75) return "text-red-600 dark:text-red-400";
                    if (progress >= 50) return "text-yellow-600 dark:text-yellow-400";
                    return "text-green-600 dark:text-green-400";
                  })()}`}>
                    Remaining: {formatTime(calculateRemaining())}
                  </div>
                  <div className={`text-lg font-medium ${(() => {
                    const progress = calculateProgress();
                    if (calculateRemaining() === 0) return "text-red-600 dark:text-red-400";
                    if (progress >= 75) return "text-red-600 dark:text-red-400";
                    if (progress >= 50) return "text-yellow-600 dark:text-yellow-400";
                    return "text-purple-600 dark:text-purple-400";
                  })()}`}>
                    Progress: {calculateProgress().toFixed(1)}%
                  </div>
                </div>
              )}
              <div className="flex items-center justify-center space-x-2">
                <User className="w-5 h-5 text-secondary-400" />
                <p className="text-secondary-500 text-lg">
                  {presenter}
                </p>
              </div>
            </div>

            {/* Progress Bar with Time Markers */}
            <div className="mb-8">
              <div className="relative">
                {(() => {
                  // Calculate dynamic scale based on target duration or current time
                  const maxDuration = targetDuration ? Math.ceil(targetDuration / 60) : Math.max(10, Math.ceil(time / 60) + 2);
                  const intervals = maxDuration <= 10 ? 10 : 
                                   maxDuration <= 20 ? 20 : 
                                   maxDuration <= 30 ? 30 : 
                                   maxDuration <= 60 ? 60 : 
                                   Math.ceil(maxDuration / 10) * 10;
                  const stepSize = intervals / 10;
                  const markers = Array.from({ length: 11 }, (_, i) => i * stepSize);
                  
                  return (
                    <>
                      {/* Time markers */}
                      <div className="flex justify-between mb-3 text-sm text-secondary-400 font-medium">
                        {markers.map(minute => (
                          <span key={minute}>{Math.floor(minute)}:{(minute % 1 * 60).toString().padStart(2, '0')}</span>
                        ))}
                      </div>
                      
                      {/* Progress bar background */}
                      <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full shadow-inner">
                        {/* Progress bar fill */}
                        <div 
                          className={`h-3 rounded-full transition-all duration-1000 shadow-sm ${(() => {
                            if (targetDuration) {
                              const progress = calculateProgress();
                              if (calculateRemaining() === 0) return 'bg-red-500'; // Red when complete
                              if (progress >= 75) return 'bg-red-500'; // Red after 75%
                              if (progress >= 50) return 'bg-yellow-500'; // Yellow after 50%
                              return isRunning ? (isPaused ? 'bg-amber-400' : 'bg-green-500') : 'bg-blue-400';
                            } else {
                              return isRunning ? (isPaused ? 'bg-amber-400' : 'bg-green-500') : 'bg-gray-400';
                            }
                          })()}`}
                          style={{ 
                            width: targetDuration 
                              ? `${calculateProgress()}%` 
                              : `${Math.min((time / (intervals * 60)) * 100, 100)}%`
                          }}
                        />
                      </div>
                      
                      {/* Time markers ticks */}
                      <div className="flex justify-between mt-2">
                        {markers.map(minute => (
                          <div key={minute} className="w-px h-4 bg-gray-300 dark:bg-gray-600" />
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Enhanced Timer Controls */}
            <div className="flex justify-center items-center space-x-4 mb-8">
              <Button
                onClick={() => handleAdjustTime(-1)}
                variant="outline"
                size="lg"
                className="px-6 py-3 text-lg border-2"
                data-testid="button-decrease-timer"
              >
                <Minus className="w-4 h-4 mr-2" />
                1m
              </Button>
              
              {!isRunning ? (
                <>
                  <Button
                    onClick={startTimer}
                    size="lg"
                    className="bg-green-500 hover:bg-green-600 text-white px-12 py-3 text-lg font-medium"
                    data-testid="button-start-timer"
                  >
                    <Play className="w-5 h-5 mr-2" />
  {t('timer.start')}
                  </Button>
                  <Button
                    onClick={resetTimer}
                    size="lg"
                    className="bg-gray-500 hover:bg-gray-600 text-white px-12 py-3 text-lg font-medium"
                    data-testid="button-reset-timer-idle"
                  >
                    <RotateCcw className="w-5 h-5 mr-2" />
{t('timer.reset')}
                  </Button>
                </>
              ) : (
                <>
                  {isPaused ? (
                    <Button
                      onClick={resumeTimer}
                      size="lg"
                      className="bg-green-500 hover:bg-green-600 text-white px-12 py-3 text-lg font-medium"
                      data-testid="button-resume-timer"
                    >
                      <Play className="w-5 h-5 mr-2" />
{t('timer.resume')}
                    </Button>
                  ) : (
                    <Button
                      onClick={pauseTimer}
                      size="lg"
                      className="bg-amber-500 hover:bg-amber-600 text-white px-12 py-3 text-lg font-medium"
                      data-testid="button-pause-timer"
                    >
                      <Pause className="w-5 h-5 mr-2" />
{t('timer.pause')}
                    </Button>
                  )}
                  <Button
                    onClick={handleStopTimer}
                    size="lg"
                    className="bg-red-500 hover:bg-red-600 text-white px-12 py-3 text-lg font-medium"
                    data-testid="button-stop-timer"
                  >
                    <Square className="w-5 h-5 mr-2" />
{t('timer.stop')}
                  </Button>
                  <Button
                    onClick={resetTimer}
                    size="lg"
                    className="bg-gray-500 hover:bg-gray-600 text-white px-12 py-3 text-lg font-medium"
                    data-testid="button-reset-timer"
                  >
                    <RotateCcw className="w-5 h-5 mr-2" />
{t('timer.reset')}
                  </Button>
                </>
              )}
              
              <Button
                onClick={() => handleAdjustTime(1)}
                variant="outline"
                size="lg"
                className="px-6 py-3 text-lg border-2"
                data-testid="button-increase-timer"
              >
                <Plus className="w-4 h-4 mr-2" />
                1m
              </Button>
            </div>

        {/* Share Timer Link */}
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Share2 className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Share Timer via Link</span>
            </div>
            <Button
              onClick={shareTimer}
              size="sm"
              className="bg-blue-500 hover:bg-blue-600 text-white mr-2"
            >
              Copy Link
            </Button>
            <Button
              onClick={() => window.open('/timer/tablet', '_blank')}
              size="sm"
              className="bg-purple-500 hover:bg-purple-600 text-white"
            >
              Tablet View
            </Button>
            <Button
              onClick={forceSync}
              size="sm"
              variant="outline"
              className="border-blue-500 text-blue-600 hover:bg-blue-50"
              title="Force sync timer across all tabs"
              data-testid="button-manual-sync"
            >
              🔄 Sync
            </Button>
          </div>
        </div>

        {/* Timer History */}
        {showHistory && (
          <div className="border-t border-secondary-100 pt-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-medium text-secondary-600">Timer History</h4>
              <div className="flex items-center space-x-2">
                <Badge variant="outline" className="text-xs">
                  {getFilteredSessions().length} sessions
                </Badge>
                {sessions.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearAllSessions}
                    className="text-red-500 hover:text-red-700 text-xs"
                    data-testid="button-clear-all-sessions"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Clear All
                  </Button>
                )}
              </div>
            </div>
            
            {/* Filter and View Controls */}
            <div className="flex items-center space-x-2 mb-4">
              <Select value={historyFilter} onValueChange={(value: any) => setHistoryFilter(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                </SelectContent>
              </Select>
              
              <Tabs value={historyView} onValueChange={(value: any) => setHistoryView(value)} className="w-auto">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="list" className="text-xs">
                    <History className="w-3 h-3 mr-1" />
                    List
                  </TabsTrigger>
                  <TabsTrigger value="calendar" className="text-xs">
                    <CalendarDays className="w-3 h-3 mr-1" />
                    Calendar
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            
            {getFilteredSessions().length === 0 ? (
              <div className="text-center py-6 text-secondary-400">
                <Clock className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm">No timer sessions found</p>
                <p className="text-xs">
                  {historyFilter === 'all' ? 'Start your first timer to see history' : `No sessions found for ${historyFilter}`}
                </p>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                {historyView === 'list' ? (
                  <div className="space-y-2">
                    {getFilteredSessions().slice(0, 15).map((session, index) => {
                      const colors = getSessionColors(index);
                      return (
                      <div
                        key={session.id}
                        className={`flex items-center justify-between p-3 ${colors.bg} ${colors.border} rounded-lg border hover:shadow-md transition-all duration-200 transform hover:scale-[1.02]`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <Tag className={`w-3 h-3 ${colors.accent}`} />
                            <span className={`text-sm font-bold px-2 py-1 rounded-md ${colors.labelBg} ${colors.labelText}`}>
                              {session.label}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {formatSessionDuration(session.duration)}
                            </Badge>
                            {session.category && (
                              <Badge className={`text-xs ${getCategoryColor(session.category)}`}>
                                {session.category}
                              </Badge>
                            )}
                          </div>
                          
                          {session.meetingTitle && (
                            <div className={`flex items-center space-x-1 text-xs ${colors.accent} mb-1 ml-5 bg-white px-2 py-1 rounded-md`}>
                              <Calendar className="w-3 h-3" />
                              <span>Meeting: {session.meetingTitle}</span>
                            </div>
                          )}
                          
                          {session.description && (
                            <p className="text-xs text-secondary-400 mb-1 ml-5">
                              {session.description}
                            </p>
                          )}
                          
                          <p className="text-xs text-secondary-400 ml-5">
                            {new Date(session.createdAt).toLocaleDateString()} at{' '}
                            {new Date(session.createdAt).toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                        </div>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteSession(session.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          data-testid={`button-delete-session-${session.id}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(getSessionsByDate())
                      .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
                      .slice(0, 10)
                      .map(([date, dateSessions]) => (
                        <div key={date} className="border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="text-sm font-medium text-secondary-600 flex items-center">
                              <CalendarDays className="w-4 h-4 mr-2 text-primary-500" />
                              {new Date(date).toLocaleDateString('en-US', {
                                weekday: 'long',
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </h5>
                            <Badge variant="outline" className="text-xs">
                              {dateSessions.length} session{dateSessions.length !== 1 ? 's' : ''}
                            </Badge>
                          </div>
                          
                          <div className="space-y-2">
                            {dateSessions.map((session, sessionIndex) => {
                              const colors = getSessionColors(sessionIndex);
                              return (
                              <div
                                key={session.id}
                                className={`flex items-center justify-between p-2 ${colors.bg} ${colors.border} rounded border hover:shadow-md transition-all duration-200`}
                              >
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2">
                                    <span className={`text-sm font-bold px-2 py-1 rounded-md ${colors.labelBg} ${colors.labelText}`}>
                                      {session.label}
                                    </span>
                                    <Badge variant="outline" className="text-xs">
                                      {formatSessionDuration(session.duration)}
                                    </Badge>
                                    {session.category && (
                                      <Badge className={`text-xs ${getCategoryColor(session.category)}`}>
                                        {session.category}
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  {session.meetingTitle && (
                                    <div className={`flex items-center space-x-1 text-xs ${colors.accent} mt-1 bg-white px-2 py-1 rounded-md`}>
                                      <Calendar className="w-3 h-3" />
                                      <span>{session.meetingTitle}</span>
                                    </div>
                                  )}
                                  
                                  <p className="text-xs text-secondary-400 mt-1">
                                    {new Date(session.createdAt).toLocaleTimeString([], { 
                                      hour: '2-digit', 
                                      minute: '2-digit' 
                                    })}
                                  </p>
                                </div>
                                
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteSession(session.id)}
                                  className="text-red-500 hover:text-red-700"
                                  data-testid={`button-delete-session-${session.id}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                              );
                            })}
                          </div>
                        </div>
                      ))
                    }
                  </div>
                )}
              </div>
            )}
          </div>
        )}
          </CardContent>
        </Card>
      </div>

      {/* Notes Sidebar - Right Side */}
      <div className="space-y-6">
        {/* Notes */}
        <Card>
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
              Notes
              <span className="text-xs text-secondary-400 ml-2 font-normal">(Click to edit)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3">
              {notes.map((item, index) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border transition-all ${
                    item.status === 'active' 
                      ? 'bg-blue-50 border-blue-200' 
                      : item.status === 'completed'
                      ? 'bg-green-50 border-green-200'
                      : 'bg-white border-secondary-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-secondary-600">
                        {index + 1}
                      </span>
{editingNote === item.id && editingField === 'duration' ? (
                        <div className="flex items-center space-x-1">
                          <Input
                            type="number"
                            value={editValues.duration}
                            onChange={(e) => setEditValues(prev => ({ ...prev, duration: e.target.value }))}
                            onKeyDown={handleKeyPress}
                            className="w-16 h-6 text-xs px-2"
                            min="1"
                            max="999"
                            autoFocus
                            data-testid={`input-duration-${item.id}`}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-green-600 hover:text-green-700"
                            onClick={saveEdit}
                            data-testid={`button-save-duration-${item.id}`}
                          >
                            <Check className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                            onClick={cancelEdit}
                            data-testid={`button-cancel-duration-${item.id}`}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <Badge 
                          className={`text-xs cursor-pointer hover:bg-opacity-80 transition-colors ${
                            item.status === 'active'
                              ? 'bg-blue-100 text-blue-800'
                              : item.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                          onClick={() => startEditing(item.id, 'duration')}
                          data-testid={`badge-duration-${item.id}`}
                        >
                          {item.duration}:00
                          <Edit3 className="w-2 h-2 ml-1 opacity-50" />
                        </Badge>
                      )}
                    </div>
                    <div className="flex space-x-1">
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
                        <Play className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
                        <Square className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  
{editingNote === item.id && editingField === 'title' ? (
                    <div className="flex items-center space-x-1 mb-1">
                      <Input
                        value={editValues.title}
                        onChange={(e) => setEditValues(prev => ({ ...prev, title: e.target.value }))}
                        onKeyDown={handleKeyPress}
                        className="text-sm font-medium h-7 flex-1"
                        autoFocus
                        data-testid={`input-title-${item.id}`}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-green-600 hover:text-green-700"
                        onClick={saveEdit}
                        data-testid={`button-save-title-${item.id}`}
                      >
                        <Check className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                        onClick={cancelEdit}
                        data-testid={`button-cancel-title-${item.id}`}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <h4 
                      className="text-sm font-medium text-secondary-800 mb-1 cursor-pointer hover:bg-secondary-50 px-1 py-0.5 rounded transition-colors flex items-center group"
                      onClick={() => startEditing(item.id, 'title')}
                      data-testid={`title-${item.id}`}
                    >
                      {item.title}
                      <Edit3 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity" />
                    </h4>
                  )}
                  
{editingNote === item.id && editingField === 'speaker' ? (
                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-secondary-500">Speaker:</span>
                      <Input
                        value={editValues.speaker}
                        onChange={(e) => setEditValues(prev => ({ ...prev, speaker: e.target.value }))}
                        onKeyDown={handleKeyPress}
                        className="text-xs h-6 flex-1"
                        placeholder="Enter speaker name"
                        autoFocus
                        data-testid={`input-speaker-${item.id}`}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-green-600 hover:text-green-700"
                        onClick={saveEdit}
                        data-testid={`button-save-speaker-${item.id}`}
                      >
                        <Check className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                        onClick={cancelEdit}
                        data-testid={`button-cancel-speaker-${item.id}`}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <p 
                      className="text-xs text-secondary-500 cursor-pointer hover:bg-secondary-50 px-1 py-0.5 rounded transition-colors flex items-center group"
                      onClick={() => startEditing(item.id, 'speaker')}
                      data-testid={`speaker-${item.id}`}
                    >
                      Speaker: {item.speaker || 'Click to add'}
                      <Edit3 className="w-2 h-2 ml-1 opacity-0 group-hover:opacity-50 transition-opacity" />
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Timer Settings */}
        <Card>
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600">Settings</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div>
                <Label htmlFor="presenter-name">Presenter Name</Label>
                <Input
                  id="presenter-name"
                  value={presenter}
                  onChange={(e) => {
                    setPresenter(e.target.value);
                    localStorage.setItem('presenterName', e.target.value);
                  }}
                  placeholder="Enter presenter name"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

        {/* Label Dialog */}
        <Dialog open={isLabelDialogOpen} onOpenChange={setIsLabelDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Save Timer Session</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-2xl font-mono font-bold text-primary-600 mb-2">
                  {formatTime(time)}
                </div>
                <p className="text-sm text-secondary-400">Session completed</p>
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="session-label">Label *</Label>
                  <Input
                    id="session-label"
                    placeholder="e.g., Deep Work, Meeting Prep, Research..."
                    value={sessionLabel}
                    onChange={(e) => setSessionLabel(e.target.value)}
                    data-testid="input-session-label"
                  />
                </div>
                
                <div>
                  <Label htmlFor="session-category">Category</Label>
                  <Select value={sessionCategory} onValueChange={(value: any) => setSessionCategory(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="meeting">Meeting</SelectItem>
                      <SelectItem value="task">Task</SelectItem>
                      <SelectItem value="focus">Focus Work</SelectItem>
                      <SelectItem value="break">Break</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="session-meeting">Associate with Meeting (optional)</Label>
                  <Select value={selectedMeeting} onValueChange={setSelectedMeeting}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a meeting..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No meeting</SelectItem>
                      {meetings
                        .filter(meeting => {
                          const meetingDate = new Date(meeting.date);
                          const today = new Date();
                          const threeDaysAgo = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000);
                          const threeDaysFromNow = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);
                          return meetingDate >= threeDaysAgo && meetingDate <= threeDaysFromNow;
                        })
                        .map((meeting) => (
                          <SelectItem key={meeting.id} value={meeting.id}>
                            {meeting.title} - {new Date(meeting.date).toLocaleDateString()} ({meeting.time})
                          </SelectItem>
                        ))
                      }
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="session-description">Description (optional)</Label>
                  <Textarea
                    id="session-description"
                    placeholder="Add notes about what you accomplished..."
                    value={sessionDescription}
                    onChange={(e) => setSessionDescription(e.target.value)}
                    rows={3}
                    data-testid="textarea-session-description"
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    resetTimer();
                    setSessionLabel("");
                    setSessionDescription("");
                    setSelectedMeeting("none");
                    setIsLabelDialogOpen(false);
                  }}
                  data-testid="button-cancel-session"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveTimerSession}
                  className="bg-primary-500 hover:bg-primary-600"
                  data-testid="button-save-session"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Session
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
    </div>
  );
}