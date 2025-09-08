import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, ChevronRight, Plus, Edit3, Save, X } from "lucide-react";
import MeetingForm from "@/components/meeting-form";
import MeetingDetail from "@/components/meeting-detail";
import type { MeetingWithClient } from "@shared/schema";
import { ChatbotWidget } from "@/components/chatbot";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function Calendar() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingWithClient | null>(null);
  const [isMeetingDetailOpen, setIsMeetingDetailOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get first and last day of current month
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  const startDate = firstDayOfMonth.toISOString().split('T')[0];
  const endDate = lastDayOfMonth.toISOString().split('T')[0];

  const { data: meetings = [] } = useQuery<MeetingWithClient[]>({
    queryKey: ["/api/meetings", "calendar", startDate, endDate],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/meetings?startDate=${startDate}&endDate=${endDate}`);
      return response.json();
    },
    enabled: isAuthenticated,
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Fetch notes for calendar dates
  const { data: calendarNotes = [] } = useQuery<Array<{id: string, title: string, content: string, date: string}>>({
    queryKey: ["/api/notes", "calendar", startDate, endDate],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/notes?type=calendar&startDate=${startDate}&endDate=${endDate}`);
      return response.json();
    },
    enabled: isAuthenticated,
    retry: false,
  });

  // Mutation for saving calendar notes
  const saveNoteMutation = useMutation({
    mutationFn: async (data: { date: string; content: string }) => {
      const existingNote = calendarNotes.find(note => note.date === data.date);
      if (existingNote) {
        return await apiRequest("PUT", `/api/notes/${existingNote.id}`, {
          content: data.content,
          title: `Calendar Note - ${data.date}`,
        });
      } else {
        return await apiRequest("POST", "/api/notes", {
          title: `Calendar Note - ${data.date}`,
          content: data.content,
          category: "calendar",
          date: data.date,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setEditingNote(null);
      setNoteText("");
      toast({
        title: "Note Saved",
        description: "Your calendar note has been saved successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save note",
        variant: "destructive",
      });
    },
  });

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + (direction === 'next' ? 1 : -1),
      1
    ));
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Previous month's trailing days
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      days.push({ date, isCurrentMonth: false });
    }
    
    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      days.push({ date, isCurrentMonth: true });
    }
    
    // Next month's leading days to fill the grid
    const remainingDays = 42 - days.length; // 6 rows × 7 days
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(year, month + 1, day);
      days.push({ date, isCurrentMonth: false });
    }
    
    return days;
  };

  const getMeetingsForDate = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    return Array.isArray(meetings) ? meetings.filter((meeting) => meeting.date === dateString) : [];
  };

  const getStatusColor = (status: string) => {
    const colors = {
      confirmed: "bg-green-500",
      pending: "bg-yellow-500",
      completed: "bg-green-600",
      cancelled: "bg-red-500",
      rescheduled: "bg-yellow-600",
      scheduled: "bg-blue-500",
    };
    return colors[status as keyof typeof colors] || "bg-gray-500";
  };

  const getStatusHexColor = (status: string) => {
    const colors = {
      confirmed: "#10b981",      // green-500
      pending: "#eab308",        // yellow-500  
      completed: "#059669",      // green-600
      cancelled: "#ef4444",      // red-500
      rescheduled: "#ca8a04",    // yellow-600
      scheduled: "#3b82f6",      // blue-500
    };
    return colors[status as keyof typeof colors] || "#6b7280"; // gray-500
  };

  const today = new Date().toISOString().split('T')[0];
  const days = getDaysInMonth();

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
              <h2 className="text-2xl font-bold text-secondary-600">Calendar</h2>
              <p className="text-secondary-400 text-sm">
                View and manage your meeting schedule
              </p>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-primary-500 hover:bg-primary-600" 
                  data-testid="button-schedule-meeting"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Schedule Meeting
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="schedule-meeting-description">
                <DialogHeader>
                  <DialogTitle>Schedule New Meeting</DialogTitle>
                  <div id="schedule-meeting-description" className="sr-only">
                    Create a new meeting by filling out the form below
                  </div>
                </DialogHeader>
                <MeetingForm
                  meeting={null}
                  defaultDate={selectedDate}
                  onSuccess={() => setIsDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="p-6">
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Calendar */}
          <div className="xl:col-span-3">
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-secondary-600">
                    {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </CardTitle>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateMonth('prev')}
                      data-testid="button-prev-month"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentDate(new Date())}
                      data-testid="button-today"
                    >
                      Today
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateMonth('next')}
                      data-testid="button-next-month"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {/* Calendar Grid */}
                <div className="grid grid-cols-7">
                  {/* Day headers */}
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="p-4 text-center text-sm font-medium text-secondary-500 border-b border-secondary-100">
                      {day}
                    </div>
                  ))}
                  
                  {/* Calendar days */}
                  {days.map((day, index) => {
                    const dateString = day.date.toISOString().split('T')[0];
                    const dayMeetings = getMeetingsForDate(day.date);
                    const dayNote = calendarNotes.find(note => note.date === dateString);
                    const isToday = dateString === today;
                    const isEditingThisNote = editingNote === dateString;
                    
                    const handleNoteEdit = (e: React.MouseEvent) => {
                      e.stopPropagation();
                      setEditingNote(dateString);
                      setNoteText(dayNote?.content || "");
                    };

                    const handleNoteSave = (e: React.MouseEvent) => {
                      e.stopPropagation();
                      saveNoteMutation.mutate({ date: dateString, content: noteText });
                    };

                    const handleNoteCancel = (e: React.MouseEvent) => {
                      e.stopPropagation();
                      setEditingNote(null);
                      setNoteText("");
                    };
                    
                    return (
                      <div
                        key={index}
                        className={`
                          p-2 border-b border-r border-secondary-100 min-h-[140px] cursor-pointer hover:bg-secondary-50 transition-colors relative
                          ${!day.isCurrentMonth ? 'bg-secondary-25 text-secondary-300' : ''}
                          ${isToday ? 'bg-primary-50' : ''}
                        `}
                        onClick={() => {
                          if (!isEditingThisNote) {
                            setSelectedDate(dateString);
                            setIsDialogOpen(true);
                          }
                        }}
                        data-testid={`calendar-day-${dateString}`}
                      >
                        <div className={`
                          text-right mb-2 text-sm font-medium flex justify-between items-center
                          ${isToday ? 'text-primary-600' : day.isCurrentMonth ? 'text-secondary-600' : 'text-secondary-300'}
                        `}>
                          <div></div>
                          <span>{day.date.getDate()}</span>
                        </div>
                        
                        <div className="space-y-1">
                          {dayMeetings.slice(0, 2).map((meeting) => (
                            <div
                              key={meeting.id}
                              className="text-xs p-1 rounded bg-white shadow-sm border-l-4 truncate cursor-pointer hover:bg-secondary-50 transition-colors"
                              style={{ borderLeftColor: getStatusHexColor(meeting.status) }}
                              title={`${meeting.time} - ${meeting.title} with ${meeting.client.name} (${meeting.status}) - Click to edit`}
                              onClick={(e) => {
                                e.stopPropagation();
                                console.log('Meeting clicked:', meeting.id, meeting.title);
                                setSelectedMeeting(meeting);
                                setIsMeetingDetailOpen(true);
                              }}
                              data-testid={`meeting-${meeting.id}`}
                            >
                              <div className="font-medium truncate">{meeting.time}</div>
                              <div className="truncate text-secondary-500">{meeting.title}</div>
                            </div>
                          ))}
                          {dayMeetings.length > 2 && (
                            <div className="text-xs text-secondary-400 text-center">
                              +{dayMeetings.length - 2} more
                            </div>
                          )}
                          
                          {/* Notes section */}
                          {day.isCurrentMonth && (
                            <div className="mt-2">
                              {isEditingThisNote ? (
                                <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                                  <Textarea
                                    value={noteText}
                                    onChange={(e) => setNoteText(e.target.value)}
                                    placeholder="Add a note..."
                                    className="text-xs h-12 resize-none"
                                    data-testid={`note-input-${dateString}`}
                                  />
                                  <div className="flex space-x-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-xs"
                                      onClick={handleNoteSave}
                                      disabled={saveNoteMutation.isPending}
                                    >
                                      <Save className="w-3 h-3" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-xs"
                                      onClick={handleNoteCancel}
                                    >
                                      <X className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div 
                                  className="group relative"
                                  onClick={handleNoteEdit}
                                >
                                  {dayNote ? (
                                    <div className="text-xs p-1 bg-yellow-50 border border-yellow-200 rounded text-yellow-800 cursor-pointer hover:bg-yellow-100 transition-colors">
                                      <div className="truncate">{dayNote.content}</div>
                                      <Edit3 className="w-3 h-3 absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                  ) : (
                                    <div className="text-xs p-1 border border-dashed border-secondary-300 rounded text-secondary-400 cursor-pointer hover:border-secondary-400 hover:text-secondary-600 transition-colors opacity-0 group-hover:opacity-100">
                                      <Edit3 className="w-3 h-3 mx-auto" />
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Today's Meetings */}
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <CardTitle className="text-lg font-semibold text-secondary-600">Today's Meetings</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {(Array.isArray(meetings) ? meetings.filter((meeting) => meeting.date === today) : []).length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-secondary-400 text-sm">No meetings today</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(Array.isArray(meetings) ? meetings.filter((meeting) => meeting.date === today) : [])
                      .map((meeting) => (
                      <div 
                        key={meeting.id} 
                        className="flex items-center space-x-3 p-2 rounded-lg hover:bg-secondary-50 cursor-pointer transition-colors"
                        onClick={() => {
                          console.log('Today meeting clicked:', meeting.id, meeting.title);
                          setSelectedMeeting(meeting);
                          setIsMeetingDetailOpen(true);
                        }}
                        data-testid={`today-meeting-${meeting.id}`}
                      >
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs">
                            {meeting.client.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-secondary-600 truncate">
                            {meeting.title}
                          </p>
                          <p className="text-xs text-secondary-400">
                            {meeting.time} • {meeting.client.name}
                          </p>
                        </div>
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(meeting.status)}`}></div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Legend */}
            <Card>
              <CardHeader className="border-b border-secondary-100">
                <CardTitle className="text-lg font-semibold text-secondary-600">Status Legend</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="text-sm text-secondary-600">Confirmed</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <span className="text-sm text-secondary-600">Pending</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span className="text-sm text-secondary-600">Scheduled</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-green-600"></div>
                    <span className="text-sm text-secondary-600">Completed</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span className="text-sm text-secondary-600">Cancelled</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-600"></div>
                    <span className="text-sm text-secondary-600">Rescheduled</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Meeting Detail Dialog */}
        <MeetingDetail
          meeting={selectedMeeting}
          isOpen={isMeetingDetailOpen}
          onClose={() => {
            setIsMeetingDetailOpen(false);
            setSelectedMeeting(null);
          }}
        />
        
        {/* Embedded Chatbot */}
        <ChatbotWidget />
      </div>
    </div>
  );
}
