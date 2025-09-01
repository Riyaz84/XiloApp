import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Terminal, Download, Play } from "lucide-react";

export default function ChatbotSetup() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-purple-600">AI Assistant Setup</Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            MeetSync AI Assistant
          </h1>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto">
            Set up your local LLaMA chatbot for personalized meeting assistance
          </p>
        </div>

        <div className="grid gap-6">
          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Download className="w-5 h-5 text-blue-400" />
                Step 1: Install Ollama
              </CardTitle>
              <CardDescription className="text-gray-300">
                Download and install Ollama on your local machine
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gray-900 rounded-lg p-4">
                <code className="text-green-400">curl -fsSL https://ollama.com/install.sh | sh</code>
              </div>
              <p className="text-sm text-gray-400">
                Or download from <a href="https://ollama.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">ollama.com</a>
              </p>
            </CardContent>
          </Card>

          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Terminal className="w-5 h-5 text-green-400" />
                Step 2: Download LLaMA Model
              </CardTitle>
              <CardDescription className="text-gray-300">
                Pull the LLaMA 3.2 model for optimal performance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gray-900 rounded-lg p-4">
                <code className="text-green-400">ollama pull llama3.2</code>
              </div>
              <p className="text-sm text-gray-400">
                This will download the 3B parameter model (~2GB). For faster responses, you can use <code className="text-purple-400">llama3.2:1b</code>
              </p>
            </CardContent>
          </Card>

          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Play className="w-5 h-5 text-purple-400" />
                Step 3: Start Ollama Server
              </CardTitle>
              <CardDescription className="text-gray-300">
                Run Ollama in the background to enable chat functionality
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gray-900 rounded-lg p-4">
                <code className="text-green-400">ollama serve</code>
              </div>
              <p className="text-sm text-gray-400">
                Keep this terminal open while using the chatbot. Ollama will run on port 11434.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                You're All Set!
              </CardTitle>
              <CardDescription className="text-gray-300">
                Once Ollama is running, the AI assistant will be available
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
                <p className="text-green-300">
                  ✓ Look for the purple chat button in the bottom-right corner of any dashboard page
                </p>
                <p className="text-green-300">
                  ✓ The AI assistant can help with scheduling, client management, and app features
                </p>
                <p className="text-green-300">
                  ✓ All conversations are private and processed locally on your machine
                </p>
              </div>
              
              <div className="flex gap-4">
                <Button 
                  onClick={() => window.location.href = '/dashboard'}
                  className="bg-purple-600 hover:bg-purple-700"
                  data-testid="button-go-dashboard"
                >
                  Go to Dashboard
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => window.open('https://ollama.com', '_blank')}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                  data-testid="button-ollama-docs"
                >
                  Ollama Documentation
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}