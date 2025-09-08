import { useState, useEffect } from "react";
import { useTimer } from "@/hooks/useTimer";
import { Button } from "@/components/ui/button";
import { X, Clock, Target, Timer, TrendingUp, BarChart3, Settings, Upload, Palette } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";
import { apiRequest } from "@/lib/queryClient";

export function TabletTimer() {
  const { time, isRunning, isPaused, formatTime, targetDuration } = useTimer();
  const { t } = useLanguage();
  
  // Sync logging for debugging
  console.log('🔄 TabletTimer sync:', { 
    time, 
    isRunning, 
    targetDuration, 
    shouldReset: !isRunning && time === 0 
  });
  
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
  const [presenter, setPresenter] = useState(() => {
    return localStorage.getItem('presenterName') || "";
  });
  const [showPresenter, setShowPresenter] = useState(true);
  const [hasPlayedRedAlert, setHasPlayedRedAlert] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [hasTriggeredCelebration, setHasTriggeredCelebration] = useState(false);
  
  // Draggable time position
  const [timePosition, setTimePosition] = useState(() => {
    const saved = localStorage.getItem('timePosition');
    return saved ? JSON.parse(saved) : { x: 20, y: 20 };
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Resizable timer window
  const [timerWindowSize, setTimerWindowSize] = useState(() => {
    const saved = localStorage.getItem('timerWindowSize');
    return saved ? JSON.parse(saved) : { width: 450, height: 300 };
  });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState('');
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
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
  const [showSettings, setShowSettings] = useState(false);

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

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

  // Celebration effect when timer target finishes
  useEffect(() => {
    if (!targetDuration) {
      setHasTriggeredCelebration(false);
      return;
    }

    const remaining = calculateRemaining();
    const isComplete = remaining === 0 && time >= targetDuration;
    
    if (isComplete && !hasTriggeredCelebration) {
      setHasTriggeredCelebration(true);
      setShowCelebration(true);
    }
    
    // Reset celebration flag when timer is reset
    if (!isRunning && time === 0) {
      setHasTriggeredCelebration(false);
    }
  }, [time, isRunning, targetDuration, hasTriggeredCelebration]);
  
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
    if (isRunning) return t('timer.running');
    if (isPaused) return t('timer.paused');
    return t('timer.stopped');
  };

  const calculateProgress = () => {
    if (!targetDuration || targetDuration === 0) return 0;
    return Math.min((time / targetDuration) * 100, 100);
  };

  const calculateRemaining = () => {
    if (!targetDuration) return 0;
    return Math.max(targetDuration - time, 0);
  };

  // Enhanced timer status for timers without target duration
  const getTimerDisplayStatus = () => {
    if (!isRunning && time === 0) return t('timer.ready');
    if (!isRunning && time > 0) return t('timer.stopped');
    if (isPaused) return t('timer.paused');
    if (targetDuration && calculateRemaining() === 0) return t('timer.complete');
    if (isRunning) return t('timer.running');
    return t('timer.ready');
  };

  // Reset detection - when timer resets to 0:00, clear any stale display state
  const shouldShowResetState = !isRunning && time === 0;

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

  // Color and background handlers
  const handleBackgroundChange = (value: string) => {
    setCustomBackground(value);
    localStorage.setItem('timerBackground', value);
  };

  const handleTextColorChange = (value: string) => {
    setCustomTextColor(value);
    localStorage.setItem('timerTextColor', value);
  };

  const handleTargetColorChange = (value: string) => {
    setTargetColor(value);
    localStorage.setItem('targetColor', value);
  };

  const handleRemainingColorChange = (value: string) => {
    setRemainingColor(value);
    localStorage.setItem('remainingColor', value);
  };

  const handleProgressColorChange = (value: string) => {
    setProgressColor(value);
    localStorage.setItem('progressColor', value);
  };

  const handleScalerColorChange = (value: string) => {
    setScalerColor(value);
    localStorage.setItem('scalerColor', value);
  };

  // Background upload handlers
  const handleGetUploadParameters = async () => {
    try {
      const response = await apiRequest("POST", "/api/objects/upload");
      const data = await response.json();
      return {
        method: "PUT" as const,
        url: data.uploadURL,
      };
    } catch (error) {
      console.error("Failed to get upload parameters:", error);
      throw error;
    }
  };

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful[0]) {
      const uploadURL = result.successful[0].uploadURL;
      if (uploadURL) {
        // Set the uploaded image as the background
        const imageUrl = `/objects/${uploadURL.split('/uploads/')[1]}`;
        const backgroundStyle = `url('${imageUrl}')`;
        handleBackgroundChange(backgroundStyle);
      }
    }
  };

  // Drag handlers for movable time
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - timePosition.x,
      y: e.clientY - timePosition.y
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const newPosition = {
      x: Math.max(0, Math.min(window.innerWidth - 300, e.clientX - dragStart.x)),
      y: Math.max(0, Math.min(window.innerHeight - 200, e.clientY - dragStart.y))
    };
    
    setTimePosition(newPosition);
    localStorage.setItem('timePosition', JSON.stringify(newPosition));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Global mouse handlers for dragging
  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        const newPosition = {
          x: Math.max(0, Math.min(window.innerWidth - 300, e.clientX - dragStart.x)),
          y: Math.max(0, Math.min(window.innerHeight - 200, e.clientY - dragStart.y))
        };
        setTimePosition(newPosition);
        localStorage.setItem('timePosition', JSON.stringify(newPosition));
      };

      const handleGlobalMouseUp = () => {
        setIsDragging(false);
      };

      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove);
        document.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isDragging, dragStart]);

  // Hide presenter name after 1 minute and sync from localStorage
  useEffect(() => {
    // Sync presenter name from localStorage on focus/load
    const syncPresenterName = () => {
      const storedPresenter = localStorage.getItem('presenterName');
      if (storedPresenter && storedPresenter !== presenter) {
        setPresenter(storedPresenter);
      }
    };

    // Initial sync
    syncPresenterName();
    
    // Listen for storage changes (when name is updated from dashboard)
    window.addEventListener('storage', syncPresenterName);
    window.addEventListener('focus', syncPresenterName);

    // Hide presenter after 1 minute (60 seconds)
    const hideTimer = setTimeout(() => {
      setShowPresenter(false);
    }, 60000);

    return () => {
      window.removeEventListener('storage', syncPresenterName);
      window.removeEventListener('focus', syncPresenterName);
      clearTimeout(hideTimer);
    };
  }, [presenter]);

  // Resize handlers for timer window
  const handleResizeStart = (e: React.MouseEvent, direction: string) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeDirection(direction);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: timerWindowSize.width,
      height: timerWindowSize.height
    });
  };

  // Global resize handlers
  useEffect(() => {
    if (isResizing) {
      const handleGlobalResizeMove = (e: MouseEvent) => {
        const deltaX = e.clientX - resizeStart.x;
        const deltaY = e.clientY - resizeStart.y;
        let newWidth = resizeStart.width;
        let newHeight = resizeStart.height;

        if (resizeDirection.includes('right')) newWidth += deltaX;
        if (resizeDirection.includes('left')) newWidth -= deltaX;
        if (resizeDirection.includes('bottom')) newHeight += deltaY;
        if (resizeDirection.includes('top')) newHeight -= deltaY;

        // Enforce minimum and maximum sizes
        newWidth = Math.max(300, Math.min(800, newWidth));
        newHeight = Math.max(200, Math.min(600, newHeight));

        const newSize = { width: newWidth, height: newHeight };
        setTimerWindowSize(newSize);
        localStorage.setItem('timerWindowSize', JSON.stringify(newSize));
      };

      const handleGlobalResizeUp = () => {
        setIsResizing(false);
        setResizeDirection('');
      };

      document.addEventListener('mousemove', handleGlobalResizeMove);
      document.addEventListener('mouseup', handleGlobalResizeUp);

      return () => {
        document.removeEventListener('mousemove', handleGlobalResizeMove);
        document.removeEventListener('mouseup', handleGlobalResizeUp);
      };
    }
  }, [isResizing, resizeDirection, resizeStart]);

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center text-white relative overflow-hidden"
      style={{ background: customBackground }}
    >
      {/* Premium Glass Background Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent backdrop-blur-3xl" />
      
      {/* Auto-hide overlay */}
      {showOverlay && (
        <div className="absolute top-6 right-6 text-right transition-all duration-500 z-20 backdrop-blur-md bg-white/10 rounded-2xl p-4 shadow-2xl border border-white/20" style={{ color: `${customTextColor}BB` }}>
          <div className="flex items-center justify-end space-x-3 mb-3">
            <Button
              onClick={toggleTarget}
              size="sm"
              variant="ghost"
              className="text-white/70 hover:text-white hover:bg-white/20 h-10 w-10 p-0 rounded-xl transition-all duration-200"
              data-testid="tablet-toggle-target"
              title={showTarget ? "Hide target" : "Show target"}
            >
              <Target className="w-5 h-5" />
            </Button>
            <Button
              onClick={toggleRemaining}
              size="sm"
              variant="ghost"
              className="text-white/70 hover:text-white hover:bg-white/20 h-10 w-10 p-0 rounded-xl transition-all duration-200"
              data-testid="tablet-toggle-remaining"
              title={showRemaining ? "Hide remaining" : "Show remaining"}
            >
              <Timer className="w-5 h-5" />
            </Button>
            <Button
              onClick={toggleProgress}
              size="sm"
              variant="ghost"
              className="text-white/70 hover:text-white hover:bg-white/20 h-10 w-10 p-0 rounded-xl transition-all duration-200"
              data-testid="tablet-toggle-progress"
              title={showProgress ? "Hide progress" : "Show progress"}
            >
              <TrendingUp className="w-5 h-5" />
            </Button>
            <Button
              onClick={toggleScaler}
              size="sm"
              variant="ghost"
              className="text-white/70 hover:text-white hover:bg-white/20 h-10 w-10 p-0 rounded-xl transition-all duration-200"
              data-testid="tablet-toggle-scaler"
              title={showScaler ? "Hide scaler" : "Show scaler"}
            >
              <BarChart3 className="w-5 h-5" />
            </Button>
            <Button
              onClick={() => setShowSettings(true)}
              size="sm"
              variant="ghost"
              className="text-white/70 hover:text-white hover:bg-white/20 h-10 w-10 p-0 rounded-xl transition-all duration-200"
              data-testid="tablet-settings"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
          <div className="text-sm font-semibold mb-1 opacity-90">Scale: {Math.ceil((targetDuration || 3600)/60)} min</div>
          <div className="text-xs opacity-70 tracking-wide">Premium Timer Display</div>
        </div>
      )}

      {/* Premium Content Container */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-8 py-12">
        
        {/* Target/Progress/Remaining Display - Enhanced */}
        {targetDuration && !shouldShowResetState && (showTarget || showRemaining || showProgress) && (
          <div className="flex justify-center items-center space-x-12 mb-16">
            {showTarget && (
              <div className="text-center backdrop-blur-md bg-white/10 rounded-3xl px-8 py-6 shadow-2xl border border-white/20">
                <div className="text-base font-medium mb-2 opacity-80 tracking-widest uppercase" style={{ color: `${customTextColor}CC` }}>Target</div>
                <div className="text-3xl font-bold tracking-tight" style={{ color: targetColor, textShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                  {formatTime(targetDuration)}
                </div>
              </div>
            )}
            {showRemaining && (
              <div className="text-center backdrop-blur-md bg-white/10 rounded-3xl px-8 py-6 shadow-2xl border border-white/20">
                <div className="text-base font-medium mb-2 opacity-80 tracking-widest uppercase" style={{ color: `${customTextColor}CC` }}>Remaining</div>
                <div className="text-3xl font-bold tracking-tight" style={{ color: remainingColor, textShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                  {formatTime(calculateRemaining())}
                </div>
              </div>
            )}
            {showProgress && (
              <div className="text-center backdrop-blur-md bg-white/10 rounded-3xl px-8 py-6 shadow-2xl border border-white/20">
                <div className="text-base font-medium mb-2 opacity-80 tracking-widest uppercase" style={{ color: `${customTextColor}CC` }}>Progress</div>
                <div className="text-3xl font-bold tracking-tight" style={{ color: progressColor, textShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                  {calculateProgress().toFixed(1)}%
                </div>
              </div>
            )}
          </div>
        )}

        {/* Simple Elapsed Time Display for timers without target */}
        {!targetDuration && time > 0 && !shouldShowResetState && (
          <div className="flex justify-center mb-12">
            <div className="text-center backdrop-blur-md bg-white/10 rounded-3xl px-12 py-8 shadow-2xl border border-white/20">
              <div className="text-base font-medium mb-2 opacity-80 tracking-widest uppercase" style={{ color: `${customTextColor}CC` }}>Elapsed Time</div>
              <div className="text-4xl font-bold tracking-tight" style={{ color: customTextColor, textShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                {formatTime(time)}
              </div>
              <div className="text-sm font-medium mt-2 opacity-70" style={{ color: `${customTextColor}99` }}>
                Free Running Timer
              </div>
            </div>
          </div>
        )}

        {/* Resizable Main Timer Display - Ultra Premium */}
        <div className="text-center mb-20 relative">
          <div 
            className="relative backdrop-blur-md bg-white/5 rounded-3xl shadow-2xl border border-white/20 mx-auto select-none"
            style={{ 
              width: `${timerWindowSize.width}px`, 
              height: `${timerWindowSize.height}px`,
              minWidth: '300px',
              minHeight: '200px',
              maxWidth: '800px',
              maxHeight: '600px'
            }}
          >
            {/* Timer Content */}
            <div className="flex flex-col items-center justify-center h-full p-8">
              <div 
                className="font-black tracking-tighter mb-6 drop-shadow-2xl transition-all duration-300"
                style={{ 
                  fontSize: `${Math.max(2, Math.min(8, timerWindowSize.width / 80))}rem`,
                  color: (() => {
                    // Always show default color when timer is reset
                    if (shouldShowResetState) return customTextColor;
                    
                    if (targetDuration) {
                      const progress = calculateProgress();
                      if (calculateRemaining() === 0) return '#ef4444'; // Red when complete
                      if (progress >= 75) return '#ef4444'; // Red after 75%
                      if (progress >= 50) return '#f59e0b'; // Yellow after 50%
                    }
                    return customTextColor;
                  })(),
                  textShadow: `0 8px 32px rgba(0,0,0,0.4), 0 4px 16px ${(() => {
                    if (targetDuration) {
                      const progress = calculateProgress();
                      if (calculateRemaining() === 0) return '#ef444440';
                      if (progress >= 75) return '#ef444440';
                      if (progress >= 50) return '#f59e0b40';
                    }
                    return `${customTextColor}40`;
                  })()}`,
                  fontFeatureSettings: '"tnum"',
                  letterSpacing: '-0.05em'
                }}
              >
                {formatTime(time)}
              </div>
              
              <div className="backdrop-blur-md bg-white/10 rounded-2xl px-6 py-3 mx-auto w-fit shadow-xl border border-white/20 mb-4">
                <div 
                  className="font-semibold tracking-wide"
                  style={{ 
                    fontSize: `${Math.max(1, Math.min(1.5, timerWindowSize.width / 300))}rem`,
                    color: `${customTextColor}DD` 
                  }}
                >
                  {getTimerDisplayStatus()}
                </div>
              </div>
              
              {/* Animated Presenter Display */}
              {showPresenter && presenter && (
                <div className="animate-fade-in-up backdrop-blur-md bg-white/10 rounded-2xl px-6 py-3 mx-auto w-fit shadow-xl border border-white/20 transition-all duration-300">
                  <div className="text-center">
                    <div 
                      className="font-medium opacity-80 tracking-wider mb-1" 
                      style={{ 
                        fontSize: `${Math.max(0.8, Math.min(1.2, timerWindowSize.width / 400))}rem`,
                        color: `${customTextColor}99` 
                      }}
                    >
                      Meeting Presenter
                    </div>
                    <div 
                      className="font-bold opacity-95 tracking-wide animate-pulse-slow" 
                      style={{ 
                        fontSize: `${Math.max(1, Math.min(1.8, timerWindowSize.width / 250))}rem`,
                        color: `${customTextColor}DD` 
                      }}
                    >
                      {presenter}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Resize Handles */}
            <div className="absolute inset-0 pointer-events-none">
              {/* Corner handles */}
              <div 
                className="absolute top-0 left-0 w-4 h-4 cursor-nw-resize pointer-events-auto opacity-0 hover:opacity-60 transition-opacity duration-200"
                style={{ background: `${customTextColor}80` }}
                onMouseDown={(e) => handleResizeStart(e, 'top-left')}
                title="Resize corner"
              />
              <div 
                className="absolute top-0 right-0 w-4 h-4 cursor-ne-resize pointer-events-auto opacity-0 hover:opacity-60 transition-opacity duration-200"
                style={{ background: `${customTextColor}80` }}
                onMouseDown={(e) => handleResizeStart(e, 'top-right')}
                title="Resize corner"
              />
              <div 
                className="absolute bottom-0 left-0 w-4 h-4 cursor-sw-resize pointer-events-auto opacity-0 hover:opacity-60 transition-opacity duration-200"
                style={{ background: `${customTextColor}80` }}
                onMouseDown={(e) => handleResizeStart(e, 'bottom-left')}
                title="Resize corner"
              />
              <div 
                className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize pointer-events-auto opacity-0 hover:opacity-60 transition-opacity duration-200"
                style={{ background: `${customTextColor}80` }}
                onMouseDown={(e) => handleResizeStart(e, 'bottom-right')}
                title="Resize corner"
              />

              {/* Edge handles */}
              <div 
                className="absolute top-0 left-4 right-4 h-2 cursor-n-resize pointer-events-auto opacity-0 hover:opacity-40 transition-opacity duration-200"
                style={{ background: `${customTextColor}60` }}
                onMouseDown={(e) => handleResizeStart(e, 'top')}
                title="Resize edge"
              />
              <div 
                className="absolute bottom-0 left-4 right-4 h-2 cursor-s-resize pointer-events-auto opacity-0 hover:opacity-40 transition-opacity duration-200"
                style={{ background: `${customTextColor}60` }}
                onMouseDown={(e) => handleResizeStart(e, 'bottom')}
                title="Resize edge"
              />
              <div 
                className="absolute left-0 top-4 bottom-4 w-2 cursor-w-resize pointer-events-auto opacity-0 hover:opacity-40 transition-opacity duration-200"
                style={{ background: `${customTextColor}60` }}
                onMouseDown={(e) => handleResizeStart(e, 'left')}
                title="Resize edge"
              />
              <div 
                className="absolute right-0 top-4 bottom-4 w-2 cursor-e-resize pointer-events-auto opacity-0 hover:opacity-40 transition-opacity duration-200"
                style={{ background: `${customTextColor}60` }}
                onMouseDown={(e) => handleResizeStart(e, 'right')}
                title="Resize edge"
              />
            </div>

            {/* Resize indicator */}
            <div className="absolute bottom-2 right-2 text-xs opacity-30 pointer-events-none" style={{ color: customTextColor }}>
              {timerWindowSize.width} × {timerWindowSize.height}
            </div>
          </div>
        </div>

        {/* Premium Progress Bar - Only show when timer is active or has target */}
        {(targetDuration || (time > 0 && !shouldShowResetState)) && (
          <div className="mb-16 px-4">
            <div className="relative backdrop-blur-md bg-white/5 rounded-3xl p-8 shadow-2xl border border-white/20">
            {(() => {
              // Calculate scale based on target duration when available, otherwise dynamic
              let maxDurationMinutes: number, intervals: number, stepSize: number, markers: number[];
              
              if (targetDuration) {
                // Use exact target duration for scaling
                maxDurationMinutes = Math.ceil(targetDuration / 60);
                intervals = maxDurationMinutes;
                stepSize = intervals / 10;
                markers = Array.from({ length: 11 }, (_, i) => i * stepSize);
              } else {
                // Dynamic scaling when no target is set
                maxDurationMinutes = Math.max(10, Math.ceil(time / 60) + 2);
                intervals = maxDurationMinutes <= 10 ? 10 : 
                           maxDurationMinutes <= 20 ? 20 : 
                           maxDurationMinutes <= 30 ? 30 : 
                           maxDurationMinutes <= 60 ? 60 : 
                           Math.ceil(maxDurationMinutes / 10) * 10;
                stepSize = intervals / 10;
                markers = Array.from({ length: 11 }, (_, i) => i * stepSize);
              }
              
              return (
                <>
                  {/* Time markers */}
                  <div className="flex justify-between mb-4 text-sm font-semibold tracking-wider opacity-90" style={{ color: `${customTextColor}DD` }}>
                    {markers.map((minute, i) => (
                      <span key={i} className="drop-shadow-lg">
                        {Math.floor(minute)}:{(minute % 1 * 60).toString().padStart(2, '0')}
                      </span>
                    ))}
                  </div>
                  
                  {/* Progress bar background */}
                  <div className="w-full h-4 rounded-full shadow-inner relative overflow-hidden" style={{ backgroundColor: `${customTextColor}15`, border: `1px solid ${customTextColor}20` }}>
                    {/* Progress bar fill with gradient */}
                    <div 
                      className="h-4 rounded-full transition-all duration-1000 shadow-lg relative overflow-hidden"
                      style={{ 
                        background: (() => {
                          if (targetDuration) {
                            const progress = calculateProgress();
                            if (calculateRemaining() === 0) {
                              return 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)'; // Red when time exceeded
                            } else if (progress >= 75) {
                              return 'linear-gradient(90deg, #ef4444 0%, #f87171 100%)'; // Red after 75%
                            } else if (progress >= 50) {
                              return 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)'; // Yellow after 50%
                            } else {
                              return isRunning 
                                ? (isPaused ? 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)' : `linear-gradient(90deg, ${scalerColor} 0%, ${scalerColor}CC 100%)`)
                                : 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)';
                            }
                          } else {
                            return isRunning 
                              ? (isPaused ? 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)' : `linear-gradient(90deg, ${scalerColor} 0%, ${scalerColor}CC 100%)`)
                              : 'linear-gradient(90deg, #6b7280 0%, #4b5563 100%)';
                          }
                        })(),
                        width: targetDuration 
                          ? `${calculateProgress()}%` 
                          : `${Math.min((time / (intervals * 60)) * 100, 100)}%`,
                        boxShadow: `0 4px 12px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.2)`
                      }}
                    >
                      {/* Shimmer effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 animate-shimmer" />
                    </div>
                  </div>
                  
                  {/* Time markers ticks */}
                  <div className="flex justify-between mt-3">
                    {markers.map((minute, i) => (
                      <div key={i} className="w-0.5 h-6 rounded-full shadow-sm" style={{ backgroundColor: `${customTextColor}60` }} />
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
        )}
      </div>

      {/* Draggable Current Time Display - Top Right */}
      <div 
        className={`fixed z-30 select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{ 
          left: `${timePosition.x}px`, 
          top: `${timePosition.y}px`,
          transition: isDragging ? 'none' : 'all 0.2s ease'
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        {showCurrentTime ? (
          <div className="relative backdrop-blur-md bg-white/15 rounded-2xl p-4 shadow-2xl border border-white/30">
            {isAnalogTime ? (
              // Compact Premium Analog Clock
              <div className="flex flex-col items-center">
                <svg width="120" height="120" className="mb-1 drop-shadow-2xl">
                  {/* Clock face with gradient */}
                  <defs>
                    <radialGradient id="compactClockFace" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" style={{ stopColor: `${customTextColor}25` }} />
                      <stop offset="100%" style={{ stopColor: `${customTextColor}15` }} />
                    </radialGradient>
                  </defs>
                  <circle cx="60" cy="60" r="55" fill="url(#compactClockFace)" stroke={`${customTextColor}70`} strokeWidth="2" className="shadow-inner"/>
                  
                  {/* Hour markers */}
                  {Array.from({ length: is24HourAnalog ? 24 : 12 }, (_, i) => {
                    const angle = (i * (is24HourAnalog ? 15 : 30)) * (Math.PI / 180);
                    const x1 = 60 + 45 * Math.sin(angle);
                    const y1 = 60 - 45 * Math.cos(angle);
                    const x2 = 60 + 50 * Math.sin(angle);
                    const y2 = 60 - 50 * Math.cos(angle);
                    return (
                      <line
                        key={i}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={`${customTextColor}BB`}
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="drop-shadow-sm"
                      />
                    );
                  })}

                  {/* Hour hand */}
                  <line
                    x1="60"
                    y1="60"
                    x2={60 + 30 * Math.sin(((is24HourAnalog ? currentTime.getHours() : currentTime.getHours() % 12) + currentTime.getMinutes() / 60) * (is24HourAnalog ? 15 : 30) * (Math.PI / 180))}
                    y2={60 - 30 * Math.cos(((is24HourAnalog ? currentTime.getHours() : currentTime.getHours() % 12) + currentTime.getMinutes() / 60) * (is24HourAnalog ? 15 : 30) * (Math.PI / 180))}
                    stroke={customTextColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                    className="drop-shadow-lg"
                  />

                  {/* Minute hand */}
                  <line
                    x1="60"
                    y1="60"
                    x2={60 + 40 * Math.sin((currentTime.getMinutes() + currentTime.getSeconds() / 60) * 6 * (Math.PI / 180))}
                    y2={60 - 40 * Math.cos((currentTime.getMinutes() + currentTime.getSeconds() / 60) * 6 * (Math.PI / 180))}
                    stroke={customTextColor}
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="drop-shadow-lg"
                  />

                  {/* Second hand */}
                  <line
                    x1="60"
                    y1="60"
                    x2={60 + 45 * Math.sin(currentTime.getSeconds() * 6 * (Math.PI / 180))}
                    y2={60 - 45 * Math.cos(currentTime.getSeconds() * 6 * (Math.PI / 180))}
                    stroke="#ef4444"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className="drop-shadow-lg"
                  />

                  {/* Center dot */}
                  <circle cx="60" cy="60" r="4" fill={customTextColor} className="drop-shadow-lg" />
                  <circle cx="60" cy="60" r="2" fill="white" />
                </svg>
              </div>
            ) : (
              // Compact Premium Digital Clock
              <div 
                className="text-3xl font-black tracking-tight drop-shadow-2xl px-2 py-1" 
                style={{ 
                  color: customTextColor,
                  textShadow: `0 3px 12px rgba(0,0,0,0.4)`,
                  fontFeatureSettings: '"tnum"'
                }}
              >
                {formatCurrentTime()}
              </div>
            )}

            {/* Compact Control buttons */}
            <div className="absolute -top-2 -right-2 flex space-x-1">
              <Button
                onClick={toggleAnalogTime}
                size="sm"
                variant="ghost"
                className="text-white/80 hover:text-white hover:bg-white/30 h-8 w-8 p-0 rounded-lg backdrop-blur-sm bg-white/10 border border-white/20 shadow-lg transition-all duration-200"
                data-testid="tablet-toggle-time-format"
                title={isAnalogTime ? "Switch to digital" : "Switch to analog"}
              >
                {isAnalogTime ? <Clock className="w-3 h-3" /> : <div className="w-3 h-3 border border-current rounded-full" />}
              </Button>
              {isAnalogTime && (
                <Button
                  onClick={toggle24HourAnalog}
                  size="sm"
                  variant="ghost"
                  className="text-white/80 hover:text-white hover:bg-white/30 h-8 w-8 p-0 rounded-lg backdrop-blur-sm bg-white/10 border border-white/20 shadow-lg transition-all duration-200"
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
                  className="text-white/80 hover:text-white hover:bg-white/30 h-8 w-8 p-0 rounded-lg backdrop-blur-sm bg-white/10 border border-white/20 shadow-lg transition-all duration-200"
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
                className="text-white/80 hover:text-white hover:bg-white/30 h-8 w-8 p-0 rounded-lg backdrop-blur-sm bg-white/10 border border-white/20 shadow-lg transition-all duration-200"
                data-testid="tablet-close-current-time"
                title="Hide current time"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
            
            {/* Drag indicator */}
            <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 text-xs opacity-50" style={{ color: customTextColor }}>
              ⋮⋮
            </div>
          </div>
        ) : (
          <Button
            onClick={toggleCurrentTime}
            size="sm"
            variant="ghost"
            className="text-white/70 hover:text-white hover:bg-white/30 w-14 h-14 rounded-full backdrop-blur-md bg-white/15 border border-white/30 shadow-xl transition-all duration-300 hover:scale-110"
            data-testid="tablet-show-current-time"
            title="Show current time"
          >
            <Clock className="w-6 h-6" />
          </Button>
        )}
      </div>

      {/* Premium Mirror Info */}
      {showMirrorInfo && (
        <div className="absolute bottom-32 left-1/2 transform -translate-x-1/2 transition-all duration-500 z-5">
          <div className="text-center px-8 py-4 rounded-2xl backdrop-blur-md bg-white/5 shadow-xl border border-white/10">
            <div className="text-lg font-bold mb-1 tracking-wide" style={{ color: `${customTextColor}EE` }}>Premium Display</div>
            <div className="text-sm opacity-80 tracking-wider" style={{ color: `${customTextColor}CC` }}>Synced from Dashboard</div>
          </div>
        </div>
      )}

      {/* Balloon Celebration Effect */}
      {showCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 pointer-events-auto">
          {/* Balloons Container */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="balloon absolute bottom-0 animate-bounce"
                style={{
                  left: `${10 + Math.random() * 80}%`,
                  animationDelay: `${Math.random() * 2}s`,
                  animationDuration: `${2 + Math.random() * 2}s`,
                  transform: `translateY(${100 + Math.random() * 50}vh)`,
                }}
              >
                <div 
                  className={`w-6 h-8 rounded-full shadow-lg ${
                    i % 4 === 0 ? 'bg-red-500' :
                    i % 4 === 1 ? 'bg-blue-500' :
                    i % 4 === 2 ? 'bg-green-500' : 'bg-yellow-500'
                  }`} 
                />
                <div className="w-px h-12 bg-gray-600 mx-auto" />
              </div>
            ))}
          </div>
          
          {/* Confetti Effect */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(20)].map((_, i) => (
              <div
                key={`confetti-${i}`}
                className="absolute w-2 h-2 rounded-full animate-ping"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  backgroundColor: ['#ff4444', '#44ff44', '#4444ff', '#ffff44', '#ff44ff'][Math.floor(Math.random() * 5)],
                  animationDelay: `${Math.random() * 3}s`,
                  animationDuration: `${1 + Math.random() * 2}s`,
                }}
              />
            ))}
          </div>
          
          {/* Celebration Message */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-2xl text-center max-w-md mx-4 relative z-10 border border-green-200 dark:border-green-700">
            <div className="text-7xl mb-4">🎉</div>
            <h2 className="text-4xl font-bold text-green-600 dark:text-green-400 mb-3">
              {t('timer.complete')}!
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
              🎊 Timer finished successfully! 🎊
            </p>
            <Button
              onClick={() => setShowCelebration(false)}
              className="bg-green-500 hover:bg-green-600 text-white px-10 py-4 text-xl font-bold rounded-xl shadow-lg hover:scale-105 transition-all duration-200"
            >
              ✨ Close Celebration ✨
            </Button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-white/95 backdrop-blur-sm border border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Settings className="w-6 h-6" />
              Tablet Timer Settings
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 p-4">
            {/* Background Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Palette className="w-5 h-5" />
                Background
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bg-custom" className="text-sm font-medium text-gray-700">
                    Custom Background (CSS)
                  </Label>
                  <Input
                    id="bg-custom"
                    value={customBackground}
                    onChange={(e) => handleBackgroundChange(e.target.value)}
                    placeholder="linear-gradient(...) or url(...)"
                    className="w-full"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">
                    Upload Background Image
                  </Label>
                  <ObjectUploader
                    maxNumberOfFiles={1}
                    maxFileSize={5242880} // 5MB
                    onGetUploadParameters={handleGetUploadParameters}
                    onComplete={handleUploadComplete}
                    buttonClassName="w-full bg-blue-500 hover:bg-blue-600 text-white"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Image
                  </ObjectUploader>
                </div>
              </div>

              {/* Background Presets */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Quick Presets</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {[
                    { name: "Purple Gradient", value: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" },
                    { name: "Ocean", value: "linear-gradient(135deg, #4481eb 0%, #04befe 100%)" },
                    { name: "Sunset", value: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" },
                    { name: "Forest", value: "linear-gradient(135deg, #43cea2 0%, #185a9d 100%)" },
                    { name: "Dark", value: "linear-gradient(135deg, #2c3e50 0%, #000000 100%)" },
                    { name: "Space", value: "linear-gradient(135deg, #0f0c29 0%, #24243e 50%, #313862 100%)" }
                  ].map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => handleBackgroundChange(preset.value)}
                      className="p-3 rounded-lg border border-gray-300 hover:border-gray-400 transition-colors text-xs font-medium"
                      style={{ background: preset.value }}
                      title={preset.name}
                    >
                      <span className="text-white drop-shadow-md">{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Colors Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Colors</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="text-color" className="text-sm font-medium text-gray-700">
                    Text Color
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="text-color"
                      type="color"
                      value={customTextColor}
                      onChange={(e) => handleTextColorChange(e.target.value)}
                      className="w-12 h-10 p-1 border rounded"
                    />
                    <Input
                      value={customTextColor}
                      onChange={(e) => handleTextColorChange(e.target.value)}
                      placeholder="#ffffff"
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="target-color" className="text-sm font-medium text-gray-700">
                    Target Color
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="target-color"
                      type="color"
                      value={targetColor}
                      onChange={(e) => handleTargetColorChange(e.target.value)}
                      className="w-12 h-10 p-1 border rounded"
                    />
                    <Input
                      value={targetColor}
                      onChange={(e) => handleTargetColorChange(e.target.value)}
                      placeholder="#3b82f6"
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="remaining-color" className="text-sm font-medium text-gray-700">
                    Remaining Color
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="remaining-color"
                      type="color"
                      value={remainingColor}
                      onChange={(e) => handleRemainingColorChange(e.target.value)}
                      className="w-12 h-10 p-1 border rounded"
                    />
                    <Input
                      value={remainingColor}
                      onChange={(e) => handleRemainingColorChange(e.target.value)}
                      placeholder="#10b981"
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="progress-color" className="text-sm font-medium text-gray-700">
                    Progress Color
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="progress-color"
                      type="color"
                      value={progressColor}
                      onChange={(e) => handleProgressColorChange(e.target.value)}
                      className="w-12 h-10 p-1 border rounded"
                    />
                    <Input
                      value={progressColor}
                      onChange={(e) => handleProgressColorChange(e.target.value)}
                      placeholder="#8b5cf6"
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="scaler-color" className="text-sm font-medium text-gray-700">
                    Scaler Color
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="scaler-color"
                      type="color"
                      value={scalerColor}
                      onChange={(e) => handleScalerColorChange(e.target.value)}
                      className="w-12 h-10 p-1 border rounded"
                    />
                    <Input
                      value={scalerColor}
                      onChange={(e) => handleScalerColorChange(e.target.value)}
                      placeholder="#10b981"
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Close Button */}
            <div className="flex justify-end pt-4 border-t">
              <Button
                onClick={() => setShowSettings(false)}
                className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2"
              >
                Close Settings
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}