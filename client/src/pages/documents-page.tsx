import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useState, useRef, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, FileText, Image, File, Download, Trash2, Eye, X, Plus, Brain, MessageSquare, FileSearch, Presentation, Loader2, Bot, User, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/queryClient";
import { ChatbotWidget } from "@/components/chatbot";
import type { Document } from "@shared/schema";

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function DocumentsPage() {
  const { toast } = useToast();
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);
  const [analysisResult, setAnalysisResult] = useState<{ document: any; analysis: string; action: string; fallback?: boolean } | null>(null);
  const [analyzingDoc, setAnalyzingDoc] = useState<string | null>(null);
  
  // Document Chat States
  const [selectedDocuments, setSelectedDocuments] = useState<Document[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: documents = [], isLoading: documentsLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents"],
    retry: false,
  });

  // Scroll to bottom of chat when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Handle document selection for chat
  const toggleDocumentSelection = (document: Document) => {
    setSelectedDocuments(prev => {
      const isSelected = prev.some(doc => doc.id === document.id);
      if (isSelected) {
        return prev.filter(doc => doc.id !== document.id);
      } else {
        return [...prev, document];
      }
    });
  };

  // Send chat message with document context
  const sendChatMessage = async () => {
    if (!chatInput.trim() || isChatLoading) return;
    
    const userMessage = chatInput;
    setChatInput('');
    
    const newMessages = [...chatMessages, { role: 'user' as const, content: userMessage }];
    setChatMessages(newMessages);
    setIsChatLoading(true);

    try {
      const response = await apiRequest("POST", "/api/chatbot/chat-with-documents", {
        message: userMessage,
        history: chatMessages,
        documents: selectedDocuments.map(doc => ({
          id: doc.id,
          name: doc.name,
          type: doc.type,
          mimeType: doc.mimeType,
          description: doc.description
        }))
      });

      const data = await response.json();
      
      if (response.ok) {
        setChatMessages([...newMessages, { role: 'assistant', content: data.reply }]);
      } else {
        throw new Error(data.error || "Failed to get response");
      }
    } catch (error: any) {
      console.error("Document chat error:", error);
      toast({
        title: "Chat Error",
        description: "Failed to get AI response. Please try again.",
        variant: "destructive",
      });
      
      setChatMessages([...newMessages, {
        role: 'assistant',
        content: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment."
      }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  };

  const handleFileUpload = async (files: FileList) => {
    if (!files.length) return;

    const file = files[0];
    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadProgress(0);
      const xhr = new XMLHttpRequest();

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(progress);
        }
      };

      xhr.onload = () => {
        if (xhr.status === 201) {
          toast({
            title: "Upload Successful",
            description: `${file.name} has been uploaded successfully.`,
          });
          queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
        } else {
          const errorData = JSON.parse(xhr.responseText);
          toast({
            title: "Upload Failed",
            description: errorData.message || "Failed to upload file",
            variant: "destructive"
          });
        }
        setUploadProgress(null);
      };

      xhr.onerror = () => {
        toast({
          title: "Upload Failed",
          description: "Network error occurred",
          variant: "destructive"
        });
        setUploadProgress(null);
      };

      xhr.open('POST', '/api/documents/upload');
      xhr.send(formData);

    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
      setUploadProgress(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const getFileIcon = (type: string, mimeType?: string) => {
    if (type === 'image') {
      return <Image className="w-5 h-5 text-blue-500" />;
    }
    return <FileText className="w-5 h-5 text-gray-500" />;
  };

  const getDocumentTypeBadge = (type: string, mimeType?: string) => {
    if (mimeType?.includes('pdf')) return 'PDF';
    if (mimeType?.includes('word') || mimeType?.includes('document')) return 'DOC';
    if (mimeType?.includes('sheet') || mimeType?.includes('excel')) return 'XLS';
    if (mimeType?.includes('presentation') || mimeType?.includes('powerpoint')) return 'PPT';
    if (type === 'image') return 'IMG';
    return 'FILE';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const analyzeDocument = async (documentId: string, action: string) => {
    setAnalyzingDoc(documentId);
    try {
      const response = await fetch('/api/chatbot/analyze-document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ documentId, action }),
      });

      if (response.ok) {
        const result = await response.json();
        setAnalysisResult(result);
        toast({
          title: "Document Analysis Complete",
          description: `${result.action === 'summarize' ? 'Summary' : 'Analysis'} generated successfully`,
        });
      } else {
        throw new Error('Analysis failed');
      }
    } catch (error) {
      toast({
        title: "Analysis Failed",
        description: "Unable to analyze document. Please try again.",
        variant: "destructive"
      });
    } finally {
      setAnalyzingDoc(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-secondary-600">Documents</h1>
        <p className="text-secondary-400 mt-2">Manage and organize your document library</p>
      </div>

      {/* Document Management Section */}
      <Card className="mb-8">
        <CardHeader className="border-b border-secondary-100">
          <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
            <FileText className="w-5 h-5 mr-2 text-primary-500" />
            Document Library
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {/* Upload Area */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors mb-6 ${
              isDragOver 
                ? 'border-primary-500 bg-primary-50' 
                : 'border-secondary-300 hover:border-primary-400 hover:bg-gray-50'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            data-testid="document-upload-area"
          >
            <Upload className={`w-8 h-8 mx-auto mb-4 ${isDragOver ? 'text-primary-500' : 'text-secondary-400'}`} />
            <h3 className="text-lg font-medium text-secondary-600 mb-2">
              Upload Documents
            </h3>
            <p className="text-secondary-400 mb-4">
              Drag and drop files here or click to browse
            </p>
            <p className="text-xs text-secondary-400 mb-4">
              Supports: PDF, Word, Excel, PowerPoint, Images (JPG, PNG, GIF, WebP, SVG), Text files
            </p>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.webp,.svg"
              onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
              className="hidden"
              id="document-upload"
              data-testid="input-document-upload"
            />
            <Button
              variant="outline"
              onClick={() => document.getElementById('document-upload')?.click()}
              data-testid="button-browse-documents"
            >
              <Plus className="w-4 h-4 mr-2" />
              Browse Files
            </Button>
            
            {uploadProgress !== null && (
              <div className="mt-4">
                <div className="bg-secondary-200 rounded-full h-2">
                  <div 
                    className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-sm text-secondary-400 mt-2">Uploading... {uploadProgress}%</p>
              </div>
            )}
          </div>

          {/* Documents Grid */}
          <div>
            <h4 className="text-md font-medium text-secondary-600 mb-4">Your Documents ({documents.length})</h4>
            {documentsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="border border-secondary-200 rounded-lg p-4 animate-pulse">
                    <div className="w-8 h-8 bg-secondary-200 rounded mb-3"></div>
                    <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-8 border border-secondary-200 rounded-lg">
                <FileText className="w-12 h-12 text-secondary-300 mx-auto mb-4" />
                <p className="text-secondary-400">No documents uploaded yet</p>
                <p className="text-secondary-300 text-sm">Upload your first document to get started</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {documents.map((document) => (
                  <Card key={document.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          {getFileIcon(document.type, document.mimeType)}
                          <Badge variant="secondary" className="text-xs">
                            {getDocumentTypeBadge(document.type, document.mimeType)}
                          </Badge>
                        </div>
                        <div className="flex space-x-1 flex-wrap">
                          {document.type === 'image' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setPreviewImage({ 
                                url: `/api/documents/${document.id}/download`, 
                                name: document.name 
                              })}
                              data-testid={`button-preview-${document.id}`}
                            >
                              <Eye className="w-3 h-3" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(`/api/documents/${document.id}/download`, '_blank')}
                            data-testid={`button-download-${document.id}`}
                          >
                            <Download className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                const response = await fetch(`/api/documents/${document.id}`, {
                                  method: 'DELETE',
                                });
                                if (response.ok) {
                                  toast({
                                    title: "Document Deleted",
                                    description: "Document removed successfully",
                                  });
                                  queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
                                }
                              } catch (error) {
                                toast({
                                  title: "Delete Failed",
                                  description: "Failed to delete document",
                                  variant: "destructive"
                                });
                              }
                            }}
                            data-testid={`button-delete-${document.id}`}
                          >
                            <Trash2 className="w-3 h-3 text-red-500" />
                          </Button>
                        </div>
                      </div>
                      
                      {/* Document Info */}
                      <h5 className="font-medium text-secondary-600 text-sm mb-2 truncate">
                        {document.name}
                      </h5>
                      <div className="text-xs text-secondary-400 space-y-1">
                        <p>{formatFileSize(document.size)}</p>
                        <p className="capitalize">{document.type}</p>
                        <p>{document.createdAt ? new Date(document.createdAt).toLocaleDateString() : 'Unknown date'}</p>
                      </div>
                      {document.description && (
                        <p className="text-xs text-secondary-500 mt-2 line-clamp-2">
                          {document.description}
                        </p>
                      )}
                      
                      {/* AI Analysis Section */}
                      <div className="mt-3 pt-3 border-t border-secondary-200">
                        <p className="text-xs text-secondary-500 mb-2">AI Analysis</p>
                        <div className="flex space-x-1 flex-wrap gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => analyzeDocument(document.id, 'summarize')}
                            disabled={analyzingDoc === document.id}
                            className="text-xs px-2 py-1 h-auto"
                            data-testid={`button-analyze-summarize-${document.id}`}
                          >
                            {analyzingDoc === document.id ? (
                              <Loader2 className="w-3 h-3 animate-spin mr-1" />
                            ) : (
                              <Brain className="w-3 h-3 mr-1" />
                            )}
                            Summarize
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => analyzeDocument(document.id, 'extract-key-points')}
                            disabled={analyzingDoc === document.id}
                            className="text-xs px-2 py-1 h-auto"
                            data-testid={`button-analyze-extract-${document.id}`}
                          >
                            <FileSearch className="w-3 h-3 mr-1" />
                            Key Points
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => analyzeDocument(document.id, 'meeting-prep')}
                            disabled={analyzingDoc === document.id}
                            className="text-xs px-2 py-1 h-auto"
                            data-testid={`button-analyze-meeting-${document.id}`}
                          >
                            <Presentation className="w-3 h-3 mr-1" />
                            Meeting Prep
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Embedded Document AI Chat */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Document Selection Panel */}
        <Card>
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
              <MessageSquare className="w-5 h-5 mr-2 text-purple-500" />
              Chat with Documents
            </CardTitle>
            <p className="text-sm text-secondary-400 mt-2">
              Select documents below and ask questions about them
            </p>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {documents.length === 0 ? (
                <div className="text-center py-8 text-secondary-400">
                  <FileText className="w-8 h-8 mx-auto mb-2" />
                  <p>No documents uploaded yet</p>
                  <p className="text-sm">Upload documents above to chat with them</p>
                </div>
              ) : (
                documents.map((document) => (
                  <div 
                    key={document.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedDocuments.some(doc => doc.id === document.id)
                        ? 'border-purple-300 bg-purple-50'
                        : 'border-secondary-200 hover:border-purple-200 hover:bg-purple-25'
                    }`}
                    onClick={() => toggleDocumentSelection(document)}
                  >
                    <div className="flex-shrink-0">
                      {getFileIcon(document.type, document.mimeType)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-secondary-700 truncate">
                        {document.name}
                      </p>
                      <p className="text-xs text-secondary-400">
                        {getDocumentTypeBadge(document.type, document.mimeType)} • {formatFileSize(document.size)}
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      {selectedDocuments.some(doc => doc.id === document.id) && (
                        <div className="w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            {selectedDocuments.length > 0 && (
              <div className="mt-4 pt-4 border-t border-secondary-200">
                <p className="text-sm text-purple-600 font-medium">
                  {selectedDocuments.length} document{selectedDocuments.length > 1 ? 's' : ''} selected
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-2"
                  onClick={() => setSelectedDocuments([])}
                >
                  Clear Selection
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chat Interface Panel */}
        <Card className="flex flex-col">
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
              <Bot className="w-5 h-5 mr-2 text-purple-500" />
              AI Assistant
            </CardTitle>
            <p className="text-sm text-secondary-400 mt-2">
              Ask questions about your selected documents
            </p>
            
            {/* Sample Queries */}
            {selectedDocuments.length > 0 && (
              <div className="mt-4 p-3 bg-purple-50 rounded-lg border border-purple-200">
                <h4 className="text-sm font-medium text-purple-700 mb-2">💡 Try these sample questions:</h4>
                <div className="flex flex-wrap gap-2">
                  <button 
                    onClick={() => setChatInput("Summarize the key points from these documents")}
                    className="px-3 py-1 text-xs bg-white text-purple-600 border border-purple-200 rounded-full hover:bg-purple-100 transition-colors"
                  >
                    📝 Summarize key points
                  </button>
                  <button 
                    onClick={() => setChatInput("What are the main action items I should focus on?")}
                    className="px-3 py-1 text-xs bg-white text-purple-600 border border-purple-200 rounded-full hover:bg-purple-100 transition-colors"
                  >
                    ✅ Find action items
                  </button>
                  <button 
                    onClick={() => setChatInput("How can I use these documents in my next client meeting?")}
                    className="px-3 py-1 text-xs bg-white text-purple-600 border border-purple-200 rounded-full hover:bg-purple-100 transition-colors"
                  >
                    🤝 Meeting preparation
                  </button>
                  <button 
                    onClick={() => setChatInput("Résumez les points clés de ces documents")}
                    className="px-3 py-1 text-xs bg-white text-purple-600 border border-purple-200 rounded-full hover:bg-purple-100 transition-colors"
                  >
                    🇫🇷 Résumer (français)
                  </button>
                </div>
              </div>
            )}
          </CardHeader>
          
          {/* Chat Messages */}
          <div className="flex-1 p-4 overflow-hidden">
            <div className="h-80 overflow-y-auto space-y-4">
              {chatMessages.length === 0 ? (
                <div className="text-center py-8 text-secondary-400">
                  <Bot className="w-8 h-8 mx-auto mb-2" />
                  <p>Start a conversation</p>
                  <p className="text-sm">Select documents and ask questions about them</p>
                </div>
              ) : (
                chatMessages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex items-start gap-3 ${
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {message.role === 'assistant' && (
                      <div className="bg-purple-600 rounded-full p-2 mt-1">
                        <Bot className="h-4 w-4 text-white" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] rounded-lg p-3 text-sm ${
                        message.role === 'user'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {message.content}
                    </div>
                    {message.role === 'user' && (
                      <div className="bg-blue-600 rounded-full p-2 mt-1">
                        <User className="h-4 w-4 text-white" />
                      </div>
                    )}
                  </div>
                ))
              )}
              {isChatLoading && (
                <div className="flex items-start gap-3">
                  <div className="bg-purple-600 rounded-full p-2 mt-1">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div className="bg-gray-100 text-gray-800 rounded-lg p-3 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Chat Input */}
          <div className="p-4 border-t border-secondary-200">
            {selectedDocuments.length === 0 ? (
              <div className="text-center py-4 text-secondary-400 text-sm">
                Select documents above to start chatting
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask questions about your selected documents..."
                  disabled={isChatLoading}
                  className="flex-1"
                />
                <Button 
                  onClick={sendChatMessage} 
                  disabled={isChatLoading || !chatInput.trim()}
                  size="sm"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-4xl max-h-full p-4">
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-2 right-2 text-white hover:bg-white hover:bg-opacity-20 z-10"
              onClick={() => setPreviewImage(null)}
            >
              <X className="w-4 h-4" />
            </Button>
            <img
              src={previewImage.url}
              alt={previewImage.name}
              className="max-w-full max-h-full object-contain"
            />
            <div className="absolute bottom-4 left-4 bg-black bg-opacity-75 text-white p-2 rounded">
              {previewImage.name}
            </div>
          </div>
        </div>
      )}
      
      {/* Document Analysis Results Modal */}
      {analysisResult && (
        <Dialog open={!!analysisResult} onOpenChange={() => setAnalysisResult(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-purple-500" />
                Document Analysis: {analysisResult.document.name}
              </DialogTitle>
            </DialogHeader>
            
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    {getFileIcon(analysisResult.document.type)}
                    <span className="font-medium">{analysisResult.document.name}</span>
                  </div>
                  <Badge variant="secondary">
                    {analysisResult.action === 'summarize' ? 'Summary' : 
                     analysisResult.action === 'extract-key-points' ? 'Key Points' : 'Meeting Preparation'}
                  </Badge>
                </div>
                
                <div className="prose max-w-none">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-secondary-700">
                    {analysisResult.analysis}
                  </div>
                </div>
                
                {analysisResult.fallback && (
                  <div className="mt-4 p-3 bg-yellow-50 border-l-4 border-yellow-400 text-sm text-yellow-700">
                    <strong>Note:</strong> This analysis was generated using fallback logic. For more detailed analysis, ensure the AI assistant is properly configured.
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => analyzeDocument(analysisResult.document.id, 'summarize')}
                  disabled={analyzingDoc === analysisResult.document.id}
                >
                  <Brain className="w-4 h-4 mr-2" />
                  Summarize
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => analyzeDocument(analysisResult.document.id, 'extract-key-points')}
                  disabled={analyzingDoc === analysisResult.document.id}
                >
                  <FileSearch className="w-4 h-4 mr-2" />
                  Key Points
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => analyzeDocument(analysisResult.document.id, 'meeting-prep')}
                  disabled={analyzingDoc === analysisResult.document.id}
                >
                  <Presentation className="w-4 h-4 mr-2" />
                  Meeting Prep
                </Button>
              </div>
              <Button onClick={() => setAnalysisResult(null)}>
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      
      {/* Embedded Chatbot */}
      <ChatbotWidget />
    </div>
  );
}