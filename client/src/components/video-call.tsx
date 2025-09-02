import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Monitor, 
  Phone, 
  PhoneOff,
  Users,
  Settings,
  Maximize2,
  Circle,
  Square,
  Brain,
  Image,
  Upload,
  User
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { SelfieSegmentation } from "@mediapipe/selfie_segmentation";
import { FaceMesh } from "@mediapipe/face_mesh";

interface VideoCallProps {
  roomId: string;
  meetingId?: string;
  onEndCall: () => void;
  audioOnly?: boolean;
  pinCode?: string;
  isOrganizer?: boolean;
}

interface Participant {
  userId: string;
  stream?: MediaStream;
}

export default function VideoCall({ roomId, meetingId, onEndCall, audioOnly = false, pinCode, isOrganizer = false }: VideoCallProps) {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(!audioOnly);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [participants, setParticipants] = useState<Map<string, Participant>>(new Map());
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState<string>('none');
  const [processedStream, setProcessedStream] = useState<MediaStream | null>(null);
  const [customBackgroundUrl, setCustomBackgroundUrl] = useState<string | null>(null);
  const [isAvatarMode, setIsAvatarMode] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<string>('none');
  const [lipSyncData, setLipSyncData] = useState<number>(0);
  
  // Interactive content sharing states
  const [isContentSharing, setIsContentSharing] = useState(false);
  const [sharedContentUrl, setSharedContentUrl] = useState<string>('');
  const [showContentInput, setShowContentInput] = useState(false);
  const [contentShareMode, setContentShareMode] = useState<'screen' | 'interactive'>('screen');
  
  // Pin code security states
  const [showPinEntry, setShowPinEntry] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [isValidatingPin, setIsValidatingPin] = useState(false);
  const [roomPin, setRoomPin] = useState<string | null>(pinCode || null);
  const [isOrganizerState, setIsOrganizerState] = useState(isOrganizer);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const pipVideoRef = useRef<HTMLVideoElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const peerConnections = useRef<Map<string, RTCPeerConnection>>(new Map());
  const remoteVideoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const backgroundCanvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundImageRef = useRef<HTMLImageElement | null>(null);
  const segmentationRef = useRef<SelfieSegmentation | null>(null);
  const faceMeshRef = useRef<FaceMesh | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  
  const [callDuration, setCallDuration] = useState(0);
  const callStartTime = useRef<number>(Date.now());
  const [sentimentAutoStarted, setSentimentAutoStarted] = useState(false);

  // Background options with gradients as fallbacks
  const backgroundOptions = {
    'none': null,
    'office': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'nature': 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', 
    'beach': 'linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)',
    'city': 'linear-gradient(135deg, #636e72 0%, #2d3436 100%)',
    'space': 'linear-gradient(135deg, #1e1b4b 0%, #000000 100%)',
    'custom': customBackgroundUrl
  };

  // Avatar options
  const avatarOptions = {
    'none': null,
    'business': { style: 'professional', color: '#3b82f6' },
    'casual': { style: 'friendly', color: '#10b981' },
    'creative': { style: 'artistic', color: '#8b5cf6' },
    'robot': { style: 'digital', color: '#f59e0b' }
  };
  
  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingStartTime = useRef<number>(0);
  
  // Auto recording countdown state
  const [isCountdownActive, setIsCountdownActive] = useState(false);
  const [countdownNumber, setCountdownNumber] = useState(3);
  const countdownTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize MediaPipe models
  useEffect(() => {
    const initMediaPipe = async () => {
      try {
        // Initialize SelfieSegmentation for advanced person isolation
        const selfieSegmentation = new SelfieSegmentation({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
        });
        
        selfieSegmentation.setOptions({
          modelSelection: 1, // Use general model for better accuracy
          selfieMode: false,
        });
        
        segmentationRef.current = selfieSegmentation;

        // Initialize FaceMesh for lip sync detection
        const faceMesh = new FaceMesh({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
        });
        
        faceMesh.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
        
        faceMeshRef.current = faceMesh;
      } catch (error) {
        console.error('Error initializing MediaPipe:', error);
      }
    };

    initMediaPipe();
  }, []);

  // Advanced background processing with MediaPipe
  const processVideoWithAdvancedSegmentation = useCallback(async (stream: MediaStream) => {
    if (!backgroundCanvasRef.current || selectedBackground === 'none') {
      return stream;
    }

    const canvas = backgroundCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return stream;

    const video = document.createElement('video');
    video.srcObject = stream;
    video.play();

    // Advanced processing with MediaPipe
    const processFrame = async () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA && segmentationRef.current) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        
        // Draw background first
        const backgroundOption = backgroundOptions[selectedBackground as keyof typeof backgroundOptions];
        if (backgroundOption) {
          if (typeof backgroundOption === 'string') {
            if (backgroundOption.startsWith('http') || backgroundOption.startsWith('blob:')) {
              // Custom uploaded image - handle it synchronously
              if (backgroundImageRef.current && backgroundImageRef.current.src === backgroundOption) {
                // Image is already loaded, draw it
                ctx.drawImage(backgroundImageRef.current, 0, 0, canvas.width, canvas.height);
              } else {
                // Load the image
                if (!backgroundImageRef.current) {
                  backgroundImageRef.current = document.createElement('img');
                }
                backgroundImageRef.current.crossOrigin = 'anonymous';
                backgroundImageRef.current.onload = () => {
                  if (backgroundImageRef.current) {
                    ctx.drawImage(backgroundImageRef.current, 0, 0, canvas.width, canvas.height);
                  }
                };
                backgroundImageRef.current.src = backgroundOption;
                // Fill with a placeholder color while loading
                ctx.fillStyle = '#1e1e1e';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
              }
            } else {
              // Gradient background
              const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
              if (selectedBackground === 'nature') {
                gradient.addColorStop(0, '#22c55e');
                gradient.addColorStop(1, '#16a34a');
              } else if (selectedBackground === 'beach') {
                gradient.addColorStop(0, '#74b9ff');
                gradient.addColorStop(1, '#0984e3');
              } else if (selectedBackground === 'city') {
                gradient.addColorStop(0, '#636e72');
                gradient.addColorStop(1, '#2d3436');
              } else if (selectedBackground === 'space') {
                gradient.addColorStop(0, '#1e1b4b');
                gradient.addColorStop(1, '#000000');
              } else {
                gradient.addColorStop(0, '#667eea');
                gradient.addColorStop(1, '#764ba2');
              }
              ctx.fillStyle = gradient;
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
          }
        }

        // Use MediaPipe for precise person segmentation
        try {
          await segmentationRef.current.send({ image: video });
        } catch (error) {
          console.error('MediaPipe segmentation error:', error);
          // Fallback to simple overlay
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
      }
      
      if (selectedBackground !== 'none') {
        requestAnimationFrame(processFrame);
      }
    };

    // Set up MediaPipe result callback
    if (segmentationRef.current) {
      segmentationRef.current.onResults((results) => {
        if (results.segmentationMask) {
          // Redraw background first (in case it wasn't loaded initially)
          const backgroundOption = backgroundOptions[selectedBackground as keyof typeof backgroundOptions];
          if (backgroundOption && typeof backgroundOption === 'string') {
            if (backgroundOption.startsWith('http') || backgroundOption.startsWith('blob:')) {
              if (backgroundImageRef.current && backgroundImageRef.current.complete) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(backgroundImageRef.current, 0, 0, canvas.width, canvas.height);
              }
            }
          }
          
          // Draw the person using the segmentation mask
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          
          // Create a temporary canvas for the mask
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = canvas.width;
          tempCanvas.height = canvas.height;
          const tempCtx = tempCanvas.getContext('2d');
          
          if (tempCtx) {
            // Draw the original video frame
            tempCtx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // Apply the segmentation mask
            tempCtx.globalCompositeOperation = 'destination-in';
            tempCtx.drawImage(results.segmentationMask as any, 0, 0, canvas.width, canvas.height);
            
            // Draw the masked person over the background
            ctx.drawImage(tempCanvas, 0, 0);
          }
          
          ctx.restore();
        }
      });
    }

    video.addEventListener('loadeddata', () => {
      processFrame();
    });

    return canvas.captureStream(30);
  }, [selectedBackground, customBackgroundUrl]);

  // File upload handler for custom backgrounds
  const handleBackgroundUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      // Clean up previous URL to prevent memory leaks
      if (customBackgroundUrl) {
        URL.revokeObjectURL(customBackgroundUrl);
      }
      
      const url = URL.createObjectURL(file);
      setCustomBackgroundUrl(url);
      setSelectedBackground('custom');
      
      // Preload the image to ensure it's ready for canvas rendering
      const preloadImg = document.createElement('img');
      preloadImg.onload = () => {
        console.log('Custom background image loaded successfully');
      };
      preloadImg.onerror = () => {
        console.error('Failed to load custom background image');
      };
      preloadImg.src = url;
    }
  }, [customBackgroundUrl]);

  // Audio analysis for lip sync
  useEffect(() => {
    if (localStream) {
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaStreamSource(localStream);
        
        analyser.fftSize = 256;
        source.connect(analyser);
        
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;
        
        const updateLipSync = () => {
          if (analyserRef.current) {
            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
            analyserRef.current.getByteFrequencyData(dataArray);
            
            // Calculate average volume for lip sync
            const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
            setLipSyncData(average / 255); // Normalize to 0-1
          }
          
          if (isAvatarMode) {
            requestAnimationFrame(updateLipSync);
          }
        };
        
        if (isAvatarMode) {
          updateLipSync();
        }
      } catch (error) {
        console.error('Error setting up audio analysis:', error);
      }
    }
  }, [localStream, isAvatarMode]);

  useEffect(() => {
    const timer = setInterval(() => {
      const duration = Math.floor((Date.now() - callStartTime.current) / 1000);
      setCallDuration(duration);
      
      // Auto-start sentiment tracking after 4 minutes (240 seconds)
      if (duration >= 240 && !sentimentAutoStarted) {
        setSentimentAutoStarted(true);
        triggerSentimentTracking();
      }
    }, 1000);
    
    return () => clearInterval(timer);
  }, [sentimentAutoStarted]);

  // Recording timer
  useEffect(() => {
    let recordingTimer: NodeJS.Timeout;
    if (isRecording) {
      recordingTimer = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - recordingStartTime.current) / 1000));
      }, 1000);
    }
    
    return () => {
      if (recordingTimer) clearInterval(recordingTimer);
    };
  }, [isRecording]);

  // Function to trigger sentiment tracking
  const triggerSentimentTracking = () => {
    // Dispatch custom event to trigger sentiment tracking in AI Insights
    const event = new CustomEvent('autoStartSentimentTracking', {
      detail: { 
        meetingId: meetingId || roomId,
        callDuration: callDuration,
        timestamp: new Date().toISOString()
      }
    });
    window.dispatchEvent(event);
    
    // Show notification to user
    console.log('🤖 Auto-starting sentiment tracking after 4 minutes of call time');
    
    // Show temporary notification badge
    setTimeout(() => {
      setSentimentAutoStarted(true);
    }, 500);
  };

  // Handle background processing when selection changes
  useEffect(() => {
    if (localStream && selectedBackground !== 'none') {
      // Small delay to ensure custom background image is loaded
      const applyBackground = () => {
        processVideoWithAdvancedSegmentation(localStream).then((processedStream: MediaStream) => {
          if (processedStream && localVideoRef.current) {
            localVideoRef.current.srcObject = processedStream;
            setProcessedStream(processedStream);
          }
        });
      };
      
      if (selectedBackground === 'custom' && customBackgroundUrl) {
        // Wait a bit for custom image to load
        setTimeout(applyBackground, 100);
      } else {
        applyBackground();
      }
    } else if (localStream && selectedBackground === 'none') {
      // Use original stream when no background is selected
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }
      setProcessedStream(null);
    }
  }, [selectedBackground, localStream, customBackgroundUrl, processVideoWithAdvancedSegmentation]);

  // Handle PiP video stream assignment
  useEffect(() => {
    if (isScreenSharing && pipVideoRef.current) {
      if (cameraStream) {
        console.log('Setting PiP camera stream');
        pipVideoRef.current.srcObject = cameraStream;
      } else {
        // Try to get camera access for PiP
        console.log('Getting camera for PiP');
        navigator.mediaDevices.getUserMedia({ video: true, audio: false })
          .then(stream => {
            setCameraStream(stream);
            if (pipVideoRef.current) {
              pipVideoRef.current.srcObject = stream;
            }
          })
          .catch(err => console.error('Error getting camera for PiP:', err));
      }
    } else if (!isScreenSharing && pipVideoRef.current) {
      // Clear PiP when not screen sharing
      pipVideoRef.current.srcObject = null;
    }
  }, [isScreenSharing, cameraStream]);

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    initializeCall();
    
    return () => {
      cleanup();
    };
  }, [roomId]);

  const initializeCall = async () => {
    try {
      // Get user media (video only if not audio-only mode)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: !audioOnly,
        audio: true
      });
      
      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      
      // Connect to WebSocket
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      
      ws.onopen = () => {
        // Check if room requires pin - organizers don't need pin
        if (roomPin && !isOrganizerState) {
          setShowPinEntry(true);
        } else {
          joinRoom(ws, '');
        }
      };
      
      ws.onmessage = async (event) => {
        const message = JSON.parse(event.data);
        await handleWebSocketMessage(message);
      };
      
      ws.onclose = () => {
        setIsConnected(false);
      };
      
    } catch (error) {
      console.error('Error initializing call:', error);
    }
  };

  const handleWebSocketMessage = async (message: any) => {
    switch (message.type) {
      case 'existing-users':
        for (const userId of message.users) {
          await createPeerConnection(userId, true);
        }
        break;
        
      case 'user-joined':
        await createPeerConnection(message.userId, false);
        break;
        
      case 'user-left':
        removePeerConnection(message.userId);
        break;
        
      case 'webrtc-offer':
        await handleOffer(message);
        break;
        
      case 'webrtc-answer':
        await handleAnswer(message);
        break;
        
      case 'webrtc-ice-candidate':
        await handleIceCandidate(message);
        break;
        
      case 'join-error':
        if (message.code === 'INVALID_PIN') {
          setPinError('Invalid pin code. Please try again.');
          setIsValidatingPin(false);
        }
        break;
        
      case 'join-success':
        setIsConnected(true);
        setShowPinEntry(false);
        setPinError('');
        setIsValidatingPin(false);
        break;
    }
  };

  const createPeerConnection = async (userId: string, isInitiator: boolean) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
    
    peerConnections.current.set(userId, pc);
    
    // Add local stream
    if (localStream) {
      localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
      });
    }
    
    // Handle remote stream
    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      setParticipants(prev => {
        const newParticipants = new Map(prev);
        newParticipants.set(userId, { userId, stream: remoteStream });
        return newParticipants;
      });
    };
    
    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && wsRef.current) {
        wsRef.current.send(JSON.stringify({
          type: 'webrtc-ice-candidate',
          targetUserId: userId,
          candidate: event.candidate
        }));
      }
    };
    
    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      
      if (wsRef.current) {
        wsRef.current.send(JSON.stringify({
          type: 'webrtc-offer',
          targetUserId: userId,
          offer: offer
        }));
      }
    }
  };

  const handleOffer = async (message: any) => {
    const pc = peerConnections.current.get(message.fromUserId);
    if (pc) {
      await pc.setRemoteDescription(message.offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      
      if (wsRef.current) {
        wsRef.current.send(JSON.stringify({
          type: 'webrtc-answer',
          targetUserId: message.fromUserId,
          answer: answer
        }));
      }
    }
  };

  const handleAnswer = async (message: any) => {
    const pc = peerConnections.current.get(message.fromUserId);
    if (pc) {
      await pc.setRemoteDescription(message.answer);
    }
  };

  const handleIceCandidate = async (message: any) => {
    const pc = peerConnections.current.get(message.fromUserId);
    if (pc) {
      await pc.addIceCandidate(message.candidate);
    }
  };

  const removePeerConnection = (userId: string) => {
    const pc = peerConnections.current.get(userId);
    if (pc) {
      pc.close();
      peerConnections.current.delete(userId);
    }
    
    setParticipants(prev => {
      const newParticipants = new Map(prev);
      newParticipants.delete(userId);
      return newParticipants;
    });
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };

  const shareScreen = async () => {
    try {
      if (!isScreenSharing) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30 }
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
        
        // Camera stream will be handled by useEffect
        
        // Replace video track in all peer connections with screen
        const videoTrack = screenStream.getVideoTracks()[0];
        peerConnections.current.forEach(pc => {
          const sender = pc.getSenders().find(s => 
            s.track && s.track.kind === 'video'
          );
          if (sender) {
            sender.replaceTrack(videoTrack);
          }
        });
        
        // Show screen in main video element
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }
        
        setIsScreenSharing(true);
        
        // Handle screen share end
        videoTrack.onended = () => {
          stopScreenShare();
        };
        
        // Keep focus on the current window and prevent navigation
        setTimeout(() => {
          window.focus();
          // Ensure we stay on the video call interface
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        }, 100);
      } else {
        stopScreenShare();
      }
    } catch (error) {
      console.error('Error sharing screen:', error);
    }
  };

  const startRecording = async () => {
    try {
      // Create a mixed stream with all participants
      const mixedStream = new MediaStream();
      
      // Add local stream tracks
      if (localStream) {
        localStream.getTracks().forEach(track => {
          mixedStream.addTrack(track.clone());
        });
      }
      
      // Add remote streams (audio only, video is complex to mix)
      participants.forEach(participant => {
        if (participant.stream) {
          participant.stream.getAudioTracks().forEach(track => {
            mixedStream.addTrack(track.clone());
          });
        }
      });
      
      const mediaRecorder = new MediaRecorder(mixedStream, {
        mimeType: 'video/webm;codecs=vp9'
      });
      
      const chunks: Blob[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `call-recording-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        setRecordedChunks([]);
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      recordingStartTime.current = Date.now();
      setRecordingDuration(0);
      
    } catch (error) {
      console.error('Error starting recording:', error);
    }
  };
  
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Auto recording with countdown
  const startAutoRecording = () => {
    if (isRecording || isCountdownActive) return;
    
    setIsCountdownActive(true);
    setCountdownNumber(3);
    
    const countdown = (num: number) => {
      if (num > 0) {
        setCountdownNumber(num);
        countdownTimeoutRef.current = setTimeout(() => {
          countdown(num - 1);
        }, 1000);
      } else {
        setIsCountdownActive(false);
        startRecording();
      }
    };
    
    countdown(3);
  };

  const cancelAutoRecording = () => {
    if (countdownTimeoutRef.current) {
      clearTimeout(countdownTimeoutRef.current);
      countdownTimeoutRef.current = null;
    }
    setIsCountdownActive(false);
    setCountdownNumber(3);
  };

  // Cleanup countdown on unmount
  useEffect(() => {
    return () => {
      if (countdownTimeoutRef.current) {
        clearTimeout(countdownTimeoutRef.current);
      }
    };
  }, []);

  const stopScreenShare = async () => {
    try {
      // Use stored camera stream or get new one
      const videoStream = cameraStream || await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      
      // Replace screen track with camera track
      const videoTrack = videoStream.getVideoTracks()[0];
      peerConnections.current.forEach(pc => {
        const sender = pc.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        );
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      });
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = videoStream;
      }
      
      // Clear and stop PiP camera stream
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      if (pipVideoRef.current) {
        pipVideoRef.current.srcObject = null;
      }
      setCameraStream(null);
      
      setLocalStream(videoStream);
      setIsScreenSharing(false);
    } catch (error) {
      console.error('Error stopping screen share:', error);
    }
  };

  const endCall = () => {
    cleanup();
    onEndCall();
  };

  const cleanup = () => {
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({
        type: 'leave-room'
      }));
      wsRef.current.close();
    }
    
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    
    peerConnections.current.forEach(pc => pc.close());
    peerConnections.current.clear();
    
    setParticipants(new Map());
    setIsConnected(false);
  };

  // Interactive content sharing functions
  const startInteractiveContentShare = (url: string) => {
    setSharedContentUrl(url);
    setIsContentSharing(true);
    setContentShareMode('interactive');
    setShowContentInput(false);
  };

  const stopInteractiveContentShare = () => {
    setIsContentSharing(false);
    setSharedContentUrl('');
    setContentShareMode('screen');
  };

  const handleContentUrlSubmit = () => {
    if (sharedContentUrl.trim()) {
      startInteractiveContentShare(sharedContentUrl.trim());
    }
  };

  // Enhanced screen sharing function that supports both modes
  const handleScreenShare = () => {
    if (isScreenSharing) {
      stopScreenShare();
    } else if (isContentSharing) {
      stopInteractiveContentShare();
    } else {
      // Show options for screen sharing mode
      setShowContentInput(true);
    }
  };

  // Pin code functions
  const joinRoom = (ws: WebSocket, pin: string) => {
    setIsValidatingPin(true);
    ws.send(JSON.stringify({
      type: 'join-room',
      roomId,
      userId: user?.id,
      meetingId,
      pinCode: pin,
      roomPin: roomPin,
      isOrganizer: isOrganizerState
    }));
  };

  const handlePinSubmit = () => {
    if (enteredPin.trim() && wsRef.current) {
      setPinError('');
      joinRoom(wsRef.current, enteredPin.trim());
    } else {
      setPinError('Please enter a pin code');
    }
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
      {/* Header */}
      <div className="bg-gray-900 text-white p-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-sm">
              {isConnected ? 'Connected' : 'Connecting...'}
            </span>
          </div>
          <Badge variant="secondary">
            <Users className="w-3 h-3 mr-1" />
            {participants.size + 1} participant{participants.size !== 0 ? 's' : ''}
          </Badge>
          <span className="text-sm text-gray-300">
            {formatDuration(callDuration)}
          </span>
          {isRecording && (
            <div className="flex items-center space-x-2 bg-red-600 px-3 py-1 rounded-full">
              <Circle className="w-3 h-3 text-white animate-pulse fill-current" />
              <span className="text-white text-xs font-medium">
                REC {formatDuration(recordingDuration)}
              </span>
            </div>
          )}
          {sentimentAutoStarted && (
            <div className="flex items-center space-x-2 bg-purple-600 px-3 py-1 rounded-full">
              <Brain className="w-3 h-3 text-white" />
              <span className="text-white text-xs font-medium">
                AI Sentiment Tracking
              </span>
            </div>
          )}
          {roomPin && (
            <div className="flex items-center space-x-2 bg-green-600 px-3 py-1 rounded-full">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span className="text-white text-xs font-medium">
                Secure Meeting
              </span>
            </div>
          )}
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          className="text-white hover:bg-gray-800"
          data-testid="button-maximize-call"
        >
          <Maximize2 className="w-4 h-4" />
        </Button>
      </div>
      
      {/* Pin Code Entry Dialog */}
      {showPinEntry && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 shadow-xl max-w-md w-full mx-4">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Secure Meeting Access</h2>
              <p className="text-gray-600">This meeting is protected. Please enter the pin code shared by the organizer.</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pin Code</label>
                <input
                  type="text"
                  value={enteredPin}
                  onChange={(e) => {
                    const value = e.target.value.replace(/[^0-9]/g, '');
                    setEnteredPin(value);
                    setPinError('');
                  }}
                  maxLength={6}
                  placeholder="Enter 4-6 digit pin"
                  className={`w-full px-4 py-3 text-lg text-center border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    pinError ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                  data-testid="input-pin-code"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handlePinSubmit();
                    }
                  }}
                />
                {pinError && (
                  <p className="text-red-600 text-sm mt-2 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {pinError}
                  </p>
                )}
              </div>
              
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={onEndCall}
                  data-testid="button-cancel-join"
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={handlePinSubmit}
                  disabled={isValidatingPin || !enteredPin.trim()}
                  data-testid="button-join-meeting"
                >
                  {isValidatingPin ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Joining...
                    </>
                  ) : (
                    'Join Meeting'
                  )}
                </Button>
              </div>
            </div>
            
            <div className="mt-6 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 text-center">
                <span className="font-medium">💡 Tip:</span> The organizer should have shared the pin code with you via email, message, or calendar invite.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Video/Audio Grid with Interactive Content Sharing */}
      <div className={`flex-1 p-4 ${audioOnly ? 'flex flex-col justify-center items-center' : `${isContentSharing ? 'flex gap-4' : 'grid gap-4'}`}`} style={audioOnly ? {} : isContentSharing ? {} : {
        gridTemplateColumns: participants.size === 0 ? '1fr' : 
                           participants.size === 1 ? '1fr 1fr' :
                           participants.size <= 3 ? 'repeat(2, 1fr)' :
                           'repeat(3, 1fr)'
      }}>
        
        {/* Interactive Content Sharing Panel */}
        {isContentSharing && !audioOnly && (
          <div className="w-1/2 bg-white rounded-lg shadow-lg overflow-hidden flex flex-col">
            <div className="bg-gray-100 px-4 py-2 border-b flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Shared Content</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsContentSharing(false);
                  setSharedContentUrl('');
                }}
                className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700"
                data-testid="button-close-content-share"
              >
                ×
              </Button>
            </div>
            <div className="flex-1">
              {sharedContentUrl ? (
                <iframe
                  src={sharedContentUrl}
                  className="w-full h-full border-0"
                  sandbox="allow-same-origin allow-scripts allow-forms allow-top-navigation"
                  data-testid="shared-content-iframe"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <Monitor className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">Content will appear here</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Video Area */}
        <div className={`${isContentSharing && !audioOnly ? 'w-1/2' : 'w-full'} ${audioOnly ? 'flex flex-col justify-center items-center' : 'grid gap-4'}`} style={audioOnly ? {} : isContentSharing ? {} : {
          gridTemplateColumns: participants.size === 0 ? '1fr' : 
                             participants.size === 1 ? '1fr 1fr' :
                             participants.size <= 3 ? 'repeat(2, 1fr)' :
                             'repeat(3, 1fr)'
        }}>
{audioOnly ? (
          /* Audio-Only View */
          <div className="text-center">
            <div className="bg-gray-800 rounded-full p-8 w-32 h-32 mx-auto mb-4 flex items-center justify-center">
              <span className="text-white text-4xl font-semibold">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </span>
            </div>
            <div className="text-white text-lg mb-2">You</div>
            {!isAudioEnabled && (
              <div className="flex items-center justify-center text-red-400">
                <MicOff className="w-4 h-4 mr-2" />
                <span>Muted</span>
              </div>
            )}
          </div>
        ) : (
          /* Video View */
          <Card className="relative overflow-hidden bg-gray-900">
            <CardContent className="p-0 h-full">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                className={`w-full h-full object-cover ${isScreenSharing ? 'screen-share-video' : 'camera-video'} ${selectedBackground !== 'none' ? 'virtual-background-active' : ''}`}
              />
              
              {/* Countdown Overlay */}
              {isCountdownActive && (
                <div className="absolute inset-0 bg-black bg-opacity-85 flex items-center justify-center z-50">
                  <div className="text-center">
                    <div className="text-9xl font-bold text-white mb-6 animate-bounce">
                      {countdownNumber}
                    </div>
                    <div className="text-white text-2xl mb-8 font-semibold">
                      Recording starts in {countdownNumber}...
                    </div>
                    <Button
                      variant="outline"
                      onClick={cancelAutoRecording}
                      className="bg-white bg-opacity-20 text-white border-white hover:bg-white hover:bg-opacity-30 px-8 py-3"
                      data-testid="button-cancel-countdown"
                    >
                      Cancel Auto Record
                    </Button>
                  </div>
                </div>
              )}
              {selectedBackground !== 'none' && (
                <div className="absolute top-2 left-2 bg-purple-600 text-white px-2 py-1 rounded-md text-xs flex items-center">
                  <Image className="w-3 h-3 mr-1" />
                  Virtual BG
                </div>
              )}
              {!isVideoEnabled && (
                <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
                  <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-xl font-semibold">
                      {user?.firstName?.[0]}{user?.lastName?.[0]}
                    </span>
                  </div>
                </div>
              )}
              
              {/* Picture-in-Picture Camera when Screen Sharing */}
              {isScreenSharing && (
                <div className="absolute top-4 right-4 w-32 h-24 bg-black rounded-lg overflow-hidden border-2 border-white shadow-lg pip-window cursor-pointer">
                  <video
                    ref={pipVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover camera-video"
                  />
                  {/* Fallback when no camera stream */}
                  {!cameraStream && (
                    <div className="absolute inset-0 bg-gray-700 flex items-center justify-center">
                      <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-semibold">
                          {user?.firstName?.[0]}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-1 left-1 bg-black bg-opacity-60 text-white px-1 py-0.5 rounded text-xs">
                    You
                  </div>
                  {!isAudioEnabled && (
                    <div className="absolute top-1 right-1 bg-red-500 rounded-full p-0.5">
                      <MicOff className="w-2 h-2 text-white" />
                    </div>
                  )}
                </div>
              )}
              
              <div className="absolute bottom-2 left-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-sm">
                {isScreenSharing ? 'Screen Share' : 'You'}
              </div>
              {!isAudioEnabled && !isScreenSharing && (
                <div className="absolute top-2 right-2 bg-red-500 rounded-full p-1">
                  <MicOff className="w-3 h-3 text-white" />
                </div>
              )}
            </CardContent>
          </Card>
        )}
        
          {/* Remote Participants */}
          {Array.from(participants.entries()).map(([userId, participant]) =>
          audioOnly ? (
            <div key={userId} className="text-center mt-4">
              <div className="bg-gray-700 rounded-full p-6 w-24 h-24 mx-auto mb-2 flex items-center justify-center">
                <span className="text-white text-2xl font-semibold">
                  {userId.slice(-2)}
                </span>
              </div>
              <div className="text-white">Participant {userId.slice(-4)}</div>
            </div>
          ) : (
            <Card key={userId} className="relative overflow-hidden bg-gray-900">
              <CardContent className="p-0 h-full">
                <video
                  ref={(ref) => {
                    if (ref && participant.stream) {
                      ref.srcObject = participant.stream;
                      remoteVideoRefs.current.set(userId, ref);
                    }
                  }}
                  autoPlay
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-sm">
                  Participant {userId.slice(-4)}
                </div>
              </CardContent>
            </Card>
          )
          )}
        </div>
      </div>
      
      {/* Controls - Fixed Bottom */}
      <div className="absolute bottom-0 left-0 right-0 bg-gray-900 p-4 z-10">
        <div className="flex items-center justify-center space-x-4">
          <Button
            variant={isAudioEnabled ? "secondary" : "destructive"}
            size="lg"
            onClick={toggleAudio}
            className="rounded-full w-12 h-12"
            data-testid="button-toggle-audio"
          >
            {isAudioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>
          
{!audioOnly && (
            <Button
              variant={isVideoEnabled ? "secondary" : "destructive"}
              size="lg"
              onClick={toggleVideo}
              className="rounded-full w-12 h-12"
              data-testid="button-toggle-video"
            >
              {isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            </Button>
          )}
          
{!audioOnly && (
            <Button
              variant={isScreenSharing || isContentSharing ? "default" : "secondary"}
              size="lg"
              onClick={handleScreenShare}
              className="rounded-full w-12 h-12"
              data-testid="button-screen-share"
              title={isContentSharing ? 'Stop content sharing' : 'Share content or screen'}
            >
              <Monitor className="w-5 h-5" />
            </Button>
          )}
          
          {/* Record Button */}
          <Button
            variant={isRecording ? "destructive" : "secondary"}
            size="lg"
            onClick={isRecording ? stopRecording : startRecording}
            className={`rounded-full w-12 h-12 ${isRecording ? 'animate-pulse' : ''}`}
            data-testid="button-record"
            disabled={isCountdownActive}
          >
            {isRecording ? <Square className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
          </Button>
          
          {/* Auto Record Button */}
          <Button
            variant={isCountdownActive ? "default" : "secondary"}
            size="lg"
            onClick={isCountdownActive ? cancelAutoRecording : startAutoRecording}
            className={`rounded-full w-12 h-12 ${isCountdownActive ? 'animate-pulse bg-orange-500 hover:bg-orange-600' : ''}`}
            data-testid="button-auto-record"
            disabled={isRecording}
            title={isCountdownActive ? 'Cancel countdown' : 'Auto record (3-2-1 countdown)'}
          >
            {isCountdownActive ? (
              <span className="text-lg font-bold">{countdownNumber}</span>
            ) : (
              <span className="text-xs font-bold">123</span>
            )}
          </Button>
          
          <Button
            variant="secondary"
            size="lg"
            onClick={() => setShowSettings(!showSettings)}
            className="rounded-full w-12 h-12"
            data-testid="button-call-settings"
          >
            <Settings className="w-5 h-5" />
          </Button>
          
          <Button
            variant="destructive"
            size="lg"
            onClick={endCall}
            className="rounded-full w-14 h-14 ml-8"
            data-testid="button-end-call"
          >
            <PhoneOff className="w-6 h-6" />
          </Button>
        </div>
      </div>
      
      {/* Content Sharing Input Dialog */}
      {showContentInput && (
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-white rounded-lg p-4 shadow-lg border border-gray-300 z-20 min-w-96">
          <div className="space-y-4">
            <h3 className="text-gray-800 font-medium text-center mb-4">Share Content</h3>
            
            <div className="space-y-3">
              <div className="flex gap-2 mb-3">
                <Button
                  variant={contentShareMode === 'interactive' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setContentShareMode('interactive')}
                  className="flex-1"
                  data-testid="button-interactive-mode"
                >
                  Interactive Web Page
                </Button>
                <Button
                  variant={contentShareMode === 'screen' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setContentShareMode('screen')}
                  className="flex-1"
                  data-testid="button-screen-mode"
                >
                  Screen Share
                </Button>
              </div>
              
              {contentShareMode === 'interactive' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Website URL
                    </label>
                    <input
                      type="url"
                      value={sharedContentUrl}
                      onChange={(e) => setSharedContentUrl(e.target.value)}
                      placeholder="https://example.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      data-testid="input-content-url"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleContentUrlSubmit}
                      disabled={!sharedContentUrl.trim()}
                      className="flex-1"
                      data-testid="button-start-content-share"
                    >
                      Share Interactive Content
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowContentInput(false)}
                      data-testid="button-cancel-content-share"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600 text-center">
                    Share your entire screen or a specific application window
                  </p>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        setShowContentInput(false);
                        shareScreen();
                      }}
                      className="flex-1"
                      data-testid="button-start-screen-share"
                    >
                      Start Screen Share
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowContentInput(false)}
                      data-testid="button-cancel-screen-share"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Settings Panel */}
      {showSettings && (
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-gray-800 rounded-lg p-4 shadow-lg border border-gray-600 z-20">
          <div className="space-y-4 min-w-64">
            <h3 className="text-white font-medium text-center mb-4">Call Settings</h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-white text-sm">Audio Quality</span>
                <select className="bg-gray-700 text-white rounded px-2 py-1 text-sm" data-testid="select-audio-quality">
                  <option value="auto">Auto</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              
              {!audioOnly && (
                <div className="flex items-center justify-between">
                  <span className="text-white text-sm">Video Quality</span>
                  <select className="bg-gray-700 text-white rounded px-2 py-1 text-sm" data-testid="select-video-quality">
                    <option value="auto">Auto</option>
                    <option value="720p">720p</option>
                    <option value="480p">480p</option>
                    <option value="360p">360p</option>
                  </select>
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-white text-sm">Noise Suppression</span>
                <button 
                  className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                  data-testid="button-noise-suppression"
                >
                  Enabled
                </button>
              </div>
              
              {!audioOnly && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-white text-sm flex items-center">
                      <Image className="w-4 h-4 mr-2" />
                      Virtual Background
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setSelectedBackground('none')}
                      className={`w-16 h-12 rounded border-2 flex items-center justify-center text-xs ${
                        selectedBackground === 'none' 
                          ? 'border-blue-500 bg-blue-500/20 text-blue-300' 
                          : 'border-gray-600 bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                      data-testid="background-none"
                    >
                      None
                    </button>
                    <button
                      onClick={() => setSelectedBackground('office')}
                      className={`w-16 h-12 rounded border-2 bg-gradient-to-b from-gray-500 to-gray-700 ${
                        selectedBackground === 'office' 
                          ? 'border-blue-500 ring-2 ring-blue-500/50' 
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                      data-testid="background-office"
                    >
                      <div className="text-xs text-white">Office</div>
                    </button>
                    <button
                      onClick={() => setSelectedBackground('nature')}
                      className={`w-16 h-12 rounded border-2 bg-gradient-to-b from-green-400 to-green-600 ${
                        selectedBackground === 'nature' 
                          ? 'border-blue-500 ring-2 ring-blue-500/50' 
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                      data-testid="background-nature"
                    >
                      <div className="text-xs text-white">Nature</div>
                    </button>
                    <button
                      onClick={() => setSelectedBackground('beach')}
                      className={`w-16 h-12 rounded border-2 bg-gradient-to-b from-blue-300 to-blue-600 ${
                        selectedBackground === 'beach' 
                          ? 'border-blue-500 ring-2 ring-blue-500/50' 
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                      data-testid="background-beach"
                    >
                      <div className="text-xs text-white">Beach</div>
                    </button>
                    <button
                      onClick={() => setSelectedBackground('city')}
                      className={`w-16 h-12 rounded border-2 bg-gradient-to-b from-gray-400 to-gray-800 ${
                        selectedBackground === 'city' 
                          ? 'border-blue-500 ring-2 ring-blue-500/50' 
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                      data-testid="background-city"
                    >
                      <div className="text-xs text-white">City</div>
                    </button>
                    <button
                      onClick={() => setSelectedBackground('space')}
                      className={`w-16 h-12 rounded border-2 bg-gradient-to-b from-purple-800 to-black ${
                        selectedBackground === 'space' 
                          ? 'border-blue-500 ring-2 ring-blue-500/50' 
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                      data-testid="background-space"
                    >
                      <div className="text-xs text-white">Space</div>
                    </button>
                    <button
                      onClick={() => document.getElementById('background-upload')?.click()}
                      className={`w-16 h-12 rounded border-2 flex items-center justify-center ${
                        selectedBackground === 'custom' 
                          ? 'border-blue-500 bg-blue-500/20' 
                          : 'border-gray-600 bg-gray-700 hover:bg-gray-600'
                      }`}
                      data-testid="background-custom"
                    >
                      <div className="flex flex-col items-center">
                        <Upload className="w-3 h-3 text-white mb-1" />
                        <div className="text-xs text-white">Custom</div>
                      </div>
                    </button>
                  </div>
                  <input
                    id="background-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleBackgroundUpload}
                    className="hidden"
                    data-testid="background-upload-input"
                  />
                  
                  {/* Avatar Mode Section */}
                  <div className="border-t border-gray-600 pt-3 mt-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-200 flex items-center gap-2">
                        <User className="w-4 h-4" />
                        Avatar Mode
                      </span>
                      <button
                        onClick={() => setIsAvatarMode(!isAvatarMode)}
                        className={`px-2 py-1 text-xs rounded ${
                          isAvatarMode 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                        }`}
                        data-testid="toggle-avatar-mode"
                      >
                        {isAvatarMode ? 'Exit' : 'Enable'}
                      </button>
                    </div>
                    
                    {isAvatarMode && (
                      <>
                        <div className="text-xs text-gray-400 mb-2">
                          Lip sync: {Math.round(lipSyncData * 100)}% active
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setSelectedAvatar('business')}
                            className={`px-2 py-1 text-xs rounded border ${
                              selectedAvatar === 'business' 
                                ? 'border-blue-500 bg-blue-500/20 text-blue-300' 
                                : 'border-gray-600 bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                            data-testid="avatar-business"
                          >
                            Business
                          </button>
                          <button
                            onClick={() => setSelectedAvatar('casual')}
                            className={`px-2 py-1 text-xs rounded border ${
                              selectedAvatar === 'casual' 
                                ? 'border-blue-500 bg-blue-500/20 text-blue-300' 
                                : 'border-gray-600 bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                            data-testid="avatar-casual"
                          >
                            Casual
                          </button>
                          <button
                            onClick={() => setSelectedAvatar('creative')}
                            className={`px-2 py-1 text-xs rounded border ${
                              selectedAvatar === 'creative' 
                                ? 'border-blue-500 bg-blue-500/20 text-blue-300' 
                                : 'border-gray-600 bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                            data-testid="avatar-creative"
                          >
                            Creative
                          </button>
                          <button
                            onClick={() => setSelectedAvatar('robot')}
                            className={`px-2 py-1 text-xs rounded border ${
                              selectedAvatar === 'robot' 
                                ? 'border-blue-500 bg-blue-500/20 text-blue-300' 
                                : 'border-gray-600 bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                            data-testid="avatar-robot"
                          >
                            Robot
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
              
              <div className="pt-2 border-t border-gray-600">
                <button 
                  onClick={() => setShowSettings(false)}
                  className="w-full bg-gray-600 text-white py-2 rounded hover:bg-gray-500 text-sm"
                  data-testid="button-close-settings"
                >
                  Close Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Background processing canvas (hidden) */}
      <canvas 
        ref={backgroundCanvasRef}
        className="hidden"
        width={640}
        height={480}
      />
      <img 
        ref={backgroundImageRef}
        className="hidden"
        alt="Background"
        crossOrigin="anonymous"
      />
    </div>
  );
}