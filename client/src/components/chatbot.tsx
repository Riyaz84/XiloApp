import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageCircle, Send, Bot, User, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { useLocation } from "wouter";

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function ChatbotWidget() {
  const { t } = useLanguage();
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  // Initialize with welcome message when component mounts
  useEffect(() => {
    setMessages([{
      role: 'assistant',
      content: t('chat.welcome')
    }]);
  }, [t]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Get current page context from route
  const getCurrentContext = () => {
    const path = location.toLowerCase();
    if (path.includes('/dashboard')) return { section: 'dashboard' };
    if (path.includes('/meetings')) return { section: 'meetings' };
    if (path.includes('/clients')) return { section: 'clients' };
    if (path.includes('/calendar')) return { section: 'calendar' };
    if (path.includes('/timer')) return { section: 'timer' };
    if (path.includes('/documents')) return { section: 'documents' };
    if (path.includes('/automation')) return { section: 'automation' };
    if (path.includes('/settings')) return { section: 'settings' };
    return { section: 'general' };
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setIsLoading(true);

    // Add user message to chat
    const newMessages = [...messages, { role: 'user' as const, content: userMessage }];
    setMessages(newMessages);

    try {
      const response = await apiRequest("POST", "/api/chatbot/chat", {
        message: userMessage,
        history: messages,
        context: getCurrentContext()
      });

      const data = await response.json();
      
      if (response.ok) {
        setMessages(data.history || [...newMessages, { role: 'assistant', content: data.reply }]);
      } else {
        throw new Error(data.error || "Failed to get response");
      }
    } catch (error: any) {
      console.error("Chat error:", error);
      toast({
        title: t('chat.error'),
        description: t('chat.errorMessage'),
        variant: "destructive",
      });
      
      // Add error message to chat
      setMessages([...newMessages, {
        role: 'assistant',
        content: t('chat.connectionError')
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Floating Chat Button */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button
            className="fixed bottom-4 right-4 h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-xl border-2 border-white"
            style={{ zIndex: 9999 }}
            data-testid="button-open-chat"
            title="Xilo Assistant"
          >
            <MessageCircle className="h-7 w-7 text-white" />
          </Button>
        </DialogTrigger>
        
        <DialogContent className="sm:max-w-lg w-full h-[700px] flex flex-col bg-gray-900 border-gray-700" aria-describedby="chat-description">
          <DialogHeader className="flex-shrink-0 pb-4">
            <DialogTitle className="text-white flex items-center gap-2">
              <Bot className="h-5 w-5 text-blue-400" />
              Xilo Assistant
            </DialogTitle>
            <div id="chat-description" className="sr-only">
              AI-powered assistant to help you with meeting scheduling and management tasks
            </div>
          </DialogHeader>
          
          <Card className="flex-1 flex flex-col bg-gray-800 border-gray-700 overflow-hidden">
            <CardContent className="flex-1 flex flex-col p-0">
              <div className="flex-1 overflow-hidden">
                <ScrollArea className="h-full p-4">
                  <div className="space-y-4 min-h-full">
                    {messages.map((message, index) => (
                      <div
                        key={index}
                        className={`flex items-start gap-3 ${
                          message.role === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                        data-testid={`message-${message.role}-${index}`}
                      >
                        {message.role === 'assistant' && (
                          <div className="bg-blue-600 rounded-full p-2 mt-1 flex-shrink-0">
                            <Bot className="h-4 w-4 text-white" />
                          </div>
                        )}
                        <div
                          className={`max-w-[75%] rounded-lg p-3 text-sm break-words ${
                            message.role === 'user'
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-700 text-gray-100'
                          }`}
                        >
                          <div className="whitespace-pre-wrap">{message.content}</div>
                        </div>
                        {message.role === 'user' && (
                          <div className="bg-purple-600 rounded-full p-2 mt-1 flex-shrink-0">
                            <User className="h-4 w-4 text-white" />
                          </div>
                        )}
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex items-start gap-3">
                        <div className="bg-blue-600 rounded-full p-2 mt-1 flex-shrink-0">
                          <Bot className="h-4 w-4 text-white" />
                        </div>
                        <div className="bg-gray-700 text-gray-100 rounded-lg p-3 text-sm">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
              </div>
              
              <div className="flex gap-2 p-4 border-t border-gray-700 bg-gray-800 flex-shrink-0">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask Xilo Assistant anything..."
                  disabled={isLoading}
                  className="flex-1 bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500"
                  data-testid="input-chat-message"
                />
                <Button
                  onClick={sendMessage}
                  disabled={isLoading || !input.trim()}
                  className="bg-blue-600 hover:bg-blue-700 px-3"
                  data-testid="button-send-message"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </DialogContent>
      </Dialog>
    </>
  );
}