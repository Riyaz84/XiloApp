import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Phone, 
  PhoneCall, 
  PhoneOff, 
  MessageSquare, 
  Clock, 
  Volume2, 
  VolumeX, 
  Mic, 
  MicOff,
  Settings,
  History,
  Plus,
  Trash2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface DialerProps {
  className?: string;
}

interface CallState {
  isActive: boolean;
  phoneNumber: string;
  duration: number;
  isMuted: boolean;
  isOnSpeaker: boolean;
  status: 'dialing' | 'connected' | 'ended';
  callId?: string;
}

interface DIDNumber {
  id: string;
  phoneNumber: string;
  countryCode: string;
  areaCode?: string;
  isActive: boolean;
  monthlyPrice: number;
  features: string[];
}

interface CallLog {
  id: string;
  direction: 'inbound' | 'outbound';
  fromNumber: string;
  toNumber: string;
  duration: number;
  status: string;
  startTime: string;
  cost: number;
}

export default function Dialer({ className }: DialerProps) {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedDID, setSelectedDID] = useState<string>("");
  const [callState, setCallState] = useState<CallState>({
    isActive: false,
    phoneNumber: "",
    duration: 0,
    isMuted: false,
    isOnSpeaker: false,
    status: 'ended',
    callId: undefined
  });
  const [smsMessage, setSmsMessage] = useState("");
  const [showDIDDialog, setShowDIDDialog] = useState(false);
  const { toast } = useToast();
  const callTimerRef = useRef<NodeJS.Timeout>();

  // API queries
  const { data: didNumbers = [], isLoading: didLoading } = useQuery<DIDNumber[]>({
    queryKey: ["/api/dialer/did-numbers"],
    retry: false,
  });

  const { data: callLogs = [], isLoading: callLogsLoading } = useQuery<CallLog[]>({
    queryKey: ["/api/dialer/calls"],
    retry: false,
  });

  // Mutations
  const makeCallMutation = useMutation({
    mutationFn: async ({ fromNumber, toNumber, didNumberId }: { 
      fromNumber: string; 
      toNumber: string; 
      didNumberId: string; 
    }) => {
      return await apiRequest("POST", "/api/dialer/calls", {
        fromNumber,
        toNumber,
        didNumberId
      });
    },
    onSuccess: (data) => {
      setCallState(prev => ({ 
        ...prev, 
        callId: data.callId,
        status: 'dialing' 
      }));
      queryClient.invalidateQueries({ queryKey: ["/api/dialer/calls"] });
    },
    onError: (error) => {
      toast({
        title: "Call Failed",
        description: "Unable to place call. Please try again.",
        variant: "destructive",
      });
      setCallState(prev => ({ ...prev, isActive: false, status: 'ended' }));
    },
  });

  const endCallMutation = useMutation({
    mutationFn: async ({ callId, duration }: { callId: string; duration: number }) => {
      return await apiRequest("PUT", `/api/dialer/calls/${callId}/end`, { duration });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dialer/calls"] });
    },
  });

  const sendSMSMutation = useMutation({
    mutationFn: async ({ fromNumber, toNumber, message, didNumberId }: { 
      fromNumber: string; 
      toNumber: string; 
      message: string; 
      didNumberId: string; 
    }) => {
      return await apiRequest("POST", "/api/dialer/sms", {
        fromNumber,
        toNumber,
        message,
        didNumberId
      });
    },
    onSuccess: () => {
      toast({
        title: "SMS Sent",
        description: `Message sent to ${phoneNumber}`,
      });
      setSmsMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/dialer/sms"] });
    },
    onError: (error) => {
      toast({
        title: "SMS Failed",
        description: "Unable to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (callState.isActive && callState.status === 'connected') {
      callTimerRef.current = setInterval(() => {
        setCallState(prev => ({ ...prev, duration: prev.duration + 1 }));
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
    }

    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
    };
  }, [callState.isActive, callState.status]);

  const handleNumberClick = (digit: string) => {
    if (callState.isActive) return;
    if (phoneNumber.length < 15) {
      setPhoneNumber(prev => prev + digit);
    }
  };

  const handleBackspace = () => {
    setPhoneNumber(prev => prev.slice(0, -1));
  };

  const handleCall = async () => {
    if (!phoneNumber.trim()) {
      toast({
        title: "Error",
        description: "Please enter a phone number",
        variant: "destructive",
      });
      return;
    }

    if (!selectedDID) {
      toast({
        title: "Error", 
        description: "Please select a DID number to call from",
        variant: "destructive",
      });
      return;
    }

    const selectedDidNumber = didNumbers.find(did => did.id === selectedDID);
    if (!selectedDidNumber) {
      toast({
        title: "Error",
        description: "Selected DID number not found",
        variant: "destructive",
      });
      return;
    }

    setCallState({
      isActive: true,
      phoneNumber,
      duration: 0,
      isMuted: false,
      isOnSpeaker: false,
      status: 'dialing'
    });

    makeCallMutation.mutate({
      fromNumber: selectedDidNumber.phoneNumber,
      toNumber: phoneNumber,
      didNumberId: selectedDID
    });

    // Simulate call connection after 2 seconds
    setTimeout(() => {
      setCallState(prev => ({ ...prev, status: 'connected' }));
      toast({
        title: "Call Connected",
        description: `Connected to ${phoneNumber}`,
      });
    }, 2000);
  };

  const handleEndCall = () => {
    if (callState.callId) {
      endCallMutation.mutate({
        callId: callState.callId,
        duration: callState.duration
      });
    }
    
    setCallState(prev => ({ ...prev, isActive: false, status: 'ended', duration: 0, callId: undefined }));
    toast({
      title: "Call Ended",
      description: "Call has been disconnected",
    });
  };

  const handleSendSMS = async () => {
    if (!phoneNumber.trim() || !smsMessage.trim()) {
      toast({
        title: "Error",
        description: "Please enter both phone number and message",
        variant: "destructive",
      });
      return;
    }

    if (!selectedDID) {
      toast({
        title: "Error",
        description: "Please select a DID number to send from",
        variant: "destructive",
      });
      return;
    }

    const selectedDidNumber = didNumbers.find(did => did.id === selectedDID);
    if (!selectedDidNumber) {
      toast({
        title: "Error",
        description: "Selected DID number not found",
        variant: "destructive",
      });
      return;
    }

    sendSMSMutation.mutate({
      fromNumber: selectedDidNumber.phoneNumber,
      toNumber: phoneNumber,
      message: smsMessage,
      didNumberId: selectedDID
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const dialPadNumbers = [
    ['1', '2', '3'],
    ['4', '5', '6'], 
    ['7', '8', '9'],
    ['*', '0', '#']
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* DID Number Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-blue-600" />
              Active DID Numbers
            </span>
            <Dialog open={showDIDDialog} onOpenChange={setShowDIDDialog}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Buy DID
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Purchase DID Number</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Country</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="us">United States</SelectItem>
                        <SelectItem value="ca">Canada</SelectItem>
                        <SelectItem value="uk">United Kingdom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Area Code</Label>
                    <Input placeholder="e.g., 212, 415, 646" />
                  </div>
                  <Button className="w-full">Search Available Numbers</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {didNumbers.map((did) => (
              <div
                key={did.id}
                className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                  selectedDID === did.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                }`}
                onClick={() => setSelectedDID(did.id)}
                data-testid={`did-number-${did.id}`}
              >
                <div className="flex-1">
                  <p className="font-medium">{did.phoneNumber}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-xs">
                      {did.countryCode}
                    </Badge>
                    {did.features.map((feature) => (
                      <Badge key={feature} variant="outline" className="text-xs">
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatCurrency(did.monthlyPrice)}/mo</p>
                  <Badge variant={did.isActive ? "default" : "secondary"} className="text-xs">
                    {did.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="dialer" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="dialer">Dialer</TabsTrigger>
          <TabsTrigger value="sms">SMS</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="dialer" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Phone Dialer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Phone Number Display */}
              <div className="relative">
                <Input
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Enter phone number"
                  className="text-lg text-center font-mono"
                  disabled={callState.isActive}
                  data-testid="phone-number-input"
                />
                {phoneNumber && !callState.isActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2"
                    onClick={handleBackspace}
                    data-testid="backspace-button"
                  >
                    ⌫
                  </Button>
                )}
              </div>

              {/* Call Status */}
              {callState.isActive && (
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-lg font-medium">{callState.phoneNumber}</p>
                  <p className="text-blue-600 capitalize">{callState.status}</p>
                  {callState.status === 'connected' && (
                    <p className="text-2xl font-mono mt-2">{formatDuration(callState.duration)}</p>
                  )}
                </div>
              )}

              {/* Dial Pad */}
              {!callState.isActive && (
                <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto">
                  {dialPadNumbers.flat().map((digit) => (
                    <Button
                      key={digit}
                      variant="outline"
                      size="lg"
                      className="aspect-square text-xl font-semibold"
                      onClick={() => handleNumberClick(digit)}
                      data-testid={`dial-pad-${digit}`}
                    >
                      {digit}
                    </Button>
                  ))}
                </div>
              )}

              {/* Call Controls */}
              <div className="flex justify-center gap-4">
                {!callState.isActive ? (
                  <Button
                    size="lg"
                    className="bg-green-600 hover:bg-green-700 rounded-full w-16 h-16"
                    onClick={handleCall}
                    data-testid="call-button"
                  >
                    <PhoneCall className="w-8 h-8" />
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="lg"
                      className="rounded-full w-16 h-16"
                      onClick={() => setCallState(prev => ({ ...prev, isMuted: !prev.isMuted }))}
                      data-testid="mute-button"
                    >
                      {callState.isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="rounded-full w-16 h-16"
                      onClick={() => setCallState(prev => ({ ...prev, isOnSpeaker: !prev.isOnSpeaker }))}
                      data-testid="speaker-button"
                    >
                      {callState.isOnSpeaker ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
                    </Button>
                    <Button
                      size="lg"
                      className="bg-red-600 hover:bg-red-700 rounded-full w-16 h-16"
                      onClick={handleEndCall}
                      data-testid="end-call-button"
                    >
                      <PhoneOff className="w-8 h-8" />
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sms" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Send SMS</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Recipient phone number"
                data-testid="sms-phone-input"
              />
              <Textarea
                value={smsMessage}
                onChange={(e) => setSmsMessage(e.target.value)}
                placeholder="Type your message..."
                rows={4}
                maxLength={160}
                data-testid="sms-message-input"
              />
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  {smsMessage.length}/160 characters
                </span>
                <Button onClick={handleSendSMS} data-testid="send-sms-button">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Send SMS
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Call History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {callLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                    data-testid={`call-log-${log.id}`}
                  >
                    <div className="flex items-center gap-3">
                      {log.direction === 'outbound' ? (
                        <PhoneCall className="w-4 h-4 text-green-600" />
                      ) : (
                        <Phone className="w-4 h-4 text-blue-600" />
                      )}
                      <div>
                        <p className="font-medium">
                          {log.direction === 'outbound' ? log.toNumber : log.fromNumber}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(log.startTime).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatDuration(log.duration)}</p>
                      <p className="text-xs text-gray-500">{formatCurrency(log.cost)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}