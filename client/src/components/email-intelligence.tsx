import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Mail, Brain, Send, MessageSquare, CheckCircle, Clock } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import type { EmailThread } from "@shared/schema";

interface EmailIntelligenceProps {
  className?: string;
}

export function EmailIntelligence({ className }: EmailIntelligenceProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedThread, setSelectedThread] = useState<EmailThread | null>(null);
  const [replyText, setReplyText] = useState("");

  const { data: emailThreads = [], isLoading } = useQuery<EmailThread[]>({
    queryKey: ["/api/email-threads"],
    retry: false,
  });

  const { data: smartReplyData, isLoading: smartReplyLoading } = useQuery({
    queryKey: ["/api/email-threads/smart-reply", selectedThread?.id],
    enabled: !!selectedThread,
    retry: false,
  });

  const getUrgencyColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className={`bg-white border-secondary-200 ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-secondary-600">
          <Mail className="w-5 h-5 text-blue-500" />
          {t('email.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Email Thread List */}
          <div>
            <h4 className="font-semibold text-secondary-700 mb-3">Recent Email Threads</h4>
            
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="p-3 border border-secondary-200 rounded-lg animate-pulse">
                    <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : emailThreads.length === 0 ? (
              <div className="text-center py-8 text-secondary-500">
                <Mail className="w-12 h-12 mx-auto mb-2 text-secondary-300" />
                <p>No email threads found</p>
                <Button className="mt-4" variant="outline" data-testid="button-connect-email">
                  Connect Email
                </Button>
              </div>
            ) : (
              <ScrollArea className="h-80">
                <div className="space-y-3">
                  {emailThreads.map((thread) => (
                    <div
                      key={thread.id}
                      onClick={() => setSelectedThread(thread)}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors hover:bg-secondary-50 ${
                        selectedThread?.id === thread.id ? 'border-blue-500 bg-blue-50' : 'border-secondary-200'
                      }`}
                      data-testid={`email-thread-${thread.id}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h5 className="font-medium text-secondary-700 line-clamp-1">
                          {thread.subject}
                        </h5>
                        <Badge variant="outline" className="text-xs">
                          {(thread.participants as string[]).length} people
                        </Badge>
                      </div>
                      <p className="text-sm text-secondary-500 line-clamp-2">
                        {thread.aiSummary || "No summary available"}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Clock className="w-3 h-3 text-secondary-400" />
                        <span className="text-xs text-secondary-400">
                          {formatDate(thread.updatedAt || thread.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Thread Details & Smart Reply */}
          <div>
            {selectedThread ? (
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-secondary-700 mb-2">{t('email.threadSummary')}</h4>
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-700">
                      {selectedThread.aiSummary || "Generating AI summary..."}
                    </p>
                  </div>
                </div>

                {/* Key Decisions */}
                {selectedThread.keyDecisions && (
                  <div>
                    <h4 className="font-semibold text-secondary-700 mb-2">{t('email.keyDecisions')}</h4>
                    <ul className="space-y-1">
                      {Array.isArray(selectedThread.keyDecisions) && (selectedThread.keyDecisions as string[]).map((decision, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                          <span className="text-secondary-600">{decision}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Next Steps */}
                {selectedThread.nextSteps && (
                  <div>
                    <h4 className="font-semibold text-secondary-700 mb-2">{t('email.nextSteps')}</h4>
                    <ul className="space-y-1">
                      {Array.isArray(selectedThread.nextSteps) && (selectedThread.nextSteps as string[]).map((step, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <Clock className="w-4 h-4 text-yellow-500 mt-0.5" />
                          <span className="text-secondary-600">{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Smart Reply */}
                <div>
                  <h4 className="font-semibold text-secondary-700 mb-2 flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-500" />
                    {t('email.smartReply')}
                  </h4>
                  
                  {smartReplyLoading ? (
                    <div className="p-3 bg-secondary-50 rounded-lg">
                      <p className="text-sm text-secondary-500">Generating smart reply suggestions...</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Suggested replies */}
                      <div className="space-y-2">
                        <p className="text-sm text-secondary-600">Suggested responses:</p>
                        {[
                          "Thank you for the update. I'll review the documents and get back to you by Friday.",
                          "Great progress! Let's schedule a follow-up meeting next week to discuss next steps.",
                          "I appreciate the detailed breakdown. Could you clarify the timeline for implementation?"
                        ].map((suggestion, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            className="h-auto p-2 text-left justify-start w-full"
                            onClick={() => setReplyText(suggestion)}
                            data-testid={`smart-reply-${index}`}
                          >
                            <MessageSquare className="w-3 h-3 mr-2 flex-shrink-0" />
                            <span className="text-xs line-clamp-2">{suggestion}</span>
                          </Button>
                        ))}
                      </div>
                      
                      {/* Reply Composer */}
                      <div className="space-y-2">
                        <Textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write your reply..."
                          className="min-h-24"
                          data-testid="textarea-reply"
                        />
                        <Button 
                          className="w-full"
                          disabled={!replyText.trim()}
                          data-testid="button-send-reply"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          Send Reply
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-secondary-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-2 text-secondary-300" />
                <p>Select an email thread to view details and smart replies</p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}