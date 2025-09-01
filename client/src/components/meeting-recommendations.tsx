import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, X, Lightbulb, Calendar, Users, TrendingUp, Clock } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface MeetingRecommendation {
  id: string;
  type: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'completed' | 'dismissed';
  aiGenerated: boolean;
  createdAt: string;
}

interface MeetingRecommendationsProps {
  meetingId?: string;
}

export function MeetingRecommendations({ meetingId }: MeetingRecommendationsProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: recommendations = [], isLoading } = useQuery<MeetingRecommendation[]>({
    queryKey: meetingId ? ["/api/recommendations/meeting", meetingId] : ["/api/recommendations"],
    retry: false,
  });

  const updateRecommendationMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PATCH", `/api/recommendations/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      if (meetingId) {
        queryClient.invalidateQueries({ queryKey: ["/api/recommendations/meeting", meetingId] });
      }
    },
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'preparation': return <Calendar className="w-4 h-4" />;
      case 'follow_up': return <CheckCircle className="w-4 h-4" />;
      case 'scheduling': return <Clock className="w-4 h-4" />;
      case 'improvement': return <TrendingUp className="w-4 h-4" />;
      default: return <Lightbulb className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeLabel = (type: string) => {
    return t(`recommendations.${type}`) || type;
  };

  const handleComplete = (id: string) => {
    updateRecommendationMutation.mutate({ id, status: 'completed' });
  };

  const handleDismiss = (id: string) => {
    updateRecommendationMutation.mutate({ id, status: 'dismissed' });
  };

  const pendingRecommendations = recommendations.filter(r => r.status === 'pending');

  if (isLoading) {
    return (
      <Card className="bg-white border-secondary-200">
        <CardContent className="p-6">
          <div className="text-center py-4 text-secondary-500">
            {t('common.loading')}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-secondary-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-secondary-600">
          <Lightbulb className="w-5 h-5 text-yellow-500" />
          {t('recommendations.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {pendingRecommendations.length === 0 ? (
          <div className="text-center py-8 text-secondary-500">
            <Lightbulb className="w-12 h-12 mx-auto mb-2 text-secondary-300" />
            <p>No recommendations available</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingRecommendations.map((recommendation) => (
              <div
                key={recommendation.id}
                className="p-4 border border-secondary-200 rounded-lg bg-secondary-25"
                data-testid={`recommendation-${recommendation.id}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {getTypeIcon(recommendation.type)}
                    <h4 className="font-medium text-secondary-700">
                      {recommendation.title}
                    </h4>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getPriorityColor(recommendation.priority)}>
                      {recommendation.priority}
                    </Badge>
                    {recommendation.aiGenerated && (
                      <Badge variant="outline" className="text-purple-600">
                        AI
                      </Badge>
                    )}
                  </div>
                </div>
                
                <p className="text-sm text-secondary-600 mb-3">
                  {recommendation.description}
                </p>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleComplete(recommendation.id)}
                    disabled={updateRecommendationMutation.isPending}
                    data-testid={`button-complete-${recommendation.id}`}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDismiss(recommendation.id)}
                    disabled={updateRecommendationMutation.isPending}
                    data-testid={`button-dismiss-${recommendation.id}`}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}