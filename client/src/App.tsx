import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider, useLanguage } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { AnimatePresence, motion } from "framer-motion";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Clients from "@/pages/clients";
import Meetings from "@/pages/meetings";
import Calendar from "@/pages/calendar";
import Pricing from "@/pages/pricing";
import Product from "@/pages/product";
import ChatbotSetup from "@/pages/chatbot-setup";
import AIInsights from "@/pages/ai-insights";
import NotFound from "@/pages/not-found";
import Sidebar from "@/components/sidebar";
import { ChatbotWidget } from "@/components/chatbot";

// Page transition animation variants
const pageVariants = {
  initial: {
    opacity: 0,
    y: 20,
  },
  in: {
    opacity: 1,
    y: 0,
  },
  out: {
    opacity: 0,
    y: -20,
  },
};

const pageTransition = {
  type: "tween",
  ease: "anticipate",
  duration: 0.4,
};

// Wrapper component for page transitions
function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial="initial"
      animate="in"
      exit="out"
      variants={pageVariants}
      transition={pageTransition}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}

function AuthWrapper() {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useLanguage();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <Switch location={location}>
        <Route path="/" component={() => (
          <PageTransition>
            <Landing />
          </PageTransition>
        )} />
        <Route path="/product" component={() => (
          <PageTransition>
            <Product />
          </PageTransition>
        )} />
        <Route path="/login" component={() => (
          <PageTransition>
            <Login />
          </PageTransition>
        )} />
        <Route path="/pricing" component={() => (
          <PageTransition>
            <Pricing />
          </PageTransition>
        )} />
        <Route path="/chatbot-setup" component={() => {
          if (!isAuthenticated) return (
            <PageTransition>
              <Login />
            </PageTransition>
          );
          return (
            <PageTransition>
              <ChatbotSetup />
            </PageTransition>
          );
        }} />
        <Route path="/dashboard" component={() => {
          if (!isAuthenticated) return (
            <PageTransition>
              <Login />
            </PageTransition>
          );
          return (
            <PageTransition>
              <div className="min-h-screen flex bg-secondary-50">
                <Sidebar />
                <main className="flex-1 ml-64 min-h-screen">
                  <Dashboard />
                </main>
                <ChatbotWidget />
              </div>
            </PageTransition>
          );
        }} />
        <Route path="/clients" component={() => {
          if (!isAuthenticated) return (
            <PageTransition>
              <Login />
            </PageTransition>
          );
          return (
            <PageTransition>
              <div className="min-h-screen flex bg-secondary-50">
                <Sidebar />
                <main className="flex-1 ml-64 min-h-screen">
                  <Clients />
                </main>
                <ChatbotWidget />
              </div>
            </PageTransition>
          );
        }} />
        <Route path="/meetings" component={() => {
          if (!isAuthenticated) return (
            <PageTransition>
              <Login />
            </PageTransition>
          );
          return (
            <PageTransition>
              <div className="min-h-screen flex bg-secondary-50">
                <Sidebar />
                <main className="flex-1 ml-64 min-h-screen">
                  <Meetings />
                </main>
                <ChatbotWidget />
              </div>
            </PageTransition>
          );
        }} />
        <Route path="/calendar" component={() => {
          if (!isAuthenticated) return (
            <PageTransition>
              <Login />
            </PageTransition>
          );
          return (
            <PageTransition>
              <div className="min-h-screen flex bg-secondary-50">
                <Sidebar />
                <main className="flex-1 ml-64 min-h-screen">
                  <Calendar />
                </main>
                <ChatbotWidget />
              </div>
            </PageTransition>
          );
        }} />
        <Route path="/ai-insights" component={() => {
          if (!isAuthenticated) return (
            <PageTransition>
              <Login />
            </PageTransition>
          );
          return (
            <PageTransition>
              <div className="min-h-screen flex bg-secondary-50">
                <Sidebar />
                <main className="flex-1 ml-64 min-h-screen">
                  <AIInsights />
                </main>
                <ChatbotWidget />
              </div>
            </PageTransition>
          );
        }} />
        <Route component={() => (
          <PageTransition>
            <NotFound />
          </PageTransition>
        )} />
      </Switch>
    </AnimatePresence>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <AuthWrapper />
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
