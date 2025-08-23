import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-accent-50 flex items-center justify-center">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <div className="mb-8">
          <div className="w-20 h-20 bg-primary-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <i className="fas fa-calendar-check text-white text-3xl"></i>
          </div>
          <h1 className="text-5xl font-bold text-secondary-600 mb-4">MeetSync Pro</h1>
          <p className="text-xl text-secondary-500 mb-2">Enterprise Edition</p>
          <p className="text-lg text-secondary-400 max-w-2xl mx-auto">
            Professional client meeting management tool for startup founders with scheduling, 
            tracking, and enterprise security features
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-secondary-100">
            <div className="w-12 h-12 bg-primary-50 rounded-lg flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-calendar-alt text-primary-500 text-xl"></i>
            </div>
            <h3 className="font-semibold text-secondary-600 mb-2">Smart Scheduling</h3>
            <p className="text-secondary-400 text-sm">
              Intelligent meeting scheduling with calendar integration and automated reminders
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-secondary-100">
            <div className="w-12 h-12 bg-accent-50 rounded-lg flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-users text-accent-500 text-xl"></i>
            </div>
            <h3 className="font-semibold text-secondary-600 mb-2">Client Management</h3>
            <p className="text-secondary-400 text-sm">
              Comprehensive client database with meeting history and follow-up tracking
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-secondary-100">
            <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-shield-alt text-green-500 text-xl"></i>
            </div>
            <h3 className="font-semibold text-secondary-600 mb-2">Enterprise Security</h3>
            <p className="text-secondary-400 text-sm">
              SSO enabled with advanced encryption and enterprise-grade security features
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={() => window.location.href = '/api/login'}
              className="bg-primary-500 hover:bg-primary-600 text-white px-8 py-3 text-lg font-medium rounded-lg transition-colors"
              data-testid="button-login"
            >
              Sign In to Get Started
            </Button>
            <Button 
              onClick={() => window.location.href = '/pricing'}
              variant="outline"
              className="border-primary-500 text-primary-500 hover:bg-primary-50 px-8 py-3 text-lg font-medium rounded-lg transition-colors"
              data-testid="button-view-pricing"
            >
              View Pricing
            </Button>
          </div>
          <p className="text-sm text-secondary-400">
            Secure authentication powered by enterprise SSO
          </p>
        </div>
      </div>
    </div>
  );
}
