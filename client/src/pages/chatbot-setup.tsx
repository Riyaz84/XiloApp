import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Terminal, Download, Play } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function ChatbotSetup() {
  const { t } = useLanguage();
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-6">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-purple-600">{t('chatbotSetup.aiAssistantSetup')}</Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            {t('chatbotSetup.title')}
          </h1>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto">
            {t('chatbotSetup.subtitle')}
          </p>
        </div>

        <div className="grid gap-6">
          <Card className="bg-black/40 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Download className="w-5 h-5 text-blue-400" />
                {t('chatbotSetup.step1')}
              </CardTitle>
              <CardDescription className="text-gray-300">
                {t('chatbotSetup.step1Desc')}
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
                {t('chatbotSetup.step2')}
              </CardTitle>
              <CardDescription className="text-gray-300">
                {t('chatbotSetup.step2Desc')}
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
                {t('chatbotSetup.step3')}
              </CardTitle>
              <CardDescription className="text-gray-300">
                {t('chatbotSetup.step3Desc')}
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
                {t('chatbotSetup.allSet')}
              </CardTitle>
              <CardDescription className="text-gray-300">
                {t('chatbotSetup.allSetDesc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
                <p className="text-green-300">
                  {t('chatbotSetup.benefit1')}
                </p>
                <p className="text-green-300">
                  {t('chatbotSetup.benefit2')}
                </p>
                <p className="text-green-300">
                  {t('chatbotSetup.benefit3')}
                </p>
              </div>
              
              <div className="flex gap-4">
                <Button 
                  onClick={() => window.location.href = '/dashboard'}
                  className="bg-purple-600 hover:bg-purple-700"
                  data-testid="button-go-dashboard"
                >
                  {t('chatbotSetup.goToDashboard')}
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => window.open('https://ollama.com', '_blank')}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                  data-testid="button-ollama-docs"
                >
                  {t('chatbotSetup.ollamaDocs')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}