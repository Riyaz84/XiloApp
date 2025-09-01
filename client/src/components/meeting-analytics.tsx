import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Clock, Users, TrendingUp, Brain, Zap } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface MeetingAnalytics {
  totalMeetingTime: number;
  averageEngagement: number;
  sentimentBreakdown: {
    positive: number;
    neutral: number;
    negative: number;
  };
  speakingTimeData: Array<{
    participant: string;
    percentage: number;
    minutes: number;
  }>;
  meetingTrends: Array<{
    date: string;
    count: number;
    avgEngagement: number;
  }>;
}

interface MeetingAnalyticsProps {
  meetingId?: string;
}

export function MeetingAnalytics({ meetingId }: MeetingAnalyticsProps) {
  const { t } = useLanguage();
  
  const { data: analytics, isLoading } = useQuery<MeetingAnalytics>({
    queryKey: meetingId ? ["/api/analytics/meeting", meetingId] : ["/api/analytics/dashboard"],
    retry: false,
  });

  if (isLoading) {
    return (
      <Card className="bg-white border-secondary-200">
        <CardContent className="p-6">
          <div className="text-center py-8 text-secondary-500">
            {t('common.loading')}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) {
    return null;
  }

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'text-green-600 bg-green-100';
      case 'negative': return 'text-red-600 bg-red-100';
      default: return 'text-yellow-600 bg-yellow-100';
    }
  };

  return (
    <Card className="bg-white border-secondary-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-secondary-600">
          <BarChart3 className="w-5 h-5 text-purple-500" />
          {t('analytics.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <Clock className="w-8 h-8 text-blue-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-blue-600">
              {Math.round(analytics.totalMeetingTime / 60)}h
            </div>
            <div className="text-sm text-blue-500">{t('analytics.totalTime')}</div>
          </div>
          
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-green-600">
              {analytics.averageEngagement}%
            </div>
            <div className="text-sm text-green-500">{t('analytics.averageEngagement')}</div>
          </div>
          
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <Users className="w-8 h-8 text-purple-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-purple-600">
              {analytics.speakingTimeData.length}
            </div>
            <div className="text-sm text-purple-500">Participants</div>
          </div>
          
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <Brain className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-yellow-600">
              AI
            </div>
            <div className="text-sm text-yellow-500">Insights</div>
          </div>
        </div>

        {/* Speaking Time Breakdown */}
        {analytics.speakingTimeData.length > 0 && (
          <div>
            <h4 className="font-semibold text-secondary-700 mb-3">{t('transcription.speakingTime')}</h4>
            <div className="space-y-3">
              {analytics.speakingTimeData.map((speaker, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-secondary-600">{speaker.participant}</span>
                    <span className="text-secondary-500">
                      {speaker.minutes}m ({speaker.percentage}%)
                    </span>
                  </div>
                  <Progress 
                    value={speaker.percentage} 
                    className="h-2"
                    data-testid={`progress-speaking-${index}`}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sentiment Analysis */}
        <div>
          <h4 className="font-semibold text-secondary-700 mb-3">Meeting Sentiment</h4>
          <div className="flex gap-2">
            <Badge className={getSentimentColor('positive')}>
              Positive: {analytics.sentimentBreakdown.positive}%
            </Badge>
            <Badge className={getSentimentColor('neutral')}>
              Neutral: {analytics.sentimentBreakdown.neutral}%
            </Badge>
            <Badge className={getSentimentColor('negative')}>
              Negative: {analytics.sentimentBreakdown.negative}%
            </Badge>
          </div>
        </div>

        {/* Meeting Trends */}
        {analytics.meetingTrends.length > 0 && (
          <div>
            <h4 className="font-semibold text-secondary-700 mb-3">{t('analytics.meetingTrends')}</h4>
            <div className="space-y-2">
              {analytics.meetingTrends.slice(0, 5).map((trend, index) => (
                <div key={index} className="flex justify-between items-center p-2 bg-secondary-50 rounded">
                  <span className="text-sm text-secondary-600">{trend.date}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-secondary-500">{trend.count} meetings</span>
                    <Badge variant="outline" className="text-xs">
                      {trend.avgEngagement}% engagement
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}