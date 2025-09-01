import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  List, 
  Plus, 
  Search, 
  Filter,
  Calendar as CalendarIcon,
  Clock,
  Star,
  Trash2,
  Edit3,
  Check,
  X
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

type TodoItem = {
  id: string;
  text: string;
  completed: boolean;
  priority: "low" | "medium" | "high";
  category: string;
  dueDate?: string;
  createdAt: string;
};

// Mock data for demonstration
const mockTodos: TodoItem[] = [
  {
    id: "1",
    text: "Review client feedback from yesterday's meeting",
    completed: false,
    priority: "high",
    category: "work",
    dueDate: "2025-09-02",
    createdAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "2", 
    text: "Prepare agenda for upcoming product demo",
    completed: false,
    priority: "medium",
    category: "work",
    dueDate: "2025-09-03",
    createdAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "3",
    text: "Call insurance company",
    completed: true,
    priority: "low",
    category: "personal",
    createdAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "4",
    text: "Update meeting notes in CRM",
    completed: false,
    priority: "medium",
    category: "work",
    createdAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "5",
    text: "Book restaurant for client dinner",
    completed: false,
    priority: "high",
    category: "work",
    dueDate: "2025-09-01",
    createdAt: "2025-09-01T10:00:00Z"
  }
];

const categories = [
  { value: "work", label: "Work", color: "bg-blue-500" },
  { value: "personal", label: "Personal", color: "bg-green-500" },
  { value: "urgent", label: "Urgent", color: "bg-red-500" },
  { value: "ideas", label: "Ideas", color: "bg-purple-500" },
];

