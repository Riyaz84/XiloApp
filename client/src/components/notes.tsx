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
import { Plus, Edit, Trash2, Pin, PinOff, Save, X, StickyNote } from "lucide-react";
import type { SelectNote, InsertNote } from "@shared/schema";

export default function Notes() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<SelectNote | null>(null);
  const [newNote, setNewNote] = useState<InsertNote>({
    title: "",
    content: "",
    color: "#ffffff",
    tags: [],
    isPinned: 0,
  });

  // Fetch notes
  const { data: notes = [], isLoading } = useQuery<SelectNote[]>({
    queryKey: ["/api/notes"],
    retry: false,
  });

  // Create note mutation
  const createNote = useMutation({
    mutationFn: async (noteData: InsertNote) => {
      return apiRequest("POST", "/api/notes", noteData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setIsDialogOpen(false);
      setNewNote({
        title: "",
        content: "",
        color: "#ffffff",
        tags: [],
        isPinned: 0,
      });
      toast({
        title: "Note Created",
        description: "Your note has been saved successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create note",
        variant: "destructive",
      });
    },
  });

  // Update note mutation
  const updateNote = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertNote> }) => {
      return apiRequest("PUT", `/api/notes/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setEditingNote(null);
      toast({
        title: "Note Updated",
        description: "Your note has been updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update note",
        variant: "destructive",
      });
    },
  });

  // Delete note mutation
  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/notes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      toast({
        title: "Note Deleted",
        description: "Your note has been deleted",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete note",
        variant: "destructive",
      });
    },
  });

  const handleCreateNote = () => {
    createNote.mutate(newNote);
  };

  const handleUpdateNote = (note: SelectNote, updates: Partial<InsertNote>) => {
    updateNote.mutate({ id: note.id, data: updates });
  };

  const handleDeleteNote = (id: string) => {
    if (confirm("Are you sure you want to delete this note?")) {
      deleteNote.mutate(id);
    }
  };

  const togglePin = (note: SelectNote) => {
    handleUpdateNote(note, { isPinned: note.isPinned ? 0 : 1 });
  };

  const colorOptions = [
    { value: "#ffffff", label: "White", bg: "bg-white" },
    { value: "#fef3c7", label: "Yellow", bg: "bg-yellow-100" },
    { value: "#dbeafe", label: "Blue", bg: "bg-blue-100" },
    { value: "#dcfce7", label: "Green", bg: "bg-green-100" },
    { value: "#fce7f3", label: "Pink", bg: "bg-pink-100" },
    { value: "#f3e8ff", label: "Purple", bg: "bg-purple-100" },
    { value: "#fed7d7", label: "Red", bg: "bg-red-100" },
  ];

  const getColorClass = (color: string) => {
    const colorMap: Record<string, string> = {
      "#ffffff": "bg-white border border-gray-200",
      "#fef3c7": "bg-yellow-100 border border-yellow-200",
      "#dbeafe": "bg-blue-100 border border-blue-200",
      "#dcfce7": "bg-green-100 border border-green-200",
      "#fce7f3": "bg-pink-100 border border-pink-200",
      "#f3e8ff": "bg-purple-100 border border-purple-200",
      "#fed7d7": "bg-red-100 border border-red-200",
    };
    return colorMap[color] || "bg-white border border-gray-200";
  };

  const sortedNotes = notes.sort((a, b) => {
    // Pinned notes first, then by updatedAt
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt || b.createdAt || Date.now()).getTime() - new Date(a.updatedAt || a.createdAt || Date.now()).getTime();
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <StickyNote className="w-5 h-5" />
            <span>Notes</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-primary-200 border-t-primary-500 rounded-full animate-spin"></div>
            <span className="text-sm text-gray-500">Loading notes...</span>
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
            <StickyNote className="w-5 h-5" />
            <span>Notes</span>
          </CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-add-note">
                <Plus className="w-4 h-4 mr-2" />
                Add Note
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Note</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="note-title">Title</Label>
                  <Input
                    id="note-title"
                    placeholder="Enter note title"
                    value={newNote.title}
                    onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                    data-testid="input-note-title"
                  />
                </div>
                <div>
                  <Label htmlFor="note-content">Content</Label>
                  <Textarea
                    id="note-content"
                    placeholder="Write your note here..."
                    value={newNote.content}
                    onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                    rows={6}
                    data-testid="textarea-note-content"
                  />
                </div>
                <div>
                  <Label htmlFor="note-color">Color</Label>
                  <Select value={newNote.color} onValueChange={(value) => setNewNote({ ...newNote, color: value })}>
                    <SelectTrigger data-testid="select-note-color">
                      <SelectValue placeholder="Choose a color" />
                    </SelectTrigger>
                    <SelectContent>
                      {colorOptions.map((color) => (
                        <SelectItem key={color.value} value={color.value}>
                          <div className="flex items-center space-x-2">
                            <div className={`w-4 h-4 rounded ${color.bg} border`}></div>
                            <span>{color.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateNote}
                    disabled={!newNote.title.trim() || !newNote.content.trim() || createNote.isPending}
                    data-testid="button-save-note"
                  >
                    {createNote.isPending ? "Saving..." : "Save Note"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {notes.length === 0 ? (
          <div className="text-center py-8">
            <StickyNote className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 mb-4">No notes yet</p>
            <p className="text-sm text-gray-400">Create your first note to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedNotes.map((note) => (
              <Card
                key={note.id}
                className={`relative group ${getColorClass(note.color || "#ffffff")} hover:shadow-md transition-shadow`}
                data-testid={`note-card-${note.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-sm font-medium pr-8 line-clamp-2">
                      {note.title}
                      {note.isPinned ? (
                        <Pin className="w-3 h-3 inline ml-1 text-orange-500" />
                      ) : null}
                    </CardTitle>
                    <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => togglePin(note)}
                        className="h-6 w-6 p-0"
                        data-testid={`button-pin-${note.id}`}
                      >
                        {note.isPinned ? (
                          <PinOff className="w-3 h-3" />
                        ) : (
                          <Pin className="w-3 h-3" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingNote(note)}
                        className="h-6 w-6 p-0"
                        data-testid={`button-edit-${note.id}`}
                      >
                        <Edit className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteNote(note.id)}
                        className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                        data-testid={`button-delete-${note.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-gray-600 line-clamp-4 whitespace-pre-wrap">
                    {note.content}
                  </p>
                  <div className="mt-3 text-xs text-gray-400">
                    {new Date(note.updatedAt || note.createdAt || Date.now()).toLocaleDateString()}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Edit Note Dialog */}
        {editingNote && (
          <Dialog open={!!editingNote} onOpenChange={() => setEditingNote(null)}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Edit Note</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-note-title">Title</Label>
                  <Input
                    id="edit-note-title"
                    value={editingNote.title}
                    onChange={(e) => editingNote && setEditingNote({ ...editingNote, title: e.target.value })}
                    data-testid="input-edit-note-title"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-note-content">Content</Label>
                  <Textarea
                    id="edit-note-content"
                    value={editingNote.content}
                    onChange={(e) => editingNote && setEditingNote({ ...editingNote, content: e.target.value })}
                    rows={6}
                    data-testid="textarea-edit-note-content"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-note-color">Color</Label>
                  <Select 
                    value={editingNote.color || "#ffffff"} 
                    onValueChange={(value) => editingNote && setEditingNote({ ...editingNote, color: value })}
                  >
                    <SelectTrigger data-testid="select-edit-note-color">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {colorOptions.map((color) => (
                        <SelectItem key={color.value} value={color.value}>
                          <div className="flex items-center space-x-2">
                            <div className={`w-4 h-4 rounded ${color.bg} border`}></div>
                            <span>{color.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setEditingNote(null)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={() => handleUpdateNote(editingNote, {
                      title: editingNote.title,
                      content: editingNote.content,
                      color: editingNote.color,
                    })}
                    disabled={updateNote.isPending}
                    data-testid="button-update-note"
                  >
                    {updateNote.isPending ? "Updating..." : "Update Note"}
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