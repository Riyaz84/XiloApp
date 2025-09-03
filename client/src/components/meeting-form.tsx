import { useForm } from "react-hook-form";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { insertMeetingSchema, type InsertMeeting, type MeetingWithClient, type Client } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Video, Users, Sparkles, Loader2 } from "lucide-react";

interface MeetingFormProps {
  meeting?: MeetingWithClient | null;
  defaultDate?: string | null;
  onSuccess?: () => void;
}

export default function MeetingForm({ meeting, defaultDate, onSuccess }: MeetingFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    retry: false,
  });

  const form = useForm<InsertMeeting>({
    resolver: zodResolver(insertMeetingSchema),
    defaultValues: {
      title: meeting?.title || "",
      description: meeting?.description || "",
      type: meeting?.type || "initial_consultation",
      status: meeting?.status || "scheduled",
      date: meeting?.date || defaultDate || new Date().toISOString().split('T')[0],
      time: meeting?.time || "10:00",
      duration: meeting?.duration || 60,
      location: meeting?.location || "",
      notes: meeting?.notes || "",
      followUpNotes: meeting?.followUpNotes || "",
      clientId: meeting?.clientId || undefined,
      isVideoCall: meeting?.isVideoCall || 0,
      videoCallRoomId: meeting?.videoCallRoomId || "",
      videoCallPin: meeting?.videoCallPin || "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: InsertMeeting) => {
      if (meeting) {
        return await apiRequest("PUT", `/api/meetings/${meeting.id}`, data);
      } else {
        return await apiRequest("POST", "/api/meetings", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/stats"] });
      // Also invalidate calendar queries
      queryClient.invalidateQueries({ 
        queryKey: ["/api/meetings", "calendar"],
        exact: false 
      });
      toast({
        title: "Success",
        description: meeting ? "Meeting updated successfully" : "Meeting scheduled successfully",
      });
      onSuccess?.();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: meeting ? "Failed to update meeting" : "Failed to schedule meeting",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertMeeting) => {
    mutation.mutate(data);
  };

  const generateDescription = async () => {
    if (isGeneratingDescription) return;
    
    const formValues = form.getValues();
    const selectedClient = clients.find(c => c.id === formValues.clientId);
    
    setIsGeneratingDescription(true);
    
    try {
      const prompt = `Generate a professional meeting description for the following meeting details:
- Meeting Title: ${formValues.title || 'Not specified'}
- Meeting Type: ${formValues.type || 'Not specified'}
- Client: ${selectedClient?.name || 'Not specified'}${selectedClient?.company ? ` from ${selectedClient.company}` : ''}
- Location/Platform: ${formValues.location || 'Not specified'}
- Duration: ${formValues.duration || 60} minutes

Please create a concise, professional meeting description that includes the meeting objectives and what will be discussed. Keep it to 2-3 sentences.`;

      const response = await apiRequest("POST", "/api/chatbot/chat", {
        message: prompt,
        history: []
      });

      const data = await response.json();
      
      if (response.ok) {
        form.setValue("description", data.reply);
        toast({
          title: "Description Generated",
          description: "AI has generated a meeting description for you"
        });
      } else {
        throw new Error(data.error || "Failed to generate description");
      }
    } catch (error: any) {
      console.error("Description generation error:", error);
      toast({
        title: "Generation Failed",
        description: "Unable to generate description. Please try again or write manually.",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" data-testid="form-meeting">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meeting Title *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Enter meeting title"
                    {...field}
                    data-testid="input-meeting-title"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="clientId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value || ""} required>
                  <FormControl>
                    <SelectTrigger data-testid="select-meeting-client">
                      <SelectValue placeholder="Select a client" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {clients.length === 0 ? (
                      <SelectItem value="" disabled>
                        No clients available - Create a client first
                      </SelectItem>
                    ) : (
                      clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name} {client.company && `(${client.company})`}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date *</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    {...field}
                    data-testid="input-meeting-date"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="time"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Time *</FormLabel>
                <FormControl>
                  <Input
                    type="time"
                    {...field}
                    data-testid="input-meeting-time"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meeting Type *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-meeting-type">
                      <SelectValue placeholder="Select meeting type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="strategy_review">Strategy Review</SelectItem>
                    <SelectItem value="product_demo">Product Demo</SelectItem>
                    <SelectItem value="investment_discussion">Investment Discussion</SelectItem>
                    <SelectItem value="follow_up">Follow-up</SelectItem>
                    <SelectItem value="initial_consultation">Initial Consultation</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duration (minutes)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="60"
                    {...field}
                    value={field.value || ""}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                    data-testid="input-meeting-duration"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-meeting-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="rescheduled">Rescheduled</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meeting Location/Platform</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                  <FormControl>
                    <SelectTrigger data-testid="select-meeting-location">
                      <SelectValue placeholder="Select meeting platform or location" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="zoom">Zoom Meeting</SelectItem>
                    <SelectItem value="microsoft-teams">Microsoft Teams</SelectItem>
                    <SelectItem value="google-meet">Google Meet</SelectItem>
                    <SelectItem value="office">Office Meeting Room</SelectItem>
                    <SelectItem value="online">Online (Other Platform)</SelectItem>
                    <SelectItem value="phone">Phone Call</SelectItem>
                    <SelectItem value="client-office">Client Office</SelectItem>
                    <SelectItem value="coffee-shop">Coffee Shop/Café</SelectItem>
                    <SelectItem value="restaurant">Restaurant</SelectItem>
                    <SelectItem value="custom">Custom Location</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Video Call Option */}
        <div className="space-y-4 p-4 border border-secondary-200 rounded-lg bg-accent-50">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Video className="w-5 h-5 text-accent-600" />
              <span className="text-sm font-medium text-secondary-600">Video Call</span>
            </div>
            <FormField
              control={form.control}
              name="isVideoCall"
              render={({ field }) => (
                <FormItem className="flex items-center space-x-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value === 1}
                      onCheckedChange={(checked) => {
                        field.onChange(checked ? 1 : 0);
                        if (checked && !form.getValues("videoCallRoomId")) {
                          form.setValue("videoCallRoomId", `room-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
                        }
                        if (!checked) {
                          form.setValue("videoCallPin", "");
                        }
                      }}
                      data-testid="checkbox-video-call"
                    />
                  </FormControl>
                  <FormLabel className="text-sm text-secondary-600 cursor-pointer">
                    Enable video conferencing for this meeting
                  </FormLabel>
                </FormItem>
              )}
            />
          </div>
          
          {/* Pin Code Option - Only shown when video call is enabled */}
          {form.watch("isVideoCall") === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-secondary-200">
              <FormField
                control={form.control}
                name="videoCallPin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Security Pin Code (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. 1234"
                        maxLength={6}
                        {...field}
                        value={field.value || ""}
                        onChange={(e) => {
                          const value = e.target.value.replace(/[^0-9]/g, '');
                          field.onChange(value);
                        }}
                        data-testid="input-video-call-pin"
                      />
                    </FormControl>
                    <p className="text-xs text-secondary-500">
                      4-6 digit pin code for secure video call access
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex items-start pt-6">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <p className="text-xs text-blue-700 font-medium">🔒 Secure Meeting</p>
                  <p className="text-xs text-blue-600">
                    Participants will need this pin to join the video call
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Description</FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={generateDescription}
                  disabled={isGeneratingDescription || !form.getValues("title") || !form.getValues("clientId")}
                  className="text-xs"
                  data-testid="button-ai-description"
                >
                  {isGeneratingDescription ? (
                    <>
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 mr-1" />
                      AI Assist
                    </>
                  )}
                </Button>
              </div>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="Meeting agenda, objectives, or description..."
                  {...field}
                  value={field.value || ""}
                  data-testid="textarea-meeting-description"
                />
              </FormControl>
              <FormMessage />
              <p className="text-xs text-secondary-500 mt-1">
                Tip: Fill in the meeting title and select a client first, then use AI Assist to generate a description
              </p>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="Additional notes or preparation details..."
                  {...field}
                  value={field.value || ""}
                  data-testid="textarea-meeting-notes"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {meeting?.status === 'completed' && (
          <FormField
            control={form.control}
            name="followUpNotes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Follow-up Notes</FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder="Next steps, action items, follow-up tasks..."
                    {...field}
                    value={field.value || ""}
                    data-testid="textarea-meeting-followup"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        
        <div className="flex justify-end space-x-4 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onSuccess}
            data-testid="button-cancel-meeting"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="bg-primary-500 hover:bg-primary-600"
            disabled={mutation.isPending}
            data-testid="button-save-meeting"
          >
            {mutation.isPending ? "Saving..." : meeting ? "Update Meeting" : "Schedule Meeting"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
