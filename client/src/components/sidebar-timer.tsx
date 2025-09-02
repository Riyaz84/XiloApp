import { useTimer } from '@/hooks/useTimer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Play, Pause, Square, Timer } from 'lucide-react';
import { Link } from 'wouter';

export function SidebarTimer() {
  const {
    isRunning,
    isPaused,
    time,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    formatTime
  } = useTimer();

  // Only show if timer has been used (time > 0) or is running
  if (!isRunning && time === 0) {
    return null;
  }

  const getStatusBadge = () => {
    if (!isRunning) return <Badge className="bg-gray-100 text-gray-800 text-xs">Stopped</Badge>;
    if (isPaused) return <Badge className="bg-yellow-100 text-yellow-800 text-xs">Paused</Badge>;
    return <Badge className="bg-green-100 text-green-800 text-xs">Running</Badge>;
  };

  const getStatusColor = () => {
    if (!isRunning) return "text-gray-600";
    if (isPaused) return "text-yellow-600";
    return "text-green-600";
  };

  const handleStopWithConfirm = () => {
    if (time > 0 && window.confirm('Stop timer? You can save this session on the Timer page.')) {
      stopTimer();
    }
  };

  return (
    <Card className="mx-3 mb-4 p-3 bg-slate-50 dark:bg-slate-800">
      <div className="space-y-2">
        {/* Header with status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Timer className="w-4 h-4 text-purple-500" />
            <Link href="/timer" className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-purple-600">
              Timer
            </Link>
          </div>
          {getStatusBadge()}
        </div>

        {/* Time display */}
        <div className={`text-xl font-mono font-bold ${getStatusColor()}`}>
          {formatTime(time)}
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-1">
          {!isRunning ? (
            <Button
              onClick={startTimer}
              size="sm"
              className="bg-green-500 hover:bg-green-600 text-white flex-1"
            >
              <Play className="w-3 h-3 mr-1" />
              Start
            </Button>
          ) : (
            <>
              {isPaused ? (
                <Button
                  onClick={resumeTimer}
                  size="sm"
                  className="bg-green-500 hover:bg-green-600 text-white flex-1"
                >
                  <Play className="w-3 h-3 mr-1" />
                  Resume
                </Button>
              ) : (
                <Button
                  onClick={pauseTimer}
                  size="sm"
                  className="bg-yellow-500 hover:bg-yellow-600 text-white flex-1"
                >
                  <Pause className="w-3 h-3 mr-1" />
                  Pause
                </Button>
              )}
              <Button
                onClick={handleStopWithConfirm}
                size="sm"
                variant="destructive"
              >
                <Square className="w-3 h-3" />
              </Button>
            </>
          )}
        </div>

        {/* Link to full timer page */}
        <Link href="/timer" className="text-xs text-purple-600 hover:text-purple-800 block text-center">
          View full timer →
        </Link>
      </div>
    </Card>
  );
}