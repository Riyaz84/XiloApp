import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { 
  CheckSquare, 
  Plus, 
  Filter, 
  Search, 
  Calendar,
  User,
  Flag,
  Timer,
  Target,
  Zap,
  BookOpen,
  Layers
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

// Task schema following agile methodology
const taskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  type: z.enum(["user_story", "epic", "bug", "task", "spike"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum(["backlog", "todo", "in_progress", "review", "done"]),
  storyPoints: z.number().min(0).max(21).optional(),
  assignee: z.string().optional(),
  sprint: z.string().optional(),
  acceptanceCriteria: z.string().optional(),
});

type Task = {
  id: string;
  title: string;
  description?: string;
  type: "user_story" | "epic" | "bug" | "task" | "spike";
  priority: "low" | "medium" | "high" | "critical";
  status: "backlog" | "todo" | "in_progress" | "review" | "done";
  storyPoints?: number;
  assignee?: string;
  sprint?: string;
  acceptanceCriteria?: string;
  createdAt: string;
  updatedAt: string;
};

type TaskFormData = z.infer<typeof taskSchema>;

// Mock data for demonstration
const mockTasks: Task[] = [
  {
    id: "1",
    title: "As a user, I want to schedule meetings with AI assistance",
    description: "Implement OpenAI integration for generating meeting descriptions automatically",
    type: "user_story",
    priority: "high",
    status: "done",
    storyPoints: 8,
    assignee: "John Doe",
    sprint: "Sprint 1",
    acceptanceCriteria: "User can click AI Assist button and get professional meeting description",
    createdAt: "2025-09-01T10:00:00Z",
    updatedAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "2",
    title: "Meeting Platform Selection",
    description: "Add dropdown for meeting platforms (Zoom, Teams, Google Meet)",
    type: "task",
    priority: "medium",
    status: "done",
    storyPoints: 3,
    assignee: "Jane Smith",
    sprint: "Sprint 1",
    createdAt: "2025-09-01T10:00:00Z",
    updatedAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "3",
    title: "As a user, I want to track client sentiment during meetings",
    description: "Implement real-time sentiment analysis for meeting participants",
    type: "user_story",
    priority: "medium",
    status: "in_progress",
    storyPoints: 13,
    assignee: "Alex Wilson",
    sprint: "Sprint 2",
    acceptanceCriteria: "System shows sentiment indicators during video calls",
    createdAt: "2025-09-01T10:00:00Z",
    updatedAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "4",
    title: "Calendar integration improvements",
    description: "Epic for enhancing calendar features and integrations",
    type: "epic",
    priority: "high",
    status: "todo",
    storyPoints: 21,
    sprint: "Sprint 2",
    createdAt: "2025-09-01T10:00:00Z",
    updatedAt: "2025-09-01T10:00:00Z"
  },
  {
    id: "5",
    title: "Fix meeting form validation",
    description: "Client selection validation not working properly",
    type: "bug",
    priority: "high",
    status: "todo",
    storyPoints: 2,
    assignee: "John Doe",
    sprint: "Sprint 1",
    createdAt: "2025-09-01T10:00:00Z",
    updatedAt: "2025-09-01T10:00:00Z"
  }
];

const mockSprints = [
  { id: "sprint1", name: "Sprint 1", status: "active", progress: 75 },
  { id: "sprint2", name: "Sprint 2", status: "planning", progress: 0 },
  { id: "sprint3", name: "Sprint 3", status: "upcoming", progress: 0 },
];

export default function TasksPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTab, setSelectedTab] = useState("board");

  const form = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      type: "user_story",
      priority: "medium",
      status: "backlog",
      storyPoints: 1,
      assignee: "",
      sprint: "",
      acceptanceCriteria: "",
    },
  });

  // Real API query for tasks
  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
    retry: false,
  });

  const { data: sprints = mockSprints } = useQuery({
    queryKey: ["/api/sprints"],
    queryFn: async () => mockSprints,
    retry: false,
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: TaskFormData) => {
      // Create a real task instead of mock
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error("Failed to create task");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Task Created",
        description: "Your task has been added to the backlog"
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create task. Please try again.",
        variant: "destructive"
      });
    },
  });

  const onSubmit = (data: TaskFormData) => {
    createTaskMutation.mutate(data);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "user_story": return <User className="w-4 h-4" />;
      case "epic": return <Layers className="w-4 h-4" />;
      case "bug": return <Zap className="w-4 h-4 text-red-500" />;
      case "task": return <CheckSquare className="w-4 h-4" />;
      case "spike": return <BookOpen className="w-4 h-4" />;
      default: return <CheckSquare className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical": return "bg-red-500 text-white";
      case "high": return "bg-orange-500 text-white";
      case "medium": return "bg-yellow-500 text-white";
      case "low": return "bg-green-500 text-white";
      default: return "bg-gray-500 text-white";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "backlog": return "bg-gray-100 text-gray-700";
      case "todo": return "bg-blue-100 text-blue-700";
      case "in_progress": return "bg-yellow-100 text-yellow-700";
      case "review": return "bg-purple-100 text-purple-700";
      case "done": return "bg-green-100 text-green-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const groupedTasks = {
    backlog: tasks.filter(t => t.status === "backlog"),
    todo: tasks.filter(t => t.status === "todo"),
    in_progress: tasks.filter(t => t.status === "in_progress"),
    review: tasks.filter(t => t.status === "review"),
    done: tasks.filter(t => t.status === "done"),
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
              <h2 className="text-2xl font-bold text-secondary-600">Task Management</h2>
              <p className="text-secondary-400 text-sm">
                Agile task tracking with user stories, sprints, and kanban board
              </p>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary-500 hover:bg-primary-600" data-testid="button-add-task">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Task
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Task</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title *</FormLabel>
                          <FormControl>
                            <Input placeholder="As a user, I want to..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="user_story">User Story</SelectItem>
                                <SelectItem value="epic">Epic</SelectItem>
                                <SelectItem value="bug">Bug</SelectItem>
                                <SelectItem value="task">Task</SelectItem>
                                <SelectItem value="spike">Spike</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="priority"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Priority</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="critical">Critical</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="storyPoints"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Story Points</FormLabel>
                            <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select points" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="1">1</SelectItem>
                                <SelectItem value="2">2</SelectItem>
                                <SelectItem value="3">3</SelectItem>
                                <SelectItem value="5">5</SelectItem>
                                <SelectItem value="8">8</SelectItem>
                                <SelectItem value="13">13</SelectItem>
                                <SelectItem value="21">21</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="sprint"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sprint</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select sprint" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {sprints.map((sprint) => (
                                  <SelectItem key={sprint.id} value={sprint.name}>
                                    {sprint.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea rows={3} placeholder="Detailed description..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="acceptanceCriteria"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Acceptance Criteria</FormLabel>
                          <FormControl>
                            <Textarea rows={3} placeholder="Given/When/Then criteria..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex justify-end space-x-2 pt-4">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createTaskMutation.isPending}>
                        {createTaskMutation.isPending ? "Creating..." : "Create Task"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Sprint Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {sprints.slice(0, 3).map((sprint) => (
            <Card key={sprint.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{sprint.name}</CardTitle>
                  <Badge variant={sprint.status === "active" ? "default" : "secondary"}>
                    {sprint.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{sprint.progress}%</span>
                  </div>
                  <Progress value={sprint.progress} className="h-2" />
                  <div className="text-xs text-secondary-500">
                    {tasks.filter(t => t.sprint === sprint.name).length} tasks
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Task Management Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="board">Kanban Board</TabsTrigger>
            <TabsTrigger value="backlog">Product Backlog</TabsTrigger>
            <TabsTrigger value="sprint">Sprint Planning</TabsTrigger>
          </TabsList>

          {/* Kanban Board */}
          <TabsContent value="board">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {Object.entries(groupedTasks).map(([status, statusTasks]) => (
                <div key={status} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-secondary-700 capitalize">
                      {status.replace('_', ' ')}
                    </h3>
                    <Badge variant="outline">{statusTasks.length}</Badge>
                  </div>
                  
                  <div className="space-y-3">
                    {statusTasks.map((task) => (
                      <Card key={task.id} className="cursor-pointer hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center space-x-2">
                                {getTypeIcon(task.type)}
                                <Badge className={`text-xs ${getPriorityColor(task.priority)}`}>
                                  {task.priority}
                                </Badge>
                              </div>
                              {task.storyPoints && (
                                <Badge variant="outline" className="text-xs">
                                  {task.storyPoints}SP
                                </Badge>
                              )}
                            </div>
                            
                            <h4 className="text-sm font-medium text-secondary-700 line-clamp-2">
                              {task.title}
                            </h4>
                            
                            {task.assignee && (
                              <div className="flex items-center space-x-1 text-xs text-secondary-500">
                                <User className="w-3 h-3" />
                                <span>{task.assignee}</span>
                              </div>
                            )}
                            
                            {task.sprint && (
                              <div className="flex items-center space-x-1 text-xs text-secondary-500">
                                <Target className="w-3 h-3" />
                                <span>{task.sprint}</span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Product Backlog */}
          <TabsContent value="backlog">
            <Card>
              <CardHeader>
                <CardTitle>Product Backlog</CardTitle>
                <div className="flex space-x-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 w-4 h-4" />
                    <Input
                      placeholder="Search tasks..."
                      className="pl-10"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Select value={selectedFilter} onValueChange={setSelectedFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="user_story">User Stories</SelectItem>
                      <SelectItem value="epic">Epics</SelectItem>
                      <SelectItem value="bug">Bugs</SelectItem>
                      <SelectItem value="task">Tasks</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {tasks
                    .filter(task => selectedFilter === "all" || task.type === selectedFilter)
                    .filter(task => task.title.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map((task) => (
                    <div key={task.id} className="flex items-center space-x-4 p-4 border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors">
                      <div className="flex items-center space-x-2">
                        {getTypeIcon(task.type)}
                        <Badge className={`text-xs ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </Badge>
                      </div>
                      
                      <div className="flex-1">
                        <h4 className="font-medium text-secondary-700">{task.title}</h4>
                        {task.description && (
                          <p className="text-sm text-secondary-500 line-clamp-1">{task.description}</p>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-4 text-sm text-secondary-500">
                        {task.storyPoints && (
                          <Badge variant="outline">{task.storyPoints}SP</Badge>
                        )}
                        {task.assignee && (
                          <div className="flex items-center space-x-1">
                            <User className="w-3 h-3" />
                            <span>{task.assignee}</span>
                          </div>
                        )}
                        <Badge className={getStatusColor(task.status)}>
                          {task.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sprint Planning */}
          <TabsContent value="sprint">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Sprint Backlog</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {tasks.filter(t => t.sprint === "Sprint 1").map((task) => (
                      <div key={task.id} className="flex items-center justify-between p-3 border border-secondary-200 rounded-lg">
                        <div className="flex items-center space-x-2">
                          {getTypeIcon(task.type)}
                          <span className="text-sm font-medium">{task.title}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {task.storyPoints && (
                            <Badge variant="outline">{task.storyPoints}SP</Badge>
                          )}
                          <Badge className={getStatusColor(task.status)}>
                            {task.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Sprint Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary-600">24</div>
                        <div className="text-sm text-secondary-500">Story Points</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">18</div>
                        <div className="text-sm text-secondary-500">Completed</div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Sprint Progress</span>
                        <span>75%</span>
                      </div>
                      <Progress value={75} className="h-2" />
                    </div>
                    
                    <div className="text-sm text-secondary-500">
                      <div className="flex justify-between">
                        <span>Days Remaining:</span>
                        <span>3</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Velocity:</span>
                        <span>6 SP/day</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}