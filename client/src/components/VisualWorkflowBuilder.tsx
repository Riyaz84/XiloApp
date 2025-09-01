import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Zap, Plus, Play, Settings, Mail, Calendar, Users, Bot, ArrowRight, Save, Download } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";

interface WorkflowNode {
  id: string;
  type: 'trigger' | 'action' | 'condition';
  name: string;
  icon: React.ReactNode;
  config: Record<string, any>;
}

export function VisualWorkflowBuilder({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [workflowName, setWorkflowName] = useState("");
  const [nodes, setNodes] = useState<WorkflowNode[]>([]);
  const [selectedNodeType, setSelectedNodeType] = useState<string>("");

  const availableNodes = {
    triggers: [
      { id: 'meeting-created', name: 'Meeting Created', icon: <Calendar className="w-5 h-5" />, description: 'Triggers when a new meeting is scheduled' },
      { id: 'meeting-ended', name: 'Meeting Ended', icon: <Calendar className="w-5 h-5" />, description: 'Triggers when a meeting is completed' },
      { id: 'client-added', name: 'Client Added', icon: <Users className="w-5 h-5" />, description: 'Triggers when a new client is added' }
    ],
    actions: [
      { id: 'send-email', name: 'Send Email', icon: <Mail className="w-5 h-5" />, description: 'Send automated email notifications' },
      { id: 'create-task', name: 'Create Task', icon: <Plus className="w-5 h-5" />, description: 'Create follow-up tasks in project management tools' },
      { id: 'ai-summary', name: 'Generate AI Summary', icon: <Bot className="w-5 h-5" />, description: 'Generate AI-powered meeting summaries' },
      { id: 'update-crm', name: 'Update CRM', icon: <Users className="w-5 h-5" />, description: 'Sync data with CRM systems' }
    ],
    conditions: [
      { id: 'if-meeting-duration', name: 'If Meeting Duration', icon: <Settings className="w-5 h-5" />, description: 'Check meeting duration conditions' },
      { id: 'if-client-type', name: 'If Client Type', icon: <Users className="w-5 h-5" />, description: 'Check client type or category' }
    ]
  };

  const addNode = (nodeTemplate: any, type: 'trigger' | 'action' | 'condition') => {
    const newNode: WorkflowNode = {
      id: `${nodeTemplate.id}-${Date.now()}`,
      type,
      name: nodeTemplate.name,
      icon: nodeTemplate.icon,
      config: {}
    };
    setNodes([...nodes, newNode]);
  };

  const removeNode = (nodeId: string) => {
    setNodes(nodes.filter(n => n.id !== nodeId));
  };

  const saveWorkflow = () => {
    if (!workflowName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter a workflow name",
        variant: "destructive"
      });
      return;
    }

    if (nodes.length === 0) {
      toast({
        title: "Empty Workflow",
        description: "Please add at least one node to your workflow",
        variant: "destructive"
      });
      return;
    }

    // Simulate saving workflow
    const workflow = {
      name: workflowName,
      nodes,
      created: new Date().toISOString()
    };
    
    // In a real implementation, this would save to the backend
    console.log('Saving workflow:', workflow);
    
    toast({
      title: "Workflow Saved",
      description: `Workflow "${workflowName}" has been saved successfully`
    });
    
    onClose();
  };

  const exportToN8n = () => {
    const n8nWorkflow = {
      name: workflowName,
      nodes: nodes.map((node, index) => ({
        id: node.id,
        name: node.name,
        type: node.type,
        position: [index * 200, 100],
        parameters: node.config
      })),
      connections: {}
    };

    const dataStr = JSON.stringify(n8nWorkflow, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${workflowName.replace(/\s+/g, '-').toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Workflow Exported",
      description: "You can import this file into n8n"
    });
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-secondary-700 flex items-center">
            <Zap className="w-6 h-6 mr-2 text-primary-500" />
            Visual Workflow Builder
          </h2>
          <p className="text-secondary-500 mt-1">
            Create automation workflows with drag and drop simplicity
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={exportToN8n} disabled={nodes.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export to n8n
          </Button>
          <Button onClick={saveWorkflow}>
            <Save className="w-4 h-4 mr-2" />
            Save Workflow
          </Button>
        </div>
      </div>

      {/* Workflow Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Workflow Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-secondary-700 mb-2 block">
              Workflow Name
            </label>
            <Input 
              placeholder="Enter workflow name..."
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              className="max-w-md"
            />
          </div>
        </CardContent>
      </Card>

      {/* Workflow Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Node Palette */}
        <div className="space-y-4">
          <h3 className="font-semibold text-secondary-700">Available Nodes</h3>
          
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-medium text-secondary-600 mb-2">Triggers</h4>
              <div className="space-y-1">
                {availableNodes.triggers.map((trigger) => (
                  <Button
                    key={trigger.id}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start h-auto p-3"
                    onClick={() => {
                      addNode(trigger, 'trigger');
                      toast({
                        title: "Trigger Added",
                        description: `Added "${trigger.name}" to your workflow`
                      });
                    }}
                  >
                    <div className="flex items-center space-x-2">
                      {trigger.icon}
                      <div className="text-left">
                        <p className="text-xs font-medium">{trigger.name}</p>
                        <p className="text-xs text-secondary-500">{trigger.description}</p>
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-secondary-600 mb-2">Actions</h4>
              <div className="space-y-1">
                {availableNodes.actions.map((action) => (
                  <Button
                    key={action.id}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start h-auto p-3"
                    onClick={() => {
                      addNode(action, 'action');
                      toast({
                        title: "Action Added",
                        description: `Added "${action.name}" to your workflow`
                      });
                    }}
                  >
                    <div className="flex items-center space-x-2">
                      {action.icon}
                      <div className="text-left">
                        <p className="text-xs font-medium">{action.name}</p>
                        <p className="text-xs text-secondary-500">{action.description}</p>
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-secondary-600 mb-2">Conditions</h4>
              <div className="space-y-1">
                {availableNodes.conditions.map((condition) => (
                  <Button
                    key={condition.id}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start h-auto p-3"
                    onClick={() => {
                      addNode(condition, 'condition');
                      toast({
                        title: "Condition Added",
                        description: `Added "${condition.name}" to your workflow`
                      });
                    }}
                  >
                    <div className="flex items-center space-x-2">
                      {condition.icon}
                      <div className="text-left">
                        <p className="text-xs font-medium">{condition.name}</p>
                        <p className="text-xs text-secondary-500">{condition.description}</p>
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Workflow Canvas */}
        <div className="lg:col-span-3">
          <Card className="min-h-96">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Workflow Canvas</span>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setNodes([])}
                  disabled={nodes.length === 0}
                >
                  Clear All
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {nodes.length === 0 ? (
                <div className="text-center py-12">
                  <Zap className="w-12 h-12 text-secondary-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-secondary-500 mb-2">
                    Start Building Your Workflow
                  </h3>
                  <p className="text-secondary-400">
                    Add triggers and actions from the left panel to create your automation workflow
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {nodes.map((node, index) => (
                    <div key={node.id} className="flex items-center space-x-4">
                      <Card className={`flex-1 ${
                        node.type === 'trigger' ? 'border-green-200 bg-green-50' :
                        node.type === 'action' ? 'border-blue-200 bg-blue-50' :
                        'border-yellow-200 bg-yellow-50'
                      }`}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              {node.icon}
                              <div>
                                <h4 className="font-medium text-secondary-700">{node.name}</h4>
                                <Badge variant="outline" className="text-xs mt-1">
                                  {node.type}
                                </Badge>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                removeNode(node.id);
                                toast({
                                  title: "Node Removed",
                                  description: `Removed "${node.name}" from workflow`
                                });
                              }}
                            >
                              ×
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                      
                      {index < nodes.length - 1 && (
                        <ArrowRight className="w-6 h-6 text-secondary-400" />
                      )}
                    </div>
                  ))}
                  
                  <div className="pt-4 border-t border-secondary-100">
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => {
                        toast({
                          title: "Workflow Preview",
                          description: `This workflow has ${nodes.length} nodes and will execute in sequence`
                        });
                      }}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Test Workflow
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}