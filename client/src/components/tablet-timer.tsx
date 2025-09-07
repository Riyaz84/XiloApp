import { useState, useEffect } from "react";
import { useTimer } from "@/hooks/useTimer";
import { Button } from "@/components/ui/button";
import { X, Clock, Target, Timer, TrendingUp, BarChart3 } from "lucide-react";

export function TabletTimer() {
  const { time, isRunning, isPaused, formatTime, targetDuration } = useTimer();
  
  const [currentTime, setCurrentTime] = useState(new Date());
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
  const [customBackground, setCustomBackground] = useState(() => {
    return localStorage.getItem('timerBackground') || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  });
  const [customTextColor, setCustomTextColor] = useState(() => {
    return localStorage.getItem('timerTextColor') || '#ffffff';
  });
  const [showScaler, setShowScaler] = useState(() => {
    return localStorage.getItem('showScaler') !== 'false';
  });
  const [showTarget, setShowTarget] = useState(() => {
    return localStorage.getItem('showTarget') !== 'false';
  });
  const [showRemaining, setShowRemaining] = useState(() => {
    return localStorage.getItem('showRemaining') !== 'false';
  });
  const [showProgress, setShowProgress] = useState(() => {
    return localStorage.getItem('showProgress') !== 'false';
  });
  const [targetColor, setTargetColor] = useState(() => {
    return localStorage.getItem('targetColor') || '#3b82f6';
  });
  const [remainingColor, setRemainingColor] = useState(() => {
    return localStorage.getItem('remainingColor') || '#10b981';
  });
  const [progressColor, setProgressColor] = useState(() => {
    return localStorage.getItem('progressColor') || '#8b5cf6';
  });
  const [scalerColor, setScalerColor] = useState(() => {
    return localStorage.getItem('scalerColor') || '#10b981';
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

  const toggleCurrentTime = () => {
    const newShow = !showCurrentTime;
    setShowCurrentTime(newShow);
    localStorage.setItem('showCurrentTime', newShow.toString());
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

  const formatCurrentTime = () => {
    return currentTime.toLocaleTimeString('en-US', {
      hour12: !is24HourDigital,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getTimerStatus = () => {
    if (isRunning) return "Running";
    if (isPaused) return "Paused";
    return "Stopped";
  };

  const calculateProgress = () => {
    const target = targetDuration || 3600; // Default 1 hour
    if (target === 0) return 0;
    return Math.min((time / target) * 100, 100);
  };

  const calculateRemaining = () => {
    const target = targetDuration || 3600; // Default 1 hour
    return Math.max(target - time, 0);
  };

  const toggleScaler = () => {
    const newShow = !showScaler;
    setShowScaler(newShow);
    localStorage.setItem('showScaler', newShow.toString());
  };

  const toggleTarget = () => {
    const newShow = !showTarget;
    setShowTarget(newShow);
    localStorage.setItem('showTarget', newShow.toString());
  };

  const toggleRemaining = () => {
    const newShow = !showRemaining;
    setShowRemaining(newShow);
    localStorage.setItem('showRemaining', newShow.toString());
  };

  const toggleProgress = () => {
    const newShow = !showProgress;
    setShowProgress(newShow);
    localStorage.setItem('showProgress', newShow.toString());
  };

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center text-white relative"
      style={{ background: customBackground }}
    >
      {/* Auto-hide overlay */}
      {showOverlay && (
        <div className="absolute top-4 right-4 text-right transition-opacity duration-500" style={{ color: `${customTextColor}BB` }}>
          <div className="flex items-center justify-end space-x-4 mb-2">
            <Button
              onClick={toggleTarget}
              size="sm"
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
              data-testid="tablet-toggle-target"
              title={showTarget ? "Hide target" : "Show target"}
            >
              <Target className="w-4 h-4" />
            </Button>
            <Button
              onClick={toggleRemaining}
              size="sm"
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
              data-testid="tablet-toggle-remaining"
              title={showRemaining ? "Hide remaining" : "Show remaining"}
            >
              <Timer className="w-4 h-4" />
            </Button>
            <Button
              onClick={toggleProgress}
              size="sm"
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
              data-testid="tablet-toggle-progress"
              title={showProgress ? "Hide progress" : "Show progress"}
            >
              <TrendingUp className="w-4 h-4" />
            </Button>
            <Button
              onClick={toggleScaler}
              size="sm"
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
              data-testid="tablet-toggle-scaler"
              title={showScaler ? "Hide scaler" : "Show scaler"}
            >
              <BarChart3 className="w-4 h-4" />
            </Button>
          </div>
          <div className="text-sm font-medium mb-1">Scale: {Math.ceil((targetDuration || 3600)/60)} min</div>
          <div className="text-xs opacity-80">Tablet Timer Display • Full Screen Mode</div>
        </div>
      )}

      {/* Target/Progress/Remaining Display */}
      {(showTarget || showRemaining || showProgress) && (
        <div className="flex justify-center items-center space-x-8 mb-6">
          {showTarget && (
            <div className="text-center">
              <div className="text-sm opacity-80" style={{ color: `${customTextColor}BB` }}>Target:</div>
              <div className="text-lg font-semibold" style={{ color: targetColor }}>
                {formatTime(targetDuration || 3600)}
              </div>
            </div>
          )}
          {showRemaining && (
            <div className="text-center">
              <div className="text-sm opacity-80" style={{ color: `${customTextColor}BB` }}>Remaining:</div>
              <div className="text-lg font-semibold" style={{ color: remainingColor }}>
                {formatTime(calculateRemaining())}
              </div>
            </div>
          )}
          {showProgress && (
            <div className="text-center">
              <div className="text-sm opacity-80" style={{ color: `${customTextColor}BB` }}>Progress:</div>
              <div className="text-lg font-semibold" style={{ color: progressColor }}>
                {calculateProgress().toFixed(1)}%
              </div>
            </div>
          )}
        </div>
      )}

      {/* Timer Display */}
      <div className="text-center mb-8">
        <div className="text-8xl font-mono font-bold mb-4" style={{ color: customTextColor }}>
          {formatTime(time)}
        </div>
        <div className="text-xl mb-2" style={{ color: `${customTextColor}DD` }}>
          {getTimerStatus()}
        </div>
        <div className="text-lg opacity-75" style={{ color: `${customTextColor}BB` }}>
          Meeting Presenter
        </div>
      </div>

      {/* Current Time Display */}
      <div className="mt-8">
        {showCurrentTime ? (
          <div className="relative">
            {isAnalogTime ? (
              // Analog Clock
              <div className="flex flex-col items-center">
                <svg width="200" height="200" className="mb-4">
                  {/* Clock face */}
                  <circle cx="100" cy="100" r="95" fill="none" stroke={`${customTextColor}44`} strokeWidth="2"/>
                  
                  {/* Hour markers */}
                  {Array.from({ length: is24HourAnalog ? 24 : 12 }, (_, i) => {
                    const angle = (i * (is24HourAnalog ? 15 : 30)) * (Math.PI / 180);
                    const x1 = 100 + 85 * Math.sin(angle);
                    const y1 = 100 - 85 * Math.cos(angle);
                    const x2 = 100 + 90 * Math.sin(angle);
                    const y2 = 100 - 90 * Math.cos(angle);
                    return (
                      <line
                        key={i}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={`${customTextColor}88`}
                        strokeWidth="2"
                      />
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
                    x2={100 + 70 * Math.sin((currentTime.getMinutes() + currentTime.getSeconds() / 60) * 6 * (Math.PI / 180))}
                    y2={100 - 70 * Math.cos((currentTime.getMinutes() + currentTime.getSeconds() / 60) * 6 * (Math.PI / 180))}
                    stroke={customTextColor}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Second hand */}
                  <line
                    x1="100"
                    y1="100"
                    x2={100 + 80 * Math.sin(currentTime.getSeconds() * 6 * (Math.PI / 180))}
                    y2={100 - 80 * Math.cos(currentTime.getSeconds() * 6 * (Math.PI / 180))}
                    stroke="#ef4444"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />

                  {/* Center dot */}
                  <circle cx="100" cy="100" r="4" fill={customTextColor} />
                </svg>
              </div>
            ) : (
              // Digital Clock
              <div className="text-4xl font-mono font-bold mb-4" style={{ color: customTextColor }}>
                {formatCurrentTime()}
              </div>
            )}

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
      </div>

      {/* Progress Bar from Dashboard */}
      {showScaler && (
        <div className="absolute bottom-16 left-8 right-8">
          <div className="relative">
            {(() => {
              // Calculate dynamic scale based on target duration or current time
              const target = targetDuration || 3600; // Default 1 hour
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
                  <div className="flex justify-between mb-3 text-sm font-medium" style={{ color: `${customTextColor}CC` }}>
                    {markers.map(minute => (
                      <span key={minute}>{Math.floor(minute)}:{(minute % 1 * 60).toString().padStart(2, '0')}</span>
                    ))}
                  </div>
                  
                  {/* Progress bar background */}
                  <div className="w-full h-3 rounded-full shadow-inner" style={{ backgroundColor: `${customTextColor}22` }}>
                    {/* Progress bar fill */}
                    <div 
                      className="h-3 rounded-full transition-all duration-1000 shadow-sm"
                      style={{ 
                        backgroundColor: targetDuration
                          ? (calculateRemaining() === 0 ? '#ef4444' : 
                             isRunning ? (isPaused ? '#f59e0b' : scalerColor) : '#3b82f6')
                          : (isRunning ? (isPaused ? '#f59e0b' : scalerColor) : '#6b7280'),
                        width: targetDuration 
                          ? `${calculateProgress()}%` 
                          : `${Math.min((time / (intervals * 60)) * 100, 100)}%`
                      }}
                    />
                  </div>
                  
                  {/* Time markers ticks */}
                  <div className="flex justify-between mt-2">
                    {markers.map(minute => (
                      <div key={minute} className="w-px h-4" style={{ backgroundColor: `${customTextColor}44` }} />
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Mirror Info */}
      {showMirrorInfo && (
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 transition-opacity duration-500">
          <div className="text-center px-6 py-4 rounded-lg" style={{ backgroundColor: `${customTextColor}20` }}>
            <div className="text-lg font-semibold mb-1" style={{ color: `${customTextColor}DD` }}>Mirror Display</div>
            <div className="text-sm" style={{ color: `${customTextColor}CC` }}>Controlled from Dashboard Timer</div>
          </div>
        </div>
      )}
    </div>
  );
}