import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SearchCopilot } from "@/components/search-copilot";
import { MeetingAnalytics } from "@/components/meeting-analytics";
import { MeetingRecommendations } from "@/components/meeting-recommendations";
import { EmailIntelligence } from "@/components/email-intelligence";
import { SentimentTracker } from "@/components/sentiment-tracker";
import { MeetingPlatformDashboard } from "@/components/meeting-platform-dashboard";
import { EnhancedMeetingAnalytics } from "@/components/enhanced-meeting-analytics";
import { Brain, Search, BarChart3, Lightbulb, Mail, Heart, Settings } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export default function AIInsights() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { t } = useLanguage();

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-secondary-100 sticky top-0 z-20">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-secondary-600 flex items-center gap-2">
                <Brain className="w-6 h-6 text-purple-500" />
                AI Insights
              </h2>
              <p className="text-secondary-400 text-sm">
                Advanced analytics and AI-powered insights for your meetings
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        <Tabs defaultValue="search" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="search" className="flex items-center gap-2">
              <Search className="w-4 h-4" />
              Search
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4" />
              Recommendations
            </TabsTrigger>
            <TabsTrigger value="email" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Email AI
            </TabsTrigger>
            <TabsTrigger value="sentiment" className="flex items-center gap-2">
              <Heart className="w-4 h-4" />
              Sentiment
            </TabsTrigger>
            <TabsTrigger value="integrations" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Platforms
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="space-y-6">
            <SearchCopilot />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <EnhancedMeetingAnalytics showRealTime={true} />
          </TabsContent>

          <TabsContent value="recommendations" className="space-y-6">
            <MeetingRecommendations />
          </TabsContent>

          <TabsContent value="email" className="space-y-6">
            <EmailIntelligence />
          </TabsContent>

          <TabsContent value="sentiment" className="space-y-6">
            <SentimentTracker meetingId="demo-meeting-1" isRecording={true} />
          </TabsContent>

          <TabsContent value="integrations" className="space-y-6">
            <MeetingPlatformDashboard userId="1" />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}