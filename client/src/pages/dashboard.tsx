import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Clock, Users, Users2, TrendingUp, Plus, Search, Bell, ChevronDown, ChevronLeft, ChevronRight, Zap, Play, Settings2, Mail, Bot, LogOut, CreditCard, DollarSign, Target, Activity, Phone, MessageSquare, AlertCircle, CheckCircle2, CheckSquare, ListTodo, User2, Building2, Heart, Star, ArrowUp, ArrowDown, FileText, Clock4, Edit, Trash2, Save, X, MoreHorizontal, MoreVertical, PhoneCall, StickyNote, Shield, Menu, Home, BarChart3, VideoIcon, Bot as BotIcon, Upload, Download, Eye, Edit3, Check } from "lucide-react";
import Dialer from "@/components/dialer";
import { signOut } from "@/lib/auth";
import MeetingForm from "@/components/meeting-form";
import ClientForm from "@/components/client-form";
import { SearchCopilot } from "@/components/search-copilot";
import { MeetingAnalytics } from "@/components/meeting-analytics";
import { MeetingRecommendations } from "@/components/meeting-recommendations";
import { Timer } from "@/components/timer";
import Notes from "@/components/notes";
import Secrets from "@/components/secrets";
import type { MeetingWithClient, User } from "@shared/schema";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";
import ContactWidget from "@/components/contact-widget";
import AutomationPage from "./automation";

