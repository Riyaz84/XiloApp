import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, ExternalLink, RefreshCw, Play, Save, Settings, Code2, Eye, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface N8nEmbeddedEditorProps {
  workflowId?: string;
  onWorkflowSave?: (workflow: any) => void;
  onWorkflowExecute?: (workflow: any) => void;
}

export function N8nEmbeddedEditor({ workflowId, onWorkflowSave, onWorkflowExecute }: N8nEmbeddedEditorProps) {
  const { toast } = useToast();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [n8nStatus, setN8nStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [currentWorkflow, setCurrentWorkflow] = useState<any>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  // Check n8n server status
  useEffect(() => {
    const checkN8nStatus = async () => {
      try {
        const response = await fetch('/api/automation/n8n/status');
        const status = await response.json();
        
        if (status.running) {
          setN8nStatus('ready');
        } else {
          setN8nStatus('error');
        }
      } catch (error) {
        console.error('Failed to check n8n status:', error);
        setN8nStatus('error');
      }
    };

    checkN8nStatus();
    const interval = setInterval(checkN8nStatus, 10000); // Check every 10 seconds
    
    return () => clearInterval(interval);
  }, []);

  // Handle iframe loading
  const handleIframeLoad = () => {
    setIsLoading(false);
    
    // Set up communication with n8n iframe
    const iframe = iframeRef.current;
    if (iframe) {
      try {
        // Listen for workflow changes from n8n
        window.addEventListener('message', (event) => {
          if (event.origin === window.location.origin) {
            const { type, data } = event.data;
            
            switch (type) {
              case 'workflow-saved':
                setCurrentWorkflow(data);
                onWorkflowSave?.(data);
                toast({
                  title: "Workflow Saved",
                  description: "Your workflow has been saved successfully",
                });
                break;
              case 'workflow-executed':
                onWorkflowExecute?.(data);
                toast({
                  title: "Workflow Executed",
                  description: "Your workflow is running",
                });
                break;
            }
          }
        });
      } catch (error) {
        console.error('Failed to set up iframe communication:', error);
      }
    }
  };

  // Execute current workflow
  const handleExecuteWorkflow = async () => {
    if (!currentWorkflow) {
      toast({
        title: "No Workflow",
        description: "Please create or load a workflow first",
        variant: "destructive"
      });
      return;
    }

    setIsExecuting(true);
    try {
      const response = await fetch('/api/automation/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          workflowId: currentWorkflow.id || 'custom-workflow',
          data: {}
        })
      });

      if (response.ok) {
        toast({
          title: "Workflow Started",
          description: "Your workflow is now running",
        });
      } else {
        throw new Error('Failed to execute workflow');
      }
    } catch (error) {
      console.error('Failed to execute workflow:', error);
      toast({
        title: "Execution Failed",
        description: "Failed to start workflow execution",
        variant: "destructive"
      });
    } finally {
      setIsExecuting(false);
    }
  };

  // Start n8n server if not running
  const handleStartN8n = async () => {
    try {
      const response = await fetch('/api/automation/n8n/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' })
      });

      if (response.ok) {
        setN8nStatus('loading');
        toast({
          title: "Starting n8n",
          description: "The automation server is starting up...",
        });
        
        // Check status after a delay
        setTimeout(() => {
          setN8nStatus('ready');
        }, 10000);
      }
    } catch (error) {
      console.error('Failed to start n8n:', error);
      toast({
        title: "Start Failed",
        description: "Failed to start n8n server",
        variant: "destructive"
      });
    }
  };

  if (n8nStatus === 'error') {
    return (
      <Card className="w-full">
        <CardContent className="p-8 text-center">
          <div className="space-y-4">
            <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center">
              <Zap className="w-8 h-8 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-secondary-700">n8n Server Not Running</h3>
              <p className="text-secondary-500 mt-2">
                The local automation server needs to be started before you can create workflows.
              </p>
            </div>
            <div className="flex items-center justify-center space-x-3">
              <Button onClick={handleStartN8n} data-testid="button-start-n8n">
                <Play className="w-4 h-4 mr-2" />
                Start n8n Server
              </Button>
              <Button 
                variant="outline" 
                onClick={() => window.open('http://localhost:5678', '_blank')}
                data-testid="button-open-external"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Open in New Tab
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (n8nStatus === 'loading') {
    return (
      <Card className="w-full">
        <CardContent className="p-8 text-center">
          <div className="space-y-4">
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary-500" />
            <div>
              <h3 className="text-lg font-semibold text-secondary-700">Starting Automation Server</h3>
              <p className="text-secondary-500">Please wait while n8n initializes...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full space-y-4">
      {/* Workflow Editor Toolbar */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                n8n Ready
              </Badge>
              <CardTitle className="text-lg">Visual Workflow Editor</CardTitle>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsLoading(true)}
                data-testid="button-refresh"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExecuteWorkflow}
                disabled={isExecuting}
                data-testid="button-execute"
              >
                {isExecuting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 mr-2" />
                )}
                Execute
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open('http://localhost:5678', '_blank')}
                data-testid="button-fullscreen"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Full Editor
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Embedded n8n Editor */}
      <Card className="relative">
        <CardContent className="p-0">
          {isLoading && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10">
              <div className="text-center space-y-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary-500 mx-auto" />
                <p className="text-sm text-secondary-500">Loading workflow editor...</p>
              </div>
            </div>
          )}
          <iframe
            ref={iframeRef}
            src={`http://localhost:5678${workflowId ? `/workflow/${workflowId}` : ''}`}
            className="w-full h-[600px] border-0 rounded-lg"
            onLoad={handleIframeLoad}
            title="n8n Workflow Editor"
            data-testid="iframe-n8n-editor"
          />
        </CardContent>
      </Card>
    </div>
  );
}