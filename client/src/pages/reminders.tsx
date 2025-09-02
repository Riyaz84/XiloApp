import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Clock, AlertTriangle, CheckCircle, CreditCard, Lock, User, Calendar } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface Reminder {
  id: string;
  title: string;
  clientName: string;
  description: string;
  dueDate: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'completed' | 'overdue';
  type: 'follow-up' | 'deadline' | 'meeting' | 'task';
}

export default function Reminders() {
  const { firebaseUser, isAuthenticated } = useAuth();
  const { t } = useLanguage();

  // Fetch subscription status
  const { data: subscription } = useQuery<{
    status: string;
    hasActive: boolean;
    plan: { id: string; name: string; price: number; features: string[] };
  }>({
    queryKey: ["/api/subscription/status", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return null;
      const response = await fetch(`/api/subscription/status?firebaseUid=${firebaseUser.uid}`);
      return await response.json();
    },
    enabled: isAuthenticated && !!firebaseUser?.uid,
    retry: false,
  });

  const isPro = subscription?.status === "active";

  // Fetch reminders data (only if pro)
  const { data: reminders = [], isLoading } = useQuery<Reminder[]>({
    queryKey: ["/api/crm/reminders"],
    enabled: isPro && isAuthenticated,
    retry: false,
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'overdue':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
      completed: "bg-green-100 text-green-800 border-green-200",
      overdue: "bg-red-100 text-red-800 border-red-200"
    };
    return styles[status as keyof typeof styles] || styles.pending;
  };

  const getPriorityBadge = (priority: string) => {
    const styles = {
      high: "bg-red-100 text-red-800 border-red-200",
      medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
      low: "bg-gray-100 text-gray-800 border-gray-200"
    };
    return styles[priority as keyof typeof styles] || styles.medium;
  };

  if (!isPro) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary-600 mb-2 flex items-center gap-3">
            <Bell className="w-8 h-8 text-orange-500" />
            Follow-up Reminders
            <Badge variant="outline" className="text-sm bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
              Pro Feature
            </Badge>
          </h1>
          <p className="text-secondary-500">Never miss important follow-ups with intelligent reminder management.</p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-12 text-center">
            <div className="w-24 h-24 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock className="w-12 h-12 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-secondary-600 mb-4">Unlock Smart Reminders</h2>
            <p className="text-secondary-500 mb-8 max-w-md mx-auto">
              Stay on top of client relationships with automated follow-up reminders, deadline tracking, 
              and priority-based notifications to ensure nothing falls through the cracks.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-left">
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">🔔 Smart Notifications</h3>
                <p className="text-sm text-secondary-500">AI-powered reminders based on client behavior</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📅 Deadline Tracking</h3>
                <p className="text-sm text-secondary-500">Never miss important deadlines and follow-ups</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">⚡ Priority Management</h3>
                <p className="text-sm text-secondary-500">Organize reminders by urgency and importance</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📊 Analytics</h3>
                <p className="text-sm text-secondary-500">Track completion rates and follow-up effectiveness</p>
              </div>
            </div>

            <Button 
              onClick={() => window.location.href = '/pricing'}
              className="bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-gray-900 text-lg px-8 py-6"
              size="lg"
            >
              <CreditCard className="w-5 h-5 mr-2" />
              Upgrade to Pro
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-secondary-600 mb-2 flex items-center gap-3">
          <Bell className="w-8 h-8 text-orange-500" />
          Follow-up Reminders
        </h1>
        <p className="text-secondary-500">Never miss important follow-ups with intelligent reminder management.</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-secondary-200 rounded w-3/4 mb-4"></div>
                <div className="h-8 bg-secondary-200 rounded w-1/2 mb-4"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-secondary-200 rounded w-full"></div>
                  <div className="h-3 bg-secondary-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : reminders.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Bell className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-secondary-600 mb-2">No Reminders Set</h2>
            <p className="text-secondary-500">
              Create your first reminder to start managing follow-ups effectively.
            </p>
            <Button 
              onClick={() => window.location.href = '/clients'}
              className="mt-4 bg-primary-500 hover:bg-primary-600"
            >
              Add Reminder
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reminders.map((reminder) => (
            <Card key={reminder.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-secondary-600">{reminder.title}</CardTitle>
                  {getStatusIcon(reminder.status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 text-sm text-secondary-500">
                    <User className="w-3 h-3" />
                    <span>{reminder.clientName}</span>
                  </div>

                  <p className="text-sm text-secondary-600">{reminder.description}</p>

                  <div className="flex items-center space-x-2 text-sm text-secondary-500">
                    <Calendar className="w-3 h-3" />
                    <span>{reminder.dueDate}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <Badge className={`text-xs ${getPriorityBadge(reminder.priority)} border`}>
                      {reminder.priority}
                    </Badge>
                    <Badge className={`text-xs ${getStatusBadge(reminder.status)} border`}>
                      {reminder.status}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}