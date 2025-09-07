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
  X
} from "lucide-react";
import type { MeetingWithClient } from "@shared/schema";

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

interface AgendaItem {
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
  const {
    isRunning,
    isPaused,
    time,
    sessions,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    resetTimer,
    adjustTimer,
    saveTimerSession,
    deleteSession,
    formatTime
  } = useTimer();
  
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
  const [presenter, setPresenter] = useState("User");
  const [connectedDevices] = useState(2);
  const [maxDevices] = useState(50);
  const [agenda, setAgenda] = useState<AgendaItem[]>([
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

  const getStatusColor = () => {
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
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-6">
            {/* Current Time Display */}
            {showCurrentTime && (
              <div className="flex justify-between items-center mb-4 p-3 bg-secondary-50 dark:bg-secondary-800 rounded-lg border">
                <div className="flex items-center space-x-3">
                  <Clock className="w-4 h-4 text-secondary-400" />
                  <div className="text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    {currentTime.toLocaleTimeString('en-US', {
                      hour12: true,
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit'
                    })}
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2 text-sm text-secondary-500">
                    <Users className="w-4 h-4" />
                    <span>Connected Devices: {connectedDevices}/{maxDevices}</span>
                  </div>
                  <Button
                    onClick={toggleCurrentTime}
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 text-secondary-400 hover:text-secondary-600"
                    data-testid="button-close-current-time"
                    title="Hide current time"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            )}
            
            {!showCurrentTime && (
              <div className="flex justify-end mb-4">
                <Button
                  onClick={toggleCurrentTime}
                  size="sm"
                  variant="outline"
                  className="text-xs"
                  data-testid="button-show-current-time"
                >
                  <Clock className="w-3 h-3 mr-1" />
                  Show Current Time
                </Button>
              </div>
            )}

            {/* Timer Display */}
            <div className="text-center mb-6">
              <div className={`text-6xl font-mono font-bold mb-2 ${getStatusColor()}`}>
                {formatTime(time)}
              </div>
              <div className="flex items-center justify-center space-x-2">
                <User className="w-4 h-4 text-secondary-400" />
                <p className="text-secondary-400 text-sm">
                  {presenter}
                </p>
              </div>
            </div>

            {/* Progress Bar with Time Markers */}
            <div className="mb-6">
              <div className="relative">
                {/* Time markers */}
                <div className="flex justify-between mb-2 text-xs text-secondary-400">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(minute => (
                    <span key={minute}>{minute}:00</span>
                  ))}
                </div>
                
                {/* Progress bar background */}
                <div className="w-full h-2 bg-secondary-200 rounded-full">
                  {/* Progress bar fill */}
                  <div 
                    className={`h-2 rounded-full transition-all duration-1000 ${
                      isRunning ? 'bg-green-500' : 'bg-secondary-400'
                    }`}
                    style={{ 
                      width: `${Math.min((time / 600) * 100, 100)}%` // 10 minutes max for demo
                    }}
                  />
                </div>
                
                {/* Time markers ticks */}
                <div className="flex justify-between mt-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(minute => (
                    <div key={minute} className="w-px h-2 bg-secondary-300" />
                  ))}
                </div>
              </div>
            </div>

            {/* Enhanced Timer Controls */}
            <div className="flex justify-center items-center space-x-3 mb-6">
              <Button
                onClick={() => adjustTimer(-1)}
                variant="outline"
                size="sm"
                data-testid="button-decrease-timer"
              >
                <Minus className="w-4 h-4" />
                1m
              </Button>
              
              {!isRunning ? (
                <Button
                  onClick={startTimer}
                  className="bg-green-500 hover:bg-green-600 text-white px-8"
                  data-testid="button-start-timer"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start
                </Button>
              ) : (
                <>
                  {isPaused ? (
                    <Button
                      onClick={resumeTimer}
                      className="bg-green-500 hover:bg-green-600 text-white px-8"
                      data-testid="button-resume-timer"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Resume
                    </Button>
                  ) : (
                    <Button
                      onClick={pauseTimer}
                      className="bg-yellow-500 hover:bg-yellow-600 text-white px-8"
                      data-testid="button-pause-timer"
                    >
                      <Pause className="w-4 h-4 mr-2" />
                      Pause
                    </Button>
                  )}
                  <Button
                    onClick={handleStopTimer}
                    variant="destructive"
                    className="px-8"
                    data-testid="button-stop-timer"
                  >
                    <Square className="w-4 h-4 mr-2" />
                    Stop
                  </Button>
                </>
              )}
              
              <Button
                onClick={() => adjustTimer(1)}
                variant="outline"
                size="sm"
                data-testid="button-increase-timer"
              >
                <Plus className="w-4 h-4" />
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

      {/* Agenda Sidebar - Right Side */}
      <div className="space-y-6">
        {/* Agenda */}
        <Card>
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600">Agenda</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-3">
              {agenda.map((item, index) => (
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
                      <Badge 
                        className={`text-xs ${
                          item.status === 'active'
                            ? 'bg-blue-100 text-blue-800'
                            : item.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.duration}:00
                      </Badge>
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
                  
                  <h4 className="text-sm font-medium text-secondary-800 mb-1">
                    {item.title}
                  </h4>
                  
                  {item.speaker && (
                    <p className="text-xs text-secondary-500">
                      Speaker: {item.speaker}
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
                  onChange={(e) => setPresenter(e.target.value)}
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