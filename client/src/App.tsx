import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Clients from "@/pages/clients";
import Meetings from "@/pages/meetings";
import Calendar from "@/pages/calendar";
import Pricing from "@/pages/pricing";
import NotFound from "@/pages/not-found";
import Sidebar from "@/components/sidebar";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/dashboard" component={() => (
        <div className="min-h-screen flex bg-secondary-50">
          <Sidebar />
          <main className="flex-1 ml-64 min-h-screen">
            <Dashboard />
          </main>
        </div>
      )} />
      <Route path="/clients" component={() => (
        <div className="min-h-screen flex bg-secondary-50">
          <Sidebar />
          <main className="flex-1 ml-64 min-h-screen">
            <Clients />
          </main>
        </div>
      )} />
      <Route path="/meetings" component={() => (
        <div className="min-h-screen flex bg-secondary-50">
          <Sidebar />
          <main className="flex-1 ml-64 min-h-screen">
            <Meetings />
          </main>
        </div>
      )} />
      <Route path="/calendar" component={() => (
        <div className="min-h-screen flex bg-secondary-50">
          <Sidebar />
          <main className="flex-1 ml-64 min-h-screen">
            <Calendar />
          </main>
        </div>
      )} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
