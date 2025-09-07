import { useState, useEffect } from "react";
import { useTimer } from "@/hooks/useTimer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ColorPicker } from "@/components/ui/color-picker";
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
  Clock,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

export function TabletTimer() {
  const {
    isRunning,
    isPaused,
    time,
    targetDuration,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    formatTime,
    getRemainingTime,
    getProgress,
    resetKey
  } = useTimer();
  
  // Show correct time: 0 only when just reset, otherwise show actual time
  const displayTime = isRunning || isPaused || time > 0 ? Math.max(0, time) : 0;
  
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
  const [isAnalogTime, setIsAnalogTime] = useState(() => {
    return localStorage.getItem('analogTime') === 'true';
  });
  const [is24HourAnalog, setIs24HourAnalog] = useState(() => {
    return localStorage.getItem('analog24Hour') === 'true';
  });
  const [is24HourDigital, setIs24HourDigital] = useState(() => {
    return localStorage.getItem('digital24Hour') === 'true';
  });
  const [showOverlay, setShowOverlay] = useState(true);
  const [showMirrorInfo, setShowMirrorInfo] = useState(true);
  const [manualScale, setManualScale] = useState(() => {
    const saved = localStorage.getItem('timerManualScale');
    return saved ? parseInt(saved) : null; // null means auto-scale
  });
  const [customBackground, setCustomBackground] = useState(() => {
    return localStorage.getItem('timerBackground') || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  });
  const [customTextColor, setCustomTextColor] = useState(() => {
    return localStorage.getItem('timerTextColor') || '#ffffff';
  });

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  
  // Auto-hide overlay after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowOverlay(false);
    }, 4000);
    
    return () => clearTimeout(timer);
  }, []);
  
  // Auto-hide mirror info after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowMirrorInfo(false);
    }, 4000);
    
    return () => clearTimeout(timer);
  }, []);
  
  // Tablet sync - poll localStorage every second for updates
  useEffect(() => {
    const syncInterval = setInterval(() => {
      try {
        const savedState = localStorage.getItem('persistent-timer-state');
        if (savedState) {
          const parsed = JSON.parse(savedState);
          
          // Check if there's a significant difference between stored state and current state
          const timeDiff = Math.abs(parsed.time - time);
          const statusDiff = parsed.isRunning !== isRunning || parsed.isPaused !== isPaused;
          
          if (timeDiff > 2 || statusDiff) {
            console.log('Tablet sync: updating state from', time, 'to', parsed.time);
            // Force a window focus event to trigger the timer hook sync
            window.dispatchEvent(new Event('focus'));
          }
        }
      } catch (error) {
        console.error('Tablet sync error:', error);
      }
    }, 1000);
    
    return () => clearInterval(syncInterval);
  }, [time, isRunning, isPaused]);

  // Keyboard controls for scale adjustment
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          adjustScale('left');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          adjustScale('right');
          break;
        case 'r':
        case 'R':
          e.preventDefault();
          resetToAutoScale();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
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
      hour12: !is24HourDigital,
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
  
  const toggleAnalogTime = () => {
    const newIsAnalog = !isAnalogTime;
    setIsAnalogTime(newIsAnalog);
    localStorage.setItem('analogTime', newIsAnalog.toString());
  };
  
  const toggle24HourAnalog = () => {
    const new24Hour = !is24HourAnalog;
    setIs24HourAnalog(new24Hour);
    localStorage.setItem('analog24Hour', new24Hour.toString());
  };
  
  const toggle24HourDigital = () => {
    const new24Hour = !is24HourDigital;
    setIs24HourDigital(new24Hour);
    localStorage.setItem('digital24Hour', new24Hour.toString());
  };

  const handleBackgroundChange = (color: string) => {
    setCustomBackground(color);
    localStorage.setItem('timerBackground', color);
  };

  const handleTextChange = (color: string) => {
    setCustomTextColor(color);
    localStorage.setItem('timerTextColor', color);
  };

  // Auto-adjust timer scale based on target duration or current time, or use manual scale
  const getTimerScale = () => {
    if (manualScale !== null) {
      // Use manual scale with dynamic intervals
      const stepSize = manualScale / 10;
      const intervals = Array.from({ length: 11 }, (_, i) => i * stepSize);
      return { max: manualScale, intervals };
    }
    
    // Auto-scale based on target duration first, then current time
    const baseDuration = targetDuration ? Math.ceil(targetDuration / 60) : Math.max(10, Math.ceil(time / 60) + 2);
    
    let max;
    if (baseDuration <= 10) max = 10;
    else if (baseDuration <= 20) max = 20;
    else if (baseDuration <= 30) max = 30;
    else if (baseDuration <= 60) max = 60;
    else if (baseDuration <= 120) max = 120;
    else max = 180;
    
    // Generate dynamic intervals based on max duration
    const stepSize = max / 10;
    const intervals = Array.from({ length: 11 }, (_, i) => i * stepSize);
    
    return { max, intervals };
  };

  const timerScale = getTimerScale();
  const scaleOptions = [10, 20, 30, 60, 120, 180];
  
  const adjustScale = (direction: 'left' | 'right') => {
    const currentIndex = scaleOptions.indexOf(timerScale.max);
    let newIndex;
    
    if (direction === 'left') {
      newIndex = currentIndex > 0 ? currentIndex - 1 : scaleOptions.length - 1;
    } else {
      newIndex = currentIndex < scaleOptions.length - 1 ? currentIndex + 1 : 0;
    }
    
    const newScale = scaleOptions[newIndex];
    setManualScale(newScale);
    localStorage.setItem('timerManualScale', newScale.toString());
  };
  
  const resetToAutoScale = () => {
    setManualScale(null);
    localStorage.removeItem('timerManualScale');
  };

  return (
    <div 
      className="min-h-screen p-8 flex flex-col transition-all duration-300"
      style={{ 
        background: customBackground,
        color: customTextColor 
      }}
    >
      {/* Header with Current Time and Status */}
      <div className="flex justify-between items-start mb-8">
        {showCurrentTime ? (
          <div className="text-left relative">
            {/* Digital/Analog Clock Display */}
            {isAnalogTime ? (
              <div className="flex flex-col items-start">
                <div className="relative w-48 h-48 mb-4">
                  {/* Analog Clock */}
                  <svg viewBox="0 0 200 200" className="w-full h-full">
                    {/* Clock face */}
                    <circle cx="100" cy="100" r="90" fill="none" stroke={customTextColor} strokeWidth="4" opacity="0.3" />
                    
                    {/* Hour markers */}
                    {[...Array(12)].map((_, i) => {
                      const angle = (i * 30) * (Math.PI / 180);
                      const x1 = 100 + 75 * Math.sin(angle);
                      const y1 = 100 - 75 * Math.cos(angle);
                      const x2 = 100 + 85 * Math.sin(angle);
                      const y2 = 100 - 85 * Math.cos(angle);
                      return (
                        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={customTextColor} strokeWidth="3" opacity="0.8" />
                      );
                    })}
                    
                    {/* Hour hand */}
                    <line
                      x1="100"
                      y1="100"
                      x2={100 + 50 * Math.sin(((is24HourAnalog ? currentTime.getHours() : currentTime.getHours() % 12) + currentTime.getMinutes() / 60) * (is24HourAnalog ? 15 : 30) * (Math.PI / 180))}
                      y2={100 - 50 * Math.cos(((is24HourAnalog ? currentTime.getHours() : currentTime.getHours() % 12) + currentTime.getMinutes() / 60) * (is24HourAnalog ? 15 : 30) * (Math.PI / 180))}
                      stroke={customTextColor}
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    
                    {/* Minute hand */}
                    <line
                      x1="100"
                      y1="100"
                      x2={100 + 70 * Math.sin(currentTime.getMinutes() * 6 * (Math.PI / 180))}
                      y2={100 - 70 * Math.cos(currentTime.getMinutes() * 6 * (Math.PI / 180))}
                      stroke={customTextColor}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    
                    {/* Second hand */}
                    <line
                      x1="100"
                      y1="100"
                      x2={100 + 75 * Math.sin(currentTime.getSeconds() * 6 * (Math.PI / 180))}
                      y2={100 - 75 * Math.cos(currentTime.getSeconds() * 6 * (Math.PI / 180))}
                      stroke="#ef4444"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    
                    {/* Center dot */}
                    <circle cx="100" cy="100" r="5" fill={customTextColor} />
                  </svg>
                </div>
              </div>
            ) : (
              <div className="text-6xl font-bold font-mono mb-2">
                {formatCurrentTime()}
              </div>
            )}
            
            <div className="text-xl mb-2" style={{ color: `${customTextColor}CC` }}>
              {formatCurrentDate()}
            </div>
            
            {/* Control buttons */}
            <div className="absolute top-0 right-0 flex space-x-2">
              <Button
                onClick={toggleAnalogTime}
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
                data-testid="tablet-toggle-time-format"
                title={isAnalogTime ? "Switch to digital" : "Switch to analog"}
              >
                {isAnalogTime ? <Clock className="w-4 h-4" /> : <div className="w-4 h-4 border-2 border-current rounded-full" />}
              </Button>
              {isAnalogTime && (
                <Button
                  onClick={toggle24HourAnalog}
                  size="sm"
                  variant="ghost"
                  className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
                  data-testid="tablet-toggle-24hour-analog"
                  title={is24HourAnalog ? "Switch to 12-hour" : "Switch to 24-hour"}
                >
                  <span className="text-xs font-bold">{is24HourAnalog ? '24' : '12'}</span>
                </Button>
              )}
              {!isAnalogTime && (
                <Button
                  onClick={toggle24HourDigital}
                  size="sm"
                  variant="ghost"
                  className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
                  data-testid="tablet-toggle-24hour-digital"
                  title={is24HourDigital ? "Switch to 12-hour" : "Switch to 24-hour"}
                >
                  <span className="text-xs font-bold">{is24HourDigital ? '24' : '12'}</span>
                </Button>
              )}
              <Button
                onClick={toggleCurrentTime}
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
                data-testid="tablet-close-current-time"
                title="Hide current time"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-left">
            <Button
              onClick={toggleCurrentTime}
              size="lg"
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/20 w-16 h-16 rounded-full"
              data-testid="tablet-show-current-time"
              title="Show current time"
            >
              <Clock className="w-8 h-8" />
            </Button>
          </div>
        )}
        
        <div className="text-right">
          <div className="flex items-center space-x-3 mb-4">
            <ColorPicker
              onBackgroundChange={handleBackgroundChange}
              onTextChange={handleTextChange}
              currentBackground={customBackground}
              currentText={customTextColor}
            />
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
          
          <div className="flex items-center space-x-4" style={{ color: `${customTextColor}CC` }}>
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
          <div 
            className="text-[12rem] font-mono font-bold leading-none mb-6 transition-colors duration-300"
            style={{ 
              color: isRunning ? (isPaused ? '#fbbf24' : '#10b981') : customTextColor 
            }}
          >
            {formatTime(displayTime)}
          </div>
          
          {/* Target Duration Info */}
          {targetDuration && (
            <div className="flex items-center justify-center space-x-8 mb-6">
              <div className="text-center">
                <div className="text-2xl font-semibold" style={{ color: '#3b82f6' }}>Target</div>
                <div className="text-3xl font-mono" style={{ color: '#3b82f6' }}>{formatTime(targetDuration)}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-semibold" style={{ color: '#10b981' }}>Remaining</div>
                <div className="text-3xl font-mono" style={{ color: '#10b981' }}>{formatTime(getRemainingTime())}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-semibold" style={{ color: '#8b5cf6' }}>Progress</div>
                <div className="text-3xl font-mono" style={{ color: '#8b5cf6' }}>{getProgress().toFixed(1)}%</div>
              </div>
            </div>
          )}
          
          {/* Presenter Info */}
          <div className="flex items-center justify-center space-x-3 mb-8">
            <User className="w-8 h-8" style={{ color: `${customTextColor}CC` }} />
            <span className="text-3xl" style={{ color: `${customTextColor}CC` }}>{presenter}</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full max-w-4xl mb-12">
          <div className="relative">
            {/* Time markers */}
            <div className="flex justify-between mb-4 text-lg" style={{ color: `${customTextColor}CC` }}>
              {timerScale.intervals.map(minute => (
                <span key={minute}>{minute}:00</span>
              ))}
            </div>
            
            {/* Progress bar background */}
            <div className="w-full h-4 rounded-full overflow-hidden" style={{ backgroundColor: `${customTextColor}33` }}>
              {/* Progress bar fill */}
              <div 
                className="h-4 rounded-full transition-all duration-1000"
                style={{ 
                  backgroundColor: targetDuration 
                    ? (getRemainingTime() === 0 ? '#ef4444' : 
                       isRunning ? (isPaused ? '#fbbf24' : '#10b981') : '#3b82f6')
                    : (isRunning ? (isPaused ? '#fbbf24' : '#10b981') : customTextColor),
                  width: targetDuration 
                    ? `${getProgress()}%` 
                    : `${Math.min((time / (timerScale.max * 60)) * 100, 100)}%`
                }}
              />
            </div>
            
            {/* Time markers ticks */}
            <div className="flex justify-between mt-2">
              {timerScale.intervals.map(minute => (
                <div key={minute} className="w-px h-4" style={{ backgroundColor: `${customTextColor}66` }} />
              ))}
            </div>
          </div>
        </div>

        {/* Display Only - Controlled from Dashboard */}
        {showMirrorInfo && (
          <div className="flex justify-center transition-opacity duration-500">
            <div className="text-center px-6 py-4 rounded-lg" style={{ backgroundColor: `${customTextColor}20` }}>
              <div className="text-2xl font-semibold mb-2" style={{ color: `${customTextColor}DD` }}>Mirror Display</div>
              <div className="text-lg" style={{ color: `${customTextColor}CC` }}>Controlled from Dashboard Timer</div>
            </div>
          </div>
        )}
      </div>

      {/* Auto-hide overlay information */}
      {showOverlay && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-black/20 backdrop-blur-sm transition-opacity duration-500">
          <div className="text-center">
            <div className="text-lg mb-2" style={{ color: `${customTextColor}CC` }}>
              Scale: {timerScale.max} min {manualScale === null && '(Auto)'}
            </div>
            <div className="text-lg" style={{ color: `${customTextColor}99` }}>
              Tablet Timer Display • Full Screen Mode
            </div>
          </div>
        </div>
      )}
    </div>
  );
}