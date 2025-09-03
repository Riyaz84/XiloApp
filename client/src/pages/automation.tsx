import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Zap, Play, Pause, Settings2, Mail, Bot, Calendar, Users, Activity, Clock, CheckCircle, AlertCircle, TrendingUp, Package, Bell } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { N8nStatusIndicator } from "@/components/N8nStatusIndicator";
import { VisualWorkflowBuilder } from "@/components/VisualWorkflowBuilder";
import { ChatbotWidget } from "@/components/chatbot";

export default function AutomationPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isNewWorkflowOpen, setIsNewWorkflowOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState("workflows");
  const [showVisualBuilder, setShowVisualBuilder] = useState(false);
  
  // Auto-open visual builder if accessed via /dashboard/n8n
  useEffect(() => {
    if (window.location.pathname.includes('/dashboard/n8n')) {
      setShowVisualBuilder(true);
    }
  }, []);

  const { data: automationStatus, isLoading: statusLoading } = useQuery<{
    totalExecutions: number;
    activeWorkflows: number;
    pausedWorkflows: number;
    lastExecution: string;
    health: string;
    n8nRunning: boolean;
    n8nUrl: string;
  }>({
    queryKey: ["/api/automation/status"],
    retry: false,
  });

  const triggerMutation = useMutation({
    mutationFn: async ({ workflowId, data }: { workflowId: string; data?: any }) => {
      const response = await fetch('/api/automation/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflowId, data: data || {} })
      });
      
      if (!response.ok) {
        throw new Error('Failed to trigger automation');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('automation.triggered'),
        description: t('automation.workflowStarted'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });
    },
    onError: () => {
      toast({
        title: t('automation.failed'),
        description: t('automation.workflowError'),
        variant: "destructive"
      });
    }
  });

  const automationWorkflows = [
    {
      id: "meeting-followup",
      name: "Meeting Follow-up",
      description: "Automatically send follow-up emails with meeting summary and action items",
      icon: <Mail className="w-6 h-6 text-blue-500" />,
      status: "active",
      lastRun: "2 hours ago",
      executions: 12,
      successRate: 95,
      enabled: true,
      category: "Email Automation",
      triggers: ["Meeting completed", "Manual trigger"],
      nextRun: "After next meeting"
    },
    {
      id: "calendar-sync", 
      name: "Calendar Sync",
      description: "Sync meetings to Google Calendar and send invites to participants",
      icon: <Calendar className="w-6 h-6 text-green-500" />,
      status: "active",
      lastRun: "1 hour ago", 
      executions: 8,
      successRate: 100,
      enabled: true,
      category: "Calendar Integration",
      triggers: ["Meeting scheduled", "Meeting updated"],
      nextRun: "When meeting is scheduled"
    },
    {
      id: "client-onboarding",
      name: "Client Onboarding",
      description: "Automate new client setup process with welcome emails and document sharing",
      icon: <Users className="w-6 h-6 text-purple-500" />,
      status: "paused",
      lastRun: "Yesterday",
      executions: 5,
      successRate: 80,
      enabled: false,
      category: "Client Management",
      triggers: ["New client added"],
      nextRun: "Paused"
    },
    {
      id: "ai-insights",
      name: "AI Insights Generator", 
      description: "Generate meeting insights and sentiment analysis automatically after each meeting",
      icon: <Bot className="w-6 h-6 text-orange-500" />,
      status: "active",
      lastRun: "30 minutes ago",
      executions: 15,
      successRate: 93,
      enabled: true,
      category: "AI Analytics",
      triggers: ["Meeting completed", "Transcription available"],
      nextRun: "After next meeting"
    }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-secondary-400" />;
    }
  };

  const handleToggleWorkflow = async (workflowId: string, enabled: boolean) => {
    // In a real implementation, this would call the API to enable/disable workflows
    toast({
      title: enabled ? t('automation.enabled') : t('automation.disabled'),
      description: enabled ? t('automation.workflowEnabled') : t('automation.workflowDisabled'),
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-secondary-600 flex items-center">
              <Zap className="w-8 h-8 mr-3 text-primary-500" />
              {t('automation.title')}
            </h1>
            <p className="text-secondary-400 mt-1">
              {t('automation.subtitle')} • Powered by n8n automation engine
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" onClick={() => setSelectedTab("templates")} data-testid="button-templates">
              <Package className="w-4 h-4 mr-2" />
              {t('automation.browseTemplates')}
            </Button>
            <Button variant="outline" onClick={() => setSelectedTab("editor")} data-testid="button-visual-editor">
              <Zap className="w-4 h-4 mr-2" />
              Visual Editor
            </Button>
            <Button onClick={() => setSelectedTab("n8n-editor")} data-testid="button-n8n-editor">
              <Settings2 className="w-4 h-4 mr-2" />
              n8n Editor
            </Button>
          </div>
        </div>
      </div>

      {/* n8n Status Banner */}
      {automationStatus && (
        <div className={`p-4 rounded-lg mb-6 border ${
          automationStatus.n8nRunning 
            ? 'bg-green-50 border-green-200' 
            : 'bg-orange-50 border-orange-200'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`w-3 h-3 rounded-full ${
                automationStatus.n8nRunning ? 'bg-green-500' : 'bg-orange-500'
              }`}></div>
              <div>
                <p className="font-medium text-secondary-700">
                  Local n8n Server: {automationStatus.n8nRunning ? 'Running' : 'Starting up...'}
                </p>
                <p className="text-sm text-secondary-500">
                  {automationStatus.n8nRunning 
                    ? 'Ready to create and execute automation workflows locally'
                    : 'Please wait while the automation server initializes'
                  }
                </p>
              </div>
            </div>
            <div className="flex space-x-2">
              {automationStatus.n8nRunning ? (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.open('https://f495ae59-4676-417a-8333-4686d2d178d4-00-1g0yvqj5wrjq7.janeway.replit.dev/dashboard/n8n', '_blank')}
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Open n8n Editor
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    fetch('/api/automation/n8n/control', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'start' })
                    }).then(() => {
                      toast({ title: "Starting n8n", description: "Local automation server is starting..." });
                      queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });
                    });
                  }}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start n8n
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-secondary-400 text-sm font-medium">{t('automation.activeWorkflows')}</p>
                <p className="text-3xl font-bold text-secondary-600 mt-2">
                  {statusLoading ? '...' : (automationStatus?.activeWorkflows || 0)}
                </p>
              </div>
              <Activity className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-secondary-400 text-sm font-medium">{t('automation.totalExecutions')}</p>
                <p className="text-3xl font-bold text-secondary-600 mt-2">
                  {statusLoading ? '...' : (automationStatus?.totalExecutions || 0)}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-secondary-400 text-sm font-medium">Local n8n Status</p>
                <p className="text-xl font-bold mt-2 flex items-center">
                  {statusLoading ? '...' : (
                    <>
                      <span className={`w-3 h-3 rounded-full mr-2 ${automationStatus?.n8nRunning ? 'bg-green-500' : 'bg-red-500'}`}></span>
                      {automationStatus?.n8nRunning ? 'Running' : 'Offline'}
                    </>
                  )}
                </p>
              </div>
              <Activity className={`w-8 h-8 ${automationStatus?.n8nRunning ? 'text-green-500' : 'text-red-500'}`} />
            </div>
            {automationStatus?.n8nRunning && (
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => window.open('https://f495ae59-4676-417a-8333-4686d2d178d4-00-1g0yvqj5wrjq7.janeway.replit.dev/dashboard/n8n', '_blank')}
                  className="w-full"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Open n8n Editor
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-secondary-400 text-sm font-medium">{t('automation.lastExecution')}</p>
                <p className="text-lg font-semibold text-secondary-600 mt-2">30m ago</p>
              </div>
              <Clock className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workflows Management */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="workflows">{t('automation.workflows')}</TabsTrigger>
          <TabsTrigger value="editor">Visual Editor</TabsTrigger>
          <TabsTrigger value="n8n-editor">n8n Editor</TabsTrigger>
          <TabsTrigger value="executions">{t('automation.executions')}</TabsTrigger>
          <TabsTrigger value="templates">{t('automation.templates')}</TabsTrigger>
        </TabsList>

        <TabsContent value="workflows" className="space-y-6">
          <div className="grid gap-6">
            {automationWorkflows.map((workflow) => (
              <Card key={workflow.id} className="overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        {workflow.icon}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{workflow.name}</CardTitle>
                        <p className="text-sm text-secondary-500 mt-1">{workflow.description}</p>
                        <div className="flex items-center space-x-4 mt-2">
                          <Badge variant="outline" className="text-xs">
                            {workflow.category}
                          </Badge>
                          <div className="flex items-center space-x-1">
                            {getStatusIcon(workflow.status)}
                            <span className="text-xs text-secondary-500 capitalize">{workflow.status}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Switch
                        checked={workflow.enabled}
                        onCheckedChange={(checked) => handleToggleWorkflow(workflow.id, checked)}
                        data-testid={`switch-${workflow.id}`}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!workflow.enabled}
                        onClick={() => triggerMutation.mutate({ workflowId: workflow.id })}
                        data-testid={`button-trigger-${workflow.id}`}
                      >
                        <Play className="w-4 h-4 mr-1" />
                        {t('automation.trigger')}
                      </Button>
                      <Button variant="ghost" size="sm" data-testid={`button-settings-${workflow.id}`}>
                        <Settings2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-secondary-400 font-medium">{t('automation.executions')}</p>
                      <p className="text-secondary-600 font-semibold">{workflow.executions}</p>
                    </div>
                    <div>
                      <p className="text-secondary-400 font-medium">{t('automation.successRate')}</p>
                      <div className="flex items-center space-x-2">
                        <Progress value={workflow.successRate} className="w-16 h-2" />
                        <span className="text-secondary-600 font-semibold">{workflow.successRate}%</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-secondary-400 font-medium">{t('automation.lastRun')}</p>
                      <p className="text-secondary-600 font-semibold">{workflow.lastRun}</p>
                    </div>
                    <div>
                      <p className="text-secondary-400 font-medium">{t('automation.nextRun')}</p>
                      <p className="text-secondary-600 font-semibold">{workflow.nextRun}</p>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-secondary-100">
                    <p className="text-xs text-secondary-400 mb-2">{t('automation.triggers')}:</p>
                    <div className="flex flex-wrap gap-2">
                      {workflow.triggers.map((trigger, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {trigger}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="editor" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Zap className="w-5 h-5 mr-2 text-primary-500" />
                Visual Workflow Builder
              </CardTitle>
              <p className="text-secondary-500">
                Create automation workflows with an intuitive drag-and-drop interface, similar to Flowise
              </p>
            </CardHeader>
            <CardContent>
              <VisualWorkflowBuilder onClose={() => setSelectedTab("workflows")} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="n8n-editor" className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <Zap className="w-5 h-5 mr-2 text-primary-500" />
                  Embedded n8n Editor
                </div>
                <div className="flex items-center space-x-2">
                  {automationStatus?.n8nRunning ? (
                    <Badge variant="default" className="bg-green-500">
                      <div className="w-2 h-2 bg-white rounded-full mr-1"></div>
                      Live
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      <div className="w-2 h-2 bg-gray-400 rounded-full mr-1"></div>
                      Offline
                    </Badge>
                  )}
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.open(`${window.location.protocol}//${window.location.hostname}:5678`, '_blank')}
                    disabled={!automationStatus?.n8nRunning}
                  >
                    Open in New Tab
                  </Button>
                </div>
              </CardTitle>
              <p className="text-secondary-500">
                Direct access to the local n8n editor for advanced workflow creation and management
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {automationStatus?.n8nRunning ? (
                <div className="w-full h-[600px] border rounded-lg overflow-hidden">
                  <iframe
                    src={`${window.location.protocol}//${window.location.hostname}:5678`}
                    className="w-full h-full border-0"
                    title="n8n Workflow Editor"
                    allowFullScreen
                    onError={() => {
                      toast({
                        title: "n8n Loading",
                        description: "If n8n doesn't load, try opening it in a new tab",
                        variant: "default"
                      });
                    }}
                  />
                </div>
              ) : (
                <div className="w-full h-[600px] border rounded-lg flex items-center justify-center bg-secondary-50">
                  <div className="text-center">
                    <Zap className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-secondary-600 mb-2">
                      n8n Server Offline
                    </h3>
                    <p className="text-secondary-500 mb-4">
                      Start the local n8n server to access the embedded editor
                    </p>
                    <Button 
                      onClick={() => {
                        fetch('/api/automation/n8n/control', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'start' })
                        }).then(() => {
                          toast({ title: "Starting n8n", description: "Local automation server is starting..." });
                          queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });
                        });
                      }}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Start n8n Server
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="executions" className="space-y-6">
          {/* Real-time Execution Monitor */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{t('automation.recentExecutions')}</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-secondary-500">Live Updates</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { id: 1, workflow: "Meeting Follow-up", status: "success", duration: "3.2s", time: "2 hours ago", nodes: 5, output: "Email sent to 3 participants" },
                    { id: 2, workflow: "Calendar Sync", status: "success", duration: "1.8s", time: "1 hour ago", nodes: 3, output: "Event synced to Google Calendar" },
                    { id: 3, workflow: "AI Insights", status: "running", duration: "8.5s", time: "30 minutes ago", nodes: 7, output: "Processing meeting transcript..." },
                    { id: 4, workflow: "Client Onboarding", status: "success", duration: "12.3s", time: "1 hour ago", nodes: 8, output: "Welcome sequence completed" },
                    { id: 5, workflow: "Task Creation", status: "failed", duration: "2.1s", time: "3 hours ago", nodes: 4, output: "API connection timeout" }
                  ].map((execution) => (
                    <div key={execution.id} className="p-4 border border-secondary-100 rounded-lg hover:bg-secondary-50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          {execution.status === 'success' && <CheckCircle className="w-5 h-5 text-green-500" />}
                          {execution.status === 'running' && <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>}
                          {execution.status === 'failed' && <AlertCircle className="w-5 h-5 text-red-500" />}
                          <div>
                            <p className="font-medium text-secondary-700">{execution.workflow}</p>
                            <p className="text-sm text-secondary-500">Duration: {execution.duration} • {execution.nodes} nodes</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={
                            execution.status === 'success' ? 'default' : 
                            execution.status === 'running' ? 'secondary' : 'destructive'
                          } className="text-xs">
                            {execution.status}
                          </Badge>
                          <p className="text-xs text-secondary-400 mt-1">{execution.time}</p>
                        </div>
                      </div>
                      <div className="text-sm text-secondary-600 bg-secondary-50 p-2 rounded">
                        <strong>Output:</strong> {execution.output}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions Panel */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  onClick={() => setSelectedTab("editor")}
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Create New Workflow
                </Button>
                
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  onClick={() => setSelectedTab("n8n-editor")}
                >
                  <Settings2 className="w-4 h-4 mr-2" />
                  Open n8n Editor
                </Button>
                
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  onClick={() => setSelectedTab("templates")}
                >
                  <Package className="w-4 h-4 mr-2" />
                  Browse Templates
                </Button>

                <div className="pt-4 border-t border-secondary-100">
                  <h4 className="text-sm font-medium text-secondary-700 mb-3">Active Workflows</h4>
                  <div className="space-y-2">
                    {automationWorkflows.filter(w => w.enabled).map((workflow) => (
                      <div key={workflow.id} className="flex items-center justify-between p-2 bg-secondary-50 rounded">
                        <div className="flex items-center space-x-2">
                          {workflow.icon}
                          <span className="text-xs font-medium">{workflow.name}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => triggerMutation.mutate({ workflowId: workflow.id })}
                          className="h-6 px-2"
                        >
                          <Play className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-secondary-100">
                  <h4 className="text-sm font-medium text-secondary-700 mb-3">System Health</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>n8n Server</span>
                      <div className="flex items-center space-x-1">
                        <div className={`w-2 h-2 rounded-full ${automationStatus?.n8nRunning ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <span className="text-xs">{automationStatus?.n8nRunning ? 'Online' : 'Offline'}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Active Workflows</span>
                      <span className="text-xs font-medium">{automationStatus?.activeWorkflows || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Total Executions</span>
                      <span className="text-xs font-medium">{automationStatus?.totalExecutions || 0}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                name: "CRM Integration",
                description: "Sync meeting data with your CRM system automatically",
                icon: <Users className="w-8 h-8 text-blue-500" />,
                category: "Integration",
                popular: true
              },
              {
                name: "Smart Notifications",
                description: "Send intelligent reminders and updates to meeting participants",
                icon: <Bell className="w-8 h-8 text-green-500" />,
                category: "Communication",
                popular: false
              },
              {
                name: "Report Generator",
                description: "Automatically generate weekly meeting summary reports",
                icon: <TrendingUp className="w-8 h-8 text-purple-500" />,
                category: "Reporting",
                popular: true
              },
              {
                name: "Task Automation",
                description: "Create follow-up tasks in project management tools",
                icon: <CheckCircle className="w-8 h-8 text-orange-500" />,
                category: "Task Management",
                popular: false
              }
            ].map((template, index) => (
              <Card key={index} className="relative">
                {template.popular && (
                  <Badge className="absolute top-3 right-3 text-xs bg-primary-500">
                    Popular
                  </Badge>
                )}
                <CardContent className="p-6">
                  <div className="text-center">
                    <div className="flex justify-center mb-4">
                      {template.icon}
                    </div>
                    <h3 className="font-semibold text-secondary-700 mb-2">{template.name}</h3>
                    <p className="text-sm text-secondary-500 mb-4">{template.description}</p>
                    <Badge variant="outline" className="text-xs mb-4">
                      {template.category}
                    </Badge>
                    <div className="space-y-2">
                      <Button variant="outline" className="w-full" size="sm" onClick={() => toast({ title: "Template Preview", description: `Previewing ${template.name} workflow template` })}>
                        {t('automation.preview')}
                      </Button>
                      <Button className="w-full" size="sm" onClick={() => toast({ title: "Template Installing", description: `Installing ${template.name} template...` })} data-testid={`button-install-${template.name.toLowerCase().replace(' ', '-')}`}>
                        {t('automation.install')}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* n8n Local Server Status */}
      <N8nStatusIndicator />

      {/* n8n Information Panel */}
      <Card className="mt-8">
        <CardContent className="p-6">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-secondary-700 mb-2">
                {t('automation.poweredByN8n')}
              </h3>
              <p className="text-secondary-500 mb-4">
                {t('automation.n8nDescription')}
              </p>
              <div className="flex items-center space-x-4">
                <Button variant="outline" size="sm" onClick={() => window.open('https://n8n.io/', '_blank')}>
                  {t('automation.learnMore')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => window.open('https://docs.n8n.io/', '_blank')}>
                  {t('automation.viewDocumentation')}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* New Workflow Dialog */}
      <Dialog open={isNewWorkflowOpen} onOpenChange={setIsNewWorkflowOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('automation.newWorkflow')}</DialogTitle>
            <DialogDescription>
              {t('automation.newWorkflowDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 p-4">
            <div className="text-center">
              <Zap className="w-16 h-16 text-primary-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-secondary-700 mb-2">
                {t('automation.createNewWorkflow')}
              </h3>
              <p className="text-secondary-500 mb-6">
                {t('automation.newWorkflowDescription')}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button 
                variant="outline" 
                className="h-20 flex flex-col space-y-2"
                onClick={() => {
                  setShowVisualBuilder(true);
                  setIsNewWorkflowOpen(false);
                }}
              >
                <Zap className="w-6 h-6" />
                <span className="text-sm">{t('automation.visualBuilder')}</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex flex-col space-y-2"
                onClick={() => {
                  setSelectedTab("templates");
                  setIsNewWorkflowOpen(false);
                  toast({ 
                    title: "Template Gallery", 
                    description: "Browse pre-built workflow templates below" 
                  });
                }}
                data-testid="button-from-template"
              >
                <Package className="w-6 h-6" />
                <span className="text-sm">{t('automation.fromTemplate')}</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Visual Workflow Builder Modal */}
      <Dialog open={showVisualBuilder} onOpenChange={setShowVisualBuilder}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Visual Workflow Builder</DialogTitle>
            <DialogDescription>
              Create automation workflows with a simple drag-and-drop interface
            </DialogDescription>
          </DialogHeader>
          <VisualWorkflowBuilder onClose={() => setShowVisualBuilder(false)} />
        </DialogContent>
      </Dialog>
      
      {/* Embedded Chatbot */}
      <ChatbotWidget />
    </div>
  );
}