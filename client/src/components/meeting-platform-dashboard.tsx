import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Video, 
  Calendar, 
  Users, 
  TrendingUp, 
  Settings, 
  Zap,
  ExternalLink,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface PlatformIntegration {
  platform: 'google-meet' | 'microsoft-teams' | 'zoom';
  isConnected: boolean;
  webhookUrl?: string;
  lastSync?: Date;
  meetingsTracked: number;
  averageSentiment: number;
}

interface MeetingPlatformDashboardProps {
  userId?: string;
}

export function MeetingPlatformDashboard({ userId }: MeetingPlatformDashboardProps) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [autoTracking, setAutoTracking] = useState(true);

  // Mock data for platform integrations
  const platforms: PlatformIntegration[] = [
    {
      platform: 'google-meet',
      isConnected: false,
      webhookUrl: `${window.location.origin}/api/integrations/google-meet/webhook`,
      meetingsTracked: 0,
      averageSentiment: 0
    },
    {
      platform: 'microsoft-teams',
      isConnected: false,
      webhookUrl: `${window.location.origin}/api/integrations/teams/webhook`,
      meetingsTracked: 0,
      averageSentiment: 0
    },
    {
      platform: 'zoom',
      isConnected: false,
      webhookUrl: `${window.location.origin}/api/integrations/zoom/webhook`,
      meetingsTracked: 0,
      averageSentiment: 0
    }
  ];

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'google-meet': return <Video className="w-5 h-5 text-blue-500" />;
      case 'microsoft-teams': return <Users className="w-5 h-5 text-purple-500" />;
      case 'zoom': return <Video className="w-5 h-5 text-blue-600" />;
      default: return <Video className="w-5 h-5 text-secondary-500" />;
    }
  };

  const getPlatformName = (platform: string) => {
    switch (platform) {
      case 'google-meet': return 'Google Meet';
      case 'microsoft-teams': return 'Microsoft Teams';
      case 'zoom': return 'Zoom';
      default: return platform;
    }
  };

  const copyWebhookUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      // Show toast notification
    } catch (error) {
      console.error('Failed to copy webhook URL:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-secondary-700">Meeting Platform Integrations</h2>
          <p className="text-secondary-500 mt-1">
            Connect your meeting platforms to track sentiment and analytics automatically
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Label htmlFor="auto-tracking" className="text-sm text-secondary-600">
            Auto-tracking
          </Label>
          <Switch 
            id="auto-tracking"
            checked={autoTracking}
            onCheckedChange={setAutoTracking}
            data-testid="switch-auto-tracking"
          />
        </div>
      </div>

      {/* Platform Integration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {platforms.map((integration, index) => (
          <Card key={integration.platform} className="bg-white border-secondary-200">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getPlatformIcon(integration.platform)}
                  <span className="text-secondary-700">
                    {getPlatformName(integration.platform)}
                  </span>
                </div>
                {integration.isConnected ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-yellow-500" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Connection Status */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-secondary-600">Status</span>
                <Badge 
                  variant={integration.isConnected ? "default" : "secondary"}
                  className={integration.isConnected ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}
                >
                  {integration.isConnected ? "Connected" : "Not Connected"}
                </Badge>
              </div>

              {/* Webhook URL */}
              <div className="space-y-2">
                <Label className="text-sm text-secondary-600">Webhook URL</Label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs bg-secondary-50 p-2 rounded border text-secondary-600 truncate">
                    {integration.webhookUrl}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyWebhookUrl(integration.webhookUrl!)}
                    data-testid={`button-copy-webhook-${integration.platform}`}
                  >
                    <ExternalLink className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              {/* Platform Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-2 bg-blue-50 rounded">
                  <div className="text-lg font-bold text-blue-600">
                    {integration.meetingsTracked}
                  </div>
                  <div className="text-xs text-blue-500">Meetings</div>
                </div>
                <div className="text-center p-2 bg-green-50 rounded">
                  <div className="text-lg font-bold text-green-600">
                    {integration.averageSentiment}%
                  </div>
                  <div className="text-xs text-green-500">Avg Sentiment</div>
                </div>
              </div>

              {/* Setup Button */}
              <Button 
                variant={integration.isConnected ? "outline" : "default"}
                className="w-full"
                data-testid={`button-setup-${integration.platform}`}
              >
                {integration.isConnected ? "Configure" : "Setup Integration"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Integration Instructions */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-700">
            <Settings className="w-5 h-5" />
            Setup Instructions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                1
              </div>
              <div>
                <h5 className="font-medium text-blue-700">Configure Webhooks</h5>
                <p className="text-sm text-blue-600">
                  Copy the webhook URLs above and add them to your meeting platform's webhook settings
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                2
              </div>
              <div>
                <h5 className="font-medium text-blue-700">Enable Auto-Tracking</h5>
                <p className="text-sm text-blue-600">
                  Turn on auto-tracking to automatically analyze sentiment and engagement during meetings
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                3
              </div>
              <div>
                <h5 className="font-medium text-blue-700">View Analytics</h5>
                <p className="text-sm text-blue-600">
                  Access detailed sentiment trends and engagement metrics in the AI Insights section
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}