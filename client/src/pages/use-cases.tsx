import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { Calendar, Users, Building2, GraduationCap, Briefcase, UserCheck, LogOut, ArrowRight, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function UseCases() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  const handleSignOut = async () => {
    try {
      await signOut();
      toast({
        title: t('auth.signedOut'),
        description: t('auth.signedOutSuccess'),
      });
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('auth.signOutError'),
        variant: "destructive",
      });
    }
  };

  const useCases = [
    {
      icon: <Briefcase className="w-8 h-8 text-purple-400" />,
      title: "Solo Entrepreneurs",
      description: "Perfect for freelancers and solopreneurs managing client meetings",
      features: [
        "Schedule client consultations",
        "Track project discussions",
        "Automate follow-up emails",
        "Manage client relationships"
      ],
      badge: "Most Popular"
    },
    {
      icon: <GraduationCap className="w-8 h-8 text-blue-400" />,
      title: "Online Schools & Educators",
      description: "Streamline student meetings and educational consultations",
      features: [
        "Student consultation scheduling",
        "Parent-teacher meetings",
        "Course planning sessions",
        "Academic progress reviews"
      ],
      badge: null
    },
    {
      icon: <Building2 className="w-8 h-8 text-green-400" />,
      title: "Consulting Firms",
      description: "Enterprise-grade meeting management for consulting teams",
      features: [
        "Multi-client project coordination",
        "Team collaboration tools",
        "Client portal access",
        "Advanced analytics dashboard"
      ],
      badge: "Enterprise"
    },
    {
      icon: <UserCheck className="w-8 h-8 text-yellow-400" />,
      title: "Coaches & Mentors",
      description: "Organize coaching sessions and mentorship programs",
      features: [
        "1-on-1 coaching sessions",
        "Progress tracking",
        "Goal setting meetings",
        "Automated reminders"
      ],
      badge: null
    },
    {
      icon: <Users className="w-8 h-8 text-red-400" />,
      title: "Sales Teams",
      description: "Optimize sales meetings and client interactions",
      features: [
        "Lead qualification calls",
        "Product demonstrations",
        "Follow-up scheduling",
        "Deal progression tracking"
      ],
      badge: null
    },
    {
      icon: <Calendar className="w-8 h-8 text-indigo-400" />,
      title: "Service Providers",
      description: "Professional services scheduling and client management",
      features: [
        "Appointment booking",
        "Service delivery tracking",
        "Client communication",
        "Billing integration"
      ],
      badge: null
    }
  ];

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
            <span className="text-2xl font-bold">Zilo</span>
          </div>
          <div className="flex space-x-6 items-center">
            <LanguageSwitcher />
            <Button 
              onClick={() => window.location.href = '/product'}
              variant="ghost"
              className="text-white hover:text-purple-200 transition-colors"
              data-testid="nav-product"
            >
              Product
            </Button>
            <Button 
              onClick={() => window.location.href = '/use-cases'}
              variant="ghost"
              className="text-purple-200 hover:text-white transition-colors"
              data-testid="nav-usecases"
            >
              Use Cases
            </Button>
            <Button 
              onClick={() => window.location.href = '/pricing'}
              variant="ghost"
              className="text-white hover:text-purple-200 transition-colors"
              data-testid="nav-pricing"
            >
              {t('nav.pricing')}
            </Button>
            {isAuthenticated ? (
              <>
                <span className="text-white">
                  {t('nav.welcome')}, {user?.firstName || user?.email}!
                </span>
                <Button 
                  onClick={() => window.location.href = '/dashboard'}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-all duration-200 shadow-lg"
                  data-testid="nav-dashboard"
                >
                  {t('nav.dashboard')}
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
                {t('nav.signin')}
              </Button>
            )}
          </div>
        </nav>

        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-2 bg-purple-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-6 py-3 mb-8">
            <Users className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-medium">For Every Professional</span>
          </div>
          <h1 className="text-6xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
            Who Uses Zilo?
          </h1>
          <p className="text-xl lg:text-2xl text-slate-300 mb-4 max-w-4xl mx-auto leading-relaxed">
            Discover how professionals across industries are transforming their client meetings with Zilo's powerful features.
          </p>
        </div>

        {/* Use Cases Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          {useCases.map((useCase, index) => (
            <Card key={index} className="relative bg-slate-800/50 backdrop-blur-sm border-slate-700/50 hover:bg-slate-800/70 transition-all duration-300 group">
              {useCase.badge && (
                <div className="absolute -top-3 right-4">
                  <Badge className="bg-gradient-to-r from-purple-500 to-blue-500 text-white">
                    {useCase.badge}
                  </Badge>
                </div>
              )}
              <CardHeader className="text-center pb-6">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    {useCase.icon}
                  </div>
                </div>
                <CardTitle className="text-xl font-bold text-white mb-3">
                  {useCase.title}
                </CardTitle>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {useCase.description}
                </p>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {useCase.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center">
                      <CheckCircle className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" />
                      <span className="text-slate-300 text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* CTA Section */}
        <div className="text-center bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-3xl p-12">
          <h2 className="text-4xl font-bold mb-6 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            Ready to Transform Your Meetings?
          </h2>
          <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
            Join thousands of professionals who have already streamlined their client interactions with Zilo.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Button 
              onClick={() => window.location.href = isAuthenticated ? '/dashboard' : '/login'}
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-16 py-6 rounded-2xl font-bold text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/30 transform hover:scale-105"
              data-testid="button-get-started"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Start Free Trial'}
              <ArrowRight className="w-6 h-6 ml-3" />
            </Button>
            <Button 
              onClick={() => window.location.href = '/pricing'}
              variant="outline"
              size="lg"
              className="border-slate-600 text-white hover:bg-slate-800 px-12 py-6 rounded-2xl font-semibold text-lg transition-all duration-300"
              data-testid="button-view-pricing"
            >
              View Pricing
            </Button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="text-center text-slate-400">
            <p>&copy; 2025 Nexsys IA Consulting. All rights reserved.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}