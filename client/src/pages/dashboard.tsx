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
import { Calendar, Clock, Users, TrendingUp, Plus, Search, Bell, ChevronDown, Zap, Play, Settings2, Mail, Bot, Upload, FileText, Image, File, Download, Trash2, Eye, X } from "lucide-react";
import MeetingForm from "@/components/meeting-form";
import { SearchCopilot } from "@/components/search-copilot";
import { MeetingAnalytics } from "@/components/meeting-analytics";
import { MeetingRecommendations } from "@/components/meeting-recommendations";
import { Timer } from "@/components/timer";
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
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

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

  const getFileIcon = (type: string, mimeType?: string) => {
    if (type === 'image') {
      return <Image className="w-6 h-6 text-blue-500" />;
    }
    if (type === 'pdf') {
      return <FileText className="w-6 h-6 text-red-500" />;
    }
    if (type === 'document') {
      if (mimeType?.includes('word')) return <File className="w-6 h-6 text-blue-600" />;
      if (mimeType?.includes('excel')) return <File className="w-6 h-6 text-green-600" />;
      if (mimeType?.includes('powerpoint')) return <File className="w-6 h-6 text-orange-600" />;
      if (mimeType === 'text/plain') return <FileText className="w-6 h-6 text-gray-600" />;
      return <File className="w-6 h-6 text-green-500" />;
    }
    return <File className="w-6 h-6 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getDocumentTypeBadge = (type: string, mimeType?: string) => {
    if (type === 'image') {
      if (mimeType?.includes('jpeg') || mimeType?.includes('jpg')) return 'JPG';
      if (mimeType?.includes('png')) return 'PNG';
      if (mimeType?.includes('gif')) return 'GIF';
      if (mimeType?.includes('webp')) return 'WEBP';
      if (mimeType?.includes('svg')) return 'SVG';
      return 'IMG';
    }
    if (type === 'pdf') return 'PDF';
    if (type === 'document') {
      if (mimeType?.includes('word')) return 'DOC';
      if (mimeType?.includes('excel')) return 'XLS';
      if (mimeType?.includes('powerpoint')) return 'PPT';
      if (mimeType === 'text/plain') return 'TXT';
      return 'DOC';
    }
    return 'FILE';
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

        {/* Timer Section */}
        <div className="mb-8">
          <Timer />
        </div>

        {/* Document Management Section */}
        <Card className="mb-8">
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-primary-500" />
              Document Library
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {/* Upload Area */}
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors mb-6 ${
                isDragOver 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-secondary-300 hover:border-primary-400 hover:bg-gray-50'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              data-testid="document-upload-area"
            >
              <Upload className={`w-8 h-8 mx-auto mb-4 ${isDragOver ? 'text-primary-500' : 'text-secondary-400'}`} />
              <h3 className="text-lg font-medium text-secondary-600 mb-2">
                Upload Documents
              </h3>
              <p className="text-secondary-400 mb-4">
                Drag and drop files here or click to browse
              </p>
              <p className="text-xs text-secondary-400 mb-4">
                Supports: PDF, Word, Excel, PowerPoint, Images (JPG, PNG, GIF, WebP, SVG), Text files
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
                onClick={() => document.getElementById('document-upload')?.click()}
                data-testid="button-browse-documents"
              >
                <Plus className="w-4 h-4 mr-2" />
                Browse Files
              </Button>
              
              {uploadProgress !== null && (
                <div className="mt-4">
                  <div className="bg-secondary-200 rounded-full h-2">
                    <div 
                      className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-secondary-400 mt-2">Uploading... {uploadProgress}%</p>
                </div>
              )}
            </div>

            {/* Documents Grid */}
            <div>
              <h4 className="text-md font-medium text-secondary-600 mb-4">Your Documents ({documents.length})</h4>
              {documentsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="border border-secondary-200 rounded-lg p-4 animate-pulse">
                      <div className="w-8 h-8 bg-secondary-200 rounded mb-3"></div>
                      <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : documents.length === 0 ? (
                <div className="text-center py-8 border border-secondary-200 rounded-lg">
                  <FileText className="w-12 h-12 text-secondary-300 mx-auto mb-4" />
                  <p className="text-secondary-400">No documents uploaded yet</p>
                  <p className="text-secondary-300 text-sm">Upload your first document to get started</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {documents.map((document) => (
                    <Card key={document.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            {getFileIcon(document.type, document.mimeType)}
                            <Badge variant="secondary" className="text-xs">
                              {getDocumentTypeBadge(document.type, document.mimeType)}
                            </Badge>
                          </div>
                          <div className="flex space-x-1">
                            {document.type === 'image' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setPreviewImage({ 
                                  url: `/api/documents/${document.id}/download`, 
                                  name: document.name 
                                })}
                                data-testid={`button-preview-${document.id}`}
                              >
                                <Eye className="w-3 h-3" />
                              </Button>
                            )}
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
                        <h5 className="font-medium text-secondary-600 text-sm mb-2 truncate">
                          {document.name}
                        </h5>
                        <div className="text-xs text-secondary-400 space-y-1">
                          <p>{formatFileSize(document.size)}</p>
                          <p className="capitalize">{document.type}</p>
                          <p>{document.createdAt ? new Date(document.createdAt).toLocaleDateString() : 'Unknown date'}</p>
                        </div>
                        {document.description && (
                          <p className="text-xs text-secondary-500 mt-2 line-clamp-2">
                            {document.description}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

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

        {/* Image Preview Modal */}
        {previewImage && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div className="relative max-w-4xl max-h-[90vh] bg-white rounded-lg overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-semibold text-secondary-700 truncate">
                  {previewImage.name}
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPreviewImage(null)}
                  data-testid="button-close-preview"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="p-4">
                <img
                  src={previewImage.url}
                  alt={previewImage.name}
                  className="max-w-full max-h-[70vh] object-contain mx-auto"
                  data-testid="image-preview"
                />
              </div>
              <div className="flex justify-center p-4 border-t bg-secondary-50">
                <Button
                  variant="outline"
                  onClick={() => window.open(previewImage.url, '_blank')}
                  data-testid="button-open-full-size"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Open Full Size
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
