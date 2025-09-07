import { useTimer } from "@/hooks/useTimer";

export function TabletTimer() {
  console.log('🔄 TabletTimer component loading...');
  
  const { time, isRunning, isPaused, formatTime } = useTimer();
  
  console.log('🔄 Timer values:', { time, isRunning, isPaused, formatted: formatTime(time) });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-purple-900 text-white">
      <div className="text-center">
        <div className="text-8xl font-mono font-bold mb-4">
          {formatTime(time)}
        </div>
        <div className="text-2xl">
          {isRunning ? "Running" : isPaused ? "Paused" : "Stopped"}
        </div>
        <div className="text-lg opacity-75 mt-4">
          Tablet Timer Display - Synced from Dashboard
        </div>
      </div>
    </div>
  );
}