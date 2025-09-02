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
        title: "Success",
        description: "Meeting deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete meeting",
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
      strategy_review: "Strategy Review",
      product_demo: "Product Demo",
      investment_discussion: "Investment Discussion",
      follow_up: "Follow-up",
      initial_consultation: "Initial Consultation",
    };
    return types[type as keyof typeof types] || type;
  };

  const handleEdit = (meeting: MeetingWithClient) => {
    setEditingMeeting(meeting);
    setIsDialogOpen(true);
  };

  const handleDelete = (meetingId: string) => {
    if (window.confirm("Are you sure you want to delete this meeting?")) {
      deleteMutation.mutate(meetingId);
    }
  };

  const handleShareMeeting = async (meeting: MeetingWithClient) => {
    const shareUrl = `${window.location.origin}/meetings/shared/${meeting.id}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: "Link Copied",
        description: `Meeting link for "${meeting.title}" has been copied to clipboard`,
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
          title: "Link Copied", 
          description: `Meeting link for "${meeting.title}" has been copied to clipboard`,
        });
      } catch (fallbackError) {
        toast({
          title: "Share Link",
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
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #333; margin: 0 0 10px 0;">${meeting.title}</h2>
              <p style="color: #666; margin: 0; font-size: 14px;">Meeting Invitation</p>
            </div>
            
            <div style="padding: 20px 0;">
              ${message.replace(/\n/g, '<br>')}
            </div>
            
            <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #1565c0; margin: 0 0 15px 0;">Meeting Details</h3>
              <p style="margin: 5px 0;"><strong>Date:</strong> ${new Date(meeting.date).toLocaleDateString()}</p>
              <p style="margin: 5px 0;"><strong>Time:</strong> ${meeting.time}</p>
              <p style="margin: 5px 0;"><strong>Duration:</strong> ${meeting.duration} minutes</p>
              ${meeting.location ? `<p style="margin: 5px 0;"><strong>Location:</strong> ${meeting.location}</p>` : ''}
              ${meeting.description ? `<p style="margin: 15px 0 5px 0;"><strong>Description:</strong></p><p style="margin: 5px 0; color: #666;">${meeting.description}</p>` : ''}
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${shareUrl}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">View Meeting Details</a>
            </div>
            
            <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #666; font-size: 12px;">
              <p>Powered by Zilo Meeting Management</p>
            </div>
          </div>
        `
      });
    },
    onSuccess: () => {
      toast({
        title: "Email Sent",
        description: "Meeting invitation has been sent successfully",
      });
      setEmailDialog({ isOpen: false, meeting: null });
      setEmailForm({ to: '', subject: '', message: '' });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to send email invitation",
        variant: "destructive",
      });
    },
  });

  const handleSendEmail = (meeting: MeetingWithClient) => {
    setEmailDialog({ isOpen: true, meeting });
    setEmailForm({
      to: meeting.client.email || '',
      subject: `Meeting Invitation: ${meeting.title}`,
      message: `Hello ${meeting.client.name},\n\nI hope this email finds you well. I'm writing to share the details for our upcoming meeting.\n\nLooking forward to our discussion.\n\nBest regards`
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
                <h2 className="text-2xl font-bold text-secondary-600">Meetings</h2>
                <p className="text-secondary-400 text-sm">
                  Manage and track all your client meetings
                </p>
              </div>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary-500 hover:bg-primary-600" data-testid="button-add-meeting">
                  <Plus className="w-4 h-4 mr-2" />
                  Schedule Meeting
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingMeeting ? "Edit Meeting" : "Schedule New Meeting"}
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
                  placeholder="Search meetings by title, client, or company..."
                  className="w-full pl-10 pr-4 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-meetings"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="rescheduled">Rescheduled</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="secondary">
                {filteredMeetings.length} meeting{filteredMeetings.length !== 1 ? 's' : ''}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Meetings List */}
        <Card>
          <CardHeader>
            <CardTitle>All Meetings</CardTitle>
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
                  {searchTerm || statusFilter !== "all" ? "No meetings found" : "No meetings yet"}
                </h3>
                <p className="text-secondary-400 mb-6">
                  {searchTerm || statusFilter !== "all"
                    ? "Try adjusting your search or filter criteria"
                    : "Start scheduling meetings with your clients"
                  }
                </p>
                {!searchTerm && statusFilter === "all" && (
                  <Button 
                    className="bg-primary-500 hover:bg-primary-600"
                    onClick={() => setIsDialogOpen(true)}
                    data-testid="button-schedule-first-meeting"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Schedule Your First Meeting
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
                          <h3 className="font-semibold text-secondary-600">{meeting.title}</h3>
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
                          <span>{meeting.duration} minutes</span>
                          {meeting.location && (
                            <>
                              <span>•</span>
                              <div className="flex items-center space-x-1">
                                <MapPin className="w-3 h-3" />
                                <span className="truncate max-w-40">{meeting.location}</span>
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
                              <span className="text-green-700 text-xs font-medium">Secure</span>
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
