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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Clock, Users, TrendingUp, Plus, Search, Bell, ChevronDown, Zap, Play, Settings2, Mail, Bot, LogOut, CreditCard, DollarSign, Target, Activity, Phone, MessageSquare, AlertCircle, CheckCircle2, User2, Building2, Heart, Star, ArrowUp, ArrowDown, FileText, Clock4, Edit, Trash2, Save, X, MoreHorizontal, PhoneCall, StickyNote, Shield, Menu, Home, BarChart3, VideoIcon, Bot as BotIcon } from "lucide-react";
import Dialer from "@/components/dialer";
import { signOut } from "@/lib/auth";
import MeetingForm from "@/components/meeting-form";
import { SearchCopilot } from "@/components/search-copilot";
import { MeetingAnalytics } from "@/components/meeting-analytics";
import { MeetingRecommendations } from "@/components/meeting-recommendations";
import { Timer } from "@/components/timer";
import Notes from "@/components/notes";
import Secrets from "@/components/secrets";
import type { MeetingWithClient, User } from "@shared/schema";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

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
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-secondary-100 sticky top-0 z-20">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button 
                className="p-2 hover:bg-secondary-100 rounded-lg transition-colors"
                data-testid="button-panel-toggle"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                <Menu className="w-6 h-6 text-secondary-600" />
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
              <Popover>
                <PopoverTrigger asChild>
                  <button className="relative p-2 text-secondary-400 hover:text-secondary-600 transition-colors" data-testid="button-notifications">
                    <Bell className="w-5 h-5" />
                    {notifications.filter(n => !n.read).length > 0 && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-80" align="end">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-sm">Notifications</h4>
                      {notifications.filter(n => !n.read).length > 0 && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="text-xs h-6 px-2"
                          onClick={() => markAllAsRead.mutate()}
                          disabled={markAllAsRead.isPending}
                        >
                          Mark all read
                        </Button>
                      )}
                    </div>
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {notificationsLoading ? (
                        <div className="flex items-center space-x-2 p-3">
                          <div className="w-4 h-4 border-2 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
                          <span className="text-sm text-secondary-400">Loading notifications...</span>
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="text-center py-6 text-secondary-400">
                          <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No notifications yet</p>
                        </div>
                      ) : (
                        notifications.map((notification) => {
                          const getNotificationIcon = (type: string) => {
                            switch (type) {
                              case 'meeting_reminder':
                                return <Bell className="w-4 h-4 text-blue-500 mt-0.5" />;
                              case 'meeting_confirmation':
                                return <Calendar className="w-4 h-4 text-green-500 mt-0.5" />;
                              case 'email':
                                return <Mail className="w-4 h-4 text-purple-500 mt-0.5" />;
                              default:
                                return <Bell className="w-4 h-4 text-gray-500 mt-0.5" />;
                            }
                          };

                          const getNotificationBgColor = (type: string) => {
                            switch (type) {
                              case 'meeting_reminder':
                                return 'bg-blue-50 border-blue-200';
                              case 'meeting_confirmation':
                                return 'bg-green-50 border-green-200';
                              case 'email':
                                return 'bg-purple-50 border-purple-200';
                              default:
                                return 'bg-gray-50 border-gray-200';
                            }
                          };

                          return (
                            <div 
                              key={notification.id} 
                              className={`p-3 rounded-lg border ${getNotificationBgColor(notification.type)} ${!notification.read ? 'ring-1 ring-primary-200' : ''}`}
                            >
                              <div className="flex items-start space-x-2">
                                {getNotificationIcon(notification.type)}
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-secondary-800 truncate">{notification.title}</p>
                                  <p className="text-xs text-secondary-600 mt-1">{notification.message}</p>
                                  {notification.timestamp && (
                                    <p className="text-xs text-secondary-400 mt-2">
                                      {new Date(notification.timestamp).toLocaleDateString()} {new Date(notification.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  )}
                                </div>
                                {!notification.read && (
                                  <div className="w-2 h-2 bg-primary-500 rounded-full mt-1.5"></div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
              
              {/* User Profile */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center space-x-3 hover:bg-secondary-50 rounded-lg p-2 transition-colors" data-testid="button-user-profile">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={user?.profileImageUrl || ''} alt={`${user?.firstName} ${user?.lastName}`} />
                      <AvatarFallback>{user?.firstName?.[0]}{user?.lastName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <p className="text-sm font-medium text-secondary-600">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-secondary-400">Founder & CEO</p>
                    </div>
                    <ChevronDown className="w-4 h-4 text-secondary-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      <p className="font-medium text-sm">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-secondary-400">{user?.email}</p>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => window.location.href = '/settings'}>
                    <Settings2 className="w-4 h-4 mr-2" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => window.location.href = '/pricing'}>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Billing
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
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
                    className="text-red-600 focus:text-red-600"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-72 bg-white shadow-xl transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo/Brand Section */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                <Calendar className="text-white w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Xilo</h1>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">Enterprise Edition</span>
                  <span className="px-2 py-1 bg-yellow-400 text-yellow-900 text-xs font-medium rounded">Pro</span>
                </div>
              </div>
            </div>
            
            {/* User Profile */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-medium text-sm">M</span>
              </div>
              <div>
                <p className="font-medium text-gray-900 text-sm">{user?.firstName || 'Marecar'} {user?.lastName || 'Riyaz'}</p>
                <p className="text-gray-500 text-xs">{user?.email || 'techriyaz@gmail.com'}</p>
              </div>
            </div>
          </div>
          
          {/* Navigation Menu */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            <button
              onClick={() => {
                setActiveSection('dashboard');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                activeSection === 'dashboard' 
                  ? 'bg-blue-50 text-blue-600' 
                  : 'text-gray-600 hover:bg-gray-50'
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
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
              data-testid="nav-timer"
            >
              <Clock className="w-5 h-5" />
              <span className="font-medium">Timer</span>
            </button>
            
            <button
              onClick={() => {
                setActiveSection('documents');
                setSidebarOpen(false);
              }}
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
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
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
              data-testid="nav-clients"
            >
              <Users className="w-5 h-5" />
              <span className="font-medium">Clients</span>
            </button>
            
            <button
              onClick={() => {
                setActiveSection('calendar');
                setSidebarOpen(false);
              }}
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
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
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
              data-testid="nav-meetings"
            >
              <Clock4 className="w-5 h-5" />
              <span className="font-medium">Meetings</span>
            </button>
            
            <button
              onClick={() => {
                setActiveSection('tasks');
                setSidebarOpen(false);
              }}
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
              data-testid="nav-tasks"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-medium">Tasks</span>
            </button>
            
            <button
              onClick={() => {
                setActiveSection('personal-tasks');
                setSidebarOpen(false);
              }}
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
              data-testid="nav-personal-tasks"
            >
              <User2 className="w-5 h-5" />
              <span className="font-medium">Personal Tasks</span>
            </button>
            
            <button
              onClick={() => {
                setActiveSection('recent');
                setSidebarOpen(false);
              }}
              className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-colors text-gray-600 hover:bg-gray-50"
              data-testid="nav-recent"
            >
              <Clock className="w-5 h-5" />
              <span className="font-medium">Recent</span>
            </button>
          </nav>
          
          {/* Enterprise Security Section */}
          <div className="p-4 border-t border-gray-100">
            <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <Shield className="w-4 h-4 text-teal-600" />
                <span className="text-sm font-medium text-teal-800">Enterprise Security</span>
              </div>
              <p className="text-xs text-teal-600">SSO enabled with advanced encryption</p>
            </div>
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
      <div className={`transition-all duration-300 ${sidebarOpen ? 'ml-0' : 'ml-0'}`}>
        <div className="p-6">
          
        {/* Conditional Content Based on Active Section */}
        {activeSection === 'dashboard' && (
          <div className="max-w-7xl mx-auto">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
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
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-6">
          <Notes />
          <Secrets />
        </div>

        {/* Analytics Dashboard */}
        <div className="mb-6">
          <MeetingAnalytics />
        </div>

        {/* Recent Meetings Table */}
        <Card className="mb-6">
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
        )}

        {activeSection === 'timer' && (
          <div className="max-w-4xl mx-auto">
            <Timer />
          </div>
        )}

        {activeSection === 'documents' && (
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-3">
                  <FileText className="w-6 h-6" />
                  <span>Documents</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Document Management</h3>
                  <p className="text-gray-500 mb-6">Organize and manage your business documents</p>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeSection === 'clients' && (
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-3">
                  <Users className="w-6 h-6" />
                  <span>Clients</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Client Management</h3>
                  <p className="text-gray-500 mb-6">Manage your client relationships and contacts</p>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add New Client
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeSection === 'calendar' && (
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-3">
                  <Calendar className="w-6 h-6" />
                  <span>Calendar</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Calendar View</h3>
                  <p className="text-gray-500 mb-6">View and manage your scheduled appointments</p>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Schedule Event
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeSection === 'meetings' && (
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-3">
                  <Clock4 className="w-6 h-6" />
                  <span>Meetings</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Clock4 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Meeting Management</h3>
                  <p className="text-gray-500 mb-6">Schedule and manage your meetings</p>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Schedule Meeting
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeSection === 'tasks' && (
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-3">
                  <CheckCircle2 className="w-6 h-6" />
                  <span>Tasks</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <CheckCircle2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Task Management</h3>
                  <p className="text-gray-500 mb-6">Organize and track your business tasks</p>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Task
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeSection === 'personal-tasks' && (
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-3">
                  <User2 className="w-6 h-6" />
                  <span>Personal Tasks</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <User2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Personal Task Management</h3>
                  <p className="text-gray-500 mb-6">Manage your personal to-do list and reminders</p>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Personal Task
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeSection === 'recent' && (
          <div className="max-w-6xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-3">
                  <Clock className="w-6 h-6" />
                  <span>Recent Activity</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Recent Activity</h3>
                  <p className="text-gray-500 mb-6">View your recent activities and history</p>
                  <Button>
                    <Activity className="w-4 h-4 mr-2" />
                    View All Activity
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        </div>
      </div>
    </div>
  );
}
