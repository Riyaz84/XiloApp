import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MessageCircle, Mail, Phone, Calendar, CreditCard, Lock, User, Clock } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface Communication {
  id: string;
  type: 'email' | 'call' | 'meeting' | 'message';
  clientName: string;
  subject: string;
  date: string;
  status: 'sent' | 'received' | 'pending';
  priority: 'high' | 'medium' | 'low';
}

export default function Communications() {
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

  // Fetch communications data (only if pro)
  const { data: communications = [], isLoading } = useQuery<Communication[]>({
    queryKey: ["/api/crm/communications"],
    enabled: isPro && isAuthenticated,
    retry: false,
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email':
        return <Mail className="w-4 h-4" />;
      case 'call':
        return <Phone className="w-4 h-4" />;
      case 'meeting':
        return <Calendar className="w-4 h-4" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      sent: "bg-green-100 text-green-800 border-green-200",
      received: "bg-blue-100 text-blue-800 border-blue-200",
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200"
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
            <MessageCircle className="w-8 h-8 text-blue-500" />
            Recent Communications
            <Badge variant="outline" className="text-sm bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
              Pro Feature
            </Badge>
          </h1>
          <p className="text-secondary-500">Track all your client communications in one centralized dashboard.</p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-12 text-center">
            <div className="w-24 h-24 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock className="w-12 h-12 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-secondary-600 mb-4">Unlock Communication Tracking</h2>
            <p className="text-secondary-500 mb-8 max-w-md mx-auto">
              Keep track of all client interactions including emails, calls, meetings, and messages. 
              Never miss important communications with comprehensive activity logs.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-left">
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📧 Email Tracking</h3>
                <p className="text-sm text-secondary-500">Monitor all email communications with clients</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📞 Call Logs</h3>
                <p className="text-sm text-secondary-500">Track phone conversations and call history</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📅 Meeting Records</h3>
                <p className="text-sm text-secondary-500">Comprehensive meeting logs and follow-ups</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">🔔 Activity Timeline</h3>
                <p className="text-sm text-secondary-500">Chronological view of all client interactions</p>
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
          <MessageCircle className="w-8 h-8 text-blue-500" />
          Recent Communications
        </h1>
        <p className="text-secondary-500">Track all your client communications in one centralized dashboard.</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-secondary-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                  </div>
                  <div className="w-20 h-6 bg-secondary-200 rounded"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : communications.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <MessageCircle className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-secondary-600 mb-2">No Communications Yet</h2>
            <p className="text-secondary-500">
              Start communicating with your clients to see activity here.
            </p>
            <Button 
              onClick={() => window.location.href = '/clients'}
              className="mt-4 bg-primary-500 hover:bg-primary-600"
            >
              View Clients
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {communications.map((comm) => (
            <Card key={comm.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-secondary-100 rounded-full flex items-center justify-center">
                      {getTypeIcon(comm.type)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-secondary-600">{comm.subject}</h3>
                      <div className="flex items-center space-x-2 text-sm text-secondary-500">
                        <User className="w-3 h-3" />
                        <span>{comm.clientName}</span>
                        <Clock className="w-3 h-3 ml-2" />
                        <span>{comm.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge className={`text-xs ${getPriorityBadge(comm.priority)} border`}>
                      {comm.priority}
                    </Badge>
                    <Badge className={`text-xs ${getStatusBadge(comm.status)} border`}>
                      {comm.status}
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