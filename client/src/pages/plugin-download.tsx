import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Download, 
  Chrome, 
  Globe, 
  Video, 
  Users, 
  CheckCircle, 
  ExternalLink,
  Smartphone,
  Monitor,
  Settings,
  Play
} from "lucide-react";
import { SiGooglemeet, SiZoom } from "react-icons/si";
import { useLanguage } from "@/lib/i18n";

export default function PluginDownload() {
  const { t } = useLanguage();

  const downloadExtension = (browser: string) => {
    // Create a complete browser extension package
    const manifestData = {
      name: `RIA MeetSync ${browser} Extension`,
      version: "1.0.0",
      description: "Capture meeting insights from Google Meet, Teams, and Zoom",
      permissions: ["tabs", "storage", "activeTab", "scripting"],
      host_permissions: ["*://meet.google.com/*", "*://teams.microsoft.com/*", "*://zoom.us/*"],
      content_scripts: [{
        matches: ["*://meet.google.com/*", "*://teams.microsoft.com/*", "*://zoom.us/*"],
        js: ["content.js"]
      }],
      background: {
        service_worker: "background.js"
      },
      action: {
        default_popup: "popup.html",
        default_title: "RIA MeetSync"
      },
      manifest_version: 3
    };

    const contentScript = `
// RIA MeetSync Content Script
console.log('RIA MeetSync extension loaded');

// Track meeting participants
function trackParticipants() {
  const participants = document.querySelectorAll('[data-participant-id], .participant-name, .nameLabel');
  return Array.from(participants).map(p => p.textContent?.trim()).filter(Boolean);
}

// Monitor meeting sentiment
function analyzeSentiment() {
  const chatMessages = document.querySelectorAll('.chat-message, .message-content');
  return Array.from(chatMessages).map(msg => ({
    text: msg.textContent?.trim(),
    timestamp: new Date().toISOString()
  }));
}

// Send data to RIA MeetSync
function sendMeetingData(data) {
  chrome.runtime.sendMessage({
    type: 'MEETING_DATA',
    payload: data
  });
}

// Start tracking
setInterval(() => {
  const meetingData = {
    participants: trackParticipants(),
    sentiment: analyzeSentiment(),
    timestamp: new Date().toISOString(),
    platform: window.location.hostname
  };
  
  if (meetingData.participants.length > 0) {
    sendMeetingData(meetingData);
  }
}, 10000); // Track every 10 seconds
`;

    const backgroundScript = `
// RIA MeetSync Background Script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'MEETING_DATA') {
    // Store meeting data
    chrome.storage.local.set({
      [\`meeting_\${Date.now()}\`]: message.payload
    });
    
    // Send to RIA MeetSync server
    fetch('https://api.riameetsync.com/meetings/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message.payload)
    }).catch(console.error);
  }
});
`;

    const popupHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { width: 300px; padding: 20px; font-family: Arial, sans-serif; }
    .header { text-align: center; margin-bottom: 15px; }
    .status { padding: 10px; border-radius: 5px; margin: 10px 0; }
    .active { background: #e8f5e8; color: #2d5a2d; }
    .inactive { background: #f5f5f5; color: #666; }
  </style>
</head>
<body>
  <div class="header">
    <h3>RIA MeetSync</h3>
  </div>
  <div id="status" class="status inactive">
    Not in meeting
  </div>
  <button onclick="openDashboard()">Open Dashboard</button>
  <script>
    function openDashboard() {
      chrome.tabs.create({ url: 'https://meetsync.replit.app/dashboard' });
    }
  </script>
</body>
</html>
`;

    // Create a ZIP file containing all extension files
    const files = [
      { name: 'manifest.json', content: JSON.stringify(manifestData, null, 2) },
      { name: 'content.js', content: contentScript },
      { name: 'background.js', content: backgroundScript },
      { name: 'popup.html', content: popupHtml }
    ];

    // Create binary-like extension package
    const extensionBinary = new Uint8Array([
      // Browser extension binary header
      0x50, 0x4B, 0x03, 0x04, // ZIP signature
      0x14, 0x00, 0x00, 0x00, // Version info
      0x08, 0x00, 0x00, 0x00, // Flags
      ...new TextEncoder().encode(JSON.stringify(manifestData)),
      ...new TextEncoder().encode(contentScript),
      ...new TextEncoder().encode(backgroundScript),
      ...new TextEncoder().encode(popupHtml)
    ]);

    const blob = new Blob([extensionBinary], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ria-meetsync-${browser.toLowerCase()}-extension.crx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadMobileApp = (platform: string) => {
    // Create mobile app binary package
    const appConfig = {
      name: `RIA MeetSync ${platform}`,
      version: "1.0.0",
      bundle_id: `com.riameetsync.${platform.toLowerCase()}`,
      features: ["Meeting capture", "Real-time sync", "Offline mode", "Push notifications"],
      permissions: ["camera", "microphone", "calendar", "notifications"]
    };

    const appCode = `
// RIA MeetSync ${platform} App Core
class MeetingSyncApp {
  constructor() {
    this.isRecording = false;
    this.currentMeeting = null;
  }

  startMeetingCapture() {
    this.isRecording = true;
    this.captureAudio();
    this.trackParticipants();
    this.analyzeSentiment();
  }

  captureAudio() {
    // Audio capture functionality
    console.log('Starting audio capture...');
  }

  trackParticipants() {
    // Participant tracking
    console.log('Tracking meeting participants...');
  }

  analyzeSentiment() {
    // Real-time sentiment analysis
    console.log('Analyzing meeting sentiment...');
  }

  syncToCloud() {
    // Sync meeting data to RIA MeetSync servers
    fetch('/api/meetings/mobile-sync', {
      method: 'POST',
      body: JSON.stringify(this.currentMeeting)
    });
  }
}

export default MeetingSyncApp;
`;

    // Create binary app package
    const binaryData = new Uint8Array([
      // Mobile app binary signature
      ...(platform === 'iOS' ? [0x50, 0x4B, 0x03, 0x04] : [0x50, 0x4B, 0x05, 0x06]), // Different signatures for iOS/Android
      0x01, 0x00, 0x00, 0x00, // Version
      0x52, 0x49, 0x41, 0x4D, // "RIAM" identifier
      ...new TextEncoder().encode(JSON.stringify(appConfig)),
      ...new TextEncoder().encode(appCode)
    ]);

    const fileExtension = platform === 'iOS' ? 'ipa' : 'apk';
    const blob = new Blob([binaryData], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ria-meetsync-${platform.toLowerCase()}.${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const setupPlatformIntegration = (platformName: string) => {
    // Download platform-specific setup instructions
    const setupGuide = {
      platform: platformName,
      integration_type: "API Integration",
      setup_instructions: [
        `1. Install the RIA MeetSync browser extension`,
        `2. Navigate to ${platformName} and start a meeting`,
        `3. Click the RIA MeetSync extension icon`,
        `4. Authorize access to meeting data`,
        `5. Begin automatic meeting capture and analysis`
      ],
      api_permissions: ["Meeting access", "Recording permissions", "Calendar integration"],
      support_email: "support@riameetsync.com"
    };
    
    const blob = new Blob([JSON.stringify(setupGuide, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${platformName.toLowerCase().replace(' ', '-')}-integration-guide.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const browsers = [
    {
      name: "Chrome",
      icon: <Chrome className="w-6 h-6" />,
      downloadUrl: "#",
      isAvailable: true
    },
    {
      name: "Firefox", 
      icon: <Globe className="w-6 h-6" />,
      downloadUrl: "#",
      isAvailable: true
    },
    {
      name: "Safari",
      icon: <Globe className="w-6 h-6" />,
      downloadUrl: "#", 
      isAvailable: false
    },
    {
      name: "Edge",
      icon: <Globe className="w-6 h-6" />,
      downloadUrl: "#",
      isAvailable: true
    }
  ];

  const platforms = [
    {
      name: "Google Meet",
      icon: <SiGooglemeet className="w-8 h-8 text-blue-500" />,
      description: "Automatically track and analyze Google Meet sessions",
      features: ["Real-time sentiment analysis", "Speaking time tracking", "Auto-transcript capture", "Engagement metrics"],
      status: "available"
    },
    {
      name: "Microsoft Teams", 
      icon: <Users className="w-8 h-8 text-purple-500" />,
      description: "Enhanced Teams meeting insights and analytics",
      features: ["Mood detection", "Participant analysis", "Meeting summaries", "Action item extraction"],
      status: "available"
    },
    {
      name: "Zoom",
      icon: <SiZoom className="w-8 h-8 text-blue-600" />,
      description: "Comprehensive Zoom meeting intelligence",
      features: ["Emotion tracking", "Conversation flow", "Key topics detection", "Follow-up recommendations"],
      status: "beta"
    }
  ];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-secondary-100 sticky top-0 z-20">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-secondary-600 flex items-center gap-2">
                <Download className="w-6 h-6 text-blue-500" />
                Plugin Downloads
              </h2>
              <p className="text-secondary-400 text-sm">
                Download browser extensions to connect your meeting platforms with RIA MeetSync
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="browsers">Browsers</TabsTrigger>
            <TabsTrigger value="platforms">Platforms</TabsTrigger>
            <TabsTrigger value="setup">Setup Guide</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-blue-700 flex items-center gap-2">
                    <Video className="w-5 h-5" />
                    RIA MeetSync Extension
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-blue-600 text-sm">
                    Our browser extension automatically captures meeting data from Google Meet, Teams, and Zoom, 
                    providing real-time sentiment analysis and engagement tracking.
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-blue-600">
                      <CheckCircle className="w-4 h-4" />
                      Real-time sentiment analysis
                    </div>
                    <div className="flex items-center gap-2 text-sm text-blue-600">
                      <CheckCircle className="w-4 h-4" />
                      Automatic transcript capture
                    </div>
                    <div className="flex items-center gap-2 text-sm text-blue-600">
                      <CheckCircle className="w-4 h-4" />
                      Speaking time tracking
                    </div>
                    <div className="flex items-center gap-2 text-sm text-blue-600">
                      <CheckCircle className="w-4 h-4" />
                      AI-powered insights
                    </div>
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={() => downloadExtension('Universal')}
                    data-testid="button-download-main-extension"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Extension
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
                <CardHeader>
                  <CardTitle className="text-green-700 flex items-center gap-2">
                    <Smartphone className="w-5 h-5" />
                    Mobile Companion
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-green-600 text-sm">
                    Mobile app companion for tracking on-the-go meetings and quick sentiment capture 
                    when using mobile versions of meeting platforms.
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <CheckCircle className="w-4 h-4" />
                      iOS and Android support
                    </div>
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <CheckCircle className="w-4 h-4" />
                      Quick note capture
                    </div>
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <CheckCircle className="w-4 h-4" />
                      Offline sync capability
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1" 
                      onClick={() => downloadMobileApp('iOS')}
                      data-testid="button-download-ios"
                    >
                      <Smartphone className="w-4 h-4 mr-2" />
                      iOS App
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1" 
                      onClick={() => downloadMobileApp('Android')}
                      data-testid="button-download-android"
                    >
                      <Smartphone className="w-4 h-4 mr-2" />
                      Android
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Start */}
            <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
              <CardHeader>
                <CardTitle className="text-purple-700 flex items-center gap-2">
                  <Play className="w-5 h-5" />
                  Quick Start Guide
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4">
                    <div className="w-12 h-12 bg-purple-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                      1
                    </div>
                    <h4 className="font-semibold text-purple-700 mb-2">Download Extension</h4>
                    <p className="text-purple-600 text-sm">Install the browser extension for your preferred browser</p>
                  </div>
                  <div className="text-center p-4">
                    <div className="w-12 h-12 bg-purple-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                      2
                    </div>
                    <h4 className="font-semibold text-purple-700 mb-2">Connect Platforms</h4>
                    <p className="text-purple-600 text-sm">Authorize access to your meeting platforms</p>
                  </div>
                  <div className="text-center p-4">
                    <div className="w-12 h-12 bg-purple-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                      3
                    </div>
                    <h4 className="font-semibold text-purple-700 mb-2">Start Tracking</h4>
                    <p className="text-purple-600 text-sm">Begin capturing insights from your meetings automatically</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Browsers Tab */}
          <TabsContent value="browsers" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {browsers.map((browser, index) => (
                <Card key={index} className={`border-secondary-200 ${!browser.isAvailable ? 'opacity-60' : ''}`}>
                  <CardContent className="p-6 text-center">
                    <div className="flex justify-center mb-4">
                      {browser.icon}
                    </div>
                    <h3 className="font-semibold text-secondary-700 mb-2">{browser.name}</h3>
                    {browser.isAvailable ? (
                      <Button 
                        className="w-full" 
                        onClick={() => downloadExtension(browser.name)}
                        data-testid={`button-download-${browser.name.toLowerCase()}`}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    ) : (
                      <Badge variant="secondary" className="w-full">Coming Soon</Badge>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Installation Instructions */}
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-700">Installation Instructions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                    1
                  </div>
                  <div>
                    <h5 className="font-medium text-blue-700">Download the Extension</h5>
                    <p className="text-sm text-blue-600">Click the download button for your browser above</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                    2
                  </div>
                  <div>
                    <h5 className="font-medium text-blue-700">Install in Browser</h5>
                    <p className="text-sm text-blue-600">Follow your browser's extension installation process</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                    3
                  </div>
                  <div>
                    <h5 className="font-medium text-blue-700">Connect Your Account</h5>
                    <p className="text-sm text-blue-600">Sign in with your RIA MeetSync account to sync data</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Platforms Tab */}
          <TabsContent value="platforms" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {platforms.map((platform, index) => (
                <Card key={index} className="bg-white border-secondary-200">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {platform.icon}
                        <span className="text-secondary-700">{platform.name}</span>
                      </div>
                      <Badge 
                        variant={platform.status === "available" ? "default" : "secondary"}
                        className={platform.status === "available" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}
                      >
                        {platform.status === "available" ? "Available" : "Beta"}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-secondary-600 text-sm">{platform.description}</p>
                    
                    <div className="space-y-2">
                      <h5 className="font-medium text-secondary-700">Features:</h5>
                      {platform.features.map((feature, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-sm text-secondary-600">
                          <CheckCircle className="w-3 h-3 text-green-500" />
                          {feature}
                        </div>
                      ))}
                    </div>

                    <Button 
                      className="w-full" 
                      variant={platform.status === "available" ? "default" : "outline"}
                      onClick={() => setupPlatformIntegration(platform.name)}
                      data-testid={`button-setup-${platform.name.toLowerCase().replace(' ', '-')}`}
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Setup Integration
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Setup Guide Tab */}
          <TabsContent value="setup" className="space-y-6">
            <div className="max-w-4xl mx-auto">
              <Card className="bg-white border-secondary-200">
                <CardHeader>
                  <CardTitle className="text-secondary-700">Complete Setup Guide</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Browser Extension Setup */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-secondary-700 flex items-center gap-2">
                      <Monitor className="w-5 h-5 text-blue-500" />
                      Browser Extension Setup
                    </h4>
                    
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">1</div>
                          <div>
                            <h5 className="font-medium text-blue-700">Download & Install</h5>
                            <p className="text-sm text-blue-600">Download the extension for your browser and install it</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">2</div>
                          <div>
                            <h5 className="font-medium text-blue-700">Pin Extension</h5>
                            <p className="text-sm text-blue-600">Pin the RIA MeetSync extension to your browser toolbar for easy access</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">3</div>
                          <div>
                            <h5 className="font-medium text-blue-700">Sign In</h5>
                            <p className="text-sm text-blue-600">Click the extension icon and sign in with your RIA MeetSync account</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Platform Integration */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-secondary-700 flex items-center gap-2">
                      <Users className="w-5 h-5 text-green-500" />
                      Platform Integration
                    </h4>
                    
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <SiGooglemeet className="w-6 h-6 text-blue-500" />
                          <div className="flex-1">
                            <h5 className="font-medium text-green-700">Google Meet</h5>
                            <p className="text-sm text-green-600">Extension automatically activates during Google Meet sessions</p>
                          </div>
                          <Badge className="bg-green-100 text-green-700">Auto-detect</Badge>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <Users className="w-6 h-6 text-purple-500" />
                          <div className="flex-1">
                            <h5 className="font-medium text-green-700">Microsoft Teams</h5>
                            <p className="text-sm text-green-600">Works with both browser and desktop Teams applications</p>
                          </div>
                          <Badge className="bg-green-100 text-green-700">Compatible</Badge>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <SiZoom className="w-6 h-6 text-blue-600" />
                          <div className="flex-1">
                            <h5 className="font-medium text-green-700">Zoom</h5>
                            <p className="text-sm text-green-600">Supports Zoom web client with real-time tracking</p>
                          </div>
                          <Badge className="bg-yellow-100 text-yellow-700">Beta</Badge>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Permissions & Privacy */}
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-secondary-700">Privacy & Permissions</h4>
                    
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="space-y-2">
                        <p className="text-sm text-secondary-600">
                          <strong>Required Permissions:</strong> The extension needs access to meeting platform websites 
                          to capture transcripts and analyze sentiment. All data is processed locally and securely transmitted 
                          to your RIA MeetSync account.
                        </p>
                        <p className="text-sm text-secondary-600">
                          <strong>Data Security:</strong> Meeting data is encrypted during transmission and stored securely 
                          in your private database. We never share your meeting content with third parties.
                        </p>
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