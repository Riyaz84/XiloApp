import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Mail, Phone, Building, User, Edit, Trash2, Edit3, Check, X } from "lucide-react";
import ClientForm from "@/components/client-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Client } from "@shared/schema";
import { useLanguage } from "@/lib/i18n";
import { ChatbotWidget } from "@/components/chatbot";

export default function Clients() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  
  // Inline editing states
  const [editingField, setEditingField] = useState<{clientId: string, field: string} | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});

  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    retry: false,
  });

  // Inline update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ clientId, updates }: { clientId: string, updates: Partial<Client> }) => {
      return await apiRequest("PUT", `/api/clients/${clientId}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setEditingField(null);
      setEditValues({});
      toast({
        title: "Success",
        description: "Client updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update client",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (clientId: string) => {
      await apiRequest("DELETE", `/api/clients/${clientId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Success",
        description: "Client deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete client",
        variant: "destructive",
      });
    },
  });

  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.company?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setIsDialogOpen(true);
  };

  const handleDelete = (clientId: string) => {
    if (window.confirm("Are you sure you want to delete this client?")) {
      deleteMutation.mutate(clientId);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingClient(null);
  };

  // Inline editing functions
  const startInlineEdit = (clientId: string, field: string, currentValue: string = '') => {
    setEditingField({ clientId, field });
    setEditValues({ [field]: currentValue });
  };

  const saveInlineEdit = () => {
    if (!editingField) return;
    
    const { clientId, field } = editingField;
    const newValue = editValues[field]?.trim();
    
    if (newValue !== undefined) {
      updateMutation.mutate({
        clientId,
        updates: { [field]: newValue }
      });
    }
  };

  const cancelInlineEdit = () => {
    setEditingField(null);
    setEditValues({});
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveInlineEdit();
    } else if (e.key === 'Escape') {
      cancelInlineEdit();
    }
  };

  const isEditing = (clientId: string, field: string) => {
    return editingField?.clientId === clientId && editingField?.field === field;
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
            <div className="flex items-center space-x-4">
              <button 
                className="p-2 hover:bg-secondary-100 rounded-lg transition-colors lg:hidden"
                data-testid="button-panel-toggle"
                onClick={() => {
                  const sidebar = document.querySelector('aside');
                  if (sidebar) {
                    sidebar.classList.toggle('hidden');
                  }
                }}
              >
                <svg className="w-6 h-6 text-secondary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div>
                <h2 className="text-2xl font-bold text-secondary-600">Clients</h2>
                <p className="text-secondary-400 text-sm">
                  Manage your client relationships and contacts
                </p>
              </div>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary-500 hover:bg-primary-600" data-testid="button-add-client">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Client
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingClient ? "Edit Client" : "Add New Client"}
                  </DialogTitle>
                </DialogHeader>
                <ClientForm
                  client={editingClient}
                  onSuccess={handleDialogClose}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Search and Filter */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search clients by name, email, or company..."
                  className="w-full pl-10 pr-4 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-clients"
                />
              </div>
              <Badge variant="secondary">
                {filteredClients.length} client{filteredClients.length !== 1 ? 's' : ''}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Clients Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-secondary-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-secondary-200 rounded w-1/2"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-secondary-200 rounded"></div>
                    <div className="h-3 bg-secondary-200 rounded w-3/4"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredClients.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <User className="w-12 h-12 text-secondary-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-secondary-600 mb-2">
                {searchTerm ? "No clients found" : "No clients yet"}
              </h3>
              <p className="text-secondary-400 mb-6">
                {searchTerm 
                  ? "Try adjusting your search terms"
                  : "Start building your client network by adding your first client"
                }
              </p>
              {!searchTerm && (
                <Button 
                  className="bg-primary-500 hover:bg-primary-600"
                  onClick={() => setIsDialogOpen(true)}
                  data-testid="button-add-first-client"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Client
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClients.map((client) => (
              <Card key={client.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-4 mb-4">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-primary-100 text-primary-600">
                        {client.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      {isEditing(client.id, 'name') ? (
                        <div className="flex items-center space-x-1 mb-1">
                          <Input
                            value={editValues.name || ''}
                            onChange={(e) => setEditValues(prev => ({ ...prev, name: e.target.value }))}
                            onKeyDown={handleKeyPress}
                            className="font-semibold h-8 flex-1"
                            autoFocus
                            data-testid={`input-name-${client.id}`}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                            onClick={saveInlineEdit}
                            disabled={updateMutation.isPending}
                            data-testid={`button-save-name-${client.id}`}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            onClick={cancelInlineEdit}
                            data-testid={`button-cancel-name-${client.id}`}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <h3 
                          className="font-semibold text-secondary-600 cursor-pointer hover:bg-secondary-50 px-2 py-1 rounded transition-colors flex items-center group"
                          onClick={() => startInlineEdit(client.id, 'name', client.name)}
                          data-testid={`name-${client.id}`}
                        >
                          {client.name}
                          <Edit3 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity" />
                        </h3>
                      )}
                      
                      {isEditing(client.id, 'position') ? (
                        <div className="flex items-center space-x-1">
                          <Input
                            value={editValues.position || ''}
                            onChange={(e) => setEditValues(prev => ({ ...prev, position: e.target.value }))}
                            onKeyDown={handleKeyPress}
                            className="text-sm h-7 flex-1"
                            placeholder="Enter position"
                            autoFocus
                            data-testid={`input-position-${client.id}`}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-green-600 hover:text-green-700"
                            onClick={saveInlineEdit}
                            disabled={updateMutation.isPending}
                            data-testid={`button-save-position-${client.id}`}
                          >
                            <Check className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                            onClick={cancelInlineEdit}
                            data-testid={`button-cancel-position-${client.id}`}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <p 
                          className="text-sm text-secondary-400 cursor-pointer hover:bg-secondary-50 px-2 py-1 rounded transition-colors flex items-center group"
                          onClick={() => startInlineEdit(client.id, 'position', client.position || '')}
                          data-testid={`position-${client.id}`}
                        >
                          {client.position || 'Click to add position'}
                          <Edit3 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity" />
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    {/* Company Field */}
                    {(client.company || isEditing(client.id, 'company')) && (
                      <div className="flex items-center space-x-2 text-sm text-secondary-500">
                        <Building className="w-4 h-4 flex-shrink-0" />
                        {isEditing(client.id, 'company') ? (
                          <div className="flex items-center space-x-1 flex-1">
                            <Input
                              value={editValues.company || ''}
                              onChange={(e) => setEditValues(prev => ({ ...prev, company: e.target.value }))}
                              onKeyDown={handleKeyPress}
                              className="text-sm h-7 flex-1"
                              placeholder="Enter company name"
                              autoFocus
                              data-testid={`input-company-${client.id}`}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-green-600 hover:text-green-700"
                              onClick={saveInlineEdit}
                              disabled={updateMutation.isPending}
                              data-testid={`button-save-company-${client.id}`}
                            >
                              <Check className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                              onClick={cancelInlineEdit}
                              data-testid={`button-cancel-company-${client.id}`}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <span 
                            className="cursor-pointer hover:bg-secondary-50 px-2 py-1 rounded transition-colors flex items-center group flex-1"
                            onClick={() => startInlineEdit(client.id, 'company', client.company || '')}
                            data-testid={`company-${client.id}`}
                          >
                            {client.company || 'Click to add company'}
                            <Edit3 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity" />
                          </span>
                        )}
                      </div>
                    )}
                    
                    {/* Email Field */}
                    {(client.email || isEditing(client.id, 'email')) && (
                      <div className="flex items-center space-x-2 text-sm text-secondary-500">
                        <Mail className="w-4 h-4 flex-shrink-0" />
                        {isEditing(client.id, 'email') ? (
                          <div className="flex items-center space-x-1 flex-1">
                            <Input
                              type="email"
                              value={editValues.email || ''}
                              onChange={(e) => setEditValues(prev => ({ ...prev, email: e.target.value }))}
                              onKeyDown={handleKeyPress}
                              className="text-sm h-7 flex-1"
                              placeholder="Enter email address"
                              autoFocus
                              data-testid={`input-email-${client.id}`}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-green-600 hover:text-green-700"
                              onClick={saveInlineEdit}
                              disabled={updateMutation.isPending}
                              data-testid={`button-save-email-${client.id}`}
                            >
                              <Check className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                              onClick={cancelInlineEdit}
                              data-testid={`button-cancel-email-${client.id}`}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <span 
                            className="cursor-pointer hover:bg-secondary-50 px-2 py-1 rounded transition-colors flex items-center group flex-1 truncate"
                            onClick={() => startInlineEdit(client.id, 'email', client.email || '')}
                            data-testid={`email-${client.id}`}
                          >
                            {client.email || 'Click to add email'}
                            <Edit3 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity flex-shrink-0" />
                          </span>
                        )}
                      </div>
                    )}
                    
                    {/* Phone Field */}
                    {(client.phone || isEditing(client.id, 'phone')) && (
                      <div className="flex items-center space-x-2 text-sm text-secondary-500">
                        <Phone className="w-4 h-4 flex-shrink-0" />
                        {isEditing(client.id, 'phone') ? (
                          <div className="flex items-center space-x-1 flex-1">
                            <Input
                              type="tel"
                              value={editValues.phone || ''}
                              onChange={(e) => setEditValues(prev => ({ ...prev, phone: e.target.value }))}
                              onKeyDown={handleKeyPress}
                              className="text-sm h-7 flex-1"
                              placeholder="Enter phone number"
                              autoFocus
                              data-testid={`input-phone-${client.id}`}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-green-600 hover:text-green-700"
                              onClick={saveInlineEdit}
                              disabled={updateMutation.isPending}
                              data-testid={`button-save-phone-${client.id}`}
                            >
                              <Check className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                              onClick={cancelInlineEdit}
                              data-testid={`button-cancel-phone-${client.id}`}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <span 
                            className="cursor-pointer hover:bg-secondary-50 px-2 py-1 rounded transition-colors flex items-center group flex-1"
                            onClick={() => startInlineEdit(client.id, 'phone', client.phone || '')}
                            data-testid={`phone-${client.id}`}
                          >
                            {client.phone || 'Click to add phone'}
                            <Edit3 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity" />
                          </span>
                        )}
                      </div>
                    )}
                    
                    {/* Add Contact Fields (if none exist) */}
                    {!client.company && !client.email && !client.phone && !isEditing(client.id, 'company') && !isEditing(client.id, 'email') && !isEditing(client.id, 'phone') && (
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-secondary-400 hover:text-secondary-600 h-7 px-2"
                          onClick={() => startInlineEdit(client.id, 'company', '')}
                          data-testid={`button-add-company-${client.id}`}
                        >
                          <Building className="w-3 h-3 mr-1" />
                          Add Company
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-secondary-400 hover:text-secondary-600 h-7 px-2"
                          onClick={() => startInlineEdit(client.id, 'email', '')}
                          data-testid={`button-add-email-${client.id}`}
                        >
                          <Mail className="w-3 h-3 mr-1" />
                          Add Email
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-secondary-400 hover:text-secondary-600 h-7 px-2"
                          onClick={() => startInlineEdit(client.id, 'phone', '')}
                          data-testid={`button-add-phone-${client.id}`}
                        >
                          <Phone className="w-3 h-3 mr-1" />
                          Add Phone
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Notes Field */}
                  {(client.notes || isEditing(client.id, 'notes')) && (
                    <div className="mb-4">
                      {isEditing(client.id, 'notes') ? (
                        <div className="space-y-2">
                          <Textarea
                            value={editValues.notes || ''}
                            onChange={(e) => setEditValues(prev => ({ ...prev, notes: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && e.ctrlKey) {
                                e.preventDefault();
                                saveInlineEdit();
                              } else if (e.key === 'Escape') {
                                cancelInlineEdit();
                              }
                            }}
                            className="text-sm resize-none"
                            placeholder="Enter notes about this client..."
                            rows={3}
                            autoFocus
                            data-testid={`input-notes-${client.id}`}
                          />
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-secondary-400">Press Ctrl+Enter to save, Esc to cancel</span>
                            <div className="flex space-x-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-green-600 hover:text-green-700"
                                onClick={saveInlineEdit}
                                disabled={updateMutation.isPending}
                                data-testid={`button-save-notes-${client.id}`}
                              >
                                <Check className="w-3 h-3 mr-1" />
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-red-600 hover:text-red-700"
                                onClick={cancelInlineEdit}
                                data-testid={`button-cancel-notes-${client.id}`}
                              >
                                <X className="w-3 h-3 mr-1" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p 
                          className="text-sm text-secondary-400 cursor-pointer hover:bg-secondary-50 p-2 rounded transition-colors group line-clamp-2"
                          onClick={() => startInlineEdit(client.id, 'notes', client.notes || '')}
                          data-testid={`notes-${client.id}`}
                        >
                          {client.notes || 'Click to add notes...'}
                          <Edit3 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity inline" />
                        </p>
                      )}
                    </div>
                  )}
                  
                  {/* Add Notes Button (if no notes exist) */}
                  {!client.notes && !isEditing(client.id, 'notes') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-secondary-400 hover:text-secondary-600 h-7 px-2 mb-4"
                      onClick={() => startInlineEdit(client.id, 'notes', '')}
                      data-testid={`button-add-notes-${client.id}`}
                    >
                      <Edit3 className="w-3 h-3 mr-1" />
                      Add Notes
                    </Button>
                  )}

                  <div className="flex justify-between items-center pt-4 border-t border-secondary-100">
                    <span className="text-xs text-secondary-400">
                      Added {new Date(client.createdAt!).toLocaleDateString()}
                    </span>
                    <div className="flex space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(client)}
                        data-testid={`button-edit-client-${client.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(client.id)}
                        className="text-red-500 hover:text-red-600"
                        data-testid={`button-delete-client-${client.id}`}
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
      </div>
      
      {/* Embedded Chatbot */}
      <ChatbotWidget />
    </div>
  );
}
