import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, Clock, BarChart3, Settings, Home, Shield, CreditCard, Brain, Package, Download, Zap, CheckSquare, List, Timer as TimerIcon, FileText, Lock, LogOut, MessageCircle, Bell, Heart, TrendingUp, Mail, ChevronLeft, ChevronRight } from "lucide-react";
import SubscriptionBadge from "@/components/subscription-badge";
import { SidebarTimer } from "@/components/sidebar-timer";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, createContext, useContext } from "react";

// Context for sidebar state management
interface SidebarContextType {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar-collapsed');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', JSON.stringify(isCollapsed));
  }, [isCollapsed]);

  return (
    <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed }}>
      {children}
    </SidebarContext.Provider>
  );
}

export default function Sidebar() {
  const [location] = useLocation();
  const { t } = useLanguage();
  const { user, isAuthenticated, firebaseUser } = useAuth();
  const { toast } = useToast();
  const { isCollapsed, setIsCollapsed } = useSidebar();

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

  // Free features - always available
  const freeFeatures = [
    { name: "Timer", href: "/timer", icon: TimerIcon, isFree: true },
    { name: "Documents", href: "/documents", icon: FileText, isFree: true },
  ];

  // Pro features - require subscription
  const proFeatures = [
    { name: t('clients.title'), href: "/clients", icon: Users, isFree: false },
    { name: "Calendar", href: "/calendar", icon: Calendar, isFree: false },
    { name: t('meetings.title'), href: "/meetings", icon: Clock, isFree: false },
    { name: "Tasks", href: "/tasks", icon: CheckSquare, isFree: false },
    { name: "Personal Tasks", href: "/todo", icon: List, isFree: false },
    { name: "Recent Communications", href: "/communications", icon: MessageCircle, isFree: false },
    { name: "Follow-up Reminders", href: "/reminders", icon: Bell, isFree: false },
    { name: "Client Health Scores", href: "/health-scores", icon: Heart, isFree: false },
    { name: "Active Deals", href: "/deals", icon: TrendingUp, isFree: false },
    { name: "AI Insights", href: "/ai-insights", icon: Brain, isFree: false },
    { name: t('automation.workflows'), href: "/automation", icon: Zap, isFree: false },
  ];

  // Always available features
  const alwaysAvailable = [
    { name: "Contact", href: "/contact", icon: Mail, isFree: true },
    { name: t('nav.pricing'), href: "/pricing", icon: CreditCard, isFree: true },
    { name: "Settings", href: "/settings", icon: Settings, isFree: true },
  ];

  // Logout option
  const logoutOption = [
    { name: t('nav.signout'), href: "#", icon: LogOut, isFree: true, isLogout: true },
  ];

  const navigation = [...freeFeatures, ...proFeatures, ...alwaysAvailable, ...logoutOption];

  const isActive = (href: string) => {
    if (href === "/") {
      return location === href;
    }
    return location.startsWith(href);
  };

  const handleLogout = async () => {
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
  };

  return (
    <aside 
      className={`${isCollapsed ? 'w-16' : 'w-64'} bg-white shadow-lg border-r border-secondary-100 fixed h-screen z-30 lg:block transition-all duration-300`} 
      data-testid="sidebar"
    >
      {/* Header - Fixed */}
      <div className={`${isCollapsed ? 'p-3' : 'p-6'} border-b border-secondary-100 relative`}>
        {/* Toggle Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`absolute ${isCollapsed ? 'top-2 right-2' : 'top-4 right-2'} z-10 w-6 h-6 p-0 hover:bg-gray-100`}
          data-testid="sidebar-toggle"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </Button>

        <div className="flex items-center space-x-3">
          <div className={`${isCollapsed ? 'w-8 h-8' : 'w-10 h-10'} bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-lg transition-all duration-300`}>
            <div className="grid grid-cols-2 gap-0.5">
              <div className={`${isCollapsed ? 'w-1 h-1' : 'w-1.5 h-1.5'} bg-white rounded-full opacity-95 transition-all duration-300`}></div>
              <div className={`${isCollapsed ? 'w-1 h-1' : 'w-1.5 h-1.5'} bg-white rounded-full opacity-95 transition-all duration-300`}></div>
              <div className={`${isCollapsed ? 'w-1 h-1' : 'w-1.5 h-1.5'} bg-white rounded-full opacity-95 transition-all duration-300`}></div>
              <div className={`${isCollapsed ? 'w-1 h-1' : 'w-1.5 h-1.5'} bg-white rounded-full opacity-95 transition-all duration-300`}></div>
            </div>
            <svg className={`absolute ${isCollapsed ? 'w-4 h-4' : 'w-5 h-5'} transition-all duration-300`} viewBox="0 0 20 20">
              <path d="M5 5 L15 15 M15 5 L5 15" stroke="white" strokeWidth="1.5" opacity="0.7"/>
              <path d="M5 5 L15 5 M5 15 L15 15" stroke="white" strokeWidth="1" opacity="0.5"/>
            </svg>
          </div>
          {!isCollapsed && (
            <div className="flex-1">
              <h1 className="text-xl font-bold text-secondary-600">Xilo</h1>
              <div className="flex items-center space-x-2 mt-1">
                <p className="text-sm text-secondary-400">{t('landing.enterpriseEdition')}</p>
                <SubscriptionBadge />
              </div>
            </div>
          )}
        </div>
        
        {/* User Profile Section */}
        {user && !isCollapsed && (
          <div className="mt-4 p-3 bg-secondary-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                {user.firstName ? user.firstName.charAt(0).toUpperCase() : user.email?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-secondary-700 truncate" data-testid="text-user-name">
                  {user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email}
                </p>
                {user.title && (
                  <p className="text-xs text-secondary-600 truncate font-medium" data-testid="text-user-title">
                    {user.title}
                  </p>
                )}
                <p className="text-xs text-secondary-500 truncate" data-testid="text-user-email">
                  {user.email}
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Collapsed User Avatar */}
        {user && isCollapsed && (
          <div className="mt-2 flex justify-center">
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
              {user.firstName ? user.firstName.charAt(0).toUpperCase() : user.email?.charAt(0).toUpperCase() || 'U'}
            </div>
          </div>
        )}
      </div>
      
      {/* Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto" style={{ height: 'calc(100vh - 120px - 180px)' }}>
        <nav className={`${isCollapsed ? 'p-2' : 'p-4'}`}>
          <ul className="space-y-2">
            {navigation.map((item) => {
              const active = isActive(item.href);
              const isLocked = !item.isFree && !isPro;
              const isLogout = (item as any).isLogout;
              
              return (
                <li key={item.name}>
                  {isLogout ? (
                    <div 
                      onClick={handleLogout}
                      className={`
                        flex items-center ${isCollapsed ? 'justify-center p-2' : 'space-x-3 p-3'} rounded-lg transition-colors cursor-pointer
                        text-red-500 hover:bg-red-50 hover:text-red-600 relative group
                      `} 
                      data-testid="nav-logout"
                      title={isCollapsed ? item.name : undefined}
                    >
                      <item.icon className="w-5 h-5" />
                      {!isCollapsed && <span>{item.name}</span>}
                      {isCollapsed && (
                        <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                          {item.name}
                        </div>
                      )}
                    </div>
                  ) : isLocked ? (
                    <Link href="/pricing">
                      <div className={`
                        flex items-center ${isCollapsed ? 'justify-center p-2' : 'space-x-3 p-3'} rounded-lg transition-colors cursor-pointer
                        text-secondary-400 hover:bg-secondary-50 relative group
                      `} data-testid={`nav-${item.name.toLowerCase()}-locked`}
                          title={isCollapsed ? item.name : undefined}>
                        <item.icon className="w-5 h-5" />
                        {!isCollapsed && (
                          <>
                            <span>{item.name}</span>
                            <div className="flex-1"></div>
                            <Lock className="w-4 h-4 text-secondary-400" />
                            <Badge variant="outline" className="text-xs bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
                              Pro
                            </Badge>
                          </>
                        )}
                        {isCollapsed && (
                          <>
                            <Lock className="absolute -top-1 -right-1 w-3 h-3 text-yellow-500" />
                            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                              {item.name} (Pro)
                            </div>
                          </>
                        )}
                      </div>
                    </Link>
                  ) : (
                    <Link href={item.href}>
                      <div className={`
                        flex items-center ${isCollapsed ? 'justify-center p-2' : 'space-x-3 p-3'} rounded-lg transition-colors cursor-pointer relative group
                        ${active 
                          ? 'bg-primary-50 text-primary-600 font-medium' 
                          : 'text-secondary-500 hover:bg-secondary-50'
                        }
                      `} data-testid={`nav-${item.name.toLowerCase()}`}
                          title={isCollapsed ? item.name : undefined}>
                        <item.icon className="w-5 h-5" />
                        {!isCollapsed && <span>{item.name}</span>}
                        {isCollapsed && (
                          <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                            {item.name}
                          </div>
                        )}
                      </div>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      
      {/* Timer Widget */}
      {!isCollapsed && <SidebarTimer />}
      
      {/* Footer - Fixed */}
      <div className={`${isCollapsed ? 'p-2' : 'p-4'} border-t border-secondary-100`}>
        {!isCollapsed ? (
          <div className="bg-accent-50 p-3 rounded-lg">
            <div className="flex items-center space-x-2 mb-1">
              <Shield className="text-accent-600 w-4 h-4" />
              <span className="text-xs font-medium text-accent-600">{t('features.enterpriseSecurity')}</span>
            </div>
            <p className="text-xs text-secondary-500">SSO enabled with advanced encryption</p>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="bg-accent-50 p-2 rounded-lg group relative">
              <Shield className="text-accent-600 w-4 h-4" />
              <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                {t('features.enterpriseSecurity')}
              </div>
            </div>
          </div>
        )}
        
        <div className="mt-3">
          <Button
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
            variant="outline"
            className="w-full"
            data-testid="button-logout"
          >
            {t('nav.signout')}
          </Button>
        </div>
      </div>
    </aside>
  );
}
