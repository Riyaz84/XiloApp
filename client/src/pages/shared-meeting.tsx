import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Calendar, Clock, MapPin, User, Building2, Mail, Phone, Video, VideoOff, Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import VideoCall from "@/components/video-call";
import type { MeetingWithClient } from "@shared/schema";

export default function SharedMeeting() {
  const [match, params] = useRoute("/meetings/shared/:id");
  const [meeting, setMeeting] = useState<MeetingWithClient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [showPinDialog, setShowPinDialog] = useState(false);
  const [enteredPin, setEnteredPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (match && params?.id) {
      fetchSharedMeeting(params.id);
    }
  }, [match, params?.id]);

  const fetchSharedMeeting = async (meetingId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/meetings/shared/${meetingId}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          setError("Meeting not found or no longer available");
        } else {
          setError("Unable to load meeting details");
        }
        return;
      }

      const meetingData = await response.json();
      setMeeting(meetingData);
    } catch (err) {
      setError("Failed to load meeting details");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      confirmed: "bg-green-100 text-green-800",
      pending: "bg-yellow-100 text-yellow-800", 
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      rescheduled: "bg-yellow-100 text-yellow-800",
      scheduled: "bg-blue-100 text-blue-800",
    };
    return variants[status as keyof typeof variants] || "bg-gray-100 text-gray-800";
  };

  const getMeetingTypeDisplay = (type: string) => {
    const types = {
      strategy_review: "Strategy Review",
      product_demo: "Product Demo", 
      investment_discussion: "Investment Discussion",
      follow_up: "Follow-up",
      initial_consultation: "Initial Consultation",
    };
    return types[type as keyof typeof types] || type;
  };

  const handleJoinVideoCall = () => {
    if (meeting?.videoCallPin) {
      setShowPinDialog(true);
    } else {
      // No PIN required, join directly
      setShowVideoCall(true);
    }
  };

  const handlePinSubmit = () => {
    if (!meeting?.videoCallPin) return;

    if (enteredPin === meeting.videoCallPin) {
      setShowPinDialog(false);
      setShowVideoCall(true);
      setPinError("");
      toast({
        title: "Joining Video Call",
        description: "PIN verified successfully",
      });
    } else {
      setPinError("Invalid PIN code. Please try again.");
      toast({
        title: "Invalid PIN",
        description: "Please check your PIN and try again",
        variant: "destructive",
      });
    }
  };

  const handleEndCall = () => {
    setShowVideoCall(false);
    setEnteredPin("");
    setPinError("");
    toast({
      title: "Call Ended",
      description: "You have left the video call",
    });
  };

  if (showVideoCall && meeting?.videoCallRoomId) {
    return (
      <VideoCall
        roomId={meeting.videoCallRoomId}
        meetingId={meeting.id}
        onEndCall={handleEndCall}
        pinCode={meeting.videoCallPin || undefined}
        isOrganizer={false}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-6">
        <div className="max-w-2xl mx-auto">
          <Card className="animate-pulse">
            <CardHeader className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !meeting) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center">
          <CardContent className="p-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
              <Calendar className="w-8 h-8 text-red-600" />
            </div>
            <h1 className="text-xl font-semibold text-gray-800 mb-2">
              Meeting Not Available
            </h1>
            <p className="text-gray-600">
              {error || "This meeting could not be found or is no longer available for sharing."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-secondary-600 mb-2">Meeting Details</h1>
          <p className="text-secondary-500">Shared meeting information</p>
        </div>

        {/* Meeting Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-2xl font-semibold text-secondary-600 mb-2">
                  {meeting.title}
                </CardTitle>
                <div className="flex items-center space-x-2">
                  <Badge className={getStatusBadge(meeting.status)}>
                    {meeting.status}
                  </Badge>
                  <Badge variant="outline">
                    {getMeetingTypeDisplay(meeting.type)}
                  </Badge>
                </div>
              </div>
              <Avatar className="w-16 h-16">
                <AvatarFallback className="bg-primary-100 text-primary-600 text-lg">
                  {meeting.client.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Date & Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <div className="bg-primary-100 p-2 rounded-lg">
                  <Calendar className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="text-sm text-secondary-500">Date</p>
                  <p className="font-medium">
                    {new Date(meeting.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long', 
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="bg-primary-100 p-2 rounded-lg">
                  <Clock className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="text-sm text-secondary-500">Time</p>
                  <p className="font-medium">{meeting.time} ({meeting.duration} minutes)</p>
                </div>
              </div>
            </div>

            {/* Location */}
            {meeting.location && (
              <div className="flex items-center space-x-3">
                <div className="bg-primary-100 p-2 rounded-lg">
                  <MapPin className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="text-sm text-secondary-500">Location</p>
                  <p className="font-medium">{meeting.location}</p>
                </div>
              </div>
            )}

            {/* Video Call Info */}
            {meeting.isVideoCall === 1 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <Video className="w-5 h-5 text-blue-600" />
                    <h3 className="font-medium text-blue-800">Video Conference</h3>
                  </div>
                  <Button 
                    onClick={handleJoinVideoCall}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    data-testid="button-join-video-call"
                  >
                    <Video className="w-4 h-4 mr-2" />
                    Join Video Call
                  </Button>
                </div>
                <p className="text-blue-700 text-sm">
                  This meeting will be conducted via video call.
                  {meeting.videoCallPin && " A secure PIN will be required to join."}
                </p>
                {meeting.videoCallRoomId && (
                  <div className="mt-2 p-2 bg-white rounded border">
                    <p className="text-xs text-gray-600">
                      Room ID: <span className="font-mono text-blue-600">{meeting.videoCallRoomId}</span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            {meeting.description && (
              <div>
                <h3 className="font-medium text-secondary-600 mb-2">Meeting Description</h3>
                <p className="text-secondary-500 bg-secondary-50 p-4 rounded-lg">
                  {meeting.description}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Client Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-secondary-600">
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="bg-primary-100 p-2 rounded-lg">
                  <User className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="text-sm text-secondary-500">Contact Person</p>
                  <p className="font-medium">{meeting.client.name}</p>
                </div>
              </div>

              {meeting.client.company && (
                <div className="flex items-center space-x-3">
                  <div className="bg-primary-100 p-2 rounded-lg">
                    <Building2 className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-sm text-secondary-500">Company</p>
                    <p className="font-medium">{meeting.client.company}</p>
                  </div>
                </div>
              )}

              {meeting.client.email && (
                <div className="flex items-center space-x-3">
                  <div className="bg-primary-100 p-2 rounded-lg">
                    <Mail className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-sm text-secondary-500">Email</p>
                    <p className="font-medium">{meeting.client.email}</p>
                  </div>
                </div>
              )}

              {meeting.client.phone && (
                <div className="flex items-center space-x-3">
                  <div className="bg-primary-100 p-2 rounded-lg">
                    <Phone className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-sm text-secondary-500">Phone</p>
                    <p className="font-medium">{meeting.client.phone}</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8 text-secondary-400 text-sm">
          <p>Powered by Zilo Meeting Management</p>
        </div>

        {/* PIN Entry Dialog */}
        <Dialog open={showPinDialog} onOpenChange={setShowPinDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-blue-600" />
                Enter PIN to Join Video Call
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-secondary-600">
                This video call is protected by a PIN code. Please enter the PIN provided by the meeting organizer.
              </p>
              <div className="space-y-2">
                <div className="relative">
                  <Input
                    type={showPin ? "text" : "password"}
                    placeholder="Enter PIN code"
                    value={enteredPin}
                    onChange={(e) => {
                      setEnteredPin(e.target.value);
                      setPinError("");
                    }}
                    className={pinError ? "border-red-500" : ""}
                    maxLength={6}
                    data-testid="input-video-call-pin"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    data-testid="button-toggle-pin-visibility"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {pinError && (
                  <p className="text-sm text-red-600">{pinError}</p>
                )}
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setShowPinDialog(false)}
                  className="flex-1"
                  data-testid="button-cancel-pin"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handlePinSubmit}
                  disabled={!enteredPin.trim()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  data-testid="button-submit-pin"
                >
                  <Video className="w-4 h-4 mr-2" />
                  Join Call
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}