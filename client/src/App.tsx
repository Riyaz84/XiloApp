import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider, useLanguage } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { TimerProvider } from "@/hooks/useTimer";
import { useEffect } from "react";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import TimerPage from "@/pages/timer-page";
import TabletTimerPage from "@/pages/tablet-timer-page";
import DocumentsPage from "@/pages/documents-page";
import Clients from "@/pages/clients";
import Meetings from "@/pages/meetings";
import Calendar from "@/pages/calendar";
import Pricing from "@/pages/pricing";
import Product from "@/pages/product";
import UseCases from "@/pages/use-cases";
import ChatbotSetup from "@/pages/chatbot-setup";
import AIInsights from "@/pages/ai-insights";
import Automation from "@/pages/automation";
import Settings from "@/pages/settings";
import Tasks from "@/pages/tasks";
import Todo from "@/pages/todo";
import NotFound from "@/pages/not-found";
import SharedMeeting from "@/pages/shared-meeting";
import Checkout from "@/pages/checkout";
import Subscribe from "@/pages/subscribe";
import HealthScores from "@/pages/health-scores";
import Communications from "@/pages/communications";
import Reminders from "@/pages/reminders";
import Deals from "@/pages/deals";
import Contact from "@/pages/contact";
import Sidebar from "@/components/sidebar";
import { ChatbotWidget } from "@/components/chatbot";

function AuthWrapper() {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useLanguage();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/product" component={Product} />
      <Route path="/use-cases" component={UseCases} />
      <Route path="/login" component={Login} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/contact" component={Contact} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/subscribe" component={() => {
        if (!isAuthenticated) return <Login />;
        return <Subscribe />;
      }} />
      <Route path="/meetings/shared/:id" component={SharedMeeting} />
      <Route path="/chatbot-setup" component={() => {
        if (!isAuthenticated) return <Login />;
        return <ChatbotSetup />;
      }} />
      <Route path="/dashboard" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen bg-background">
            <Dashboard />
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/timer" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <TimerPage />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/timer/tablet" component={() => {
        if (!isAuthenticated) return <Login />;
        return <TabletTimerPage />;
      }} />
      <Route path="/timer/shared/:id" component={TabletTimerPage} />
      <Route path="/documents" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <DocumentsPage />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/clients" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Clients />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/meetings" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Meetings />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/calendar" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Calendar />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/ai-insights" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <AIInsights />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/automation" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Automation />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/dashboard/n8n" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Automation />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/settings" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Settings />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/tasks" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Tasks />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/todo" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Todo />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/health-scores" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <HealthScores />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/communications" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Communications />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/reminders" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Reminders />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route path="/deals" component={() => {
        if (!isAuthenticated) return <Login />;
        return (
          <div className="min-h-screen flex bg-background">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen">
              <Deals />
            </main>
            <ChatbotWidget />
          </div>
        );
      }} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    // Initialize dark mode on app start
    const savedDarkMode = localStorage.getItem('darkMode');
    const isDarkMode = savedDarkMode === 'true' || 
      (!savedDarkMode && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TimerProvider>
          <TooltipProvider>
            <Toaster />
            <AuthWrapper />
          </TooltipProvider>
        </TimerProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
