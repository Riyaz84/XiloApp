import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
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
  Filter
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

interface TimerProps {
  className?: string;
}

export function Timer({ className }: TimerProps) {
  const { toast } = useToast();
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [time, setTime] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [isLabelDialogOpen, setIsLabelDialogOpen] = useState(false);
  const [sessionLabel, setSessionLabel] = useState("");
  const [sessionDescription, setSessionDescription] = useState("");
  const [sessions, setSessions] = useState<TimerSession[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<string>("none");
  const [sessionCategory, setSessionCategory] = useState<'meeting' | 'task' | 'break' | 'focus' | 'other'>('task');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [historyView, setHistoryView] = useState<'list' | 'calendar'>('list');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch meetings for association
  const { data: meetings = [] } = useQuery<MeetingWithClient[]>({
    queryKey: ["/api/meetings"],
    retry: false,
  });

  // Load saved sessions from localStorage
  useEffect(() => {
    const savedSessions = localStorage.getItem('timer-sessions');
    if (savedSessions) {
      try {
        setSessions(JSON.parse(savedSessions));
      } catch (error) {
        console.error('Failed to load timer sessions:', error);
      }
    }
  }, []);

  // Save sessions to localStorage
  const saveSessions = (newSessions: TimerSession[]) => {
    setSessions(newSessions);
    localStorage.setItem('timer-sessions', JSON.stringify(newSessions));
  };

  // Timer tick
  useEffect(() => {
    if (isRunning && !isPaused) {
      intervalRef.current = setInterval(() => {
        setTime(prevTime => prevTime + 1);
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
  }, [isRunning, isPaused]);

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
    setIsRunning(true);
    setIsPaused(false);
    if (!startTime) {
      setStartTime(Date.now());
    }
    toast({
      title: "Timer Started",
      description: "Your timer session has begun",
    });
  };

  const pauseTimer = () => {
    setIsPaused(true);
    toast({
      title: "Timer Paused",
      description: "Timer session paused",
    });
  };

  const resumeTimer = () => {
    setIsPaused(false);
    toast({
      title: "Timer Resumed",
      description: "Timer session resumed",
    });
  };

  const stopTimer = () => {
    console.log('Stop timer called, time:', time, 'isLabelDialogOpen:', isLabelDialogOpen);
    if (time > 0) {
      setIsRunning(false);
      setIsPaused(false);
      setIsLabelDialogOpen(true);
      console.log('Opening label dialog');
    } else {
      resetTimer();
    }
  };

  const resetTimer = () => {
    setIsRunning(false);
    setIsPaused(false);
    setTime(0);
    setStartTime(null);
  };

  const saveTimerSession = () => {
    if (!sessionLabel.trim()) {
      toast({
        title: "Label Required",
        description: "Please enter a label for this timer session",
        variant: "destructive"
      });
      return;
    }

    const selectedMeetingData = meetings.find(m => m.id === selectedMeeting);
    const meetingId = selectedMeeting === "none" || !selectedMeeting ? undefined : selectedMeeting;
    
    const newSession: TimerSession = {
      id: `timer-${Date.now()}`,
      label: sessionLabel.trim(),
      description: sessionDescription.trim(),
      startTime: startTime || Date.now() - (time * 1000),
      endTime: Date.now(),
      duration: time,
      createdAt: new Date().toISOString(),
      meetingId: meetingId,
      meetingTitle: selectedMeetingData?.title || undefined,
      category: sessionCategory,
    };

    const updatedSessions = [newSession, ...sessions];
    saveSessions(updatedSessions);

    toast({
      title: "Timer Session Saved",
      description: `"${sessionLabel}" saved successfully${
        selectedMeetingData ? ` and linked to ${selectedMeetingData.title}` : ''
      }`,
    });

    // Reset everything
    resetTimer();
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

  const deleteSession = (sessionId: string) => {
    const sessionToDelete = sessions.find(s => s.id === sessionId);
    if (window.confirm(`Are you sure you want to delete "${sessionToDelete?.label}"? This action cannot be undone.`)) {
      const updatedSessions = sessions.filter(s => s.id !== sessionId);
      saveSessions(updatedSessions);
      toast({
        title: "Session Deleted",
        description: "Timer session removed successfully",
      });
    }
  };

  const clearAllSessions = () => {
    if (window.confirm(`Are you sure you want to delete all ${sessions.length} timer sessions? This action cannot be undone.`)) {
      saveSessions([]);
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

  return (
    <Card className={className}>
      <CardHeader className="border-b border-secondary-100">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
            <TimerIcon className="w-5 h-5 mr-2 text-primary-500" />
            Timer
          </CardTitle>
          <div className="flex items-center space-x-2">
            {getStatusBadge()}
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
        {/* Timer Display */}
        <div className="text-center mb-6">
          <div className={`text-6xl font-mono font-bold mb-2 ${getStatusColor()}`}>
            {formatTime(time)}
          </div>
          <p className="text-secondary-400 text-sm">
            {isRunning ? (isPaused ? "Timer paused" : "Timer running") : "Ready to start"}
          </p>
        </div>

        {/* Timer Controls */}
        <div className="flex justify-center space-x-3 mb-6">
          {!isRunning ? (
            <Button
              onClick={startTimer}
              className="bg-green-500 hover:bg-green-600 text-white"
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
                  className="bg-green-500 hover:bg-green-600 text-white"
                  data-testid="button-resume-timer"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Resume
                </Button>
              ) : (
                <Button
                  onClick={pauseTimer}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white"
                  data-testid="button-pause-timer"
                >
                  <Pause className="w-4 h-4 mr-2" />
                  Pause
                </Button>
              )}
              <Button
                onClick={stopTimer}
                variant="destructive"
                data-testid="button-stop-timer"
              >
                <Square className="w-4 h-4 mr-2" />
                Stop
              </Button>
            </>
          )}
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
                    {getFilteredSessions().slice(0, 15).map((session) => (
                      <div
                        key={session.id}
                        className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg border hover:bg-secondary-100 transition-colors"
                      >
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <Tag className="w-3 h-3 text-primary-500" />
                            <span className="text-sm font-medium text-secondary-600">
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
                            <div className="flex items-center space-x-1 text-xs text-blue-600 mb-1 ml-5">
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
                          onClick={() => deleteSession(session.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          data-testid={`button-delete-session-${session.id}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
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
                            {dateSessions.map((session) => (
                              <div
                                key={session.id}
                                className="flex items-center justify-between p-2 bg-white rounded border-l-4 border-primary-200"
                              >
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-sm font-medium text-secondary-600">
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
                                    <div className="flex items-center space-x-1 text-xs text-blue-600 mt-1">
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
                                  onClick={() => deleteSession(session.id)}
                                  className="text-red-500 hover:text-red-700"
                                  data-testid={`button-delete-session-${session.id}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            ))}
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

        {/* Label Dialog */}
        {isLabelDialogOpen && (
          <div className="fixed top-4 right-4 bg-red-500 text-white p-2 rounded z-50">
            Dialog should be open
          </div>
        )}
        <Dialog open={isLabelDialogOpen} onOpenChange={setIsLabelDialogOpen}>
          <DialogContent className="max-w-md" style={{ zIndex: 1000 }}>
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
                  onClick={saveTimerSession}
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
      </CardContent>
    </Card>
  );
}