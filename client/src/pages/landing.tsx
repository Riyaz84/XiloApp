import { Button } from "@/components/ui/button";
import { Calendar, Users, BarChart3, Shield, ArrowRight, Star, CheckCircle, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export default function Landing() {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();

  const handleSignOut = async () => {
    try {
      await signOut();
      toast({
        title: "Signed Out",
        description: "You have been signed out successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      });
    }
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(120,119,198,0.3),transparent_50%)]"></div>
      <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-purple-500/20 rounded-full filter blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-1/4 h-1/4 bg-blue-500/20 rounded-full filter blur-3xl"></div>
      
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        {/* Navigation */}
        <nav className="flex justify-between items-center mb-16">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold">MeetSync Pro</span>
          </div>
          <div className="flex space-x-6 items-center">
            <Button 
              onClick={() => window.location.href = '/pricing'}
              variant="ghost"
              className="text-white hover:text-purple-200 transition-colors"
              data-testid="nav-pricing"
            >
              Pricing
            </Button>
            {isAuthenticated ? (
              <>
                <span className="text-white">
                  Welcome, {user?.firstName || user?.email}!
                </span>
                <Button 
                  onClick={() => window.location.href = '/dashboard'}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-all duration-200 shadow-lg"
                  data-testid="nav-dashboard"
                >
                  Dashboard
                </Button>
                <Button 
                  onClick={handleSignOut}
                  variant="ghost"
                  className="text-white hover:text-red-200 transition-colors"
                  data-testid="button-signout"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <Button 
                onClick={() => window.location.href = '/login'}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-all duration-200 shadow-lg"
                data-testid="nav-login"
              >
                Sign In
              </Button>
            )}
          </div>
        </nav>

        {/* Hero Section */}
        <div className="text-center mb-20">
          <div className="inline-flex items-center space-x-2 bg-purple-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-6 py-3 mb-8">
            <Star className="w-4 h-4 text-yellow-400" />
            <span className="text-sm font-medium">Enterprise Edition</span>
          </div>
          <h1 className="text-6xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
            Meet. Sync. Succeed.
          </h1>
          <p className="text-xl lg:text-2xl text-slate-300 mb-4 max-w-3xl mx-auto leading-relaxed">
            Transform your client relationships with intelligent meeting management designed for ambitious entrepreneurs
          </p>
          <p className="text-lg text-slate-400 mb-12 max-w-2xl mx-auto">
            Schedule smarter, track better, grow faster with enterprise-grade tools
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button 
              onClick={() => window.location.href = isAuthenticated ? '/dashboard' : '/login'}
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-12 py-4 rounded-xl font-semibold text-lg transition-all duration-300 shadow-2xl hover:shadow-purple-500/25 transform hover:scale-105"
              data-testid="button-get-started"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button 
              onClick={() => window.location.href = '/pricing'}
              variant="outline"
              size="lg"
              className="border-2 border-purple-400/50 text-purple-200 hover:bg-purple-500/20 px-12 py-4 rounded-xl font-semibold text-lg transition-all duration-300"
              data-testid="button-view-pricing"
            >
              View Pricing
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <div className="group bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 p-8 rounded-2xl hover:bg-slate-800/70 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
              <Calendar className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-4 text-center">Smart Scheduling</h3>
            <p className="text-slate-300 text-center leading-relaxed">
              AI-powered scheduling with automatic conflict detection, timezone management, and intelligent meeting suggestions
            </p>
          </div>

          <div className="group bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 p-8 rounded-2xl hover:bg-slate-800/70 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
              <Users className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-4 text-center">Client Intelligence</h3>
            <p className="text-slate-300 text-center leading-relaxed">
              Comprehensive client profiles with meeting history, preferences, and automated follow-up reminders
            </p>
          </div>

          <div className="group bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 p-8 rounded-2xl hover:bg-slate-800/70 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10">
            <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
              <BarChart3 className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-4 text-center">Growth Analytics</h3>
            <p className="text-slate-300 text-center leading-relaxed">
              Advanced insights and reporting to track client relationships, meeting effectiveness, and business growth
            </p>
          </div>
        </div>

        {/* Enhanced Features Section */}
        <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-3xl p-12 mb-20">
          <h2 className="text-4xl font-bold text-center mb-12 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            Everything You Need to Scale
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <Shield className="w-12 h-12 text-purple-400 mx-auto mb-4" />
              <h4 className="font-semibold text-white mb-2">Enterprise Security</h4>
              <p className="text-slate-400 text-sm">Bank-level encryption and compliance</p>
            </div>
            <div className="text-center">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
              <h4 className="font-semibold text-white mb-2">99.9% Uptime</h4>
              <p className="text-slate-400 text-sm">Reliable platform for critical meetings</p>
            </div>
            <div className="text-center">
              <Calendar className="w-12 h-12 text-blue-400 mx-auto mb-4" />
              <h4 className="font-semibold text-white mb-2">Calendar Sync</h4>
              <p className="text-slate-400 text-sm">Seamless integration with all calendars</p>
            </div>
            <div className="text-center">
              <BarChart3 className="w-12 h-12 text-indigo-400 mx-auto mb-4" />
              <h4 className="font-semibold text-white mb-2">Real-time Analytics</h4>
              <p className="text-slate-400 text-sm">Live insights and performance metrics</p>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <h2 className="text-4xl font-bold mb-6 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            Ready to Transform Your Meetings?
          </h2>
          <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
            Join thousands of entrepreneurs who've revolutionized their client relationships
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Button 
              onClick={() => window.location.href = isAuthenticated ? '/dashboard' : '/login'}
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-16 py-6 rounded-2xl font-bold text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/30 transform hover:scale-105"
              data-testid="button-start-free"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Start Free Trial'}
              <ArrowRight className="w-6 h-6 ml-3" />
            </Button>
            <div className="flex flex-col text-center">
              <span className="text-slate-400 text-sm mb-2">No credit card required</span>
              <div className="flex items-center justify-center space-x-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400 fill-current" />
                ))}
                <span className="text-slate-300 text-sm ml-2">4.9/5 from 2,000+ users</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