export default function TodoPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [todos, setTodos] = useState<TodoItem[]>(mockTodos);
  const [newTodoText, setNewTodoText] = useState("");
  const [newTodoPriority, setNewTodoPriority] = useState<"low" | "medium" | "high">("medium");
  const [newTodoCategory, setNewTodoCategory] = useState("work");
  const [newTodoDueDate, setNewTodoDueDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showCompleted, setShowCompleted] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const addTodo = () => {
    if (!newTodoText.trim()) return;
    
    const newTodo: TodoItem = {
      id: Date.now().toString(),
      text: newTodoText.trim(),
      completed: false,
      priority: newTodoPriority,
      category: newTodoCategory,
      dueDate: newTodoDueDate || undefined,
      createdAt: new Date().toISOString()
    };
    
    setTodos([newTodo, ...todos]);
    setNewTodoText("");
    setNewTodoDueDate("");
    
    toast({
      title: "Todo Added",
      description: "Your new todo item has been created"
    });
  };

  const toggleTodo = (id: string) => {
    setTodos(todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };

  const deleteTodo = (id: string) => {
    setTodos(todos.filter(todo => todo.id !== id));
    toast({
      title: "Todo Deleted",
      description: "Todo item has been removed"
    });
  };

  const startEdit = (id: string, text: string) => {
    setEditingId(id);
    setEditText(text);
  };

  const saveEdit = () => {
    if (!editText.trim()) return;
    
    setTodos(todos.map(todo => 
      todo.id === editingId ? { ...todo, text: editText.trim() } : todo
    ));
    setEditingId(null);
    setEditText("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-500 text-white";
      case "medium": return "bg-yellow-500 text-white";
      case "low": return "bg-green-500 text-white";
      default: return "bg-gray-500 text-white";
    }
  };

  const getCategoryColor = (category: string) => {
    const cat = categories.find(c => c.value === category);
    return cat ? cat.color : "bg-gray-500";
  };

  const getFilteredTodos = (category: string) => {
    return todos.filter(todo => {
      const matchesSearch = todo.text.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = category === "all" || todo.category === category;
      const matchesPriority = filterPriority === "all" || todo.priority === filterPriority;
      const matchesCompleted = showCompleted || !todo.completed;
      
      return matchesSearch && matchesCategory && matchesPriority && matchesCompleted;
    });
  };

  const getStatsForCategory = (category: string) => {
    const categoryTodos = category === "all" ? todos : todos.filter(t => t.category === category);
    return {
      total: categoryTodos.length,
      completed: categoryTodos.filter(t => t.completed).length,
      pending: categoryTodos.filter(t => !t.completed).length,
      overdue: categoryTodos.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length
    };
  };

  const stats = {
    total: todos.length,
    completed: todos.filter(t => t.completed).length,
    pending: todos.filter(t => !t.completed).length,
    overdue: todos.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length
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
              <h2 className="text-2xl font-bold text-secondary-600 flex items-center">
                <List className="w-8 h-8 mr-3 text-primary-500" />
                Personal Tasks
              </h2>
              <p className="text-secondary-400 text-sm">
                Organize your daily tasks and personal reminders efficiently
              </p>
            </div>
            
            {/* Quick Add */}
            <div className="flex items-center space-x-2">
              <Input
                placeholder="Add a new todo..."
                value={newTodoText}
                onChange={(e) => setNewTodoText(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addTodo()}
                className="w-64"
                data-testid="input-new-todo"
              />
              <Select value={newTodoPriority} onValueChange={(value: "low" | "medium" | "high") => setNewTodoPriority(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
              <Select value={newTodoCategory} onValueChange={setNewTodoCategory}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="date"
                value={newTodoDueDate}
                onChange={(e) => setNewTodoDueDate(e.target.value)}
                className="w-40"
              />
              <Button onClick={addTodo} disabled={!newTodoText.trim()} data-testid="button-add-todo">
                <Plus className="w-4 h-4 mr-2" />
                Add
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Classification Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all" className="flex items-center space-x-2">
              <List className="w-4 h-4" />
              <span>All Tasks</span>
            </TabsTrigger>
            {categories.map((category) => (
              <TabsTrigger key={category.value} value={category.value} className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${category.color}`}></div>
                <span>{category.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Stats for active category */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-secondary-500">Total Tasks</p>
                    <p className="text-2xl font-bold text-secondary-700">{getStatsForCategory(activeTab).total}</p>
                  </div>
                  <List className="w-8 h-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-secondary-500">Completed</p>
                    <p className="text-2xl font-bold text-green-600">{getStatsForCategory(activeTab).completed}</p>
                  </div>
                  <Check className="w-8 h-8 text-green-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-secondary-500">Pending</p>
                    <p className="text-2xl font-bold text-yellow-600">{getStatsForCategory(activeTab).pending}</p>
                  </div>
                  <Clock className="w-8 h-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-secondary-500">Overdue</p>
                    <p className="text-2xl font-bold text-red-600">{getStatsForCategory(activeTab).overdue}</p>
                  </div>
                  <CalendarIcon className="w-8 h-8 text-red-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 w-4 h-4" />
                  <Input
                    placeholder="Search todos..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    data-testid="input-search-todos"
                  />
                </div>
                
                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priorities</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={showCompleted}
                    onCheckedChange={(checked) => setShowCompleted(checked === true)}
                    id="show-completed"
                  />
                  <label htmlFor="show-completed" className="text-sm text-secondary-600">
                    Show completed
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tab Content for each category */}
          {["all", ...categories.map(c => c.value)].map((tabValue) => (
            <TabsContent key={tabValue} value={tabValue}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    {tabValue === "all" ? (
                      <>
                        <List className="w-5 h-5" />
                        <span>All Tasks</span>
                      </>
                    ) : (
                      <>
                        <div className={`w-4 h-4 rounded-full ${getCategoryColor(tabValue)}`}></div>
                        <span>{categories.find(c => c.value === tabValue)?.label} Tasks</span>
                      </>
                    )}
                    <Badge variant="outline" className="ml-2">
                      {getFilteredTodos(tabValue).length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {getFilteredTodos(tabValue).length === 0 ? (
                    <div className="text-center py-8">
                      <List className="w-12 h-12 text-secondary-300 mx-auto mb-4" />
                      <p className="text-secondary-400">
                        {tabValue === "all" 
                          ? (todos.length === 0 ? "No todos yet. Add your first task above!" : "No tasks match your current filters.")
                          : `No ${categories.find(c => c.value === tabValue)?.label.toLowerCase()} tasks yet.`
                        }
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {getFilteredTodos(tabValue).map((todo) => (
                        <div
                          key={todo.id}
                          className={`flex items-center space-x-4 p-4 border border-secondary-200 rounded-lg transition-all ${
                            todo.completed ? 'bg-secondary-50 opacity-75' : 'hover:bg-secondary-50'
                          }`}
                        >
                          <Checkbox
                            checked={todo.completed}
                            onCheckedChange={() => toggleTodo(todo.id)}
                            data-testid={`checkbox-todo-${todo.id}`}
                          />
                          
                          <div className="flex-1">
                            {editingId === todo.id ? (
                              <div className="flex items-center space-x-2">
                                <Input
                                  value={editText}
                                  onChange={(e) => setEditText(e.target.value)}
                                  onKeyPress={(e) => e.key === 'Enter' && saveEdit()}
                                  className="flex-1"
                                  autoFocus
                                />
                                <Button size="sm" onClick={saveEdit}>
                                  <Check className="w-3 h-3" />
                                </Button>
                                <Button size="sm" variant="outline" onClick={cancelEdit}>
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            ) : (
                              <div>
                                <p className={`text-sm font-medium ${todo.completed ? 'line-through text-secondary-400' : 'text-secondary-700'}`}>
                                  {todo.text}
                                </p>
                                <div className="flex items-center space-x-2 mt-1">
                                  <Badge className={`text-xs ${getPriorityColor(todo.priority)}`}>
                                    {todo.priority}
                                  </Badge>
                                  {tabValue === "all" && (
                                    <Badge variant="outline" className={`text-xs text-white ${getCategoryColor(todo.category)}`}>
                                      {categories.find(c => c.value === todo.category)?.label}
                                    </Badge>
                                  )}
                                  {todo.dueDate && (
                                    <div className="flex items-center space-x-1 text-xs text-secondary-500">
                                      <CalendarIcon className="w-3 h-3" />
                                      <span className={new Date(todo.dueDate) < new Date() && !todo.completed ? 'text-red-500 font-medium' : ''}>
                                        {new Date(todo.dueDate).toLocaleDateString()}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {editingId !== todo.id && (
                            <div className="flex items-center space-x-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => startEdit(todo.id, todo.text)}
                                data-testid={`button-edit-${todo.id}`}
                              >
                                <Edit3 className="w-3 h-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteTodo(todo.id)}
                                className="text-red-500 hover:text-red-700"
                                data-testid={`button-delete-${todo.id}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}