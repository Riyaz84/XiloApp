import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Zap, Play, Square, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";

export function N8nStatusIndicator() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isControlling, setIsControlling] = useState(false);

  const { data: n8nStatus, isLoading } = useQuery<{
    running: boolean;
    port: number;
    url: string;
  }>({
    queryKey: ["/api/automation/n8n/status"],
    refetchInterval: 5000,
    retry: false,
  });

  const handleControl = async (action: "start" | "stop") => {
    setIsControlling(true);
    try {
      const response = await fetch('/api/automation/n8n/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      
      const result = await response.json();
      
      if (result.success) {
        toast({
          title: action === "start" ? "Starting n8n" : "Stopping n8n",
          description: action === "start" 
            ? "Local automation server is starting up..." 
            : "Local automation server has been stopped"
        });
        
        // Refresh status
        queryClient.invalidateQueries({ queryKey: ["/api/automation/n8n/status"] });
        queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });
      } else {
        throw new Error("Control command failed");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${action} n8n server`,
        variant: "destructive"
      });
    } finally {
      setIsControlling(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-3 h-3 rounded-full ${
              isLoading ? 'bg-gray-400' : (n8nStatus?.running ? 'bg-green-500' : 'bg-red-500')
            }`}></div>
            <div>
              <p className="font-medium text-secondary-700 text-sm">
                n8n Automation Server
              </p>
              <p className="text-xs text-secondary-500">
                {isLoading ? 'Checking...' : (n8nStatus?.running ? 'Local server running' : 'Server offline')}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                queryClient.invalidateQueries({ queryKey: ["/api/automation/n8n/status"] });
                queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });
              }}
              disabled={isLoading}
            >
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
            
            {n8nStatus?.running ? (
              <>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    const n8nUrl = `${window.location.protocol}//${window.location.hostname}:5678`;
                    window.open(n8nUrl, '_blank');
                  }}
                >
                  <Zap className="w-3 h-3 mr-1" />
                  Open
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => handleControl("stop")}
                  disabled={isControlling}
                >
                  <Square className="w-3 h-3 mr-1" />
                  Stop
                </Button>
              </>
            ) : (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleControl("start")}
                disabled={isControlling}
              >
                <Play className="w-3 h-3 mr-1" />
                {isControlling ? 'Starting...' : 'Start'}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}