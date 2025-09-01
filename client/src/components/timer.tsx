import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Play, 
  Pause, 
  Square, 
  Clock, 
  Timer as TimerIcon,
  Tag,
  Save,
  History,
  Plus
} from "lucide-react";

interface TimerSession {
  id: string;
  label: string;
  description?: string;
  startTime: number;
  endTime: number;
  duration: number;
  createdAt: string;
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
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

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
    if (time > 0) {
      setIsLabelDialogOpen(true);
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

    const newSession: TimerSession = {
      id: `timer-${Date.now()}`,
      label: sessionLabel.trim(),
      description: sessionDescription.trim(),
      startTime: startTime || Date.now() - (time * 1000),
      endTime: Date.now(),
      duration: time,
      createdAt: new Date().toISOString(),
    };

    const updatedSessions = [newSession, ...sessions];
    saveSessions(updatedSessions);

    toast({
      title: "Timer Session Saved",
      description: `"${sessionLabel}" saved successfully`,
    });

    // Reset everything
    resetTimer();
    setSessionLabel("");
    setSessionDescription("");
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
    const updatedSessions = sessions.filter(s => s.id !== sessionId);
    saveSessions(updatedSessions);
    toast({
      title: "Session Deleted",
      description: "Timer session removed successfully",
    });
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
              <h4 className="text-sm font-medium text-secondary-600">Recent Sessions</h4>
              <Badge variant="outline" className="text-xs">
                {sessions.length} sessions
              </Badge>
            </div>
            
            {sessions.length === 0 ? (
              <div className="text-center py-6 text-secondary-400">
                <Clock className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm">No timer sessions yet</p>
                <p className="text-xs">Start your first timer to see history</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {sessions.slice(0, 10).map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Tag className="w-3 h-3 text-primary-500" />
                        <span className="text-sm font-medium text-secondary-600">
                          {session.label}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {formatSessionDuration(session.duration)}
                        </Badge>
                      </div>
                      {session.description && (
                        <p className="text-xs text-secondary-400 mt-1 ml-5">
                          {session.description}
                        </p>
                      )}
                      <p className="text-xs text-secondary-400 mt-1 ml-5">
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
                      className="text-red-500 hover:text-red-700"
                      data-testid={`button-delete-session-${session.id}`}
                    >
                      <Square className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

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