export default function Dashboard() {
  const { user, isAuthenticated, isLoading, firebaseUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');

  // Fetch subscription status
  const { data: subscription } = useQuery<{
    status: string;
    hasActive: boolean;
    plan: { id: string; name: string; price: number; features: string[] };
  }>({
    queryKey: ["/api/subscription/status", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return null;
      const response = await fetch(`/api/subscription/status?firebaseUid=${firebaseUser.uid}`);
      return await response.json();
    },
    enabled: isAuthenticated && !!firebaseUser?.uid,
    retry: false,
  });

  const isPro = subscription?.status === "active";
  
  // CRM editing states
  const [editingDeal, setEditingDeal] = useState<string | null>(null);
  const [editingReminder, setEditingReminder] = useState<string | null>(null);
  const [showNewDealDialog, setShowNewDealDialog] = useState(false);
  const [showNewReminderDialog, setShowNewReminderDialog] = useState(false);
  const [showNewCommunicationDialog, setShowNewCommunicationDialog] = useState(false);
  
  // Form states
  const [newDeal, setNewDeal] = useState({ title: '', client: '', value: '', probability: '', closeDate: '' });
  const [newReminder, setNewReminder] = useState({ title: '', client: '', description: '', priority: 'today' });
  const [newCommunication, setNewCommunication] = useState({ type: 'email', client: '', title: '', description: '' });

  // Additional dialog states
  const [showNewClientDialog, setShowNewClientDialog] = useState(false);
  const [showNewMeetingDialog, setShowNewMeetingDialog] = useState(false);
  const [showNewTaskDialog, setShowNewTaskDialog] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium', dueDate: '' });
  
  // Document upload states
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  
  // Inline editing states for dashboard stats
  const [editingStatField, setEditingStatField] = useState<string | null>(null);
  const [editStatValues, setEditStatValues] = useState<Record<string, string>>({});

  // Document upload function
  // Inline editing functions for stats
  const startStatEdit = (field: string, currentValue: number) => {
    setEditingStatField(field);
    setEditStatValues({ [field]: currentValue.toString() });
  };

  const saveStatEdit = () => {
    if (!editingStatField) return;
    
    const newValue = parseInt(editStatValues[editingStatField] || '0');
    if (isNaN(newValue) || newValue < 0) {
      toast({
        title: "Invalid Value",
        description: "Please enter a valid positive number",
        variant: "destructive",
      });
      return;
    }
    
    updateStatMutation.mutate({
      field: editingStatField,
      value: newValue
    });
  };

  const cancelStatEdit = () => {
    setEditingStatField(null);
    setEditStatValues({});
  };

  const handleStatKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveStatEdit();
    } else if (e.key === 'Escape') {
      cancelStatEdit();
    }
  };

  const isEditingStat = (field: string) => {
    return editingStatField === field;
  };

  // Mutation for updating dashboard stats
  const updateStatMutation = useMutation({
    mutationFn: async ({ field, value }: { field: string, value: number }) => {
      return await apiRequest("PUT", `/api/analytics/stats`, { [field]: value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/stats"] });
      setEditingStatField(null);
      setEditStatValues({});
      toast({
        title: "Success",
        description: "Statistic updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update statistic",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = async (files: FileList) => {
    if (!files.length) return;

    const file = files[0];
    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadProgress(0);
      const xhr = new XMLHttpRequest();

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(progress);
        }
      };

      xhr.onload = () => {
        if (xhr.status === 201) {
          toast({
            title: "Upload Successful",
            description: `${file.name} has been uploaded successfully.`,
          });
          // Refresh documents list
          queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
        } else {
          const errorData = JSON.parse(xhr.responseText);
          toast({
            title: "Upload Failed",
            description: errorData.message || "Failed to upload file",
            variant: "destructive"
          });
        }
        setUploadProgress(null);
      };

      xhr.onerror = () => {
        toast({
          title: "Upload Failed",
          description: "Network error occurred",
          variant: "destructive"
        });
        setUploadProgress(null);
      };

      xhr.open('POST', '/api/documents/upload');
      xhr.send(formData);

    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
      setUploadProgress(null);
    }
  };

  // Fetch documents for display
  const { data: documents = [] } = useQuery<any[]>({
    queryKey: ["/api/documents"],
    retry: false,
  });

  // Fetch clients for display 
  const { data: clients = [] } = useQuery<any[]>({
    queryKey: ["/api/clients"],
    retry: false,
  });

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

  // Fetch real notifications from Firebase
  const { data: notifications = [], isLoading: notificationsLoading, refetch: refetchNotifications } = useQuery<any[]>({
    queryKey: ["/api/notifications"],
    queryFn: async () => {
      try {
        if (!user?.firebaseUid) return [];
        const res = await fetch(`/api/notifications?firebaseUid=${user.firebaseUid}`);
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
        return [];
      }
    },
    enabled: !!user?.firebaseUid,
    retry: false,
  });

  // Mark all notifications as read
  const markAllAsRead = useMutation({
    mutationFn: async () => {
      if (!user?.firebaseUid) throw new Error('User not found');
      const res = await fetch('/api/notifications/read-all', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firebaseUid: user.firebaseUid })
      });
      if (!res.ok) throw new Error('Failed to mark all as read');
      return res.json();
    },
    onSuccess: () => {
      refetchNotifications();
      toast({
        title: "Notifications Updated",
        description: "All notifications marked as read",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update notifications",
        variant: "destructive"
      });
    }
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
    <div className="min-h-screen overflow-x-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-secondary-100 sticky top-0 z-20 w-full">
        <div className="px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-4">
              <button 
                className="p-2 hover:bg-secondary-100 rounded-lg transition-colors flex items-center justify-center"
                data-testid="button-menu-toggle"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                style={{ minWidth: '40px', minHeight: '40px' }}
              >
                <Menu className="w-6 h-6 text-secondary-600" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-md">
                  <span className="text-white font-bold text-lg">X</span>
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-secondary-600">Xilo</h2>
                  <p className="text-secondary-400 text-xs sm:text-sm">
                    Édition Enterprise
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Link href="/">
                <Button variant="ghost" size="sm" className="text-secondary-600 hover:text-secondary-800 hover:bg-secondary-100" data-testid="button-home-dashboard">
                  <Home className="w-4 h-4 mr-2" />
                  Home
                </Button>
              </Link>
              <ContactWidget className="" />
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </header>


      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-6 border-b border-secondary-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-md">
                  <span className="text-white font-bold text-sm">X</span>
                </div>
                <h3 className="text-lg font-semibold text-secondary-600">Xilo</h3>
              </div>
              <button 
                className="p-1 hover:bg-secondary-100 rounded transition-colors"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="w-5 h-5 text-secondary-500" />
              </button>
            </div>
          </div>
          
          {/* User Profile Section */}
          <div className="px-4 py-4 border-b border-secondary-100">
            <div className="flex items-center space-x-3 p-3 hover:bg-secondary-50 rounded-lg">
              <Avatar className="w-10 h-10">
                <AvatarImage src={user?.profileImageUrl || ''} alt={`${user?.firstName} ${user?.lastName}`} />
                <AvatarFallback>{user?.firstName?.[0]}{user?.lastName?.[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-sm font-medium text-secondary-600">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-secondary-400">{user?.email}</p>
              </div>
            </div>
          </div>

          {/* Search Section */}
          <div className="px-4 py-4 border-b border-secondary-100">
            <div className="relative">
              <input 
                type="text" 
                placeholder="Search..." 
                className="w-full pl-10 pr-4 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                data-testid="input-search"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 w-4 h-4" />
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-2">
            <button
              onClick={() => {
                setActiveSection('dashboard');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'dashboard' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-dashboard"
            >
              <Home className="w-5 h-5" />
              <span className="font-medium">Dashboard</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('timer');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'timer' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-timer"
            >
              <Clock4 className="w-5 h-5" />
              <span className="font-medium">Timer</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('documents');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'documents' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-documents"
            >
              <FileText className="w-5 h-5" />
              <span className="font-medium">Documents</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('clients');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'clients' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-clients"
            >
              <Users className="w-5 h-5" />
              <span className="font-medium">{t('clients.title')}</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('calendar');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'calendar' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-calendar"
            >
              <Calendar className="w-5 h-5" />
              <span className="font-medium">Calendar</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('meetings');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'meetings' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-meetings"
            >
              <Users2 className="w-5 h-5" />
              <span className="font-medium">{t('meetings.title')}</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('tasks');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'tasks' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-tasks"
            >
              <CheckSquare className="w-5 h-5" />
              <span className="font-medium">Tasks</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('todo');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'todo' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-todo"
            >
              <ListTodo className="w-5 h-5" />
              <span className="font-medium">Todo</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('communications');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'communications' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-communications"
            >
              <MessageSquare className="w-5 h-5" />
              <span className="font-medium">Communications</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('reminders');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'reminders' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-reminders"
            >
              <Bell className="w-5 h-5" />
              <span className="font-medium">Reminders</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('health-scores');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'health-scores' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-health-scores"
            >
              <TrendingUp className="w-5 h-5" />
              <span className="font-medium">Health Scores</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('deals');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'deals' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-deals"
            >
              <DollarSign className="w-5 h-5" />
              <span className="font-medium">Deals</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('ai-insights');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'ai-insights' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-ai-insights"
            >
              <Bot className="w-5 h-5" />
              <span className="font-medium">AI Insights</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('automation');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'automation' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-automation"
            >
              <Zap className="w-5 h-5" />
              <span className="font-medium">Automation</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('contact');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'contact' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-contact"
            >
              <PhoneCall className="w-5 h-5" />
              <span className="font-medium">Contact</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('pricing');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'pricing' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-pricing"
            >
              <CreditCard className="w-5 h-5" />
              <span className="font-medium">Pricing</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('settings');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === 'settings' 
                  ? 'bg-primary-50 text-primary-600 border border-primary-200' 
                  : 'text-secondary-600 hover:bg-secondary-50'
              }`}
              data-testid="nav-settings"
            >
              <Settings2 className="w-5 h-5" />
              <span className="font-medium">Settings</span>
            </button>

            {/* Notifications */}
            <div className="pt-2">
              <div className="flex items-center justify-between px-4 py-2">
                <h4 className="text-xs font-medium text-secondary-500 uppercase tracking-wider">Notifications</h4>
                {notifications.filter(n => !n.read).length > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                    {notifications.filter(n => !n.read).length}
                  </span>
                )}
              </div>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {notificationsLoading ? (
                  <div className="flex items-center space-x-2 px-4 py-3">
                    <div className="w-4 h-4 border-2 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
                    <span className="text-sm text-secondary-400">Loading...</span>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="text-center py-4 px-4 text-secondary-400">
                    <Bell className="w-6 h-6 mx-auto mb-2 opacity-50" />
                    <p className="text-xs">No notifications</p>
                  </div>
                ) : (
                  notifications.slice(0, 3).map((notification) => (
                    <div key={notification.id} className="px-4 py-2 hover:bg-secondary-50 rounded-lg">
                      <p className="text-xs font-medium text-secondary-700 truncate">{notification.title}</p>
                      <p className="text-xs text-secondary-500 truncate">{notification.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </nav>

          {/* Footer Actions */}
          <div className="px-4 py-4 border-t border-secondary-100 space-y-2">
            <LanguageSwitcher variant="dashboard" />
            <button
              onClick={async () => {
                try {
                  await signOut();
                  window.location.href = '/';
                  toast({
                    title: "Signed out successfully",
                    description: "You have been logged out",
                  });
                } catch (error) {
                  console.error('Logout error:', error);
                  toast({
                    title: "Error",
                    description: "Failed to sign out",
                    variant: "destructive"
                  });
                }
              }}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black bg-opacity-50"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="w-full min-h-screen">
        <div className="p-4 sm:p-6">
          
        {/* Render Different Sections Based on activeSection */}
        {activeSection === 'dashboard' && (
        <div>
        {/* Main Dashboard Content */}
        <div className="max-w-7xl mx-auto w-full overflow-hidden">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <Card className={isEditingStat('todayCount') ? 'ring-2 ring-primary-300' : ''}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.todaysMeetings')}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {isEditingStat('todayCount') ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="0"
                          value={editStatValues.todayCount || ''}
                          onChange={(e) => setEditStatValues({ ...editStatValues, todayCount: e.target.value })}
                          onKeyDown={handleStatKeyPress}
                          className="h-8 w-16 text-xl font-bold"
                          autoFocus
                          data-testid="input-todaycount"
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={saveStatEdit}
                          className="h-8 w-8 p-0 text-green-600 hover:bg-green-100"
                          data-testid="button-save-todaycount"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={cancelStatEdit}
                          className="h-8 w-8 p-0 text-red-600 hover:bg-red-100"
                          data-testid="button-cancel-todaycount"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <p 
                        className="text-3xl font-bold text-secondary-600 cursor-pointer hover:text-primary-600 transition-colors flex items-center gap-1"
                        onClick={() => startStatEdit('todayCount', stats?.todayCount || 0)}
                        data-testid="text-todaycount"
                      >
                        {statsLoading ? '...' : (stats?.todayCount || 0)}
                        <Edit3 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </p>
                    )}
                  </div>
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

          <Card className={isEditingStat('totalClients') ? 'ring-2 ring-primary-300' : ''}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.activeClients')}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {isEditingStat('totalClients') ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="0"
                          value={editStatValues.totalClients || ''}
                          onChange={(e) => setEditStatValues({ ...editStatValues, totalClients: e.target.value })}
                          onKeyDown={handleStatKeyPress}
                          className="h-8 w-16 text-xl font-bold"
                          autoFocus
                          data-testid="input-totalclients"
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={saveStatEdit}
                          className="h-8 w-8 p-0 text-green-600 hover:bg-green-100"
                          data-testid="button-save-totalclients"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={cancelStatEdit}
                          className="h-8 w-8 p-0 text-red-600 hover:bg-red-100"
                          data-testid="button-cancel-totalclients"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <p 
                        className="text-3xl font-bold text-secondary-600 cursor-pointer hover:text-primary-600 transition-colors flex items-center gap-1"
                        onClick={() => startStatEdit('totalClients', stats?.totalClients || 0)}
                        data-testid="text-totalclients"
                      >
                        {statsLoading ? '...' : (stats?.totalClients || 0)}
                        <Edit3 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </p>
                    )}
                  </div>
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

          <Card className={isEditingStat('weekCount') ? 'ring-2 ring-primary-300' : ''}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.thisWeek')}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {isEditingStat('weekCount') ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="0"
                          value={editStatValues.weekCount || ''}
                          onChange={(e) => setEditStatValues({ ...editStatValues, weekCount: e.target.value })}
                          onKeyDown={handleStatKeyPress}
                          className="h-8 w-16 text-xl font-bold"
                          autoFocus
                          data-testid="input-weekcount"
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={saveStatEdit}
                          className="h-8 w-8 p-0 text-green-600 hover:bg-green-100"
                          data-testid="button-save-weekcount"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={cancelStatEdit}
                          className="h-8 w-8 p-0 text-red-600 hover:bg-red-100"
                          data-testid="button-cancel-weekcount"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <p 
                        className="text-3xl font-bold text-secondary-600 cursor-pointer hover:text-primary-600 transition-colors flex items-center gap-1"
                        onClick={() => startStatEdit('weekCount', stats?.weekCount || 0)}
                        data-testid="text-weekcount"
                      >
                        {statsLoading ? '...' : (stats?.weekCount || 0)}
                        <Edit3 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </p>
                    )}
                  </div>
                  <p className="text-sm text-secondary-400 mt-1">{t('dashboard.meetingsScheduled')}</p>
                </div>
                <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-green-500 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={isEditingStat('completedMeetings') ? 'ring-2 ring-primary-300' : ''}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-secondary-400 text-sm font-medium">{t('dashboard.completed')}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {isEditingStat('completedMeetings') ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min="0"
                          value={editStatValues.completedMeetings || ''}
                          onChange={(e) => setEditStatValues({ ...editStatValues, completedMeetings: e.target.value })}
                          onKeyDown={handleStatKeyPress}
                          className="h-8 w-16 text-xl font-bold"
                          autoFocus
                          data-testid="input-completedmeetings"
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={saveStatEdit}
                          className="h-8 w-8 p-0 text-green-600 hover:bg-green-100"
                          data-testid="button-save-completedmeetings"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={cancelStatEdit}
                          className="h-8 w-8 p-0 text-red-600 hover:bg-red-100"
                          data-testid="button-cancel-completedmeetings"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <p 
                        className="text-3xl font-bold text-secondary-600 cursor-pointer hover:text-primary-600 transition-colors flex items-center gap-1"
                        onClick={() => startStatEdit('completedMeetings', stats?.completedMeetings || 0)}
                        data-testid="text-completedmeetings"
                      >
                        {statsLoading ? '...' : (stats?.completedMeetings || 0)}
                        <Edit3 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </p>
                    )}
                  </div>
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

        {/* Business Phone System */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PhoneCall className="w-5 h-5 text-blue-600" />
              Business Phone System
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Dialer />
          </CardContent>
        </Card>

        {/* CRM Features Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
          {/* Client Pipeline */}
          <Card className="xl:col-span-2">
            <CardHeader className="border-b border-secondary-100">
              <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-500" />
                Client Pipeline
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto bg-yellow-50 rounded-full flex items-center justify-center mb-3">
                    <User2 className="w-8 h-8 text-yellow-600" />
                  </div>
                  <div className="text-2xl font-bold text-secondary-600">12</div>
                  <div className="text-sm text-secondary-400">Leads</div>
                  <div className="text-xs text-green-600 mt-1">
                    <ArrowUp className="w-3 h-3 inline mr-1" />
                    +3 this week
                  </div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto bg-blue-50 rounded-full flex items-center justify-center mb-3">
                    <Activity className="w-8 h-8 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold text-secondary-600">8</div>
                  <div className="text-sm text-secondary-400">Prospects</div>
                  <div className="text-xs text-green-600 mt-1">
                    <ArrowUp className="w-3 h-3 inline mr-1" />
                    +2 this week
                  </div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto bg-green-50 rounded-full flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-8 h-8 text-green-600" />
                  </div>
                  <div className="text-2xl font-bold text-secondary-600">{stats?.totalClients || 0}</div>
                  <div className="text-sm text-secondary-400">Active Clients</div>
                  <div className="text-xs text-green-600 mt-1">
                    <ArrowUp className="w-3 h-3 inline mr-1" />
                    Stable
                  </div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto bg-purple-50 rounded-full flex items-center justify-center mb-3">
                    <Star className="w-8 h-8 text-purple-600" />
                  </div>
                  <div className="text-2xl font-bold text-secondary-600">5</div>
                  <div className="text-sm text-secondary-400">VIP Clients</div>
                  <div className="text-xs text-purple-600 mt-1">
                    <Heart className="w-3 h-3 inline mr-1" />
                    Top tier
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Revenue Tracking */}
          <Card>
            <CardHeader className="border-b border-secondary-100">
              <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-500" />
                Revenue Tracking
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-secondary-400">This Month</p>
                    <p className="text-2xl font-bold text-secondary-600">$45,200</p>
                  </div>
                  <div className="text-green-600">
                    <ArrowUp className="w-4 h-4 inline mr-1" />
                    <span className="text-sm">+12%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-secondary-400">Forecast</p>
                    <p className="text-lg font-semibold text-secondary-600">$52,000</p>
                  </div>
                  <Badge className="bg-blue-100 text-blue-800">On Track</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-secondary-400">Pipeline Value</p>
                    <p className="text-lg font-semibold text-secondary-600">$125,400</p>
                  </div>
                  <div className="text-purple-600">
                    <Target className="w-4 h-4 inline mr-1" />
                    <span className="text-sm">Active</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Communication & Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Recent Communications */}
          <Card>
            <CardHeader className="border-b border-secondary-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-500" />
                  Recent Communications
                </CardTitle>
                <Button
                  size="sm"
                  onClick={() => setShowNewCommunicationDialog(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                  data-testid="button-add-communication"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Log
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mt-1">
                    <Phone className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-secondary-600">Call with TechCorp</p>
                      <span className="text-xs text-secondary-400">2h ago</span>
                    </div>
                    <p className="text-sm text-secondary-400 mt-1">Discussed project timeline and requirements</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mt-1">
                    <Mail className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-secondary-600">Email to StartupXYZ</p>
                      <span className="text-xs text-secondary-400">5h ago</span>
                    </div>
                    <p className="text-sm text-secondary-400 mt-1">Sent proposal and meeting invitation</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mt-1">
                    <Calendar className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-secondary-600">Meeting with DesignCo</p>
                      <span className="text-xs text-secondary-400">1 day ago</span>
                    </div>
                    <p className="text-sm text-secondary-400 mt-1">Strategy review session completed</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Follow-up Reminders */}
          <Card>
            <CardHeader className="border-b border-secondary-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                  <Clock4 className="w-5 h-5 text-orange-500" />
                  Follow-up Reminders
                </CardTitle>
                <Button
                  size="sm"
                  onClick={() => setShowNewReminderDialog(true)}
                  className="bg-orange-600 hover:bg-orange-700"
                  data-testid="button-add-reminder"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Task
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-start space-x-3 group">
                  <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center mt-1">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-secondary-600">Follow-up: TechCorp</p>
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-red-100 text-red-800">Overdue</Badge>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" data-testid="button-edit-reminder-1">
                            <Edit className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-secondary-400 mt-1">Send contract amendments - Due: Yesterday</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3 group">
                  <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center mt-1">
                    <Clock4 className="w-4 h-4 text-yellow-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-secondary-600">Check-in: StartupXYZ</p>
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-yellow-100 text-yellow-800">Today</Badge>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" data-testid="button-edit-reminder-2">
                            <Edit className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-secondary-400 mt-1">Schedule progress review meeting</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3 group">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mt-1">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-secondary-600">Proposal: DesignCo</p>
                      <div className="flex items-center space-x-2">
                        <Badge className="bg-blue-100 text-blue-800">Tomorrow</Badge>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" data-testid="button-edit-reminder-3">
                            <Edit className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-secondary-400 mt-1">Send updated project proposal</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Client Health & Deals */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Client Health Scores */}
          <Card>
            <CardHeader className="border-b border-secondary-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-pink-500" />
                  Client Health Scores
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.location.href = '/clients'}
                  data-testid="button-manage-health"
                >
                  <Settings2 className="w-4 h-4 mr-1" />
                  Manage
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between group">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-green-100 text-green-600">TC</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-secondary-600">TechCorp</p>
                      <p className="text-sm text-secondary-400">Active for 8 months</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div className="bg-green-500 h-2 rounded-full" style={{width: '85%'}}></div>
                    </div>
                    <span className="text-sm font-medium text-green-600">85%</span>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" data-testid="button-edit-health-1">
                        <Edit className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between group">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-yellow-100 text-yellow-600">SX</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-secondary-600">StartupXYZ</p>
                      <p className="text-sm text-secondary-400">Active for 3 months</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div className="bg-yellow-500 h-2 rounded-full" style={{width: '65%'}}></div>
                    </div>
                    <span className="text-sm font-medium text-yellow-600">65%</span>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" data-testid="button-edit-health-2">
                        <Edit className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between group">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-red-100 text-red-600">DC</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-secondary-600">DesignCo</p>
                      <p className="text-sm text-secondary-400">Active for 1 month</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div className="bg-red-500 h-2 rounded-full" style={{width: '45%'}}></div>
                    </div>
                    <span className="text-sm font-medium text-red-600">45%</span>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" data-testid="button-edit-health-3">
                        <Edit className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Deals */}
          <Card>
            <CardHeader className="border-b border-secondary-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-purple-500" />
                  Active Deals
                </CardTitle>
                <Button
                  size="sm"
                  onClick={() => setShowNewDealDialog(true)}
                  className="bg-purple-600 hover:bg-purple-700"
                  data-testid="button-add-deal"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Deal
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg group">
                  <div className="flex-1">
                    <p className="font-medium text-secondary-600">Enterprise Package - TechCorp</p>
                    <p className="text-sm text-secondary-400">Closing probability: 85%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-green-600">$25,000</p>
                    <p className="text-xs text-secondary-400">Close: Dec 15</p>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" data-testid="button-deal-menu-1">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => setEditingDeal('1')}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Deal
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Deal
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg group">
                  <div className="flex-1">
                    <p className="font-medium text-secondary-600">Consulting Service - StartupXYZ</p>
                    <p className="text-sm text-secondary-400">Closing probability: 60%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-blue-600">$12,500</p>
                    <p className="text-xs text-secondary-400">Close: Dec 20</p>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" data-testid="button-deal-menu-2">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => setEditingDeal('2')}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Deal
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Deal
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg group">
                  <div className="flex-1">
                    <p className="font-medium text-secondary-600">Design Partnership - DesignCo</p>
                    <p className="text-sm text-secondary-400">Closing probability: 40%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-yellow-600">$8,000</p>
                    <p className="text-xs text-secondary-400">Close: Jan 5</p>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" data-testid="button-deal-menu-3">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => setEditingDeal('3')}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Deal
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Deal
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Today's Schedule */}
          <div className="xl:col-span-2">
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                    {t('dashboard.todaysSchedule')}
                    {!isPro && (
                      <Badge variant="outline" className="text-xs bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
                        Pro
                      </Badge>
                    )}
                  </CardTitle>
                  {isPro ? (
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
                  ) : (
                    <Button 
                      onClick={() => window.location.href = '/pricing'}
                      className="bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-gray-900" 
                      data-testid="button-upgrade-today-schedule"
                    >
                      <CreditCard className="w-4 h-4 mr-2" />
                      Upgrade to Pro
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {!isPro ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Calendar className="w-10 h-10 text-yellow-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-secondary-600 mb-2">Pro Feature</h3>
                    <p className="text-secondary-500 mb-6 max-w-sm mx-auto">
                      Track and manage your daily meetings with advanced scheduling features. Upgrade to Pro to unlock this feature.
                    </p>
                    <Button 
                      onClick={() => window.location.href = '/pricing'}
                      className="bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-gray-900"
                    >
                      <CreditCard className="w-4 h-4 mr-2" />
                      Upgrade to Pro
                    </Button>
                  </div>
                ) : meetingsLoading ? (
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
                <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center gap-2">
                  {t('dashboard.quickActions')}
                  {!isPro && (
                    <Badge variant="outline" className="text-xs bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
                      Pro
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {!isPro ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Zap className="w-8 h-8 text-yellow-600" />
                    </div>
                    <h3 className="text-base font-semibold text-secondary-600 mb-2">Pro Feature</h3>
                    <p className="text-secondary-500 mb-4 text-sm max-w-xs mx-auto">
                      Access quick actions for scheduling, client management, and productivity tools.
                    </p>
                    <Button 
                      onClick={() => window.location.href = '/pricing'}
                      className="bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-gray-900 text-sm"
                      size="sm"
                    >
                      <CreditCard className="w-4 h-4 mr-2" />
                      Upgrade to Pro
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => setIsDialogOpen(true)}
                      className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" 
                      data-testid="button-schedule"
                    >
                      <Calendar className="text-primary-500 w-6 h-6 mb-2 mx-auto group-hover:text-primary-600" />
                      <p className="text-sm font-medium text-secondary-600">{t('dashboard.schedule')}</p>
                    </button>
                    <button 
                      onClick={() => window.location.href = '/clients'}
                      className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" 
                      data-testid="button-add-client"
                    >
                      <Users className="text-accent-500 w-6 h-6 mb-2 mx-auto group-hover:text-accent-600" />
                      <p className="text-sm font-medium text-secondary-600">{t('dashboard.addClient')}</p>
                    </button>
                    <button 
                      onClick={() => window.location.href = '/documents'}
                      className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" 
                      data-testid="button-notes"
                    >
                      <Clock className="text-green-500 w-6 h-6 mb-2 mx-auto group-hover:text-green-600" />
                      <p className="text-sm font-medium text-secondary-600">{t('dashboard.notes')}</p>
                    </button>
                    <button 
                      onClick={() => window.location.href = '/ai-insights'}
                      className="p-4 text-center border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors group" 
                      data-testid="button-send-email"
                    >
                      <TrendingUp className="text-yellow-500 w-6 h-6 mb-2 mx-auto group-hover:text-yellow-600" />
                      <p className="text-sm font-medium text-secondary-600">{t('dashboard.analytics')}</p>
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>



            {/* AI Recommendations */}
            <MeetingRecommendations />
          </div>
        </div>


        {/* Notes and Secrets Sections */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <Notes />
          <Secrets />
        </div>

        {/* Analytics Dashboard */}
        <div className="mb-4 sm:mb-6">
          <MeetingAnalytics />
        </div>

        {/* Recent Meetings Table */}
        <Card className="mb-4 sm:mb-6 overflow-hidden">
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
          
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[500px]">
              <thead className="bg-secondary-50">
                <tr>
                  <th className="text-left p-2 sm:p-4 text-xs sm:text-sm font-medium text-secondary-500">{t('dashboard.client')}</th>
                  <th className="text-left p-2 sm:p-4 text-xs sm:text-sm font-medium text-secondary-500 hidden sm:table-cell">{t('dashboard.meetingType')}</th>
                  <th className="text-left p-2 sm:p-4 text-xs sm:text-sm font-medium text-secondary-500">{t('dashboard.dateTime')}</th>
                  <th className="text-left p-2 sm:p-4 text-xs sm:text-sm font-medium text-secondary-500">{t('dashboard.status')}</th>
                  <th className="text-left p-2 sm:p-4 text-xs sm:text-sm font-medium text-secondary-500 hidden md:table-cell">{t('dashboard.duration')}</th>
                  <th className="text-left p-2 sm:p-4 text-xs sm:text-sm font-medium text-secondary-500">{t('dashboard.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100">
                {recentLoading ? (
                  <tr>
                    <td colSpan={6} className="p-4 sm:p-8 text-center">
                      <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-primary-500 mx-auto"></div>
                    </td>
                  </tr>
                ) : recentMeetings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 sm:p-8 text-center text-secondary-400 text-sm">
                      No meetings found
                    </td>
                  </tr>
                ) : (
                  recentMeetings.slice(0, 5).map((meeting) => (
                    <tr key={meeting.id} className="hover:bg-secondary-50 transition-colors">
                      <td className="p-2 sm:p-4">
                        <div className="flex items-center space-x-2 sm:space-x-3">
                          <Avatar className="w-6 h-6 sm:w-10 sm:h-10">
                            <AvatarFallback className="text-xs sm:text-sm">{meeting.client.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-secondary-600 text-xs sm:text-sm truncate">{meeting.client.company || meeting.client.name}</p>
                            <p className="text-xs text-secondary-400 truncate">{meeting.client.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-2 sm:p-4 hidden sm:table-cell">
                        <span className="text-secondary-600 text-sm truncate">{getMeetingTypeDisplay(meeting.type)}</span>
                      </td>
                      <td className="p-2 sm:p-4">
                        <div>
                          <p className="text-secondary-600 text-xs sm:text-sm">{new Date(meeting.date).toLocaleDateString()}</p>
                          <p className="text-xs text-secondary-400">{meeting.time}</p>
                        </div>
                      </td>
                      <td className="p-2 sm:p-4">
                        <Badge className={`${getStatusBadge(meeting.status)} text-xs`}>
                          <span className="hidden sm:inline">{meeting.status}</span>
                          <span className="sm:hidden">{meeting.status.charAt(0).toUpperCase()}</span>
                        </Badge>
                      </td>
                      <td className="p-2 sm:p-4 hidden md:table-cell">
                        <span className="text-secondary-600 text-xs sm:text-sm">{meeting.duration} min</span>
                      </td>
                      <td className="p-2 sm:p-4">
                        <div className="flex space-x-1 sm:space-x-2">
                          <button className="text-primary-500 hover:text-primary-600 transition-colors" data-testid={`button-edit-${meeting.id}`}>
                            <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                          </button>
                          <button className="text-secondary-400 hover:text-secondary-600 transition-colors" data-testid={`button-notes-${meeting.id}`}>
                            <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4" />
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

        {/* CRM Dialog Forms */}
        
        {/* New Deal Dialog */}
        <Dialog open={showNewDealDialog} onOpenChange={setShowNewDealDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-purple-600" />
                Add New Deal
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Deal Title</Label>
                <Input
                  placeholder="e.g., Enterprise Package - ClientName"
                  value={newDeal.title}
                  onChange={(e) => setNewDeal({ ...newDeal, title: e.target.value })}
                  data-testid="input-deal-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Client</Label>
                <Input
                  placeholder="Client name"
                  value={newDeal.client}
                  onChange={(e) => setNewDeal({ ...newDeal, client: e.target.value })}
                  data-testid="input-deal-client"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Deal Value ($)</Label>
                  <Input
                    type="number"
                    placeholder="25000"
                    value={newDeal.value}
                    onChange={(e) => setNewDeal({ ...newDeal, value: e.target.value })}
                    data-testid="input-deal-value"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Probability (%)</Label>
                  <Input
                    type="number"
                    placeholder="85"
                    max="100"
                    value={newDeal.probability}
                    onChange={(e) => setNewDeal({ ...newDeal, probability: e.target.value })}
                    data-testid="input-deal-probability"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Expected Close Date</Label>
                <Input
                  type="date"
                  value={newDeal.closeDate}
                  onChange={(e) => setNewDeal({ ...newDeal, closeDate: e.target.value })}
                  data-testid="input-deal-close-date"
                />
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setShowNewDealDialog(false)}
                  className="flex-1"
                  data-testid="button-cancel-deal"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    toast({
                      title: "Deal Added",
                      description: `${newDeal.title} added to pipeline`,
                    });
                    setNewDeal({ title: '', client: '', value: '', probability: '', closeDate: '' });
                    setShowNewDealDialog(false);
                  }}
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                  data-testid="button-save-deal"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Add Deal
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* New Communication Dialog */}
        <Dialog open={showNewCommunicationDialog} onOpenChange={setShowNewCommunicationDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-600" />
                Log Communication
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Communication Type</Label>
                <Select value={newCommunication.type} onValueChange={(value) => setNewCommunication({ ...newCommunication, type: value })}>
                  <SelectTrigger data-testid="select-communication-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="call">Phone Call</SelectItem>
                    <SelectItem value="meeting">Meeting</SelectItem>
                    <SelectItem value="message">Message</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Client</Label>
                <Input
                  placeholder="Client name"
                  value={newCommunication.client}
                  onChange={(e) => setNewCommunication({ ...newCommunication, client: e.target.value })}
                  data-testid="input-communication-client"
                />
              </div>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  placeholder="e.g., Project discussion call"
                  value={newCommunication.title}
                  onChange={(e) => setNewCommunication({ ...newCommunication, title: e.target.value })}
                  data-testid="input-communication-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="Summary of the communication..."
                  value={newCommunication.description}
                  onChange={(e) => setNewCommunication({ ...newCommunication, description: e.target.value })}
                  data-testid="input-communication-description"
                />
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setShowNewCommunicationDialog(false)}
                  className="flex-1"
                  data-testid="button-cancel-communication"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    toast({
                      title: "Communication Logged",
                      description: `${newCommunication.type} with ${newCommunication.client} recorded`,
                    });
                    setNewCommunication({ type: 'email', client: '', title: '', description: '' });
                    setShowNewCommunicationDialog(false);
                  }}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  data-testid="button-save-communication"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Log Activity
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* New Reminder Dialog */}
        <Dialog open={showNewReminderDialog} onOpenChange={setShowNewReminderDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Clock4 className="w-5 h-5 text-orange-600" />
                Add Follow-up Reminder
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Task Title</Label>
                <Input
                  placeholder="e.g., Follow-up on proposal"
                  value={newReminder.title}
                  onChange={(e) => setNewReminder({ ...newReminder, title: e.target.value })}
                  data-testid="input-reminder-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Client</Label>
                <Input
                  placeholder="Client name"
                  value={newReminder.client}
                  onChange={(e) => setNewReminder({ ...newReminder, client: e.target.value })}
                  data-testid="input-reminder-client"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="Task details and notes..."
                  value={newReminder.description}
                  onChange={(e) => setNewReminder({ ...newReminder, description: e.target.value })}
                  data-testid="input-reminder-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={newReminder.priority} onValueChange={(value) => setNewReminder({ ...newReminder, priority: value })}>
                  <SelectTrigger data-testid="select-reminder-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="tomorrow">Tomorrow</SelectItem>
                    <SelectItem value="this-week">This Week</SelectItem>
                    <SelectItem value="next-week">Next Week</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setShowNewReminderDialog(false)}
                  className="flex-1"
                  data-testid="button-cancel-reminder"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    toast({
                      title: "Reminder Added",
                      description: `Task for ${newReminder.client} created`,
                    });
                    setNewReminder({ title: '', client: '', description: '', priority: 'today' });
                    setShowNewReminderDialog(false);
                  }}
                  className="flex-1 bg-orange-600 hover:bg-orange-700"
                  data-testid="button-save-reminder"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Add Task
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        </div>
        </div>
        )}

        {/* Automation Section */}
        {activeSection === 'automation' && (
          <AutomationPage />
        )}

        {/* Timer Section */}
        {activeSection === 'timer' && (
          <div className="max-w-7xl mx-auto">
            <h1 className="text-2xl font-bold text-secondary-600 mb-6">Timer</h1>
            <Timer />
          </div>
        )}

        {/* Notes Section */}
        {activeSection === 'documents' && (
          <div className="max-w-7xl mx-auto">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Documents & Notes</h1>
              <p className="text-secondary-500 mt-2">Manage your documents and notes in one place</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Document Upload Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5 text-blue-500" />
                    Document Upload
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      isDragOver 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-secondary-300 hover:border-blue-400 hover:bg-gray-50'
                    }`}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOver(false);
                      const files = e.dataTransfer.files;
                      if (files.length > 0) {
                        handleFileUpload(files);
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOver(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDragOver(false);
                    }}
                    data-testid="document-upload-area"
                  >
                    <Upload className={`w-8 h-8 mx-auto mb-4 ${isDragOver ? 'text-blue-500' : 'text-secondary-400'}`} />
                    <h3 className="text-lg font-medium text-secondary-600 mb-2">
                      Upload Documents
                    </h3>
                    <p className="text-secondary-400 mb-4">
                      Drag and drop files here or click to browse
                    </p>
                    <input
                      type="file"
                      id="file-upload"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handleFileUpload(e.target.files);
                        }
                      }}
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.webp,.svg"
                    />
                    <Button 
                      variant="outline" 
                      onClick={() => document.getElementById('file-upload')?.click()}
                      data-testid="button-browse-files"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Browse Files
                    </Button>
                    <p className="text-xs text-secondary-400 mt-4">
                      Supported: PDF, DOC, XLS, PPT, TXT, Images (Max 10MB)
                    </p>
                  </div>
                  
                  {uploadProgress !== null && (
                    <div className="mt-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-secondary-600">Uploading...</span>
                        <span className="text-sm text-secondary-600">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-secondary-200 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Documents */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-green-500" />
                    Recent Documents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {documents.length === 0 ? (
                      <div className="text-center py-6 text-secondary-400">
                        <FileText className="w-8 h-8 mx-auto mb-2" />
                        <p className="text-sm">No documents uploaded yet</p>
                        <p className="text-xs">Upload your first document using the area above</p>
                      </div>
                    ) : (
                      documents.slice(0, 3).map((doc, index) => {
                        const bgColors = ['bg-green-50', 'bg-blue-50', 'bg-purple-50'];
                        const textColors = ['text-green-600', 'text-blue-600', 'text-purple-600'];
                        const titleColors = ['text-green-900', 'text-blue-900', 'text-purple-900'];
                        return (
                          <div key={doc.id} className={`flex items-center justify-between p-3 ${bgColors[index % 3]} rounded-lg`}>
                            <div className="flex items-center space-x-3">
                              <FileText className={`w-5 h-5 ${textColors[index % 3]}`} />
                              <div>
                                <div className={`font-medium ${titleColors[index % 3]}`}>{doc.name}</div>
                                <div className={`text-sm ${textColors[index % 3]}`}>
                                  {new Date(doc.createdAt).toLocaleDateString()} • {Math.round(doc.size / 1024)} KB
                                </div>
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <Button size="sm" variant="outline" onClick={() => window.open(`/api/documents/${doc.id}/download`, '_blank')}>
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => window.open(`/api/documents/${doc.id}/download`, '_blank')}>
                                <Download className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  
                  <div className="mt-4 text-center">
                    <Button variant="outline" size="sm" onClick={() => window.open('/documents', '_blank')}>
                      View All Documents ({documents.length})
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            {/* Notes Section */}
            <div className="mt-8">
              <Notes />
            </div>
          </div>
        )}

        {/* Secrets Section */}
        {activeSection === 'settings' && (
          <div className="max-w-7xl mx-auto">
            <h1 className="text-2xl font-bold text-secondary-600 mb-6">Settings</h1>
            <Secrets />
          </div>
        )}

        {/* Calendar Section */}
        {activeSection === 'calendar' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Calendar</h1>
              <Button 
                className="bg-primary-600 hover:bg-primary-700"
                data-testid="button-new-meeting"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Meeting
              </Button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Calendar Grid */}
              <div className="lg:col-span-3">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl font-bold">
                        {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </CardTitle>
                      <div className="flex space-x-2">
                        <Button variant="outline" size="sm">
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm">Today</Button>
                        <Button variant="outline" size="sm">
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-7 gap-2 mb-4">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                        <div key={day} className="p-2 text-center font-medium text-secondary-500">
                          {day}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {Array.from({ length: 35 }, (_, i) => {
                        const day = i - 5; // Start from 26th of previous month
                        const date = new Date();
                        date.setDate(day);
                        const isCurrentMonth = day > 0 && day <= 31;
                        const isToday = day === new Date().getDate() && isCurrentMonth;
                        
                        return (
                          <div 
                            key={i} 
                            className={`p-3 h-20 border border-secondary-100 rounded-lg cursor-pointer hover:bg-secondary-50 transition-colors ${
                              !isCurrentMonth ? 'text-secondary-300' : ''
                            } ${isToday ? 'bg-primary-50 border-primary-200' : ''}`}
                          >
                            <div className="font-medium">{day > 0 ? day : ''}</div>
                            {isToday && (
                              <div className="text-xs bg-primary-100 text-primary-600 rounded px-1 mt-1">
                                Today
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Upcoming Meetings Sidebar */}
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Upcoming Meetings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="font-medium text-blue-900">Team Standup</div>
                      <div className="text-sm text-blue-600">Today, 10:00 AM</div>
                    </div>
                    <div className="p-3 bg-green-50 rounded-lg">
                      <div className="font-medium text-green-900">Client Review</div>
                      <div className="text-sm text-green-600">Tomorrow, 2:00 PM</div>
                    </div>
                    <div className="p-3 bg-purple-50 rounded-lg">
                      <div className="font-medium text-purple-900">Project Planning</div>
                      <div className="text-sm text-purple-600">Friday, 11:00 AM</div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* Notes Section */}
        {activeSection === 'notes' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Notes</h1>
              <Button 
                className="bg-primary-600 hover:bg-primary-700"
                data-testid="button-new-note"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Note
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <div className="text-xs text-secondary-400">2 days ago</div>
                </div>
                <h3 className="font-semibold text-secondary-800 mb-2">Meeting Notes</h3>
                <p className="text-sm text-secondary-600 line-clamp-3">
                  Discussed project timeline and deliverables. Need to follow up on budget approval.
                </p>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">Work</span>
                  <MoreVertical className="w-4 h-4 text-secondary-400" />
                </div>
              </Card>
              
              <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <div className="text-xs text-secondary-400">5 days ago</div>
                </div>
                <h3 className="font-semibold text-secondary-800 mb-2">Client Feedback</h3>
                <p className="text-sm text-secondary-600 line-clamp-3">
                  Great response to the new design. They want to proceed with implementation.
                </p>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded">Client</span>
                  <MoreVertical className="w-4 h-4 text-secondary-400" />
                </div>
              </Card>
              
              <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <div className="text-xs text-secondary-400">1 week ago</div>
                </div>
                <h3 className="font-semibold text-secondary-800 mb-2">Ideas & Inspiration</h3>
                <p className="text-sm text-secondary-600 line-clamp-3">
                  Brainstorming session results. Several innovative approaches to explore further.
                </p>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded">Ideas</span>
                  <MoreVertical className="w-4 h-4 text-secondary-400" />
                </div>
              </Card>
              
              {/* Add New Note Card */}
              <Card className="p-4 border-2 border-dashed border-secondary-200 hover:border-primary-300 transition-colors cursor-pointer">
                <div className="flex flex-col items-center justify-center h-32 text-secondary-400">
                  <Plus className="w-8 h-8 mb-2" />
                  <span className="text-sm">Add new note</span>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Clients Section */}
        {activeSection === 'clients' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Clients</h1>
              <Dialog open={showNewClientDialog} onOpenChange={setShowNewClientDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary-600 hover:bg-primary-700"
                    data-testid="button-new-client"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Client
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Add New Client</DialogTitle>
                  </DialogHeader>
                  <ClientForm onSuccess={() => {
                    setShowNewClientDialog(false);
                    queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
                  }} />
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Clients List */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Client Directory</CardTitle>
                      <div className="flex space-x-2">
                        <Input
                          placeholder="Search clients..."
                          className="w-64"
                          data-testid="input-search-clients"
                        />
                        <Button variant="outline" size="sm">
                          <Search className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {clients.length === 0 ? (
                        <div className="text-center py-8 text-secondary-400">
                          <Users className="w-12 h-12 mx-auto mb-4" />
                          <p className="text-lg font-medium">No clients yet</p>
                          <p className="text-sm">Create your first client to get started</p>
                        </div>
                      ) : (
                        clients.map((client, index) => {
                          const avatarColors = [
                            'bg-blue-100 text-blue-600',
                            'bg-purple-100 text-purple-600', 
                            'bg-green-100 text-green-600',
                            'bg-orange-100 text-orange-600',
                            'bg-pink-100 text-pink-600'
                          ];
                          const statusColors = [
                            'bg-green-100 text-green-600',
                            'bg-yellow-100 text-yellow-600',
                            'bg-blue-100 text-blue-600'
                          ];
                          const statusLabels = ['Active', 'Pending', 'Prospect'];
                          
                          return (
                            <div key={client.id} className="flex items-center justify-between p-4 border border-secondary-200 rounded-lg hover:shadow-md transition-shadow">
                              <div className="flex items-center space-x-4">
                                <Avatar className="w-12 h-12">
                                  <AvatarFallback className={avatarColors[index % avatarColors.length]}>
                                    {client.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <h3 className="font-semibold text-secondary-800">{client.name}</h3>
                                  <p className="text-sm text-secondary-500">{client.email}</p>
                                  {client.phone && <p className="text-sm text-secondary-400">{client.phone}</p>}
                                </div>
                              </div>
                              <div className="flex items-center space-x-3">
                                <Badge variant="secondary" className={statusColors[index % statusColors.length]}>
                                  {statusLabels[index % statusLabels.length]}
                                </Badge>
                                <MoreVertical className="w-4 h-4 text-secondary-400 cursor-pointer" />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Client Stats Sidebar */}
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Client Overview</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Total Clients</span>
                      <span className="font-semibold text-lg">{clients.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Active Projects</span>
                      <span className="font-semibold text-lg text-green-600">{Math.floor(clients.length * 0.75)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Documents</span>
                      <span className="font-semibold text-lg text-blue-600">{documents.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">This Month</span>
                      <span className="font-semibold text-lg text-purple-600">{clients.length > 0 ? `$${clients.length * 2.5}K` : '$0'}</span>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <div className="flex-1">
                        <div className="text-sm font-medium">New client added</div>
                        <div className="text-xs text-secondary-500">Enterprise Systems</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <div className="flex-1">
                        <div className="text-sm font-medium">Project completed</div>
                        <div className="text-xs text-secondary-500">TechCorp Industries</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      <div className="flex-1">
                        <div className="text-sm font-medium">Meeting scheduled</div>
                        <div className="text-xs text-secondary-500">Digital Solutions Ltd</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* Tasks/TODO Section */}
        {(activeSection === 'tasks' || activeSection === 'todo') && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">
                {activeSection === 'tasks' ? 'Tasks' : 'Todo List'}
              </h1>
              <Dialog open={showNewTaskDialog} onOpenChange={setShowNewTaskDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary-600 hover:bg-primary-700"
                    data-testid="button-new-task"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Task
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Create New Task</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="task-title">Title</Label>
                      <Input
                        id="task-title"
                        placeholder="Enter task title"
                        value={newTask.title}
                        onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                        data-testid="input-task-title"
                      />
                    </div>
                    <div>
                      <Label htmlFor="task-description">Description</Label>
                      <Textarea
                        id="task-description"
                        placeholder="Task description..."
                        value={newTask.description}
                        onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                        rows={3}
                        data-testid="textarea-task-description"
                      />
                    </div>
                    <div>
                      <Label htmlFor="task-priority">Priority</Label>
                      <Select value={newTask.priority} onValueChange={(value) => setNewTask({ ...newTask, priority: value })}>
                        <SelectTrigger data-testid="select-task-priority">
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="task-due-date">Due Date</Label>
                      <Input
                        id="task-due-date"
                        type="date"
                        value={newTask.dueDate}
                        onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                        data-testid="input-task-due-date"
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => setShowNewTaskDialog(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={() => {
                          // Add task creation logic here
                          toast({
                            title: "Task Created",
                            description: `Task "${newTask.title}" has been added successfully`,
                          });
                          setNewTask({ title: '', description: '', priority: 'medium', dueDate: '' });
                          setShowNewTaskDialog(false);
                        }}
                        disabled={!newTask.title.trim()}
                        data-testid="button-save-task"
                      >
                        Create Task
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3">
                <div className="space-y-4">
                  {/* High Priority Tasks */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-red-500" />
                        High Priority
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <CheckSquare className="w-5 h-5 text-red-500 cursor-pointer" />
                          <div>
                            <div className="font-medium text-red-900">Complete client proposal</div>
                            <div className="text-sm text-red-600">Due: Today at 5:00 PM</div>
                          </div>
                        </div>
                        <Badge className="bg-red-100 text-red-600">Urgent</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <CheckSquare className="w-5 h-5 text-orange-500 cursor-pointer" />
                          <div>
                            <div className="font-medium text-orange-900">Review budget documents</div>
                            <div className="text-sm text-orange-600">Due: Tomorrow</div>
                          </div>
                        </div>
                        <Badge className="bg-orange-100 text-orange-600">High</Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Medium Priority Tasks */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-yellow-500" />
                        Medium Priority
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <CheckSquare className="w-5 h-5 text-yellow-500 cursor-pointer" />
                          <div>
                            <div className="font-medium text-yellow-900">Update project timeline</div>
                            <div className="text-sm text-yellow-600">Due: This week</div>
                          </div>
                        </div>
                        <Badge className="bg-yellow-100 text-yellow-600">Medium</Badge>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                          <div className="line-through">
                            <div className="font-medium text-gray-600">Send monthly report</div>
                            <div className="text-sm text-gray-500">Completed yesterday</div>
                          </div>
                        </div>
                        <Badge className="bg-green-100 text-green-600">Done</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
              
              {/* Task Stats Sidebar */}
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Task Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Total Tasks</span>
                      <span className="font-semibold text-lg">12</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Completed</span>
                      <span className="font-semibold text-lg text-green-600">8</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">In Progress</span>
                      <span className="font-semibold text-lg text-blue-600">3</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Overdue</span>
                      <span className="font-semibold text-lg text-red-600">1</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* Meetings Section */}
        {activeSection === 'meetings' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Meetings</h1>
              <Dialog open={showNewMeetingDialog} onOpenChange={setShowNewMeetingDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary-600 hover:bg-primary-700"
                    data-testid="button-new-meeting"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Schedule Meeting
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Schedule New Meeting</DialogTitle>
                  </DialogHeader>
                  <MeetingForm onSuccess={() => setShowNewMeetingDialog(false)} />
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                {/* Today's Meetings */}
                <Card>
                  <CardHeader>
                    <CardTitle>Today's Meetings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                          <Users className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-blue-900">Team Standup</h3>
                          <p className="text-sm text-blue-600">9:00 AM - 9:30 AM</p>
                          <p className="text-sm text-blue-500">With: Development Team</p>
                        </div>
                      </div>
                      <Button size="sm" variant="outline">Join</Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                          <User2 className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-green-900">Client Review</h3>
                          <p className="text-sm text-green-600">2:00 PM - 3:00 PM</p>
                          <p className="text-sm text-green-500">With: TechCorp Industries</p>
                        </div>
                      </div>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700">Start</Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Upcoming Meetings */}
                <Card>
                  <CardHeader>
                    <CardTitle>This Week</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between p-3 border border-secondary-200 rounded-lg">
                      <div>
                        <div className="font-medium">Project Planning</div>
                        <div className="text-sm text-secondary-500">Tomorrow, 11:00 AM</div>
                      </div>
                      <Badge variant="secondary">Scheduled</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 border border-secondary-200 rounded-lg">
                      <div>
                        <div className="font-medium">Quarterly Review</div>
                        <div className="text-sm text-secondary-500">Friday, 3:00 PM</div>
                      </div>
                      <Badge variant="secondary">Scheduled</Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Meeting Stats */}
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Meeting Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">This Week</span>
                      <span className="font-semibold text-lg">8</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Total Hours</span>
                      <span className="font-semibold text-lg text-blue-600">12.5</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Completed</span>
                      <span className="font-semibold text-lg text-green-600">5</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* Reminders Section */}
        {activeSection === 'reminders' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Reminders</h1>
              <Dialog open={showNewReminderDialog} onOpenChange={setShowNewReminderDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary-600 hover:bg-primary-700"
                    data-testid="button-new-reminder"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Reminder
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Create New Reminder</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="reminder-title">Title</Label>
                      <Input
                        id="reminder-title"
                        placeholder="Enter reminder title"
                        value={newReminder.title}
                        onChange={(e) => setNewReminder({ ...newReminder, title: e.target.value })}
                        data-testid="input-reminder-title"
                      />
                    </div>
                    <div>
                      <Label htmlFor="reminder-description">Description</Label>
                      <Textarea
                        id="reminder-description"
                        placeholder="Reminder description..."
                        value={newReminder.description}
                        onChange={(e) => setNewReminder({ ...newReminder, description: e.target.value })}
                        rows={3}
                        data-testid="textarea-reminder-description"
                      />
                    </div>
                    <div>
                      <Label htmlFor="reminder-priority">Due</Label>
                      <Select value={newReminder.priority} onValueChange={(value) => setNewReminder({ ...newReminder, priority: value })}>
                        <SelectTrigger data-testid="select-reminder-priority">
                          <SelectValue placeholder="Select when this is due" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="today">Today</SelectItem>
                          <SelectItem value="tomorrow">Tomorrow</SelectItem>
                          <SelectItem value="week">This Week</SelectItem>
                          <SelectItem value="month">This Month</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => setShowNewReminderDialog(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={() => {
                          toast({
                            title: "Reminder Created",
                            description: `Reminder "${newReminder.title}" has been added successfully`,
                          });
                          setNewReminder({ title: '', client: '', description: '', priority: 'today' });
                          setShowNewReminderDialog(false);
                        }}
                        disabled={!newReminder.title.trim()}
                        data-testid="button-save-reminder"
                      >
                        Create Reminder
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card className="bg-red-50 border-red-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <AlertCircle className="w-5 h-5 text-red-500 mt-1" />
                    <Badge className="bg-red-100 text-red-600">Overdue</Badge>
                  </div>
                  <h3 className="font-semibold text-red-900 mb-2">Follow up with lead</h3>
                  <p className="text-sm text-red-700 mb-3">Contact Digital Solutions about their requirements</p>
                  <p className="text-xs text-red-600">Due: 2 days ago</p>
                </CardContent>
              </Card>

              <Card className="bg-orange-50 border-orange-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <Clock4 className="w-5 h-5 text-orange-500 mt-1" />
                    <Badge className="bg-orange-100 text-orange-600">Today</Badge>
                  </div>
                  <h3 className="font-semibold text-orange-900 mb-2">Send invoice</h3>
                  <p className="text-sm text-orange-700 mb-3">Invoice TechCorp for completed project</p>
                  <p className="text-xs text-orange-600">Due: Today</p>
                </CardContent>
              </Card>

              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <Bell className="w-5 h-5 text-blue-500 mt-1" />
                    <Badge className="bg-blue-100 text-blue-600">Tomorrow</Badge>
                  </div>
                  <h3 className="font-semibold text-blue-900 mb-2">Prepare presentation</h3>
                  <p className="text-sm text-blue-700 mb-3">Create slides for quarterly review meeting</p>
                  <p className="text-xs text-blue-600">Due: Tomorrow</p>
                </CardContent>
              </Card>

              <Card className="bg-purple-50 border-purple-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <Calendar className="w-5 h-5 text-purple-500 mt-1" />
                    <Badge className="bg-purple-100 text-purple-600">This Week</Badge>
                  </div>
                  <h3 className="font-semibold text-purple-900 mb-2">Team performance review</h3>
                  <p className="text-sm text-purple-700 mb-3">Schedule individual 1:1s with team members</p>
                  <p className="text-xs text-purple-600">Due: Friday</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Deals Section */}
        {activeSection === 'deals' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Sales Pipeline</h1>
              <Dialog open={showNewDealDialog} onOpenChange={setShowNewDealDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary-600 hover:bg-primary-700"
                    data-testid="button-new-deal"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Deal
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Create New Deal</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="deal-title">Deal Title</Label>
                      <Input
                        id="deal-title"
                        placeholder="Enter deal title"
                        value={newDeal.title}
                        onChange={(e) => setNewDeal({ ...newDeal, title: e.target.value })}
                        data-testid="input-deal-title"
                      />
                    </div>
                    <div>
                      <Label htmlFor="deal-client">Client</Label>
                      <Input
                        id="deal-client"
                        placeholder="Client or company name"
                        value={newDeal.client}
                        onChange={(e) => setNewDeal({ ...newDeal, client: e.target.value })}
                        data-testid="input-deal-client"
                      />
                    </div>
                    <div>
                      <Label htmlFor="deal-value">Deal Value ($)</Label>
                      <Input
                        id="deal-value"
                        placeholder="Enter deal value"
                        type="number"
                        value={newDeal.value}
                        onChange={(e) => setNewDeal({ ...newDeal, value: e.target.value })}
                        data-testid="input-deal-value"
                      />
                    </div>
                    <div>
                      <Label htmlFor="deal-probability">Probability (%)</Label>
                      <Input
                        id="deal-probability"
                        placeholder="Success probability"
                        type="number"
                        max="100"
                        value={newDeal.probability}
                        onChange={(e) => setNewDeal({ ...newDeal, probability: e.target.value })}
                        data-testid="input-deal-probability"
                      />
                    </div>
                    <div>
                      <Label htmlFor="deal-close-date">Expected Close Date</Label>
                      <Input
                        id="deal-close-date"
                        type="date"
                        value={newDeal.closeDate}
                        onChange={(e) => setNewDeal({ ...newDeal, closeDate: e.target.value })}
                        data-testid="input-deal-close-date"
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => setShowNewDealDialog(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={() => {
                          toast({
                            title: "Deal Created",
                            description: `Deal "${newDeal.title}" has been added to the pipeline`,
                          });
                          setNewDeal({ title: '', client: '', value: '', probability: '', closeDate: '' });
                          setShowNewDealDialog(false);
                        }}
                        disabled={!newDeal.title.trim() || !newDeal.client.trim()}
                        data-testid="button-save-deal"
                      >
                        Create Deal
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Prospecting */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-blue-600">Prospecting</CardTitle>
                  <p className="text-sm text-secondary-500">$42,000 total</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="font-medium text-blue-900">New Startup</div>
                    <div className="text-sm text-blue-600">$15,000</div>
                    <div className="text-xs text-blue-500 mt-1">20% probability</div>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="font-medium text-blue-900">Enterprise Corp</div>
                    <div className="text-sm text-blue-600">$27,000</div>
                    <div className="text-xs text-blue-500 mt-1">15% probability</div>
                  </div>
                </CardContent>
              </Card>

              {/* Qualified */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-yellow-600">Qualified</CardTitle>
                  <p className="text-sm text-secondary-500">$68,500 total</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-yellow-50 rounded-lg">
                    <div className="font-medium text-yellow-900">Digital Solutions</div>
                    <div className="text-sm text-yellow-600">$28,500</div>
                    <div className="text-xs text-yellow-500 mt-1">50% probability</div>
                  </div>
                  <div className="p-3 bg-yellow-50 rounded-lg">
                    <div className="font-medium text-yellow-900">Innovation Labs</div>
                    <div className="text-sm text-yellow-600">$40,000</div>
                    <div className="text-xs text-yellow-500 mt-1">60% probability</div>
                  </div>
                </CardContent>
              </Card>

              {/* Proposal */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-purple-600">Proposal</CardTitle>
                  <p className="text-sm text-secondary-500">$112,200 total</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <div className="font-medium text-purple-900">TechCorp Industries</div>
                    <div className="text-sm text-purple-600">$45,000</div>
                    <div className="text-xs text-purple-500 mt-1">80% probability</div>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <div className="font-medium text-purple-900">Enterprise Systems</div>
                    <div className="text-sm text-purple-600">$67,200</div>
                    <div className="text-xs text-purple-500 mt-1">75% probability</div>
                  </div>
                </CardContent>
              </Card>

              {/* Closed Won */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-green-600">Closed Won</CardTitle>
                  <p className="text-sm text-secondary-500">$89,000 total</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="font-medium text-green-900">Startup Innovations</div>
                    <div className="text-sm text-green-600">$35,000</div>
                    <div className="text-xs text-green-500 mt-1">Closed this month</div>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="font-medium text-green-900">Tech Partners</div>
                    <div className="text-sm text-green-600">$54,000</div>
                    <div className="text-xs text-green-500 mt-1">Closed last month</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Communications Section */}
        {activeSection === 'communications' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">Communications</h1>
              <Dialog open={showNewCommunicationDialog} onOpenChange={setShowNewCommunicationDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary-600 hover:bg-primary-700"
                    data-testid="button-log-communication"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Log Communication
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Log New Communication</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="comm-type">Type</Label>
                      <Select value={newCommunication.type} onValueChange={(value) => setNewCommunication({ ...newCommunication, type: value })}>
                        <SelectTrigger data-testid="select-communication-type">
                          <SelectValue placeholder="Select communication type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="call">Phone Call</SelectItem>
                          <SelectItem value="meeting">Meeting</SelectItem>
                          <SelectItem value="message">Message</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="comm-client">Client/Contact</Label>
                      <Input
                        id="comm-client"
                        placeholder="Client or contact name"
                        value={newCommunication.client}
                        onChange={(e) => setNewCommunication({ ...newCommunication, client: e.target.value })}
                        data-testid="input-communication-client"
                      />
                    </div>
                    <div>
                      <Label htmlFor="comm-title">Subject/Title</Label>
                      <Input
                        id="comm-title"
                        placeholder="Communication subject"
                        value={newCommunication.title}
                        onChange={(e) => setNewCommunication({ ...newCommunication, title: e.target.value })}
                        data-testid="input-communication-title"
                      />
                    </div>
                    <div>
                      <Label htmlFor="comm-description">Details</Label>
                      <Textarea
                        id="comm-description"
                        placeholder="Communication details and notes..."
                        value={newCommunication.description}
                        onChange={(e) => setNewCommunication({ ...newCommunication, description: e.target.value })}
                        rows={4}
                        data-testid="textarea-communication-description"
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => setShowNewCommunicationDialog(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={() => {
                          toast({
                            title: "Communication Logged",
                            description: `${newCommunication.type} with ${newCommunication.client} has been logged`,
                          });
                          setNewCommunication({ type: 'email', client: '', title: '', description: '' });
                          setShowNewCommunicationDialog(false);
                        }}
                        disabled={!newCommunication.title.trim() || !newCommunication.client.trim()}
                        data-testid="button-save-communication"
                      >
                        Log Communication
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Communications</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start space-x-4 p-4 bg-blue-50 rounded-lg">
                      <Mail className="w-5 h-5 text-blue-500 mt-1" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-blue-900">Email: Project Update</h3>
                          <span className="text-xs text-blue-600">2 hours ago</span>
                        </div>
                        <p className="text-sm text-blue-700 mt-1">Sent project status to TechCorp Industries</p>
                        <p className="text-xs text-blue-600 mt-2">To: john.doe@techcorp.com</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4 p-4 bg-green-50 rounded-lg">
                      <Phone className="w-5 h-5 text-green-500 mt-1" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-green-900">Call: Requirements Discussion</h3>
                          <span className="text-xs text-green-600">Yesterday</span>
                        </div>
                        <p className="text-sm text-green-700 mt-1">45-minute call about project scope</p>
                        <p className="text-xs text-green-600 mt-2">With: Digital Solutions Ltd</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-4 p-4 bg-purple-50 rounded-lg">
                      <MessageSquare className="w-5 h-5 text-purple-500 mt-1" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-purple-900">Meeting: Quarterly Review</h3>
                          <span className="text-xs text-purple-600">3 days ago</span>
                        </div>
                        <p className="text-sm text-purple-700 mt-1">Discussed Q4 goals and budget planning</p>
                        <p className="text-xs text-purple-600 mt-2">With: Enterprise Systems team</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Communication Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">This Week</span>
                      <span className="font-semibold text-lg">23</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Emails</span>
                      <span className="font-semibold text-lg text-blue-600">15</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Calls</span>
                      <span className="font-semibold text-lg text-green-600">6</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-secondary-600">Meetings</span>
                      <span className="font-semibold text-lg text-purple-600">2</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* AI Insights Section */}
        {activeSection === 'ai-insights' && (
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-secondary-600">AI Insights</h1>
              <Button 
                className="bg-primary-600 hover:bg-primary-700"
                data-testid="button-generate-insights"
                onClick={() => {
                  toast({
                    title: "AI Insights Generated",
                    description: "Fresh insights have been generated based on your latest business data",
                  });
                }}
              >
                <Bot className="w-4 h-4 mr-2" />
                Generate Insights
              </Button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-500" />
                    Performance Insights
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h3 className="font-medium text-green-900 mb-2">Revenue Growth</h3>
                    <p className="text-sm text-green-700">Your monthly revenue has increased by 23% compared to last month. Keep up the great work!</p>
                  </div>
                  
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h3 className="font-medium text-blue-900 mb-2">Client Satisfaction</h3>
                    <p className="text-sm text-blue-700">Client satisfaction scores are 15% above industry average. Focus on maintaining this excellence.</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-purple-500" />
                    Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h3 className="font-medium text-purple-900 mb-2">Follow-up Opportunities</h3>
                    <p className="text-sm text-purple-700">3 prospects haven't been contacted in over a week. Consider sending follow-up emails.</p>
                  </div>
                  
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <h3 className="font-medium text-orange-900 mb-2">Meeting Optimization</h3>
                    <p className="text-sm text-orange-700">Your Tuesday meetings run 20% longer than scheduled. Consider better time management.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Contact section */}
        {activeSection === 'contact' && (
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-secondary-600 mb-2">Contact & Support</h1>
              <p className="text-secondary-500">Get in touch with our team for assistance</p>
            </div>
            
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="w-5 h-5" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Mail className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium">Email Support</p>
                      <p className="text-secondary-500 text-sm">support@xilo.com</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <Phone className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium">Phone Support</p>
                      <p className="text-secondary-500 text-sm">+1 (555) 123-XILO</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-medium">Live Chat</p>
                      <p className="text-secondary-500 text-sm">Available 9 AM - 6 PM EST</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings2 className="w-5 h-5" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Link href="/contact">
                    <Button className="w-full justify-start" variant="outline">
                      <Mail className="w-4 h-4 mr-2" />
                      Send Support Request
                    </Button>
                  </Link>
                  
                  <Button className="w-full justify-start" variant="outline" onClick={() => window.open('mailto:support@xilo.com')}>
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Email Us Directly
                  </Button>
                  
                  <Link href="/pricing">
                    <Button className="w-full justify-start" variant="outline">
                      <CreditCard className="w-4 h-4 mr-2" />
                      View Pricing & Plans
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Pricing section */}
        {activeSection === 'pricing' && (
          <div className="max-w-4xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-secondary-600 mb-2">Pricing & Plans</h1>
              <p className="text-secondary-500">Choose the plan that works best for your business</p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8">
              {/* Free Plan */}
              <Card className="relative">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Free Plan</span>
                    {!isPro && <Badge variant="outline">Current Plan</Badge>}
                  </CardTitle>
                  <div className="text-3xl font-bold">$0<span className="text-lg font-normal text-secondary-500">/month</span></div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Up to 50 clients</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Basic meeting scheduling</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Email notifications</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Basic calendar integration</span>
                    </li>
                  </ul>
                  <Button variant="outline" className="w-full" disabled={!isPro}>
                    {!isPro ? 'Current Plan' : 'Downgrade'}
                  </Button>
                </CardContent>
              </Card>

              {/* Pro Plan */}
              <Card className="relative border-2 border-primary-500">
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-primary-500">Most Popular</Badge>
                </div>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Pro Plan</span>
                    {isPro ? <Badge className="bg-green-100 text-green-800">Active</Badge> : <Badge className="bg-green-100 text-green-800">Recommended</Badge>}
                  </CardTitle>
                  <div className="text-3xl font-bold">$29<span className="text-lg font-normal text-secondary-500">/month</span></div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Everything in Free</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Unlimited clients</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Video conferencing</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">AI-powered analytics</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm">Priority support</span>
                    </li>
                  </ul>
                  {isPro ? (
                    <Button className="w-full" disabled>
                      Current Plan
                    </Button>
                  ) : (
                    <Link href="/subscribe">
                      <Button className="w-full bg-primary-500 hover:bg-primary-600">
                        Upgrade to Pro
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            </div>
            
            <div className="mt-8 text-center">
              <Link href="/pricing">
                <Button variant="outline">
                  View Detailed Pricing
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Health scores placeholder */}
        {activeSection === 'health-scores' && (
          <div className="max-w-7xl mx-auto text-center py-20">
            <div className="w-16 h-16 bg-primary-50 rounded-lg mx-auto mb-4 flex items-center justify-center">
              <Settings2 className="w-8 h-8 text-primary-500" />
            </div>
            <h1 className="text-2xl font-bold text-secondary-600 mb-2 capitalize">
              {activeSection.replace('-', ' ')}
            </h1>
            <p className="text-secondary-500">
              This section is coming soon. Stay tuned for updates!
            </p>
          </div>
        )}

        </div>
      </div>
    </div>
  );
}
