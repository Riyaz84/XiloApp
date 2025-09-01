import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLanguage } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Bot, CheckCircle, Clock, Users, FileText, Settings, Target, TrendingUp } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import type { MeetingChecklist, Meeting } from '@shared/schema';

interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  category: string;
}

interface MeetingPreparationChecklistProps {
  meeting: Meeting;
}

const categoryIcons = {
  preparation: <FileText className="h-4 w-4" />,
  technical: <Settings className="h-4 w-4" />,
  logistics: <Clock className="h-4 w-4" />,
  strategy: <Target className="h-4 w-4" />,
  data: <TrendingUp className="h-4 w-4" />,
  sales: <Users className="h-4 w-4" />,
  research: <FileText className="h-4 w-4" />,
  'follow-up': <CheckCircle className="h-4 w-4" />,
  contingency: <Settings className="h-4 w-4" />
};

export function MeetingPreparationChecklist({ meeting }: MeetingPreparationChecklistProps) {
  const { t } = useLanguage();
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: checklists, isLoading } = useQuery({
    queryKey: ['/api/checklists/meeting', meeting.id],
    queryFn: () => fetch(`/api/checklists/meeting/${meeting.id}`).then(res => res.json())
  });

  const generateChecklistMutation = useMutation({
    mutationFn: async () => {
      setIsGenerating(true);
      return apiRequest('POST', `/api/checklists/generate/${meeting.id}`, {
        meetingType: meeting.type || 'general',
        clientInfo: meeting.notes,
        duration: 60 // Default duration
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/checklists/meeting', meeting.id] });
      setIsGenerating(false);
    },
    onError: () => {
      setIsGenerating(false);
    }
  });

  const updateItemMutation = useMutation({
    mutationFn: async ({ checklistId, itemIndex, completed }: { checklistId: string; itemIndex: number; completed: boolean }) => {
      return apiRequest('PATCH', `/api/checklists/${checklistId}/item/${itemIndex}`, { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/checklists/meeting', meeting.id] });
    }
  });

  const handleItemToggle = (checklistId: string, itemIndex: number, completed: boolean) => {
    updateItemMutation.mutate({ checklistId, itemIndex, completed });
  };

  const groupItemsByCategory = (items: ChecklistItem[]) => {
    const grouped = items.reduce((acc, item) => {
      const category = item.category;
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(item);
      return acc;
    }, {} as Record<string, ChecklistItem[]>);
    return grouped;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            {t('meetings.preparation.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!checklists || checklists.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            {t('meetings.preparation.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            {t('meetings.preparation.noChecklist')}
          </p>
          <Button 
            onClick={() => generateChecklistMutation.mutate()}
            disabled={isGenerating}
            className="w-full"
            data-testid="button-generate-checklist"
          >
            <Bot className="h-4 w-4 mr-2" />
            {isGenerating ? t('meetings.preparation.generating') : t('meetings.preparation.generateChecklist')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {checklists.map((checklist: MeetingChecklist) => {
        const items = checklist.items as ChecklistItem[];
        const groupedItems = groupItemsByCategory(items);
        
        return (
          <Card key={checklist.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  {checklist.title}
                </CardTitle>
                {checklist.aiGenerated && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Bot className="h-3 w-3" />
                    AI Generated
                  </Badge>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{checklist.completionPercentage}% {t('meetings.preparation.completed')}</span>
                  <span>{items.filter(item => item.completed).length} / {items.length} {t('meetings.preparation.items')}</span>
                </div>
                <Progress value={checklist.completionPercentage} className="h-2" />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {Object.entries(groupedItems).map(([category, categoryItems]) => (
                <div key={category} className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    {categoryIcons[category as keyof typeof categoryIcons] || <FileText className="h-4 w-4" />}
                    <span className="capitalize">{t(`meetings.preparation.categories.${category}`)}</span>
                  </div>
                  <div className="space-y-2 ml-6">
                    {categoryItems.map((item, itemIndex) => {
                      const globalIndex = items.findIndex(i => i.id === item.id);
                      return (
                        <div 
                          key={item.id} 
                          className="flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <Checkbox
                            checked={item.completed}
                            onCheckedChange={(checked) => 
                              handleItemToggle(checklist.id, globalIndex, checked as boolean)
                            }
                            data-testid={`checkbox-item-${globalIndex}`}
                          />
                          <span 
                            className={`flex-1 ${item.completed ? 'line-through text-muted-foreground' : ''}`}
                          >
                            {item.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <Separator />
                </div>
              ))}
              
              {checklist.completionPercentage === 100 && (
                <div className="flex items-center justify-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">{t('meetings.preparation.allComplete')}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}