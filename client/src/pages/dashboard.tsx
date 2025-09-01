import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar, Clock, Users, TrendingUp, Plus, Search, Bell, ChevronDown, Zap, Play, Settings2, Mail, Bot, Upload, FileText, Image, File, Download, Trash2 } from "lucide-react";
import MeetingForm from "@/components/meeting-form";
import { SearchCopilot } from "@/components/search-copilot";
import { MeetingAnalytics } from "@/components/meeting-analytics";
import { MeetingRecommendations } from "@/components/meeting-recommendations";
import type { MeetingWithClient, User, Document } from "@shared/schema";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function Dashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Authentication removed - no redirect needed

  const { data: stats, isLoading: statsLoading } = useQuery<{
    todayCount: number;
    weekCount: number;
    totalClients: number;
    completedMeetings: number;
  }>({
    queryKey: ["/api/analytics/stats"],
    retry: false,
  });

  const today = new Date().toISOString().split('T')[0];
  const { data: todayMeetings = [], isLoading: meetingsLoading } = useQuery<MeetingWithClient[]>({
    queryKey: ["/api/meetings", "today", today],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/meetings?startDate=${today}&endDate=${today}`);
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      } catch (error) {
        console.error('Failed to fetch today meetings:', error);
        return [];
      }
    },
    retry: false,
  });

  const { data: recentMeetings = [], isLoading: recentLoading } = useQuery<MeetingWithClient[]>({
    queryKey: ["/api/meetings", "recent"],
    queryFn: async () => {
      try {
        const res = await fetch('/api/meetings/recent');
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      } catch (error) {
        console.error('Failed to fetch recent meetings:', error);
        return [];
      }
    },
    retry: false,
  });

  const { data: documents = [], isLoading: documentsLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents"],
    retry: false,
  });

  // Authentication removed - always render dashboard

  const getStatusBadge = (status: string) => {
    const variants = {
      confirmed: "bg-green-100 text-green-800",
      pending: "bg-yellow-100 text-yellow-800",
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      rescheduled: "bg-yellow-100 text-yellow-800",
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

  const triggerAutomation = async (workflowId: string, meetingData?: any) => {
    try {
      const response = await fetch('/api/automation/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflowId, data: meetingData || {} })
      });
      
      if (response.ok) {
        toast({
          title: "Automation Triggered",
          description: "Workflow started successfully",
        });
      } else {
        throw new Error('Failed to trigger automation');
      }
    } catch (error) {
      toast({
        title: "Automation Failed", 
        description: "Could not start workflow",
        variant: "destructive"
      });
    }
  };

  const handleFileUpload = async (files: FileList) => {
    if (!files || files.length === 0) return;
    
    for (const file of Array.from(files)) {
      try {
        setUploadProgress(0);
        
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', file.name);
        formData.append('description', '');
        
        const response = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });
        
        if (response.ok) {
          toast({
            title: "File Uploaded",
            description: `${file.name} uploaded successfully`,
          });
          // Refresh documents list
          queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
        } else {
          throw new Error('Upload failed');
        }
      } catch (error) {
        toast({
          title: "Upload Failed",
          description: `Failed to upload ${file.name}`,
          variant: "destructive"
        });
      } finally {
        setUploadProgress(null);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    handleFileUpload(files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'image': return <Image className="w-6 h-6 text-blue-500" />;
      case 'pdf': return <FileText className="w-6 h-6 text-red-500" />;
      case 'document': return <File className="w-6 h-6 text-green-500" />;
      default: return <File className="w-6 h-6 text-gray-500" />;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const automationWorkflows = [
    {
      id: "meeting-followup",
      name: "Meeting Follow-up",
      description: "Automatically send follow-up emails with meeting summary and action items",
      icon: <Mail className="w-5 h-5 text-blue-500" />,
      status: "active",
      lastRun: "2 hours ago",
      executions: 12
    },
    {
      id: "calendar-sync", 
      name: "Calendar Sync",
      description: "Sync meetings to Google Calendar and send invites to participants",
      icon: <Calendar className="w-5 h-5 text-green-500" />,
      status: "active",
      lastRun: "1 hour ago", 
      executions: 8
    },
    {
      id: "client-onboarding",
      name: "Client Onboarding",
      description: "Automate new client setup process with welcome emails and document sharing",
      icon: <Users className="w-5 h-5 text-purple-500" />,
      status: "paused",
      lastRun: "Yesterday",
      executions: 5
    },
    {
      id: "ai-insights",
      name: "AI Insights Generator", 
      description: "Generate meeting insights and sentiment analysis automatically after each meeting",
      icon: <Bot className="w-5 h-5 text-orange-500" />,
      status: "active",
      lastRun: "30 minutes ago",
      executions: 15
    }
  ];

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
                <h2 className="text-2xl font-bold text-secondary-600">{t('dashboard.title')}</h2>
                <p className="text-secondary-400 text-sm">
                  {t('dashboard.welcomeBack')}, {user?.firstName || 'User'}! Here's what's happening today.
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Search */}
              <div className="relative">
                <input 
                  type="text" 
                  placeholder={t('search.placeholder')} 
                  className="w-80 pl-10 pr-4 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  data-testid="input-search"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 w-4 h-4" />
              </div>
              
              {/* Language Switcher */}
              <LanguageSwitcher variant="dashboard" />
              
              {/* Notifications */}
              <button className="relative p-2 text-secondary-400 hover:text-secondary-600 transition-colors" data-testid="button-notifications">
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
              </button>
              
              {/* User Profile */}
              <div className="flex items-center space-x-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={user?.profileImageUrl || ''} alt={`${user?.firstName} ${user?.lastName}`} />
                  <AvatarFallback>{user?.firstName?.[0]}{user?.lastName?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium text-secondary-600">{user?.firstName} {user?.lastName}</p>
                  <p className="text-xs text-secondary-400">Founder & CEO</p>
                </div>
                <ChevronDown className="w-4 h-4 text-secondary-400" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.todaysMeetings')}</p>
                  <p className="text-3xl font-bold text-secondary-600 mt-2">
                    {statsLoading ? '...' : (stats?.todayCount || 0)}
                  </p>
                  <p className="text-sm text-green-600 mt-1">
                    <TrendingUp className="w-3 h-3 inline mr-1" />
                    {t('dashboard.activeToday')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-primary-50 rounded-lg flex items-center justify-center">
                  <Calendar className="text-primary-500 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.activeClients')}</p>
                  <p className="text-3xl font-bold text-secondary-600 mt-2">
                    {statsLoading ? '...' : (stats?.totalClients || 0)}
                  </p>
                  <p className="text-sm text-green-600 mt-1">
                    <TrendingUp className="w-3 h-3 inline mr-1" />
                    {t('dashboard.growingNetwork')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-accent-50 rounded-lg flex items-center justify-center">
                  <Users className="text-accent-500 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.thisWeek')}</p>
                  <p className="text-3xl font-bold text-secondary-600 mt-2">
                    {statsLoading ? '...' : (stats?.weekCount || 0)}
                  </p>
                  <p className="text-sm text-secondary-400 mt-1">{t('dashboard.meetingsScheduled')}</p>
                </div>
                <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-green-500 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.completed')}</p>
                  <p className="text-3xl font-bold text-secondary-600 mt-2">
                    {statsLoading ? '...' : (stats?.completedMeetings || 0)}
                  </p>
                  <p className="text-sm text-green-600 mt-1">
                    <TrendingUp className="w-3 h-3 inline mr-1" />
                    {t('dashboard.totalCompleted')}
                  </p>
                </div>
                <div className="w-12 h-12 bg-yellow-50 rounded-lg flex items-center justify-center">
                  <Clock className="text-yellow-500 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search Copilot */}
        <div className="mb-8">
          <SearchCopilot />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Today's Schedule */}
          <div className="xl:col-span-2">
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-secondary-600">{t('dashboard.todaysSchedule')}</CardTitle>
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-primary-500 hover:bg-primary-600" data-testid="button-new-meeting">
                        <Plus className="w-4 h-4 mr-2" />
                        {t('meetings.new')}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>{t('meetings.scheduleNew')}</DialogTitle>
                      </DialogHeader>
                      <MeetingForm
                        meeting={null}
                        onSuccess={() => setIsDialogOpen(false)}
                      />
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {meetingsLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center space-x-4 p-4 border border-secondary-100 rounded-lg animate-pulse">
                        <div className="w-12 h-12 bg-secondary-200 rounded-full"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                          <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : todayMeetings.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-secondary-300 mx-auto mb-4" />
                    <p className="text-secondary-400">{t('dashboard.noMeetingsToday')}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {todayMeetings.map((meeting) => (
                      <div key={meeting.id} className="flex items-center space-x-4 p-4 border border-secondary-100 rounded-lg hover:bg-secondary-50 transition-colors">
                        <Avatar className="w-12 h-12">
                          <AvatarFallback>{meeting.client.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-secondary-600">{meeting.title}</h4>
                              <p className="text-sm text-secondary-400">{meeting.client.name}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium text-secondary-600">{meeting.time}</p>
                              <Badge className={getStatusBadge(meeting.status)}>
                                {meeting.status}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions & Calendar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <CardTitle className="text-lg font-semibold text-secondary-600">{t('dashboard.quickActions')}</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-2 gap-3">
                  <button className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" data-testid="button-schedule">
                    <Calendar className="text-primary-500 w-6 h-6 mb-2 mx-auto group-hover:text-primary-600" />
                    <p className="text-sm font-medium text-secondary-600">{t('dashboard.schedule')}</p>
                  </button>
                  <button className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" data-testid="button-add-client">
                    <Users className="text-accent-500 w-6 h-6 mb-2 mx-auto group-hover:text-accent-600" />
                    <p className="text-sm font-medium text-secondary-600">{t('dashboard.addClient')}</p>
                  </button>
                  <button className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" data-testid="button-notes">
                    <Clock className="text-green-500 w-6 h-6 mb-2 mx-auto group-hover:text-green-600" />
                    <p className="text-sm font-medium text-secondary-600">{t('dashboard.notes')}</p>
                  </button>
                  <button className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" data-testid="button-send-email">
                    <TrendingUp className="text-yellow-500 w-6 h-6 mb-2 mx-auto group-hover:text-yellow-600" />
                    <p className="text-sm font-medium text-secondary-600">{t('dashboard.analytics')}</p>
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* n8n Automation Workflows */}
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
                    <Zap className="w-5 h-5 mr-2 text-primary-500" />
                    {t('automation.workflows')}
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={() => window.location.href = '/automation'} data-testid="button-manage-workflows">
                    <Settings2 className="w-4 h-4 mr-1" />
                    {t('automation.manage')}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  {automationWorkflows.map((workflow) => (
                    <div key={workflow.id} className="flex items-center justify-between p-4 border border-secondary-100 rounded-lg hover:bg-secondary-50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          {workflow.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-secondary-700 truncate">
                            {workflow.name}
                          </h4>
                          <p className="text-xs text-secondary-500 truncate">
                            {workflow.description}
                          </p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge 
                              variant={workflow.status === 'active' ? 'default' : 'secondary'}
                              className="text-xs"
                            >
                              {workflow.status}
                            </Badge>
                            <span className="text-xs text-secondary-400">
                              {workflow.executions} runs • Last: {workflow.lastRun}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => triggerAutomation(workflow.id)}
                          disabled={workflow.status === 'paused'}
                          data-testid={`button-trigger-${workflow.id}`}
                        >
                          <Play className="w-3 h-3 mr-1" />
                          {t('automation.trigger')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Bot className="w-5 h-5 text-blue-500 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-medium text-blue-800 mb-1">
                        {t('automation.aiPowered')}
                      </h4>
                      <p className="text-xs text-blue-600">
                        {t('automation.aiDescription')}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Document Management */}
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-primary-500" />
                  Documents
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {/* Upload Area */}
                <div
                  className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors mb-4 ${
                    isDragOver 
                      ? 'border-primary-500 bg-primary-50' 
                      : 'border-secondary-300 hover:border-primary-400 hover:bg-gray-50'
                  }`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  data-testid="document-upload-area"
                >
                  <Upload className={`w-6 h-6 mx-auto mb-3 ${isDragOver ? 'text-primary-500' : 'text-secondary-400'}`} />
                  <p className="text-sm font-medium text-secondary-600 mb-2">
                    Upload Documents
                  </p>
                  <p className="text-xs text-secondary-400 mb-3">
                    Drag files here or browse
                  </p>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.webp,.svg"
                    onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                    className="hidden"
                    id="document-upload"
                    data-testid="input-document-upload"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('document-upload')?.click()}
                    data-testid="button-browse-documents"
                  >
                    <Plus className="w-3 h-3 mr-2" />
                    Browse
                  </Button>
                  
                  {uploadProgress !== null && (
                    <div className="mt-3">
                      <div className="bg-secondary-200 rounded-full h-1.5">
                        <div 
                          className="bg-primary-500 h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-secondary-400 mt-1">Uploading... {uploadProgress}%</p>
                    </div>
                  )}
                </div>

                {/* Recent Documents */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium text-secondary-600">Recent Files</h4>
                    <span className="text-xs text-secondary-400">({documents.length})</span>
                  </div>
                  {documentsLoading ? (
                    <div className="space-y-2">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="flex items-center space-x-3 p-3 border border-secondary-200 rounded-lg animate-pulse">
                          <div className="w-6 h-6 bg-secondary-200 rounded"></div>
                          <div className="flex-1">
                            <div className="h-3 bg-secondary-200 rounded w-3/4 mb-1"></div>
                            <div className="h-2 bg-secondary-200 rounded w-1/2"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : documents.length === 0 ? (
                    <div className="text-center py-6 border border-secondary-200 rounded-lg">
                      <FileText className="w-8 h-8 text-secondary-300 mx-auto mb-2" />
                      <p className="text-xs text-secondary-400">No documents yet</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {documents.slice(0, 6).map((document) => (
                        <div key={document.id} className="flex items-center space-x-3 p-3 border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors">
                          <div className="flex-shrink-0">
                            {getFileIcon(document.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="text-sm font-medium text-secondary-600 truncate">
                              {document.name}
                            </h5>
                            <div className="text-xs text-secondary-400 space-x-2">
                              <span>{formatFileSize(document.size)}</span>
                              <span>•</span>
                              <span className="capitalize">{document.type}</span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(`/api/documents/${document.id}/download`, '_blank')}
                              data-testid={`button-download-${document.id}`}
                            >
                              <Download className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                try {
                                  const response = await fetch(`/api/documents/${document.id}`, {
                                    method: 'DELETE',
                                  });
                                  if (response.ok) {
                                    toast({
                                      title: "Document Deleted",
                                      description: "Document removed successfully",
                                    });
                                    queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
                                  }
                                } catch (error) {
                                  toast({
                                    title: "Delete Failed",
                                    description: "Failed to delete document",
                                    variant: "destructive"
                                  });
                                }
                              }}
                              data-testid={`button-delete-${document.id}`}
                            >
                              <Trash2 className="w-3 h-3 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {documents.length > 6 && (
                        <div className="text-center pt-2">
                          <Button variant="ghost" size="sm" className="text-xs">
                            View All {documents.length} Documents
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* AI Recommendations */}
            <MeetingRecommendations />
          </div>
        </div>

        {/* Analytics Dashboard */}
        <div className="mt-8 mb-8">
          <MeetingAnalytics />
        </div>


        {/* Recent Meetings Table */}
        <Card className="mt-8">
          <CardHeader className="border-b border-secondary-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-secondary-600">{t('dashboard.recentMeetings')}</CardTitle>
              <div className="flex space-x-3">
                <button className="text-secondary-400 hover:text-secondary-600 transition-colors" data-testid="button-filter">
                  <Clock className="w-4 h-4" />
                </button>
                <button className="text-secondary-400 hover:text-secondary-600 transition-colors" data-testid="button-download">
                  <TrendingUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </CardHeader>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary-50">
                <tr>
                  <th className="text-left p-4 text-sm font-medium text-secondary-500">{t('dashboard.client')}</th>
                  <th className="text-left p-4 text-sm font-medium text-secondary-500">{t('dashboard.meetingType')}</th>
                  <th className="text-left p-4 text-sm font-medium text-secondary-500">{t('dashboard.dateTime')}</th>
                  <th className="text-left p-4 text-sm font-medium text-secondary-500">{t('dashboard.status')}</th>
                  <th className="text-left p-4 text-sm font-medium text-secondary-500">{t('dashboard.duration')}</th>
                  <th className="text-left p-4 text-sm font-medium text-secondary-500">{t('dashboard.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100">
                {recentLoading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                    </td>
                  </tr>
                ) : recentMeetings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-secondary-400">
                      No meetings found
                    </td>
                  </tr>
                ) : (
                  recentMeetings.slice(0, 5).map((meeting) => (
                    <tr key={meeting.id} className="hover:bg-secondary-50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          <Avatar className="w-10 h-10">
                            <AvatarFallback>{meeting.client.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-secondary-600">{meeting.client.company || meeting.client.name}</p>
                            <p className="text-sm text-secondary-400">{meeting.client.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-secondary-600">{getMeetingTypeDisplay(meeting.type)}</span>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="text-secondary-600">{new Date(meeting.date).toLocaleDateString()}</p>
                          <p className="text-sm text-secondary-400">{meeting.time}</p>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge className={getStatusBadge(meeting.status)}>
                          {meeting.status}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <span className="text-secondary-600">{meeting.duration} min</span>
                      </td>
                      <td className="p-4">
                        <div className="flex space-x-2">
                          <button className="text-primary-500 hover:text-primary-600 transition-colors" data-testid={`button-edit-${meeting.id}`}>
                            <Clock className="w-4 h-4" />
                          </button>
                          <button className="text-secondary-400 hover:text-secondary-600 transition-colors" data-testid={`button-notes-${meeting.id}`}>
                            <TrendingUp className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
