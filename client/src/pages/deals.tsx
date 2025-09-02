import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp, DollarSign, Calendar, User, Target, CreditCard, Lock, Building } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface Deal {
  id: string;
  title: string;
  clientName: string;
  value: number;
  stage: 'prospecting' | 'qualification' | 'proposal' | 'negotiation' | 'closed-won' | 'closed-lost';
  probability: number;
  expectedCloseDate: string;
  lastActivity: string;
  notes: string;
}

export default function Deals() {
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

  // Fetch deals data (only if pro)
  const { data: deals = [], isLoading } = useQuery<Deal[]>({
    queryKey: ["/api/crm/deals"],
    enabled: isPro && isAuthenticated,
    retry: false,
  });

  const getStageBadge = (stage: string) => {
    const styles = {
      prospecting: "bg-blue-100 text-blue-800 border-blue-200",
      qualification: "bg-purple-100 text-purple-800 border-purple-200",
      proposal: "bg-yellow-100 text-yellow-800 border-yellow-200",
      negotiation: "bg-orange-100 text-orange-800 border-orange-200",
      'closed-won': "bg-green-100 text-green-800 border-green-200",
      'closed-lost': "bg-red-100 text-red-800 border-red-200"
    };
    return styles[stage as keyof typeof styles] || styles.prospecting;
  };

  const getProbabilityColor = (probability: number) => {
    if (probability >= 80) return "text-green-600";
    if (probability >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (!isPro) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary-600 mb-2 flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-green-500" />
            Active Deals
            <Badge variant="outline" className="text-sm bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
              Pro Feature
            </Badge>
          </h1>
          <p className="text-secondary-500">Manage your sales pipeline and track deal progress with advanced CRM tools.</p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-12 text-center">
            <div className="w-24 h-24 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock className="w-12 h-12 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-secondary-600 mb-4">Unlock Deal Management</h2>
            <p className="text-secondary-500 mb-8 max-w-md mx-auto">
              Track your sales pipeline, manage deal stages, forecast revenue, and analyze performance 
              with comprehensive deal management tools designed for growing businesses.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-left">
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📊 Pipeline Management</h3>
                <p className="text-sm text-secondary-500">Visual pipeline with customizable deal stages</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">💰 Revenue Forecasting</h3>
                <p className="text-sm text-secondary-500">Predict revenue based on deal probability</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📈 Performance Analytics</h3>
                <p className="text-sm text-secondary-500">Track conversion rates and sales metrics</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">⏰ Activity Tracking</h3>
                <p className="text-sm text-secondary-500">Monitor deal progress and follow-up activities</p>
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
          <TrendingUp className="w-8 h-8 text-green-500" />
          Active Deals
        </h1>
        <p className="text-secondary-500">Manage your sales pipeline and track deal progress with advanced CRM tools.</p>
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
      ) : deals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <TrendingUp className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-secondary-600 mb-2">No Active Deals</h2>
            <p className="text-secondary-500">
              Start tracking your sales opportunities by creating your first deal.
            </p>
            <Button 
              onClick={() => window.location.href = '/clients'}
              className="mt-4 bg-primary-500 hover:bg-primary-600"
            >
              Create Deal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {deals.map((deal) => (
            <Card key={deal.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-secondary-600">{deal.title}</CardTitle>
                  <Badge className={`text-xs ${getStageBadge(deal.stage)} border`}>
                    {deal.stage.replace('-', ' ')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      <span className="font-bold text-lg text-secondary-600">
                        {formatCurrency(deal.value)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Target className="w-4 h-4" />
                      <span className={`text-sm font-medium ${getProbabilityColor(deal.probability)}`}>
                        {deal.probability}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-sm text-secondary-500">
                    <Building className="w-3 h-3" />
                    <span>{deal.clientName}</span>
                  </div>

                  <div className="flex items-center space-x-2 text-sm text-secondary-500">
                    <Calendar className="w-3 h-3" />
                    <span>Close: {deal.expectedCloseDate}</span>
                  </div>

                  <div className="text-sm text-secondary-600">
                    <p className="line-clamp-2">{deal.notes}</p>
                  </div>

                  <div className="text-xs text-secondary-400">
                    Last activity: {deal.lastActivity}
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