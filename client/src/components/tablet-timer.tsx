import { useState, useEffect } from "react";
import { useTimer } from "@/hooks/useTimer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  Pause, 
  Square, 
  Users,
  User,
  Wifi,
  Moon,
  Sun,
  X,
  Clock
} from "lucide-react";

export function TabletTimer() {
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
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [presenter] = useState("Meeting Presenter");
  const [connectedDevices] = useState(2);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true' || 
           (!localStorage.getItem('darkMode') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  const [showCurrentTime, setShowCurrentTime] = useState(() => {
    return localStorage.getItem('showCurrentTime') !== 'false';
  });

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = () => {
    if (!isRunning) return "text-gray-600";
    if (isPaused) return "text-yellow-500";
    return "text-green-500";
  };

  const getStatusText = () => {
    if (!isRunning) return "Ready";
    if (isPaused) return "Paused";
    return "Running";
  };

  const formatCurrentTime = () => {
    return currentTime.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatCurrentDate = () => {
    return currentTime.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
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
  };

  const toggleCurrentTime = () => {
    const newShowTime = !showCurrentTime;
    setShowCurrentTime(newShowTime);
    localStorage.setItem('showCurrentTime', newShowTime.toString());
  };

  return (
    <div className={`min-h-screen p-8 flex flex-col transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white'
        : 'bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white'
    }`}>
      {/* Header with Current Time and Status */}
      <div className="flex justify-between items-start mb-8">
        {showCurrentTime ? (
          <div className="text-left relative">
            <div className="text-6xl font-bold font-mono mb-2">
              {formatCurrentTime()}
            </div>
            <div className="text-xl text-blue-200 mb-2">
              {formatCurrentDate()}
            </div>
            <Button
              onClick={toggleCurrentTime}
              size="sm"
              variant="ghost"
              className="absolute top-0 right-0 text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
              data-testid="tablet-close-current-time"
              title="Hide current time"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <div className="text-left">
            <Button
              onClick={toggleCurrentTime}
              size="lg"
              variant="outline"
              className="text-white border-white/30 hover:bg-white/20"
              data-testid="tablet-show-current-time"
            >
              <Clock className="w-5 h-5 mr-2" />
              Show Current Time
            </Button>
          </div>
        )}
        
        <div className="text-right">
          <div className="flex items-center space-x-3 mb-4">
            <Button
              onClick={toggleDarkMode}
              size="lg"
              variant="ghost"
              className="text-white hover:bg-white/20 px-4 py-2"
              data-testid="tablet-toggle-dark-mode"
            >
              {isDarkMode ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
            </Button>
            <Badge className={`text-lg px-4 py-2 ${
              isRunning ? 'bg-green-500' : isPaused ? 'bg-yellow-500' : 'bg-gray-500'
            }`}>
              <div className={`w-3 h-3 rounded-full mr-2 ${
                isRunning ? 'bg-green-200 animate-pulse' : 'bg-gray-200'
              }`} />
              Timer {getStatusText()}
            </Badge>
          </div>
          
          <div className="flex items-center space-x-4 text-blue-200">
            <div className="flex items-center space-x-2">
              <Wifi className="w-5 h-5" />
              <span>Connected</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5" />
              <span>{connectedDevices} devices</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Timer Display */}
      <div className="flex-1 flex flex-col justify-center items-center">
        {/* Timer Display */}
        <div className="text-center mb-12">
          <div className={`text-[12rem] font-mono font-bold leading-none mb-6 ${getStatusColor()}`}>
            {formatTime(time)}
          </div>
          
          {/* Presenter Info */}
          <div className="flex items-center justify-center space-x-3 mb-8">
            <User className="w-8 h-8 text-blue-300" />
            <span className="text-3xl text-blue-200">{presenter}</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full max-w-4xl mb-12">
          <div className="relative">
            {/* Time markers */}
            <div className="flex justify-between mb-4 text-lg text-blue-300">
              {[0, 5, 10, 15, 20, 25, 30].map(minute => (
                <span key={minute}>{minute}:00</span>
              ))}
            </div>
            
            {/* Progress bar background */}
            <div className="w-full h-4 bg-blue-700 rounded-full overflow-hidden">
              {/* Progress bar fill */}
              <div 
                className={`h-4 rounded-full transition-all duration-1000 ${
                  isRunning ? 'bg-green-400' : 'bg-blue-400'
                }`}
                style={{ 
                  width: `${Math.min((time / 1800) * 100, 100)}%` // 30 minutes max
                }}
              />
            </div>
            
            {/* Time markers ticks */}
            <div className="flex justify-between mt-2">
              {[0, 5, 10, 15, 20, 25, 30].map(minute => (
                <div key={minute} className="w-px h-4 bg-blue-400" />
              ))}
            </div>
          </div>
        </div>

        {/* Timer Controls */}
        <div className="flex justify-center space-x-8">
          {!isRunning ? (
            <Button
              onClick={startTimer}
              size="lg"
              className="bg-green-500 hover:bg-green-600 text-white px-12 py-6 text-2xl h-auto"
              data-testid="tablet-start-timer"
            >
              <Play className="w-8 h-8 mr-4" />
              Start
            </Button>
          ) : (
            <>
              {isPaused ? (
                <Button
                  onClick={resumeTimer}
                  size="lg"
                  className="bg-green-500 hover:bg-green-600 text-white px-12 py-6 text-2xl h-auto"
                  data-testid="tablet-resume-timer"
                >
                  <Play className="w-8 h-8 mr-4" />
                  Resume
                </Button>
              ) : (
                <Button
                  onClick={pauseTimer}
                  size="lg"
                  className="bg-yellow-500 hover:bg-yellow-600 text-white px-12 py-6 text-2xl h-auto"
                  data-testid="tablet-pause-timer"
                >
                  <Pause className="w-8 h-8 mr-4" />
                  Pause
                </Button>
              )}
              <Button
                onClick={stopTimer}
                size="lg"
                className="bg-red-500 hover:bg-red-600 text-white px-12 py-6 text-2xl h-auto"
                data-testid="tablet-stop-timer"
              >
                <Square className="w-8 h-8 mr-4" />
                Stop
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-blue-300 text-lg">
        Tablet Timer Display • Full Screen Mode
      </div>
    </div>
  );
}