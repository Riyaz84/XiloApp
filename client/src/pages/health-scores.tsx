import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, TrendingUp, TrendingDown, Activity, CreditCard, Lock } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface HealthScore {
  id: string;
  clientName: string;
  score: number;
  trend: 'up' | 'down' | 'stable';
  lastContact: string;
  totalMeetings: number;
  responseRate: number;
  engagement: 'high' | 'medium' | 'low';
}

export default function HealthScores() {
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

  // Fetch health scores data (only if pro)
  const { data: healthScores = [], isLoading } = useQuery<HealthScore[]>({
    queryKey: ["/api/crm/health-scores"],
    enabled: isPro && isAuthenticated,
    retry: false,
  });

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-50 border-green-200";
    if (score >= 60) return "text-yellow-600 bg-yellow-50 border-yellow-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      default:
        return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getEngagementBadge = (engagement: 'high' | 'medium' | 'low') => {
    const styles = {
      high: "bg-green-100 text-green-800 border-green-200",
      medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
      low: "bg-red-100 text-red-800 border-red-200"
    };
    return styles[engagement];
  };

  if (!isPro) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary-600 mb-2 flex items-center gap-3">
            <Heart className="w-8 h-8 text-red-500" />
            Client Health Scores
            <Badge variant="outline" className="text-sm bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
              Pro Feature
            </Badge>
          </h1>
          <p className="text-secondary-500">Monitor and analyze your client relationship health with advanced scoring algorithms.</p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-12 text-center">
            <div className="w-24 h-24 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock className="w-12 h-12 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-secondary-600 mb-4">Unlock Client Health Scores</h2>
            <p className="text-secondary-500 mb-8 max-w-md mx-auto">
              Get detailed insights into your client relationships with AI-powered health scoring. Track engagement, 
              response rates, meeting frequency, and more to proactively manage your client portfolio.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-left">
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">🎯 Health Scoring</h3>
                <p className="text-sm text-secondary-500">AI-powered algorithms analyze client behavior and engagement</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📈 Trend Analysis</h3>
                <p className="text-sm text-secondary-500">Track relationship health trends over time</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">⚠️ Risk Alerts</h3>
                <p className="text-sm text-secondary-500">Get notified when client relationships need attention</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📊 Engagement Metrics</h3>
                <p className="text-sm text-secondary-500">Detailed analytics on response rates and interaction quality</p>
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
          <Heart className="w-8 h-8 text-red-500" />
          Client Health Scores
        </h1>
        <p className="text-secondary-500">Monitor and analyze your client relationship health with advanced scoring algorithms.</p>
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
      ) : healthScores.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Heart className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-secondary-600 mb-2">No Health Scores Available</h2>
            <p className="text-secondary-500">
              Add clients and start scheduling meetings to generate health scores.
            </p>
            <Button 
              onClick={() => window.location.href = '/clients'}
              className="mt-4 bg-primary-500 hover:bg-primary-600"
            >
              Add Clients
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {healthScores.map((client) => (
            <Card key={client.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-secondary-600">{client.clientName}</CardTitle>
                  {getTrendIcon(client.trend)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-secondary-500">Health Score</span>
                    <Badge className={`font-bold ${getScoreColor(client.score)} border`}>
                      {client.score}%
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-secondary-500">Last Contact:</span>
                      <span className="text-secondary-600">{client.lastContact}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-500">Total Meetings:</span>
                      <span className="text-secondary-600">{client.totalMeetings}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-500">Response Rate:</span>
                      <span className="text-secondary-600">{client.responseRate}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary-500">Engagement:</span>
                      <Badge className={`text-xs ${getEngagementBadge(client.engagement)} border`}>
                        {client.engagement}
                      </Badge>
                    </div>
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