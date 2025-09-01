import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, FileText, Image, File, Download, Trash2, Plus } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Documents() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const { toast } = useToast();

  // Document queries
  const { data: documents = [], isLoading: documentsLoading } = useQuery({
    queryKey: ["/api/documents"],
    queryFn: () => fetch("/api/documents").then(res => res.json()),
  });

  // Document mutations
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Upload failed");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({ title: "Document uploaded successfully" });
      setUploadProgress(null);
    },
    onError: () => {
      toast({ title: "Upload failed", description: "Please try again", variant: "destructive" });
      setUploadProgress(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({ title: "Document deleted successfully" });
    },
  });

  // Helper functions
  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-4 h-4 text-blue-500" />;
    if (type === 'application/pdf') return <FileText className="w-4 h-4 text-red-500" />;
    return <File className="w-4 h-4 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileUpload = (files: FileList | null) => {
    if (!files) return;
    
    Array.from(files).forEach(file => {
      const formData = new FormData();
      formData.append('document', file);
      setUploadProgress(0);
      uploadMutation.mutate(formData);
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    handleFileUpload(e.dataTransfer.files);
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-secondary-100 sticky top-0 z-20">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-secondary-600 flex items-center gap-2">
                <FileText className="w-6 h-6 text-primary-500" />
                Documents
              </h2>
              <p className="text-secondary-400 text-sm">
                Manage and organize your documents
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Upload Section */}
        <Card className="mb-8">
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600 flex items-center">
              <Upload className="w-5 h-5 mr-2 text-primary-500" />
              Upload Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {/* Drag and Drop Zone */}
            <div
              className={`
                border-2 border-dashed rounded-lg p-8 text-center transition-colors mb-6
                ${isDragActive ? 'border-primary-400 bg-primary-50' : 'border-secondary-200 hover:border-secondary-300'}
              `}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              data-testid="dropzone-documents"
            >
              <Upload className={`w-12 h-12 mx-auto mb-4 ${isDragActive ? 'text-primary-500' : 'text-secondary-400'}`} />
              <h3 className="text-lg font-medium text-secondary-600 mb-2">
                Drag and drop your documents here
              </h3>
              <p className="text-secondary-400 mb-4">
                or click the button below to browse files
              </p>
              <p className="text-xs text-secondary-400 mb-4">
                Supports: PDF, Word, Excel, PowerPoint, Images (JPG, PNG, GIF, WebP, SVG), Text files
              </p>
              
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.webp,.svg"
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
                id="document-upload"
                data-testid="input-document-upload"
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById('document-upload')?.click()}
                data-testid="button-browse-documents"
                disabled={uploadMutation.isPending}
              >
                <Plus className="w-4 h-4 mr-2" />
                {uploadMutation.isPending ? 'Uploading...' : 'Browse Files'}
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
          </CardContent>
        </Card>

        {/* Documents Section */}
        <Card>
          <CardHeader className="border-b border-secondary-100">
            <CardTitle className="text-lg font-semibold text-secondary-600">
              Your Documents ({documents.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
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
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-secondary-500 mb-2">No documents yet</h3>
                <p className="text-secondary-400">Upload your first document to get started</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {documents.map((document: any) => (
                  <Card key={document.id} className="hover:shadow-md transition-shadow" data-testid={`document-${document.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        {getFileIcon(document.type)}
                        <div className="flex space-x-1">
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
                            onClick={() => deleteMutation.mutate(document.id)}
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-${document.id}`}
                          >
                            <Trash2 className="w-3 h-3 text-red-500" />
                          </Button>
                        </div>
                      </div>
                      <h3 className="font-medium text-secondary-700 text-sm mb-2 line-clamp-2">
                        {document.filename || document.name}
                      </h3>
                      <div className="text-xs text-secondary-400 space-y-1">
                        <p>{formatFileSize(document.size)}</p>
                        <p className="capitalize">{document.type}</p>
                        <p>
                          {document.uploadedAt 
                            ? new Date(document.uploadedAt).toLocaleDateString() 
                            : document.createdAt 
                            ? new Date(document.createdAt).toLocaleDateString() 
                            : 'Unknown date'
                          }
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}