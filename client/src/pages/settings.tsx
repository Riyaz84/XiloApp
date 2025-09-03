import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Settings, User, Bell, Shield, Palette, Globe, Key, Database, Bot, Brain } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { ChatbotWidget } from "@/components/chatbot";
import { CardDescription } from "@/components/ui/card";

export default function SettingsPage() {
  const { t, language, setLanguage } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [autoBackup, setAutoBackup] = useState(true);
  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [selectedModel, setSelectedModel] = useState("gpt-5");
  const [aiEnabled, setAiEnabled] = useState(true);

  // Fetch user AI settings
  const { data: userSettings } = useQuery<{
    openaiApiKey: string | null;
    aiModel: string;
    aiEnabled: boolean;
  }>({
    queryKey: ["/api/user/ai-settings"],
    enabled: !!user,
    retry: false,
  });

  // Update AI mutation
  const updateAISettingsMutation = useMutation({
    mutationFn: async (settings: { openaiApiKey?: string; aiModel?: string; aiEnabled?: boolean }) => {
      return apiRequest("PUT", "/api/user/ai-settings", settings);
    },
    onSuccess: () => {
      toast({
        title: "AI Settings Updated",
        description: "Your OpenAI settings have been saved successfully"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/ai-settings"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update AI settings",
        variant: "destructive"
      });
    }
  });

  // Load user settings
  useEffect(() => {
    if (userSettings) {
      setOpenaiApiKey(userSettings.openaiApiKey || "");
      setSelectedModel(userSettings.aiModel || "gpt-5");
      setAiEnabled(userSettings.aiEnabled ?? true);
    }
  }, [userSettings]);

  const handleSaveAISettings = () => {
    updateAISettingsMutation.mutate({
      openaiApiKey: openaiApiKey.trim(),
      aiModel: selectedModel,
      aiEnabled
    });
  };

  useEffect(() => {
    // Load dark mode preference from localStorage
    const savedDarkMode = localStorage.getItem('darkMode');
    const isDarkMode = savedDarkMode === 'true' || 
      (!savedDarkMode && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    setDarkMode(isDarkMode);
    
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const handleDarkModeToggle = (checked: boolean) => {
    setDarkMode(checked);
    if (checked) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
    
    toast({
      title: "Theme Updated",
      description: `Switched to ${checked ? 'dark' : 'light'} mode`
    });
  };

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: { firstName: string; lastName: string; displayName: string; title: string; timezone: string }) => {
      return apiRequest("PUT", "/api/user/profile", profileData);
    },
    onSuccess: () => {
      toast({
        title: "Profile Updated",
        description: "Your profile settings have been saved successfully"
      });
      // Invalidate auth queries to refresh user data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/sync"] });
      // Also invalidate user cache
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile settings",
        variant: "destructive"
      });
    }
  });

  const handleSaveProfile = () => {
    // Get form values
    const firstName = (document.getElementById('firstName') as HTMLInputElement)?.value || '';
    const lastName = (document.getElementById('lastName') as HTMLInputElement)?.value || '';
    const displayName = (document.getElementById('displayName') as HTMLInputElement)?.value || `${firstName} ${lastName}`.trim();
    const title = (document.getElementById('title') as HTMLInputElement)?.value || '';
    const timezone = 'utc'; // Default for now

    updateProfileMutation.mutate({
      firstName,
      lastName,
      displayName,
      title,
      timezone
    });
  };

  const handleSaveNotifications = () => {
    toast({
      title: "Notifications Updated", 
      description: "Your notification preferences have been saved"
    });
  };

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage as 'en' | 'fr');
    toast({
      title: "Language Changed",
      description: `Language changed to ${newLanguage === 'en' ? 'English' : 'Français'}`
    });
  };

  return (
    <div className="min-h-screen bg-secondary-50 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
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
            <h1 className="text-3xl font-bold text-secondary-700 flex items-center">
              <Settings className="w-8 h-8 mr-3 text-primary-500" />
              {t('settings.title')}
            </h1>
          </div>
          <p className="text-secondary-500 mt-2">
            Manage your account settings and preferences
          </p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="profile" className="flex items-center space-x-2">
              <User className="w-4 h-4" />
              <span>Profile</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center space-x-2">
              <Bot className="w-4 h-4" />
              <span>AI Settings</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center space-x-2">
              <Bell className="w-4 h-4" />
              <span>Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center space-x-2">
              <Palette className="w-4 h-4" />
              <span>Appearance</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span>Security</span>
            </TabsTrigger>
            <TabsTrigger value="secrets" className="flex items-center space-x-2">
              <Key className="w-4 h-4" />
              <span>Secrets</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Settings */}
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Profile Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input 
                      id="firstName" 
                      placeholder="John" 
                      defaultValue={user?.firstName || ''} 
                      data-testid="input-first-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input 
                      id="lastName" 
                      placeholder="Doe" 
                      defaultValue={user?.lastName || ''} 
                      data-testid="input-last-name"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="john@company.com" 
                    defaultValue={user?.email || ''} 
                    disabled
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-secondary-500">Email cannot be changed after registration</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input 
                    id="displayName" 
                    placeholder="John Doe" 
                    defaultValue={user?.displayName || ''} 
                    data-testid="input-display-name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="title">Job Title</Label>
                  <Input 
                    id="title" 
                    placeholder="Founder & CEO" 
                    defaultValue={user?.title || ''} 
                    data-testid="input-title"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select defaultValue="utc">
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="utc">UTC (Coordinated Universal Time)</SelectItem>
                      <SelectItem value="est">EST (Eastern Standard Time)</SelectItem>
                      <SelectItem value="pst">PST (Pacific Standard Time)</SelectItem>
                      <SelectItem value="cet">CET (Central European Time)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  onClick={handleSaveProfile} 
                  className="w-full md:w-auto"
                  disabled={updateProfileMutation.isPending}
                  data-testid="button-save-profile"
                >
                  {updateProfileMutation.isPending ? "Saving..." : "Save Profile Changes"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Settings */}
          <TabsContent value="ai">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Bot className="w-5 h-5 mr-2" />
                  AI Assistant Configuration
                </CardTitle>
                <p className="text-sm text-secondary-500 mt-2">
                  Configure your personal OpenAI API key for advanced document analysis and chatbot features
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="font-medium">AI Assistant</p>
                      <p className="text-sm text-secondary-500">Enable AI-powered document analysis and chatbot assistance</p>
                    </div>
                    <Switch 
                      checked={aiEnabled} 
                      onCheckedChange={setAiEnabled}
                      data-testid="switch-ai-enabled"
                    />
                  </div>

                  <Separator />

                  {aiEnabled && (
                    <>
                      <div className="space-y-3">
                        <Label htmlFor="openai-key" className="font-medium">OpenAI API Key</Label>
                        <div className="space-y-2">
                          <Input 
                            id="openai-key"
                            type="password"
                            placeholder="sk-..." 
                            value={openaiApiKey}
                            onChange={(e) => setOpenaiApiKey(e.target.value)}
                            data-testid="input-openai-key"
                          />
                          <p className="text-xs text-secondary-500">
                            Your API key is stored securely and only used for your requests. 
                            <a href="https://platform.openai.com/api-keys" target="_blank" className="text-primary-500 hover:underline ml-1">
                              Get your key here
                            </a>
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <Label className="font-medium">AI Model</Label>
                        <Select value={selectedModel} onValueChange={setSelectedModel}>
                          <SelectTrigger className="w-full" data-testid="select-ai-model">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gpt-3.5-turbo">
                              <div className="flex items-center justify-between w-full">
                                <span>GPT-3.5 Turbo</span>
                                <Badge variant="secondary" className="ml-2">Free Tier</Badge>
                              </div>
                            </SelectItem>
                            <SelectItem value="gpt-4">
                              <div className="flex items-center justify-between w-full">
                                <span>GPT-4</span>
                                <Badge variant="outline" className="ml-2">Pro</Badge>
                              </div>
                            </SelectItem>
                            <SelectItem value="gpt-4-turbo">
                              <div className="flex items-center justify-between w-full">
                                <span>GPT-4 Turbo</span>
                                <Badge variant="outline" className="ml-2">Pro</Badge>
                              </div>
                            </SelectItem>
                            <SelectItem value="gpt-5">
                              <div className="flex items-center justify-between w-full">
                                <span>GPT-5</span>
                                <Badge variant="outline" className="ml-2">Latest Pro</Badge>
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-secondary-500">
                          {selectedModel === 'gpt-3.5-turbo' 
                            ? 'Fast and cost-effective for most tasks' 
                            : selectedModel === 'gpt-5'
                            ? 'Most capable and latest model with advanced reasoning'
                            : 'More advanced reasoning and better document understanding'
                          }
                        </p>
                      </div>

                      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                        <div className="flex items-start space-x-3">
                          <Brain className="w-5 h-5 text-blue-600 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-blue-800 dark:text-blue-200">AI Features Available</h4>
                            <ul className="text-sm text-blue-700 dark:text-blue-300 mt-2 space-y-1">
                              <li>• Document content analysis (PDFs, Word, Excel, Images)</li>
                              <li>• Intelligent document summaries</li>
                              <li>• Multilingual support (English/French)</li>
                              <li>• Context-aware chatbot assistance</li>
                            </ul>
                          </div>
                        </div>
                      </div>

                      <Button onClick={() => handleSaveAISettings()} className="w-full md:w-auto" data-testid="button-save-ai-settings">
                        Save AI Settings
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notification Settings */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Bell className="w-5 h-5 mr-2" />
                  Notification Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-secondary-500">Receive meeting reminders and updates via email</p>
                  </div>
                  <Switch 
                    checked={emailNotifications} 
                    onCheckedChange={setEmailNotifications}
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="font-medium">Push Notifications</p>
                    <p className="text-sm text-secondary-500">Get real-time notifications in your browser</p>
                  </div>
                  <Switch 
                    checked={pushNotifications} 
                    onCheckedChange={setPushNotifications}
                  />
                </div>

                <Separator />

                <div className="space-y-4">
                  <h4 className="font-medium">Meeting Notifications</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm">15 minutes before meeting</p>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm">1 day before meeting</p>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm">Follow-up reminders</p>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </div>

                <Button onClick={handleSaveNotifications} className="w-full md:w-auto">
                  Save Notification Settings
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance Settings */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Palette className="w-5 h-5 mr-2" />
                  Appearance & Language
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Language</Label>
                  <Select value={language} onValueChange={handleLanguageChange}>
                    <SelectTrigger className="w-full md:w-60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="fr">Français</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="font-medium">Dark Mode</p>
                    <p className="text-sm text-secondary-500">Toggle dark theme for the application</p>
                  </div>
                  <Switch 
                    checked={darkMode} 
                    onCheckedChange={handleDarkModeToggle}
                    data-testid="switch-dark-mode"
                  />
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Date Format</Label>
                  <Select defaultValue="mdy">
                    <SelectTrigger className="w-full md:w-60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mdy">MM/DD/YYYY (US)</SelectItem>
                      <SelectItem value="dmy">DD/MM/YYYY (European)</SelectItem>
                      <SelectItem value="ymd">YYYY-MM-DD (ISO)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Time Format</Label>
                  <Select defaultValue="12">
                    <SelectTrigger className="w-full md:w-60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="12">12-hour (2:30 PM)</SelectItem>
                      <SelectItem value="24">24-hour (14:30)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Settings */}
          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Shield className="w-5 h-5 mr-2" />
                  Security & Privacy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Two-Factor Authentication</p>
                      <p className="text-sm text-secondary-500">Add an extra layer of security to your account</p>
                    </div>
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      Enabled
                    </Badge>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="font-medium">Auto Backup</p>
                      <p className="text-sm text-secondary-500">Automatically backup your data daily</p>
                    </div>
                    <Switch 
                      checked={autoBackup} 
                      onCheckedChange={setAutoBackup}
                    />
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center">
                      <Key className="w-4 h-4 mr-2" />
                      API Keys & Integrations
                    </h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 border border-secondary-200 rounded-lg">
                        <div>
                          <p className="font-medium">Google Calendar</p>
                          <p className="text-sm text-secondary-500">Connected</p>
                        </div>
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          Active
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 border border-secondary-200 rounded-lg">
                        <div>
                          <p className="font-medium">Microsoft Teams</p>
                          <p className="text-sm text-secondary-500">Not connected</p>
                        </div>
                        <Button variant="outline" size="sm">
                          Connect
                        </Button>
                      </div>
                      <div className="flex items-center justify-between p-3 border border-secondary-200 rounded-lg">
                        <div>
                          <p className="font-medium">Zoom</p>
                          <p className="text-sm text-secondary-500">Not connected</p>
                        </div>
                        <Button variant="outline" size="sm">
                          Connect
                        </Button>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center">
                      <Database className="w-4 h-4 mr-2" />
                      Data Management
                    </h4>
                    <div className="space-y-3">
                      <Button variant="outline" className="w-full md:w-auto">
                        Export All Data
                      </Button>
                      <Button variant="destructive" className="w-full md:w-auto">
                        Delete Account
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Secrets Management */}
          <TabsContent value="secrets">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Key className="w-5 h-5 mr-2" />
                  Secrets Management
                </CardTitle>
                <CardDescription>
                  Securely store and manage your passwords, API keys, and other sensitive information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-secondary-600">
                      Access your encrypted secrets from the Notes section of your dashboard
                    </p>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => window.location.href = '/dashboard'}
                    >
                      <Key className="w-4 h-4 mr-2" />
                      Manage Secrets
                    </Button>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <h4 className="font-medium text-secondary-700">Security Features</h4>
                    <div className="space-y-2 text-sm text-secondary-600">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>AES-256 encryption for all stored secrets</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Automatic password generation</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Secure sharing capabilities</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Category-based organization</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Embedded Chatbot */}
      <ChatbotWidget />
    </div>
  );
}