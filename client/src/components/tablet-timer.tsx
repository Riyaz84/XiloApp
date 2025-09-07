import { useState, useEffect } from "react";
import { useTimer } from "@/hooks/useTimer";
import { Button } from "@/components/ui/button";
import { X, Clock } from "lucide-react";

export function TabletTimer() {
  const { time, isRunning, isPaused, formatTime } = useTimer();
  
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

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center text-white relative"
      style={{ background: customBackground }}
    >
      {/* Auto-hide overlay */}
      {showOverlay && (
        <div className="absolute top-4 right-4 text-right transition-opacity duration-500" style={{ color: `${customTextColor}BB` }}>
          <div className="text-sm font-medium mb-1">Scale: 60 min (Auto)</div>
          <div className="text-xs opacity-80">Tablet Timer Display • Full Screen Mode</div>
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