import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart3, 
  Clock, 
  Users, 
  TrendingUp, 
  Brain, 
  Heart,
  Video,
  Mic,
  Eye,
  Activity
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface EnhancedMeetingAnalytics {
  totalMeetingTime: number;
  averageEngagement: number;
  sentimentBreakdown: {
    positive: number;
    neutral: number;
    negative: number;
  };
  platformBreakdown: {
    googleMeet: number;
    teams: number;
    zoom: number;
    inApp: number;
  };
  speakingTimeData: Array<{
    participant: string;
    percentage: number;
    minutes: number;
    sentiment: string;
  }>;
  meetingTrends: Array<{
    date: string;
    count: number;
    avgEngagement: number;
    avgSentiment: number;
  }>;
  realTimeMetrics: {
    currentMoodTrend: string;
    engagementLevel: number;
    activeSpeakers: number;
    emotionalIntensity: number;
  };
}

interface EnhancedMeetingAnalyticsProps {
  meetingId?: string;
  showRealTime?: boolean;
}

export function EnhancedMeetingAnalytics({ meetingId, showRealTime = false }: EnhancedMeetingAnalyticsProps) {
  const { t } = useLanguage();
  
  // Mock enhanced analytics data
  const analytics: EnhancedMeetingAnalytics = {
    totalMeetingTime: 450,
    averageEngagement: 87,
    sentimentBreakdown: {
      positive: 65,
      neutral: 25,
      negative: 10
    },
    platformBreakdown: {
      googleMeet: 45,
      teams: 30,
      zoom: 20,
      inApp: 5
    },
    speakingTimeData: [
      { participant: "John Doe", percentage: 35, minutes: 21, sentiment: "positive" },
      { participant: "Jane Smith", percentage: 28, minutes: 17, sentiment: "positive" },
      { participant: "Mike Johnson", percentage: 22, minutes: 13, sentiment: "neutral" },
      { participant: "Sarah Wilson", percentage: 15, minutes: 9, sentiment: "negative" }
    ],
    meetingTrends: [
      { date: "2025-09-01", count: 8, avgEngagement: 89, avgSentiment: 72 },
      { date: "2025-08-31", count: 6, avgEngagement: 85, avgSentiment: 68 },
      { date: "2025-08-30", count: 7, avgEngagement: 91, avgSentiment: 75 },
      { date: "2025-08-29", count: 5, avgEngagement: 83, avgSentiment: 70 },
      { date: "2025-08-28", count: 9, avgEngagement: 88, avgSentiment: 74 }
    ],
    realTimeMetrics: {
      currentMoodTrend: "positive",
      engagementLevel: 92,
      activeSpeakers: 3,
      emotionalIntensity: 78
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-green-100 text-green-700';
      case 'negative': return 'bg-red-100 text-red-700';
      default: return 'bg-yellow-100 text-yellow-700';
    }
  };

  const getPlatformColor = (platform: string) => {
    switch (platform) {
      case 'googleMeet': return 'bg-blue-100 text-blue-700';
      case 'teams': return 'bg-purple-100 text-purple-700';
      case 'zoom': return 'bg-indigo-100 text-indigo-700';
      default: return 'bg-secondary-100 text-secondary-700';
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sentiment">Sentiment</TabsTrigger>
          <TabsTrigger value="platforms">Platforms</TabsTrigger>
          <TabsTrigger value="realtime">Real-time</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-4 text-center">
                <Clock className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-600">
                  {Math.round(analytics.totalMeetingTime / 60)}h
                </div>
                <div className="text-sm text-blue-500">Total Time</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
              <CardContent className="p-4 text-center">
                <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-600">
                  {analytics.averageEngagement}%
                </div>
                <div className="text-sm text-green-500">Engagement</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-4 text-center">
                <Users className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-purple-600">
                  {analytics.speakingTimeData.length}
                </div>
                <div className="text-sm text-purple-500">Participants</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-r from-pink-50 to-pink-100 border-pink-200">
              <CardContent className="p-4 text-center">
                <Heart className="w-8 h-8 text-pink-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-pink-600">
                  {analytics.sentimentBreakdown.positive}%
                </div>
                <div className="text-sm text-pink-500">Positive</div>
              </CardContent>
            </Card>
          </div>

          {/* Speaking Time with Sentiment */}
          <Card className="bg-white border-secondary-200">
            <CardHeader>
              <CardTitle className="text-secondary-600">Speaking Time & Sentiment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {analytics.speakingTimeData.map((speaker, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-secondary-600 font-medium">{speaker.participant}</span>
                      <Badge className={getSentimentColor(speaker.sentiment)}>
                        {speaker.sentiment}
                      </Badge>
                    </div>
                    <span className="text-secondary-500 text-sm">
                      {speaker.minutes}m ({speaker.percentage}%)
                    </span>
                  </div>
                  <Progress 
                    value={speaker.percentage} 
                    className="h-2"
                    data-testid={`progress-speaker-${index}`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sentiment Tab */}
        <TabsContent value="sentiment" className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-green-600">
                  {analytics.sentimentBreakdown.positive}%
                </div>
                <div className="text-sm text-green-500">Positive Sentiment</div>
              </CardContent>
            </Card>
            
            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-yellow-600">
                  {analytics.sentimentBreakdown.neutral}%
                </div>
                <div className="text-sm text-yellow-500">Neutral Sentiment</div>
              </CardContent>
            </Card>
            
            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-red-600">
                  {analytics.sentimentBreakdown.negative}%
                </div>
                <div className="text-sm text-red-500">Negative Sentiment</div>
              </CardContent>
            </Card>
          </div>

          {/* Sentiment Trends */}
          <Card className="bg-white border-secondary-200">
            <CardHeader>
              <CardTitle className="text-secondary-600">Sentiment Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.meetingTrends.map((trend, index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-secondary-50 rounded-lg">
                    <span className="text-secondary-600 font-medium">{trend.date}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-secondary-500">{trend.count} meetings</span>
                      <Badge className="bg-blue-100 text-blue-700">
                        {trend.avgEngagement}% engagement
                      </Badge>
                      <Badge className="bg-green-100 text-green-700">
                        {trend.avgSentiment}% positive
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Platforms Tab */}
        <TabsContent value="platforms" className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4 text-center">
                <Video className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-600">
                  {analytics.platformBreakdown.googleMeet}%
                </div>
                <div className="text-sm text-blue-500">Google Meet</div>
              </CardContent>
            </Card>
            
            <Card className="bg-purple-50 border-purple-200">
              <CardContent className="p-4 text-center">
                <Users className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-purple-600">
                  {analytics.platformBreakdown.teams}%
                </div>
                <div className="text-sm text-purple-500">Teams</div>
              </CardContent>
            </Card>
            
            <Card className="bg-indigo-50 border-indigo-200">
              <CardContent className="p-4 text-center">
                <Video className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-indigo-600">
                  {analytics.platformBreakdown.zoom}%
                </div>
                <div className="text-sm text-indigo-500">Zoom</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gray-50 border-gray-200">
              <CardContent className="p-4 text-center">
                <Mic className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-600">
                  {analytics.platformBreakdown.inApp}%
                </div>
                <div className="text-sm text-gray-500">In-App</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Real-time Tab */}
        {showRealTime && (
          <TabsContent value="realtime" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
                <CardContent className="p-4 text-center">
                  <Heart className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-green-600 capitalize">
                    {analytics.realTimeMetrics.currentMoodTrend}
                  </div>
                  <div className="text-sm text-green-500">Current Mood</div>
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
                <CardContent className="p-4 text-center">
                  <Eye className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-blue-600">
                    {analytics.realTimeMetrics.engagementLevel}%
                  </div>
                  <div className="text-sm text-blue-500">Live Engagement</div>
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
                <CardContent className="p-4 text-center">
                  <Mic className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-purple-600">
                    {analytics.realTimeMetrics.activeSpeakers}
                  </div>
                  <div className="text-sm text-purple-500">Active Speakers</div>
                </CardContent>
              </Card>
              
              <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
                <CardContent className="p-4 text-center">
                  <Activity className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-orange-600">
                    {analytics.realTimeMetrics.emotionalIntensity}%
                  </div>
                  <div className="text-sm text-orange-500">Intensity</div>
                </CardContent>
              </Card>
            </div>

            {/* Real-time Alerts */}
            <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
              <CardHeader>
                <CardTitle className="text-yellow-700 flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Live Meeting Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-green-100 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-green-700 text-sm">High engagement detected - participants are actively contributing</span>
                </div>
                <div className="flex items-center gap-2 p-3 bg-blue-100 rounded-lg">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-blue-700 text-sm">Positive sentiment trending - good meeting flow</span>
                </div>
                <div className="flex items-center gap-2 p-3 bg-yellow-100 rounded-lg">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                  <span className="text-yellow-700 text-sm">Speaker balance optimal - everyone participating</span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}