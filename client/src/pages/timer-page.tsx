import { Timer } from "@/components/timer";
import { ChatbotWidget } from "@/components/chatbot";

export default function TimerPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-secondary-600">Timer</h1>
        <p className="text-secondary-400 mt-2">Track your time and manage your productivity</p>
      </div>
      
      <Timer />
      
      {/* Embedded Chatbot */}
      <ChatbotWidget />
    </div>
  );
}