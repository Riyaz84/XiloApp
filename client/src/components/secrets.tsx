import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit, Trash2, Eye, EyeOff, Save, X, Lock, Copy, ExternalLink, Shield } from "lucide-react";
import type { SelectSecret, InsertSecret } from "@shared/schema";

interface SecretWithPassword extends SelectSecret {
  password?: string;
}

export default function Secrets() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSecret, setEditingSecret] = useState<SecretWithPassword | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  const [newSecret, setNewSecret] = useState<InsertSecret>({
    title: "",
    website: "",
    username: "",
    password: "",
    notes: "",
    category: "general",
    tags: [],
  });

  // Fetch secrets
  const { data: secrets = [], isLoading } = useQuery<SecretWithPassword[]>({
    queryKey: ["/api/secrets"],
    retry: false,
  });

  // Create secret mutation
  const createSecret = useMutation({
    mutationFn: async (secretData: InsertSecret) => {
      return apiRequest("POST", "/api/secrets", secretData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/secrets"] });
      setIsDialogOpen(false);
      setNewSecret({
        title: "",
        website: "",
        username: "",
        password: "",
        notes: "",
        category: "general",
        tags: [],
      });
      toast({
        title: "Secret Created",
        description: "Your credentials have been securely stored",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create secret",
        variant: "destructive",
      });
    },
  });

  // Update secret mutation
  const updateSecret = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertSecret> }) => {
      return apiRequest("PUT", `/api/secrets/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/secrets"] });
      setEditingSecret(null);
      toast({
        title: "Secret Updated",
        description: "Your credentials have been updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update secret",
        variant: "destructive",
      });
    },
  });

  // Delete secret mutation
  const deleteSecret = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/secrets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/secrets"] });
      toast({
        title: "Secret Deleted",
        description: "Your credentials have been deleted",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete secret",
        variant: "destructive",
      });
    },
  });

  const handleCreateSecret = () => {
    createSecret.mutate(newSecret);
  };

  const handleUpdateSecret = (secret: SecretWithPassword, updates: Partial<InsertSecret>) => {
    updateSecret.mutate({ id: secret.id, data: updates });
  };

  const handleDeleteSecret = (id: string) => {
    if (confirm("Are you sure you want to delete this secret? This action cannot be undone.")) {
      deleteSecret.mutate(id);
    }
  };

  const togglePasswordVisibility = (secretId: string) => {
    const newVisible = new Set(visiblePasswords);
    if (newVisible.has(secretId)) {
      newVisible.delete(secretId);
    } else {
      newVisible.add(secretId);
    }
    setVisiblePasswords(newVisible);
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: `${label} copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const getCategoryBadgeColor = (category: string) => {
    const colors: Record<string, string> = {
      general: "bg-gray-100 text-gray-800",
      work: "bg-blue-100 text-blue-800",
      personal: "bg-green-100 text-green-800",
      finance: "bg-yellow-100 text-yellow-800",
      social: "bg-purple-100 text-purple-800",
    };
    return colors[category] || colors.general;
  };

  const categories = [
    { value: "general", label: "General" },
    { value: "work", label: "Work" },
    { value: "personal", label: "Personal" },
    { value: "finance", label: "Finance" },
    { value: "social", label: "Social Media" },
  ];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="w-5 h-5" />
            <span>Secrets</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
            <span className="text-sm text-gray-500">Loading secrets...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Shield className="w-5 h-5" />
            <span>Secrets</span>
            <Badge variant="secondary" className="ml-2 text-xs">
              Encrypted
            </Badge>
          </CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-add-secret">
                <Plus className="w-4 h-4 mr-2" />
                Add Secret
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Secret</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="secret-title">Title</Label>
                  <Input
                    id="secret-title"
                    placeholder="e.g., Gmail Account, AWS Console"
                    value={newSecret.title}
                    onChange={(e) => setNewSecret({ ...newSecret, title: e.target.value })}
                    data-testid="input-secret-title"
                  />
                </div>
                <div>
                  <Label htmlFor="secret-website">Website (Optional)</Label>
                  <Input
                    id="secret-website"
                    placeholder="https://example.com"
                    value={newSecret.website}
                    onChange={(e) => setNewSecret({ ...newSecret, website: e.target.value })}
                    data-testid="input-secret-website"
                  />
                </div>
                <div>
                  <Label htmlFor="secret-username">Username/Email</Label>
                  <Input
                    id="secret-username"
                    placeholder="your.email@example.com"
                    value={newSecret.username}
                    onChange={(e) => setNewSecret({ ...newSecret, username: e.target.value })}
                    data-testid="input-secret-username"
                  />
                </div>
                <div>
                  <Label htmlFor="secret-password">Password</Label>
                  <Input
                    id="secret-password"
                    type="password"
                    placeholder="Enter password"
                    value={newSecret.password}
                    onChange={(e) => setNewSecret({ ...newSecret, password: e.target.value })}
                    data-testid="input-secret-password"
                  />
                </div>
                <div>
                  <Label htmlFor="secret-category">Category</Label>
                  <Select value={newSecret.category} onValueChange={(value) => setNewSecret({ ...newSecret, category: value })}>
                    <SelectTrigger data-testid="select-secret-category">
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="secret-notes">Notes (Optional)</Label>
                  <Textarea
                    id="secret-notes"
                    placeholder="Additional notes or details"
                    value={newSecret.notes}
                    onChange={(e) => setNewSecret({ ...newSecret, notes: e.target.value })}
                    rows={3}
                    data-testid="textarea-secret-notes"
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateSecret}
                    disabled={!newSecret.title.trim() || !newSecret.username.trim() || !newSecret.password.trim() || createSecret.isPending}
                    data-testid="button-save-secret"
                  >
                    {createSecret.isPending ? "Saving..." : "Save Secret"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {secrets.length === 0 ? (
          <div className="text-center py-8">
            <Shield className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 mb-4">No secrets stored yet</p>
            <p className="text-sm text-gray-400">Securely store your passwords and credentials</p>
          </div>
        ) : (
          <div className="space-y-4">
            {secrets.map((secret) => (
              <Card
                key={secret.id}
                className="border border-gray-200 hover:shadow-md transition-shadow"
                data-testid={`secret-card-${secret.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-medium text-sm">{secret.title}</h3>
                        <Badge className={getCategoryBadgeColor(secret.category || "general")}>
                          {categories.find(c => c.value === secret.category)?.label || "General"}
                        </Badge>
                        {secret.website && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => window.open(secret.website, "_blank")}
                            className="h-6 w-6 p-0"
                            data-testid={`button-website-${secret.id}`}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-500 w-20">Username:</span>
                          <span className="font-mono text-xs bg-gray-50 px-2 py-1 rounded">
                            {secret.username}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyToClipboard(secret.username || "", "Username")}
                            className="h-6 w-6 p-0"
                            data-testid={`button-copy-username-${secret.id}`}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-500 w-20">Password:</span>
                          <span className="font-mono text-xs bg-gray-50 px-2 py-1 rounded">
                            {visiblePasswords.has(secret.id) ? secret.password : "••••••••"}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => togglePasswordVisibility(secret.id)}
                            className="h-6 w-6 p-0"
                            data-testid={`button-toggle-password-${secret.id}`}
                          >
                            {visiblePasswords.has(secret.id) ? (
                              <EyeOff className="w-3 h-3" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyToClipboard(secret.password || "", "Password")}
                            className="h-6 w-6 p-0"
                            data-testid={`button-copy-password-${secret.id}`}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        
                        {secret.notes && (
                          <div className="flex items-start space-x-2">
                            <span className="text-gray-500 w-20">Notes:</span>
                            <span className="text-xs text-gray-600 flex-1">{secret.notes}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="mt-3 text-xs text-gray-400">
                        Updated {new Date(secret.updatedAt || secret.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    
                    <div className="flex space-x-1 ml-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingSecret(secret)}
                        className="h-8 w-8 p-0"
                        data-testid={`button-edit-secret-${secret.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteSecret(secret.id)}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                        data-testid={`button-delete-secret-${secret.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Edit Secret Dialog */}
        {editingSecret && (
          <Dialog open={!!editingSecret} onOpenChange={() => setEditingSecret(null)}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Edit Secret</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-secret-title">Title</Label>
                  <Input
                    id="edit-secret-title"
                    value={editingSecret.title}
                    onChange={(e) => setEditingSecret({ ...editingSecret, title: e.target.value })}
                    data-testid="input-edit-secret-title"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-secret-website">Website (Optional)</Label>
                  <Input
                    id="edit-secret-website"
                    value={editingSecret.website || ""}
                    onChange={(e) => setEditingSecret({ ...editingSecret, website: e.target.value })}
                    data-testid="input-edit-secret-website"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-secret-username">Username/Email</Label>
                  <Input
                    id="edit-secret-username"
                    value={editingSecret.username || ""}
                    onChange={(e) => setEditingSecret({ ...editingSecret, username: e.target.value })}
                    data-testid="input-edit-secret-username"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-secret-password">Password</Label>
                  <Input
                    id="edit-secret-password"
                    type="password"
                    value={editingSecret.password || ""}
                    onChange={(e) => setEditingSecret({ ...editingSecret, password: e.target.value })}
                    data-testid="input-edit-secret-password"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-secret-category">Category</Label>
                  <Select 
                    value={editingSecret.category || "general"} 
                    onValueChange={(value) => setEditingSecret({ ...editingSecret, category: value })}
                  >
                    <SelectTrigger data-testid="select-edit-secret-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="edit-secret-notes">Notes (Optional)</Label>
                  <Textarea
                    id="edit-secret-notes"
                    value={editingSecret.notes || ""}
                    onChange={(e) => setEditingSecret({ ...editingSecret, notes: e.target.value })}
                    rows={3}
                    data-testid="textarea-edit-secret-notes"
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setEditingSecret(null)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={() => handleUpdateSecret(editingSecret, {
                      title: editingSecret.title,
                      website: editingSecret.website,
                      username: editingSecret.username,
                      password: editingSecret.password,
                      category: editingSecret.category,
                      notes: editingSecret.notes,
                    })}
                    disabled={updateSecret.isPending}
                    data-testid="button-update-secret"
                  >
                    {updateSecret.isPending ? "Updating..." : "Update Secret"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}