import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Search, Calendar, Clock, Edit, Trash2, MapPin, Video, Brain, FileText, BarChart3, Phone, Share2, Mail, Send } from "lucide-react";
import MeetingForm from "@/components/meeting-form";
import VideoCall from "@/components/video-call";
import { MeetingTranscript } from "@/components/meeting-transcript";
import { MeetingAnalytics } from "@/components/meeting-analytics";
import { MeetingRecommendations } from "@/components/meeting-recommendations";
import { MeetingPreparationChecklist } from "@/components/meeting-preparation-checklist";
import type { MeetingWithClient } from "@shared/schema";
import { useLanguage } from "@/lib/i18n";
import { ChatbotWidget } from "@/components/chatbot";

export default function Meetings() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<MeetingWithClient | null>(null);
  const [activeVideoCall, setActiveVideoCall] = useState<{
    roomId: string;
    meetingId: string;
    audioOnly?: boolean;
    pinCode?: string;
    isOrganizer: boolean;
  } | null>(null);
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingWithClient | null>(null);
  const [emailDialog, setEmailDialog] = useState<{
    isOpen: boolean;
    meeting: MeetingWithClient | null;
  }>({ isOpen: false, meeting: null });
  const [emailForm, setEmailForm] = useState({
    to: '',
    subject: '',
    message: ''
  });

  // Inline editing states
  const [editingField, setEditingField] = useState<{
    meetingId: string;
    field: string;
    value: string;
  } | null>(null);

  const { data: meetings = [], isLoading } = useQuery<MeetingWithClient[]>({
    queryKey: ["/api/meetings"],
    retry: false,
  });

  const deleteMutation = useMutation({
    mutationFn: async (meetingId: string) => {
      await apiRequest("DELETE", `/api/meetings/${meetingId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/stats"] });
      toast({
        title: t('meetings.success'),
        description: t('meetings.meetingDeleted'),
      });
    },
    onError: (error) => {
      toast({
        title: t('meetings.error'),
        description: t('meetings.failedDelete'),
        variant: "destructive",
      });
    },
  });

  const filteredMeetings = meetings.filter((meeting) => {
    const matchesSearch = 
      meeting.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meeting.client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meeting.client.company?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || meeting.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      confirmed: "bg-green-100 text-green-800",
      pending: "bg-yellow-100 text-yellow-800",
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      rescheduled: "bg-yellow-100 text-yellow-800",
      scheduled: "bg-blue-100 text-blue-800",
    };
    return variants[status as keyof typeof variants] || "bg-gray-100 text-gray-800";
  };

  const getMeetingTypeDisplay = (type: string) => {
    const types = {
      strategy_review: t('meetings.types.strategyReview'),
      product_demo: t('meetings.types.productDemo'),
      investment_discussion: t('meetings.types.investmentDiscussion'),
      follow_up: t('meetings.types.followUp'),
      initial_consultation: t('meetings.types.initialConsultation'),
    };
    return types[type as keyof typeof types] || type;
  };

  const handleEdit = (meeting: MeetingWithClient) => {
    setEditingMeeting(meeting);
    setIsDialogOpen(true);
  };

  const handleDelete = (meetingId: string) => {
    if (window.confirm(t('meetings.deleteConfirm'))) {
      deleteMutation.mutate(meetingId);
    }
  };

  // Inline editing mutation
  const updateMeetingMutation = useMutation({
    mutationFn: async ({ meetingId, updates }: { meetingId: string; updates: any }) => {
      await apiRequest("PATCH", `/api/meetings/${meetingId}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      setEditingField(null);
      toast({
        title: t('meetings.success'),
        description: t('meetings.meetingUpdated'),
      });
    },
    onError: (error) => {
      toast({
        title: t('meetings.error'),
        description: t('meetings.failedUpdate'),
        variant: "destructive",
      });
    },
  });

  const startEditing = (meetingId: string, field: string, currentValue: string) => {
    setEditingField({ meetingId, field, value: currentValue });
  };

  const saveEdit = () => {
    if (!editingField) return;
    
    const { meetingId, field, value } = editingField;
    const updates: any = {};
    
    if (field === 'title') {
      updates.title = value;
    } else if (field === 'location') {
      updates.location = value;
    } else if (field === 'duration') {
      updates.duration = parseInt(value) || 60;
    }
    
    updateMeetingMutation.mutate({ meetingId, updates });
  };

  const cancelEdit = () => {
    setEditingField(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  const handleShareMeeting = async (meeting: MeetingWithClient) => {
    const shareUrl = `${window.location.origin}/meetings/shared/${meeting.id}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: t('meetings.linkCopied'),
        description: `${t('meetings.linkCopiedDesc')} pour "${meeting.title}"`,
      });
    } catch (error) {
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        toast({
          title: t('meetings.linkCopied'), 
          description: `${t('meetings.linkCopiedDesc')} pour "${meeting.title}"`,
        });
      } catch (fallbackError) {
        toast({
          title: t('meetings.shareLink'),
          description: shareUrl,
          variant: "default",
        });
      }
      document.body.removeChild(textArea);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingMeeting(null);
  };

  const startVideoCall = (meeting: MeetingWithClient) => {
    if (meeting.videoCallRoomId) {
      setActiveVideoCall({
        roomId: meeting.videoCallRoomId,
        meetingId: meeting.id,
        audioOnly: false,
        pinCode: meeting.videoCallPin || undefined,
        isOrganizer: meeting.userId === user?.id
      });
    }
  };

  const startAudioCall = (meeting: MeetingWithClient) => {
    if (meeting.videoCallRoomId) {
      setActiveVideoCall({
        roomId: meeting.videoCallRoomId,
        meetingId: meeting.id,
        audioOnly: true,
        pinCode: meeting.videoCallPin || undefined,
        isOrganizer: meeting.userId === user?.id
      });
    }
  };

  const sendEmailMutation = useMutation({
    mutationFn: async ({ meeting, to, subject, message }: { 
      meeting: MeetingWithClient; 
      to: string; 
      subject: string; 
      message: string; 
    }) => {
      const shareUrl = `${window.location.origin}/meetings/shared/${meeting.id}`;
      const emailContent = `${message}\n\nMeeting Link: ${shareUrl}`;
      
      await apiRequest("POST", "/api/email/send", {
        to,
        subject,
        text: emailContent,
        html: `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Meeting Invitation - ${meeting.title}</title>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
              
              body {
                margin: 0;
                padding: 0;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                line-height: 1.6;
                background-color: #f8fafc;
              }
              
              .email-container {
                max-width: 600px;
                margin: 0 auto;
                background-color: #ffffff;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
              }
              
              .header {
                background: linear-gradient(135deg, hsl(213, 79%, 56%) 0%, hsl(187, 100%, 42%) 100%);
                padding: 32px 40px;
                text-align: center;
                color: white;
              }
              
              .logo {
                font-size: 32px;
                font-weight: 700;
                margin-bottom: 8px;
                letter-spacing: -0.5px;
              }
              
              .tagline {
                font-size: 14px;
                opacity: 0.9;
                margin: 0;
              }
              
              .content {
                padding: 40px;
              }
              
              .greeting {
                font-size: 18px;
                font-weight: 600;
                color: hsl(0, 0%, 13%);
                margin: 0 0 20px 0;
              }
              
              .message {
                color: hsl(0, 0%, 26%);
                margin-bottom: 32px;
                line-height: 1.7;
              }
              
              .meeting-card {
                background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
                border: 1px solid hsl(0, 0%, 90%);
                border-radius: 12px;
                padding: 24px;
                margin: 24px 0;
              }
              
              .meeting-title {
                font-size: 20px;
                font-weight: 600;
                color: hsl(0, 0%, 13%);
                margin: 0 0 16px 0;
              }
              
              .meeting-details {
                display: grid;
                gap: 12px;
              }
              
              .detail-row {
                display: flex;
                align-items: center;
                color: hsl(0, 0%, 26%);
                font-size: 14px;
              }
              
              .detail-icon {
                width: 16px;
                height: 16px;
                margin-right: 12px;
                color: hsl(213, 79%, 56%);
              }
              
              .cta-section {
                text-align: center;
                margin: 40px 0;
              }
              
              .cta-button {
                display: inline-block;
                background: linear-gradient(135deg, hsl(213, 79%, 56%) 0%, hsl(217, 88%, 39%) 100%);
                color: white;
                text-decoration: none;
                padding: 16px 32px;
                border-radius: 8px;
                font-weight: 600;
                font-size: 16px;
                box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
                transition: transform 0.2s ease;
              }
              
              .cta-button:hover {
                transform: translateY(-2px);
              }
              
              .secondary-info {
                background-color: hsl(213, 100%, 96%);
                border: 1px solid hsl(214, 100%, 91%);
                border-radius: 8px;
                padding: 16px;
                margin: 24px 0;
                font-size: 14px;
                color: hsl(217, 88%, 39%);
              }
              
              .footer {
                background-color: hsl(0, 0%, 98%);
                padding: 24px 40px;
                text-align: center;
                border-top: 1px solid hsl(0, 0%, 90%);
              }
              
              .footer-logo {
                font-size: 18px;
                font-weight: 600;
                color: hsl(213, 79%, 56%);
                margin-bottom: 8px;
              }
              
              .footer-text {
                color: hsl(0, 0%, 74%);
                font-size: 12px;
                margin: 0;
              }
              
              @media only screen and (max-width: 600px) {
                .email-container {
                  margin: 0;
                  border-radius: 0;
                }
                
                .header {
                  padding: 24px 20px;
                }
                
                .content {
                  padding: 24px 20px;
                }
                
                .footer {
                  padding: 20px;
                }
              }
            </style>
          </head>
          <body>
            <div style="padding: 20px; background-color: #f8fafc;">
              <div class="email-container">
                <!-- Header with Xilo Branding -->
                <div class="header">
                  <div class="logo">Xilo</div>
                  <p class="tagline">Professional Meeting Management</p>
                </div>
                
                <!-- Main Content -->
                <div class="content">
                  <h1 class="greeting">You're Invited to a Meeting!</h1>
                  
                  <div class="message">
                    ${message.replace(/\n/g, '<br>')}
                  </div>
                  
                  <!-- Meeting Information Card -->
                  <div class="meeting-card">
                    <h2 class="meeting-title">${meeting.title}</h2>
                    
                    <div class="meeting-details">
                      <div class="detail-row">
                        <span class="detail-icon">📅</span>
                        <strong>Date:</strong>&nbsp;&nbsp;${new Date(meeting.date).toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </div>
                      
                      <div class="detail-row">
                        <span class="detail-icon">🕐</span>
                        <strong>Time:</strong>&nbsp;&nbsp;${meeting.time}
                      </div>
                      
                      <div class="detail-row">
                        <span class="detail-icon">⏱️</span>
                        <strong>Duration:</strong>&nbsp;&nbsp;${meeting.duration} minutes
                      </div>
                      
                      ${meeting.location ? `
                        <div class="detail-row">
                          <span class="detail-icon">📍</span>
                          <strong>Location:</strong>&nbsp;&nbsp;${meeting.location}
                        </div>
                      ` : ''}
                      
                      ${meeting.isVideoCall === 1 ? `
                        <div class="detail-row">
                          <span class="detail-icon">🎥</span>
                          <strong>Type:</strong>&nbsp;&nbsp;Video Conference
                          ${meeting.videoCallPin ? ' (PIN Protected)' : ''}
                        </div>
                      ` : ''}
                    </div>
                    
                    ${meeting.description ? `
                      <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid hsl(0, 0%, 90%);">
                        <strong style="color: hsl(0, 0%, 13%);">Meeting Description:</strong>
                        <p style="margin: 8px 0 0 0; color: hsl(0, 0%, 26%); line-height: 1.6;">
                          ${meeting.description}
                        </p>
                      </div>
                    ` : ''}
                  </div>
                  
                  <!-- Call to Action -->
                  <div class="cta-section">
                    <a href="${shareUrl}" class="cta-button">
                      View Meeting Details & Join
                    </a>
                  </div>
                  
                  <!-- Additional Information -->
                  <div class="secondary-info">
                    <p style="margin: 0; font-weight: 500;">💡 Quick Access</p>
                    <p style="margin: 8px 0 0 0;">
                      Click the button above to view full meeting details, access documents, and join the video call when it's time.
                    </p>
                  </div>
                  
                  <!-- Meeting Type Badge -->
                  <div style="text-align: center; margin: 20px 0;">
                    <span style="
                      background: linear-gradient(135deg, hsl(187, 100%, 42%) 0%, hsl(188, 100%, 28%) 100%);
                      color: white;
                      padding: 6px 16px;
                      border-radius: 20px;
                      font-size: 12px;
                      font-weight: 500;
                      text-transform: uppercase;
                      letter-spacing: 0.5px;
                    ">
                      ${meeting.type.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                
                <!-- Footer -->
                <div class="footer">
                  <div class="footer-logo">Xilo</div>
                  <p class="footer-text">
                    Professional Meeting Management Platform<br>
                    Streamline your business relationships
                  </p>
                </div>
              </div>
            </div>
          </body>
          </html>
        `
      });
    },
    onSuccess: () => {
      toast({
        title: t('meetings.emailSent'),
        description: t('meetings.emailSentDesc'),
      });
      setEmailDialog({ isOpen: false, meeting: null });
      setEmailForm({ to: '', subject: '', message: '' });
    },
    onError: (error) => {
      toast({
        title: t('meetings.error'),
        description: t('meetings.failedEmail'),
        variant: "destructive",
      });
    },
  });

  const handleSendEmail = (meeting: MeetingWithClient) => {
    setEmailDialog({ isOpen: true, meeting });
    setEmailForm({
      to: meeting.client.email || '',
      subject: `${t('meetings.invitationSubject')}: ${meeting.title}`,
      message: `Bonjour ${meeting.client.name},\n\nJ'espère que ce message vous trouve en bonne santé. Je vous écris pour partager les détails de notre prochaine réunion.\n\nJ'ai hâte de notre discussion.\n\nMeilleures salutations`
    });
  };

  const submitEmail = () => {
    if (emailDialog.meeting && emailForm.to && emailForm.subject) {
      sendEmailMutation.mutate({
        meeting: emailDialog.meeting,
        to: emailForm.to,
        subject: emailForm.subject,
        message: emailForm.message
      });
    }
  };

  const endVideoCall = () => {
    setActiveVideoCall(null);
  };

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
            <div className="flex items-center space-x-4">
              <button 
                className="p-2 hover:bg-secondary-100 rounded-lg transition-colors lg:hidden"
                data-testid="button-panel-toggle"
                onClick={() => {
                  const sidebar = document.querySelector('aside');
                  if (sidebar) {
                    sidebar.classList.toggle('hidden');
                  }
                }}
              >
                <svg className="w-6 h-6 text-secondary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div>
                <h2 className="text-2xl font-bold text-secondary-600">{t('meetings.title')}</h2>
                <p className="text-secondary-400 text-sm">
                  {t('meetings.subtitle')}
                </p>
              </div>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary-500 hover:bg-primary-600" data-testid="button-add-meeting">
                  <Plus className="w-4 h-4 mr-2" />
                  {t('meetings.scheduleMeeting')}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingMeeting ? t('meetings.editMeeting') : t('meetings.scheduleNewMeeting')}
                  </DialogTitle>
                </DialogHeader>
                <MeetingForm
                  meeting={editingMeeting}
                  onSuccess={handleDialogClose}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Search and Filter */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder={t('meetings.searchPlaceholder')}
                  className="w-full pl-10 pr-4 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-meetings"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder={t('meetings.status')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('meetings.allStatus')}</SelectItem>
                  <SelectItem value="scheduled">{t('meetings.scheduled')}</SelectItem>
                  <SelectItem value="confirmed">{t('meetings.confirmed')}</SelectItem>
                  <SelectItem value="pending">{t('meetings.pending')}</SelectItem>
                  <SelectItem value="completed">{t('meetings.completed')}</SelectItem>
                  <SelectItem value="cancelled">{t('meetings.cancelled')}</SelectItem>
                  <SelectItem value="rescheduled">{t('meetings.rescheduled')}</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="secondary">
                {filteredMeetings.length} {filteredMeetings.length !== 1 ? t('meetings.meetingCountPlural') : t('meetings.meetingCount')}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Meetings List */}
        <Card>
          <CardHeader>
            <CardTitle>{t('meetings.allMeetings')}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center space-x-4 p-4 border border-secondary-100 rounded-lg animate-pulse">
                    <div className="w-12 h-12 bg-secondary-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                    </div>
                    <div className="w-20 h-6 bg-secondary-200 rounded"></div>
                  </div>
                ))}
              </div>
            ) : filteredMeetings.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-secondary-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-secondary-600 mb-2">
                  {searchTerm || statusFilter !== "all" ? t('meetings.noMeetingsFound') : t('meetings.noMeetingsYet')}
                </h3>
                <p className="text-secondary-400 mb-6">
                  {searchTerm || statusFilter !== "all"
                    ? t('meetings.adjustSearchCriteria')
                    : t('meetings.startScheduling')
                  }
                </p>
                {!searchTerm && statusFilter === "all" && (
                  <Button 
                    className="bg-primary-500 hover:bg-primary-600"
                    onClick={() => setIsDialogOpen(true)}
                    data-testid="button-schedule-first-meeting"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {t('meetings.scheduleFirstMeeting')}
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMeetings.map((meeting) => (
                  <div key={meeting.id} className="flex items-center justify-between p-4 border border-secondary-100 rounded-lg hover:bg-secondary-50 transition-colors">
                    <div className="flex items-center space-x-4 flex-1">
                      <Avatar className="w-12 h-12">
                        <AvatarFallback className="bg-primary-100 text-primary-600">
                          {meeting.client.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          {editingField?.meetingId === meeting.id && editingField?.field === 'title' ? (
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={editingField.value}
                                onChange={(e) => setEditingField({...editingField, value: e.target.value})}
                                onKeyDown={handleKeyDown}
                                className="font-semibold text-secondary-600 bg-white border border-primary-300 rounded px-2 py-1 text-sm min-w-0"
                                autoFocus
                                data-testid={`input-edit-title-${meeting.id}`}
                              />
                              <button
                                onClick={saveEdit}
                                className="text-green-600 hover:text-green-700 p-1"
                                data-testid={`button-save-title-${meeting.id}`}
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="text-red-600 hover:text-red-700 p-1"
                                data-testid={`button-cancel-title-${meeting.id}`}
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          ) : (
                            <h3
                              className="font-semibold text-secondary-600 cursor-pointer hover:bg-secondary-100 px-1 py-0.5 rounded transition-colors"
                              onClick={() => startEditing(meeting.id, 'title', meeting.title)}
                              data-testid={`text-title-${meeting.id}`}
                              title={t('meetings.clickToEdit')}
                            >
                              {meeting.title}
                            </h3>
                          )}
                          <Badge className={getStatusBadge(meeting.status)}>
                            {meeting.status}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm text-secondary-500">
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-4 h-4" />
                            <span>{new Date(meeting.date).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="w-4 h-4" />
                            <span>{meeting.time}</span>
                          </div>
                          <span>•</span>
                          <span>{meeting.client.name}</span>
                          {meeting.client.company && (
                            <>
                              <span>•</span>
                              <span>{meeting.client.company}</span>
                            </>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm text-secondary-400 mt-1">
                          <span>{getMeetingTypeDisplay(meeting.type)}</span>
                          <span>•</span>
                          {editingField?.meetingId === meeting.id && editingField?.field === 'duration' ? (
                            <div className="flex items-center space-x-1">
                              <input
                                type="number"
                                value={editingField.value}
                                onChange={(e) => setEditingField({...editingField, value: e.target.value})}
                                onKeyDown={handleKeyDown}
                                className="bg-white border border-primary-300 rounded px-1 py-0.5 text-sm w-16"
                                autoFocus
                                data-testid={`input-edit-duration-${meeting.id}`}
                              />
                              <span>minutes</span>
                              <button
                                onClick={saveEdit}
                                className="text-green-600 hover:text-green-700 p-0.5"
                                data-testid={`button-save-duration-${meeting.id}`}
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="text-red-600 hover:text-red-700 p-0.5"
                                data-testid={`button-cancel-duration-${meeting.id}`}
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          ) : (
                            <span
                              className="cursor-pointer hover:bg-secondary-100 px-1 py-0.5 rounded transition-colors"
                              onClick={() => startEditing(meeting.id, 'duration', (meeting.duration || 60).toString())}
                              data-testid={`text-duration-${meeting.id}`}
                              title={t('meetings.clickToEdit')}
                            >
                              {meeting.duration || 60} {t('meetings.minutes')}
                            </span>
                          )}
                          {meeting.location && (
                            <>
                              <span>•</span>
                              <div className="flex items-center space-x-1">
                                <MapPin className="w-3 h-3" />
                                {editingField?.meetingId === meeting.id && editingField?.field === 'location' ? (
                                  <div className="flex items-center space-x-1">
                                    <input
                                      type="text"
                                      value={editingField.value}
                                      onChange={(e) => setEditingField({...editingField, value: e.target.value})}
                                      onKeyDown={handleKeyDown}
                                      className="bg-white border border-primary-300 rounded px-1 py-0.5 text-sm min-w-0 max-w-32"
                                      autoFocus
                                      data-testid={`input-edit-location-${meeting.id}`}
                                    />
                                    <button
                                      onClick={saveEdit}
                                      className="text-green-600 hover:text-green-700 p-0.5"
                                      data-testid={`button-save-location-${meeting.id}`}
                                    >
                                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                      </svg>
                                    </button>
                                    <button
                                      onClick={cancelEdit}
                                      className="text-red-600 hover:text-red-700 p-0.5"
                                      data-testid={`button-cancel-location-${meeting.id}`}
                                    >
                                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                    </button>
                                  </div>
                                ) : (
                                  <span
                                    className="truncate max-w-40 cursor-pointer hover:bg-secondary-100 px-1 py-0.5 rounded transition-colors"
                                    onClick={() => startEditing(meeting.id, 'location', meeting.location || '')}
                                    data-testid={`text-location-${meeting.id}`}
                                    title={t('meetings.clickToEdit')}
                                  >
                                    {meeting.location}
                                  </span>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {meeting.isVideoCall === 1 && (
                        <>
                          {meeting.videoCallPin && (
                            <div className="flex items-center bg-green-50 px-2 py-1 rounded-full border border-green-200">
                              <svg className="w-3 h-3 text-green-600 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                              <span className="text-green-700 text-xs font-medium">{t('meetings.secure')}</span>
                            </div>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startVideoCall(meeting)}
                            className="text-blue-500 hover:text-blue-600"
                            data-testid={`button-join-video-${meeting.id}`}
                          >
                            <Video className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startAudioCall(meeting)}
                            className="text-green-500 hover:text-green-600"
                            data-testid={`button-join-audio-${meeting.id}`}
                          >
                            <Phone className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedMeeting(meeting)}
                        className="text-purple-500 hover:text-purple-600"
                        data-testid={`button-view-details-${meeting.id}`}
                      >
                        <Brain className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSendEmail(meeting)}
                        className="text-green-500 hover:text-green-600"
                        data-testid={`button-email-meeting-${meeting.id}`}
                      >
                        <Mail className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleShareMeeting(meeting)}
                        className="text-blue-500 hover:text-blue-600"
                        data-testid={`button-share-meeting-${meeting.id}`}
                      >
                        <Share2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(meeting)}
                        data-testid={`button-edit-meeting-${meeting.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(meeting.id)}
                        className="text-red-500 hover:text-red-600"
                        data-testid={`button-delete-meeting-${meeting.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Video/Audio Call Overlay */}
      {activeVideoCall && (
        <VideoCall
          roomId={activeVideoCall.roomId}
          meetingId={activeVideoCall.meetingId}
          onEndCall={endVideoCall}
          audioOnly={activeVideoCall.audioOnly}
          pinCode={activeVideoCall.pinCode}
          isOrganizer={activeVideoCall.isOrganizer}
        />
      )}
      
      {/* Meeting Details Dialog */}
      {selectedMeeting && (
        <Dialog open={!!selectedMeeting} onOpenChange={() => setSelectedMeeting(null)}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                {selectedMeeting.title} - AI Insights
              </DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-y-auto">
              <div className="space-y-4">
                <MeetingPreparationChecklist meeting={selectedMeeting} />
              </div>
              <div className="space-y-4">
                <MeetingTranscript meeting={selectedMeeting} />
              </div>
              <div className="space-y-4">
                <MeetingAnalytics meetingId={selectedMeeting.id} />
                <MeetingRecommendations meetingId={selectedMeeting.id} />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
      
      {/* Email Dialog */}
      <Dialog open={emailDialog.isOpen} onOpenChange={(open) => setEmailDialog({ isOpen: open, meeting: null })}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-green-600" />
              Send Meeting Invitation
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-to">Recipient Email</Label>
              <Input
                id="email-to"
                type="email"
                placeholder="client@example.com"
                value={emailForm.to}
                onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
                data-testid="input-email-to"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email-subject">Subject</Label>
              <Input
                id="email-subject"
                placeholder="Meeting invitation subject"
                value={emailForm.subject}
                onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                data-testid="input-email-subject"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email-message">Message</Label>
              <Textarea
                id="email-message"
                placeholder="Your personal message to the client..."
                value={emailForm.message}
                onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
                rows={6}
                data-testid="input-email-message"
              />
            </div>
            
            {emailDialog.meeting && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">Meeting Details (will be included)</h4>
                <div className="text-sm text-blue-700 space-y-1">
                  <p><strong>Meeting:</strong> {emailDialog.meeting.title}</p>
                  <p><strong>Date:</strong> {new Date(emailDialog.meeting.date).toLocaleDateString()}</p>
                  <p><strong>Time:</strong> {emailDialog.meeting.time}</p>
                  <p><strong>Duration:</strong> {emailDialog.meeting.duration} minutes</p>
                  <p><strong>Meeting Link:</strong> Will be included automatically</p>
                </div>
              </div>
            )}
            
            <div className="flex space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setEmailDialog({ isOpen: false, meeting: null })}
                className="flex-1"
                data-testid="button-cancel-email"
              >
                Cancel
              </Button>
              <Button
                onClick={submitEmail}
                disabled={!emailForm.to || !emailForm.subject || sendEmailMutation.isPending}
                className="flex-1 bg-green-600 hover:bg-green-700"
                data-testid="button-send-email"
              >
                {sendEmailMutation.isPending ? (
                  <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Send Invitation
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Embedded Chatbot */}
      <ChatbotWidget />
    </div>
  );
}
