import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Key, Bot, Settings, ExternalLink } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function ChatbotSetup() {
  const { t } = useLanguage();
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white p-6">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-blue-600">AI Assistant Setup</Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
            OpenAI Chatbot Setup
          </h1>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto">
            Configure your intelligent AI assistant powered by OpenAI's advanced language models
          </p>
        </div>

        <div className="grid gap-6">
          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Key className="w-5 h-5 text-blue-400" />
                Get OpenAI API Key
              </CardTitle>
              <CardDescription className="text-gray-300">
                Sign up for OpenAI and get your API key to enable the chatbot
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm text-gray-300">1. Visit OpenAI Platform</p>
                <Button 
                  variant="outline" 
                  className="w-full justify-between"
                  onClick={() => window.open('https://platform.openai.com/api-keys', '_blank')}
                >
                  Go to OpenAI Platform
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-300">2. Create a new API key</p>
                <p className="text-sm text-gray-400">Click "Create new secret key" and copy it securely</p>
              </div>
              <div className="bg-blue-900/50 border border-blue-700 rounded-lg p-4">
                <p className="text-sm text-blue-200">
                  💡 <strong>Tip:</strong> OpenAI provides $5 in free credits for new accounts. This is enough for thousands of chat messages.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-green-400" />
                Configure in Xilo Settings
              </CardTitle>
              <CardDescription className="text-gray-300">
                Add your OpenAI API key to enable advanced AI features
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>Navigate to Settings → AI Settings</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>Paste your OpenAI API key</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>Choose your preferred model (GPT-OSS, GPT-3.5, or GPT-4)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>Enable AI assistance</span>
                </div>
              </div>
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700"
                onClick={() => window.location.href = '/settings'}
              >
                Go to AI Settings
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Bot className="w-5 h-5 text-purple-400" />
                Start Using AI Assistant
              </CardTitle>
              <CardDescription className="text-gray-300">
                Your AI assistant is ready to help with meetings, documents, and more
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <h4 className="font-medium text-white mb-2">🎯 Meeting Assistant</h4>
                  <p className="text-sm text-gray-400">Get help scheduling meetings and generating agendas</p>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <h4 className="font-medium text-white mb-2">📄 Document Analysis</h4>
                  <p className="text-sm text-gray-400">Analyze and summarize uploaded documents</p>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <h4 className="font-medium text-white mb-2">💬 Context-Aware Chat</h4>
                  <p className="text-sm text-gray-400">Chat widget available on every page</p>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <h4 className="font-medium text-white mb-2">🌍 Multilingual Support</h4>
                  <p className="text-sm text-gray-400">Available in English and French</p>
                </div>
              </div>

              <div className="bg-green-900/50 border border-green-700 rounded-lg p-4">
                <p className="text-sm text-green-200">
                  ✅ <strong>Ready to go!</strong> Your AI assistant uses OpenAI's reliable cloud infrastructure for consistent, intelligent responses.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Available Models</CardTitle>
              <CardDescription className="text-gray-300">
                Choose the right model for your needs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4">
                <div className="border border-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium text-white">GPT-OSS (Default)</h4>
                    <Badge variant="outline" className="text-green-400 border-green-400">Free</Badge>
                  </div>
                  <p className="text-sm text-gray-400">Open source model for basic tasks and general assistance</p>
                </div>
                <div className="border border-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium text-white">GPT-3.5 Turbo</h4>
                    <Badge variant="outline" className="text-blue-400 border-blue-400">Fast</Badge>
                  </div>
                  <p className="text-sm text-gray-400">Fast and cost-effective for most business tasks</p>
                </div>
                <div className="border border-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium text-white">GPT-4</h4>
                    <Badge variant="outline" className="text-purple-400 border-purple-400">Pro</Badge>
                  </div>
                  <p className="text-sm text-gray-400">Advanced reasoning for complex analysis and creative tasks</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-12">
          <p className="text-sm text-gray-400">
            Need help? Check the{" "}
            <Button
              variant="link"
              className="text-blue-400 hover:text-blue-300 p-0 h-auto"
              onClick={() => window.open('https://platform.openai.com/docs', '_blank')}
            >
              OpenAI Documentation
            </Button>
          </p>
        </div>
      </div>
    </div>
  );
}