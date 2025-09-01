import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, Heart, Frown, Smile, Meh, Play, Pause, Zap } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface SentimentData {
  sentiment: {
    score: number;
    comparative: number;
    label: 'positive' | 'neutral' | 'negative';
    positive: string[];
    negative: string[];
  };
  entities: {
    topics: string[];
    people: string[];
  };
  wordCount: number;
  confidence: number;
}

interface SentimentTrackerProps {
  meetingId: string;
  isRecording?: boolean;
}

export function SentimentTracker({ meetingId, isRecording = false }: SentimentTrackerProps) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [liveText, setLiveText] = useState("");
  const [isTrackingLive, setIsTrackingLive] = useState(false);
  const [autoStarted, setAutoStarted] = useState(false);
  const [sentimentHistory, setSentimentHistory] = useState<Array<{
    timestamp: Date;
    sentiment: string;
    score: number;
  }>>([]);

  // Get current meeting sentiment data
  const { data: currentSentiment } = useQuery<SentimentData>({
    queryKey: ["/api/integrations/analytics", meetingId],
    enabled: !!meetingId,
    retry: false,
  });

  // Sentiment analysis mutation
  const analyzeSentiment = useMutation({
    mutationFn: async (text: string) => {
      const response = await apiRequest("POST", `/api/integrations/analyze-sentiment`, { text, meetingId });
      return response.json();
    },
    onSuccess: (data: any) => {
      // Add to sentiment history
      setSentimentHistory(prev => [...prev, {
        timestamp: new Date(),
        sentiment: data.analysis.sentiment.label,
        score: data.analysis.sentiment.score
      }].slice(-20)); // Keep last 20 entries
      
      // Invalidate analytics cache
      queryClient.invalidateQueries({ queryKey: ["/api/integrations/analytics", meetingId] });
    }
  });

  // Listen for auto-start sentiment tracking event from video call
  useEffect(() => {
    const handleAutoStart = (event: any) => {
      const { meetingId: eventMeetingId, callDuration, timestamp } = event.detail;
      
      if (eventMeetingId === meetingId && !isTrackingLive) {
        setIsTrackingLive(true);
        setAutoStarted(true);
        setLiveText(`Auto-started sentiment tracking after ${Math.floor(callDuration / 60)} minutes of call time. Meeting transcript will appear here...`);
        
        // Add initial entry to sentiment history
        setSentimentHistory(prev => [...prev, {
          timestamp: new Date(),
          sentiment: 'neutral',
          score: 0
        }]);
      }
    };

    window.addEventListener('autoStartSentimentTracking', handleAutoStart);
    
    return () => {
      window.removeEventListener('autoStartSentimentTracking', handleAutoStart);
    };
  }, [meetingId, isTrackingLive]);

  // Auto-analyze sentiment when live text changes
  useEffect(() => {
    if (isTrackingLive && liveText.trim().length > 10) {
      const delayedAnalysis = setTimeout(() => {
        analyzeSentiment.mutate(liveText);
      }, 2000);
      
      return () => clearTimeout(delayedAnalysis);
    }
  }, [liveText, isTrackingLive]);

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return <Smile className="w-4 h-4 text-green-500" />;
      case 'negative': return <Frown className="w-4 h-4 text-red-500" />;
      default: return <Meh className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-green-100 text-green-700 border-green-200';
      case 'negative': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Sentiment Tracking */}
      <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-purple-700">
            <Heart className="w-5 h-5" />
            Live Sentiment Tracking
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Button
              variant={isTrackingLive ? "default" : "outline"}
              size="sm"
              onClick={() => setIsTrackingLive(!isTrackingLive)}
              data-testid="button-toggle-sentiment-tracking"
            >
              {isTrackingLive ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
              {isTrackingLive ? "Stop Tracking" : "Start Tracking"}
            </Button>
            {isRecording && (
              <Badge variant="secondary" className="bg-red-100 text-red-700">
                Recording Active
              </Badge>
            )}
            {autoStarted && (
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                Auto-Started (4min)
              </Badge>
            )}
          </div>

          {isTrackingLive && (
            <div className="space-y-3">
              <textarea
                placeholder="Live meeting transcript will appear here..."
                value={liveText}
                onChange={(e) => setLiveText(e.target.value)}
                className="w-full h-24 p-3 border border-purple-200 rounded-lg resize-none text-sm"
                data-testid="textarea-live-transcript"
              />
              
              {currentSentiment && (
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-purple-600">Current Mood:</span>
                  <Badge className={getSentimentColor(currentSentiment.sentiment.label)}>
                    {getSentimentIcon(currentSentiment.sentiment.label)}
                    <span className="ml-1 capitalize">{currentSentiment.sentiment.label}</span>
                  </Badge>
                  <Progress 
                    value={currentSentiment.confidence} 
                    className="flex-1 h-2" 
                    data-testid="progress-sentiment-confidence"
                  />
                  <span className="text-xs text-purple-500">{Math.round(currentSentiment.confidence)}%</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sentiment Analytics */}
      {currentSentiment && (
        <Card className="bg-white border-secondary-200">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-secondary-600">
              <Brain className="w-5 h-5 text-blue-500" />
              Sentiment Analytics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Overall Sentiment Score */}
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <Smile className="w-6 h-6 text-green-500 mx-auto mb-2" />
                <div className="text-lg font-bold text-green-600">
                  {currentSentiment.sentiment.positive.length}
                </div>
                <div className="text-xs text-green-500">Positive Words</div>
              </div>
              
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <Frown className="w-6 h-6 text-red-500 mx-auto mb-2" />
                <div className="text-lg font-bold text-red-600">
                  {currentSentiment.sentiment.negative.length}
                </div>
                <div className="text-xs text-red-500">Negative Words</div>
              </div>
              
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <Zap className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                <div className="text-lg font-bold text-blue-600">
                  {currentSentiment.sentiment.score}
                </div>
                <div className="text-xs text-blue-500">Sentiment Score</div>
              </div>
            </div>

            {/* Topics and People Mentioned */}
            {(currentSentiment.entities.topics.length > 0 || currentSentiment.entities.people.length > 0) && (
              <div className="space-y-3">
                {currentSentiment.entities.topics.length > 0 && (
                  <div>
                    <h5 className="text-sm font-medium text-secondary-600 mb-2">Key Topics</h5>
                    <div className="flex flex-wrap gap-1">
                      {currentSentiment.entities.topics.slice(0, 10).map((topic, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {currentSentiment.entities.people.length > 0 && (
                  <div>
                    <h5 className="text-sm font-medium text-secondary-600 mb-2">People Mentioned</h5>
                    <div className="flex flex-wrap gap-1">
                      {currentSentiment.entities.people.slice(0, 8).map((person, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {person}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Sentiment Timeline */}
            {sentimentHistory.length > 0 && (
              <div>
                <h5 className="text-sm font-medium text-secondary-600 mb-3">Sentiment Timeline</h5>
                <div className="space-y-2">
                  {sentimentHistory.slice(-5).map((entry, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-secondary-50 rounded">
                      <div className="flex items-center gap-2">
                        {getSentimentIcon(entry.sentiment)}
                        <span className="text-sm text-secondary-600">
                          {entry.timestamp.toLocaleTimeString()}
                        </span>
                      </div>
                      <Badge className={getSentimentColor(entry.sentiment)}>
                        {entry.sentiment} ({entry.score > 0 ? '+' : ''}{entry.score})
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}