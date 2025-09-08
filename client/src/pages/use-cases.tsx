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
      title: t('usecases.soloEntrepreneurs'),
      description: t('usecases.soloEntrepreneursDesc'),
      features: [
        t('usecases.scheduleClientConsultations'),
        t('usecases.trackProjectDiscussions'),
        t('usecases.automateFollowUpEmails'),
        t('usecases.manageClientRelationships')
      ],
      badge: t('usecases.mostPopular')
    },
    {
      icon: <GraduationCap className="w-8 h-8 text-blue-400" />,
      title: t('usecases.onlineSchools'),
      description: t('usecases.onlineSchoolsDesc'),
      features: [
        t('usecases.studentConsultationScheduling'),
        t('usecases.parentTeacherMeetings'),
        t('usecases.coursePlanningSessions'),
        t('usecases.academicProgressReviews')
      ],
      badge: null
    },
    {
      icon: <Building2 className="w-8 h-8 text-green-400" />,
      title: t('usecases.consultingFirms'),
      description: t('usecases.consultingFirmsDesc'),
      features: [
        t('usecases.multiClientProjectCoordination'),
        t('usecases.teamCollaborationTools'),
        t('usecases.clientPortalAccess'),
        t('usecases.advancedAnalyticsDashboard')
      ],
      badge: t('usecases.enterprise')
    },
    {
      icon: <UserCheck className="w-8 h-8 text-yellow-400" />,
      title: t('usecases.coaches'),
      description: t('usecases.coachesDesc'),
      features: [
        t('usecases.oneOnOneCoachingSessions'),
        t('usecases.progressTracking'),
        t('usecases.goalSettingMeetings'),
        t('usecases.automatedReminders')
      ],
      badge: null
    },
    {
      icon: <Users className="w-8 h-8 text-red-400" />,
      title: t('usecases.salesTeams'),
      description: t('usecases.salesTeamsDesc'),
      features: [
        t('usecases.leadQualificationCalls'),
        t('usecases.productDemonstrations'),
        t('usecases.followUpScheduling'),
        t('usecases.dealProgressionTracking')
      ],
      badge: null
    },
    {
      icon: <Calendar className="w-8 h-8 text-indigo-400" />,
      title: t('usecases.serviceProviders'),
      description: t('usecases.serviceProvidersDesc'),
      features: [
        t('usecases.appointmentBooking'),
        t('usecases.serviceDeliveryTracking'),
        t('usecases.clientCommunication'),
        t('usecases.billingIntegration')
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
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-lg relative">
              <div className="grid grid-cols-2 gap-0.5">
                <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
              </div>
              <svg className="absolute w-5 h-5" viewBox="0 0 20 20">
                <path d="M5 5 L15 15 M15 5 L5 15" stroke="white" strokeWidth="1.5" opacity="0.7"/>
                <path d="M5 5 L15 5 M5 15 L15 15" stroke="white" strokeWidth="1" opacity="0.5"/>
              </svg>
            </div>
            <span className="text-2xl font-bold">Xilo</span>
          </div>
          <div className="flex space-x-6 items-center">
            <LanguageSwitcher />
            <Button 
              onClick={() => window.location.href = '/product'}
              variant="ghost"
              className="text-white hover:text-purple-200 transition-colors"
              data-testid="nav-product"
            >
              {t('nav.product')}
            </Button>
            <Button 
              onClick={() => window.location.href = '/use-cases'}
              variant="ghost"
              className="text-purple-200 hover:text-white transition-colors"
              data-testid="nav-usecases"
            >
              {t('nav.usecases')}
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
            <span className="text-sm font-medium">{t('usecases.forEveryProfessional')}</span>
          </div>
          <h1 className="text-6xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
            {t('usecases.whoUsesZilo')}
          </h1>
          <p className="text-xl lg:text-2xl text-slate-300 mb-4 max-w-4xl mx-auto leading-relaxed">
            {t('usecases.discoverHow')}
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
            {t('usecases.readyToTransform')}
          </h2>
          <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
            {t('usecases.joinThousands')}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Button 
              onClick={() => window.location.href = isAuthenticated ? '/dashboard' : '/login'}
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-16 py-6 rounded-2xl font-bold text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/30 transform hover:scale-105"
              data-testid="button-get-started"
            >
              {isAuthenticated ? t('usecases.goToDashboard') : t('usecases.startFreeTrial')}
              <ArrowRight className="w-6 h-6 ml-3" />
            </Button>
            <Button 
              onClick={() => window.location.href = '/pricing'}
              variant="outline"
              size="lg"
              className="border-slate-600 text-white hover:bg-slate-800 px-12 py-6 rounded-2xl font-semibold text-lg transition-all duration-300"
              data-testid="button-view-pricing"
            >
              {t('usecases.viewPricing')}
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