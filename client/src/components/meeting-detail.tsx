import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  Building, 
  FileText, 
  Edit3, 
  Trash2,
  Video,
  Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { MeetingWithClient } from "@shared/schema";
import MeetingForm from "./meeting-form";

interface MeetingDetailProps {
  meeting: MeetingWithClient | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function MeetingDetail({ meeting, isOpen, onClose }: MeetingDetailProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: async (meetingId: string) => {
      const response = await apiRequest("DELETE", `/api/meetings/${meetingId}`);
      if (!response.ok) {
        throw new Error("Failed to delete meeting");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      toast({
        title: "Meeting Deleted",
        description: "The meeting has been successfully deleted"
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete meeting",
        variant: "destructive"
      });
    },
  });

  const getStatusColor = (status: string) => {
    const colors = {
      confirmed: "bg-green-500 text-white",
      pending: "bg-yellow-500 text-white",
      completed: "bg-green-600 text-white",
      cancelled: "bg-red-500 text-white",
      rescheduled: "bg-yellow-600 text-white",
      scheduled: "bg-blue-500 text-white",
    };
    return colors[status as keyof typeof colors] || "bg-gray-500 text-white";
  };

  const getPlatformIcon = (location: string) => {
    const lowerLocation = location.toLowerCase();
    if (lowerLocation.includes('zoom')) return <Video className="w-4 h-4" />;
    if (lowerLocation.includes('teams')) return <Users className="w-4 h-4" />;
    if (lowerLocation.includes('meet')) return <Video className="w-4 h-4" />;
    return <MapPin className="w-4 h-4" />;
  };

  const handleDelete = () => {
    if (meeting?.id && window.confirm('Are you sure you want to delete this meeting?')) {
      deleteMutation.mutate(meeting.id);
    }
  };

  if (!meeting) return null;

  if (isEditing) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="edit-meeting-description">
          <DialogHeader>
            <DialogTitle>Edit Meeting</DialogTitle>
            <div id="edit-meeting-description" className="sr-only">
              Edit the selected meeting details and save changes
            </div>
          </DialogHeader>
          <MeetingForm
            meeting={meeting}
            onSuccess={() => {
              setIsEditing(false);
              onClose();
            }}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby="meeting-detail-description">
        <DialogHeader>
          <div id="meeting-detail-description" className="sr-only">
            View meeting details and edit or delete the meeting
          </div>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-secondary-700">
              Meeting Details
            </DialogTitle>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                data-testid="button-edit-meeting"
              >
                <Edit3 className="w-4 h-4 mr-2" />
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="text-red-600 hover:text-red-700"
                data-testid="button-delete-meeting"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Meeting Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-secondary-800 mb-2">
                {meeting.title}
              </h3>
              <div className="flex items-center space-x-4 text-sm text-secondary-600">
                <Badge className={getStatusColor(meeting.status)}>
                  {meeting.status.charAt(0).toUpperCase() + meeting.status.slice(1)}
                </Badge>
                <Badge variant="outline">
                  {meeting.type.charAt(0).toUpperCase() + meeting.type.slice(1)}
                </Badge>
              </div>
            </div>
          </div>

          {/* Meeting Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Date & Time */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-primary-500" />
                  <div>
                    <p className="font-medium text-secondary-700">Date & Time</p>
                    <p className="text-sm text-secondary-500">
                      {new Date(meeting.date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                    <p className="text-sm text-secondary-500 flex items-center mt-1">
                      <Clock className="w-4 h-4 mr-1" />
                      {meeting.time} ({meeting.duration} minutes)
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Location */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  {getPlatformIcon(meeting.location || "")}
                  <div>
                    <p className="font-medium text-secondary-700">Location</p>
                    <p className="text-sm text-secondary-500">{meeting.location || "Not specified"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Client Information */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-4">
                <Avatar className="w-12 h-12">
                  <AvatarFallback className="text-lg font-medium">
                    {meeting.client.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h4 className="font-semibold text-secondary-700 flex items-center">
                    <User className="w-4 h-4 mr-2" />
                    {meeting.client.name}
                  </h4>
                  {meeting.client.company && (
                    <p className="text-sm text-secondary-500 flex items-center mt-1">
                      <Building className="w-4 h-4 mr-2" />
                      {meeting.client.company}
                    </p>
                  )}
                  <div className="flex items-center space-x-4 mt-2 text-sm text-secondary-500">
                    {meeting.client.email && (
                      <span className="flex items-center">
                        <Mail className="w-4 h-4 mr-1" />
                        {meeting.client.email}
                      </span>
                    )}
                    {meeting.client.phone && (
                      <span className="flex items-center">
                        <Phone className="w-4 h-4 mr-1" />
                        {meeting.client.phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Meeting Description */}
          {meeting.description && (
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium text-secondary-700 flex items-center mb-3">
                  <FileText className="w-4 h-4 mr-2" />
                  Meeting Description
                </h4>
                <p className="text-sm text-secondary-600 leading-relaxed">
                  {meeting.description}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Meeting Notes */}
          {meeting.notes && (
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium text-secondary-700 flex items-center mb-3">
                  <FileText className="w-4 h-4 mr-2" />
                  Notes
                </h4>
                <p className="text-sm text-secondary-600 leading-relaxed">
                  {meeting.notes}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Meeting Link */}
          {meeting.location && (meeting.location.includes('http') || meeting.location.includes('zoom') || meeting.location.includes('meet')) && (
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium text-secondary-700 flex items-center mb-3">
                  <Video className="w-4 h-4 mr-2" />
                  Meeting Link
                </h4>
                {meeting.location.includes('http') ? (
                  <a
                    href={meeting.location}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:text-primary-700 text-sm underline"
                  >
                    {meeting.location}
                  </a>
                ) : (
                  <p className="text-sm text-secondary-600">{meeting.location}</p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}