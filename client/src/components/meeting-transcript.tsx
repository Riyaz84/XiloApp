import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Mic, Brain, CheckSquare, Clock, Download } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { Meeting } from "@shared/schema";

interface MeetingTranscriptProps {
  meeting: Meeting;
}

export function MeetingTranscript({ meeting }: MeetingTranscriptProps) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("summary");

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-green-100 text-green-800';
      case 'negative': return 'bg-red-100 text-red-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const speakingData = meeting.speakingTime as any || {};
  const keyPoints = meeting.keyPoints as string[] || [];
  const actionItems = meeting.actionItems as string[] || [];

  return (
    <Card className="bg-white border-secondary-200">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-secondary-600">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-500" />
            {t('transcription.title')}
          </div>
          <div className="flex items-center gap-2">
            {meeting.sentiment && (
              <Badge className={getSentimentColor(meeting.sentiment)}>
                {meeting.sentiment}
              </Badge>
            )}
            {meeting.engagementScore && (
              <Badge variant="outline">
                {meeting.engagementScore}% {t('transcription.engagement')}
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="summary" className="flex items-center gap-2">
              <Brain className="w-4 h-4" />
              Summary
            </TabsTrigger>
            <TabsTrigger value="transcript" className="flex items-center gap-2">
              <Mic className="w-4 h-4" />
              Transcript
            </TabsTrigger>
            <TabsTrigger value="points" className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4" />
              Key Points
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="space-y-4">
            {meeting.aiSummary ? (
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-700 mb-2 flex items-center gap-2">
                  <Brain className="w-4 h-4" />
                  {t('transcription.summary')}
                </h4>
                <p className="text-blue-600">{meeting.aiSummary}</p>
              </div>
            ) : (
              <div className="text-center py-8 text-secondary-500">
                <Brain className="w-12 h-12 mx-auto mb-2 text-secondary-300" />
                <p>AI summary will be generated after the meeting</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="transcript" className="space-y-4">
            {meeting.transcript ? (
              <ScrollArea className="h-96 w-full border border-secondary-200 rounded-lg p-4">
                <div className="whitespace-pre-wrap text-sm text-secondary-600">
                  {meeting.transcript}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-secondary-500">
                <Mic className="w-12 h-12 mx-auto mb-2 text-secondary-300" />
                <p>Transcript will be available after the meeting</p>
                <Button 
                  className="mt-4" 
                  variant="outline"
                  data-testid="button-start-recording"
                >
                  Start Recording
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="points" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-secondary-700 mb-3">
                  {t('transcription.keyPoints')}
                </h4>
                {keyPoints.length > 0 ? (
                  <ul className="space-y-2">
                    {keyPoints.map((point, index) => (
                      <li key={index} className="flex items-start gap-2 p-2 bg-blue-50 rounded">
                        <CheckSquare className="w-4 h-4 text-blue-500 mt-0.5" />
                        <span className="text-sm text-blue-700">{point}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-secondary-500 text-sm">No key points captured yet</p>
                )}
              </div>
              
              <div>
                <h4 className="font-semibold text-secondary-700 mb-3">
                  {t('transcription.actionItems')}
                </h4>
                {actionItems.length > 0 ? (
                  <ul className="space-y-2">
                    {actionItems.map((item, index) => (
                      <li key={index} className="flex items-start gap-2 p-2 bg-green-50 rounded">
                        <CheckSquare className="w-4 h-4 text-green-500 mt-0.5" />
                        <span className="text-sm text-green-700">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-secondary-500 text-sm">No action items identified yet</p>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            {Object.keys(speakingData).length > 0 ? (
              <div className="space-y-4">
                <h4 className="font-semibold text-secondary-700">
                  {t('transcription.speakingTime')}
                </h4>
                {Object.entries(speakingData).map(([speaker, time], index) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-secondary-50 rounded">
                    <span className="text-secondary-600">{speaker}</span>
                    <span className="font-medium text-secondary-700">
                      {formatTime(time as number)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-secondary-500">
                <Clock className="w-12 h-12 mx-auto mb-2 text-secondary-300" />
                <p>Speaking analytics will be available during the meeting</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}