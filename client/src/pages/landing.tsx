import { Button } from "@/components/ui/button";
import { Calendar, Users, BarChart3, Shield, ArrowRight, Star, CheckCircle, LogOut, Menu, X } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function Landing() {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      {
        await signOut();
        toast({
          title: t('auth.signedOut'),
          description: t('auth.signedOutSuccess'),
        });
      }
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('auth.signOutError'),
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
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-12">
        {/* Navigation */}
        <nav className="flex items-center justify-center mb-8 sm:mb-16 relative">
          {/* Logo - positioned absolutely to the left */}
          <div className="absolute left-0 flex items-center space-x-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-lg relative">
              <div className="grid grid-cols-2 gap-0.5 sm:gap-1">
                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-white rounded-full opacity-95"></div>
                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-white rounded-full opacity-95"></div>
                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-white rounded-full opacity-95"></div>
                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-white rounded-full opacity-95"></div>
              </div>
              <svg className="absolute w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 20 20">
                <path d="M4 4 L16 16 M16 4 L4 16" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                <path d="M4 4 L16 4 M4 16 L16 16" stroke="white" strokeWidth="1" opacity="0.6"/>
              </svg>
            </div>
            <span className="text-xl sm:text-2xl font-bold">Xilo</span>
          </div>

          {/* Centered Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-6">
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
              className="text-white hover:text-purple-200 transition-colors"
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
            <Button 
              onClick={() => window.location.href = '/contact'}
              variant="ghost"
              className="text-white hover:text-purple-200 transition-colors"
              data-testid="nav-contact"
            >
              Contact
            </Button>
          </div>

          {/* User Actions - positioned absolutely to the right */}
          <div className="absolute right-0 hidden lg:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <span className="text-white text-sm">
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

          {/* Mobile Hamburger Button */}
          <div className="lg:hidden">
            <Button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              variant="ghost"
              size="sm"
              className="text-white hover:text-purple-200 transition-colors"
              data-testid="mobile-menu-button"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </nav>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-sm">
            <div className="flex flex-col h-full">
              {/* Mobile Menu Header */}
              <div className="flex justify-between items-center p-6 border-b border-slate-700/50">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-lg relative">
                    <div className="grid grid-cols-2 gap-0.5">
                      <div className="w-1 h-1 bg-white rounded-full opacity-95"></div>
                      <div className="w-1 h-1 bg-white rounded-full opacity-95"></div>
                      <div className="w-1 h-1 bg-white rounded-full opacity-95"></div>
                      <div className="w-1 h-1 bg-white rounded-full opacity-95"></div>
                    </div>
                    <svg className="absolute w-4 h-4" viewBox="0 0 20 20">
                      <path d="M4 4 L16 16 M16 4 L4 16" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                      <path d="M4 4 L16 4 M4 16 L16 16" stroke="white" strokeWidth="1" opacity="0.6"/>
                    </svg>
                  </div>
                  <span className="text-xl font-bold text-white">Xilo</span>
                </div>
                <Button
                  onClick={() => setMobileMenuOpen(false)}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:text-purple-200 transition-colors"
                >
                  <X className="h-6 w-6" />
                </Button>
              </div>

              {/* Mobile Menu Items */}
              <div className="flex-1 px-6 py-8 space-y-6">
                <LanguageSwitcher />
                
                <Button 
                  onClick={() => {
                    window.location.href = '/product';
                    setMobileMenuOpen(false);
                  }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:text-purple-200 hover:bg-purple-500/20 transition-colors text-lg py-4"
                  data-testid="mobile-nav-product"
                >
                  {t('nav.product')}
                </Button>
                
                <Button 
                  onClick={() => {
                    window.location.href = '/use-cases';
                    setMobileMenuOpen(false);
                  }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:text-purple-200 hover:bg-purple-500/20 transition-colors text-lg py-4"
                  data-testid="mobile-nav-usecases"
                >
                  {t('nav.usecases')}
                </Button>
                
                <Button 
                  onClick={() => {
                    window.location.href = '/pricing';
                    setMobileMenuOpen(false);
                  }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:text-purple-200 hover:bg-purple-500/20 transition-colors text-lg py-4"
                  data-testid="mobile-nav-pricing"
                >
                  {t('nav.pricing')}
                </Button>
                
                <Button 
                  onClick={() => {
                    window.location.href = '/contact';
                    setMobileMenuOpen(false);
                  }}
                  variant="ghost"
                  className="w-full justify-start text-white hover:text-purple-200 hover:bg-purple-500/20 transition-colors text-lg py-4"
                  data-testid="mobile-nav-contact"
                >
                  Contact
                </Button>

                {isAuthenticated ? (
                  <div className="space-y-4 pt-6 border-t border-slate-700/50">
                    <p className="text-slate-300 text-sm px-4">
                      {t('nav.welcome')}, {user?.firstName || user?.email}!
                    </p>
                    <Button 
                      onClick={() => {
                        window.location.href = '/dashboard';
                        setMobileMenuOpen(false);
                      }}
                      className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-4 text-lg rounded-lg font-medium transition-all duration-200 shadow-lg"
                      data-testid="mobile-nav-dashboard"
                    >
                      {t('nav.dashboard')}
                    </Button>
                    <Button 
                      onClick={() => {
                        handleSignOut();
                        setMobileMenuOpen(false);
                      }}
                      variant="ghost"
                      className="w-full justify-start text-red-300 hover:text-red-200 hover:bg-red-500/20 transition-colors text-lg py-4"
                      data-testid="mobile-button-signout"
                    >
                      <LogOut className="w-5 h-5 mr-3" />
                      Logout
                    </Button>
                  </div>
                ) : (
                  <div className="pt-6 border-t border-slate-700/50">
                    <Button 
                      onClick={() => {
                        window.location.href = '/login';
                        setMobileMenuOpen(false);
                      }}
                      className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-4 text-lg rounded-lg font-medium transition-all duration-200 shadow-lg"
                      data-testid="mobile-nav-login"
                    >
                      {t('nav.signin')}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <div className="text-center mb-12 sm:mb-20 px-4">
          <div className="inline-flex items-center space-x-2 bg-purple-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-4 sm:px-6 py-2 sm:py-3 mb-6 sm:mb-8">
            <Star className="w-4 h-4 text-yellow-400" />
            <span className="text-xs sm:text-sm font-medium">{t('landing.enterpriseEdition')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 sm:mb-6 bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent leading-tight">
            {t('landing.title')}
          </h1>
          <p className="text-lg sm:text-xl lg:text-2xl text-slate-300 mb-3 sm:mb-4 max-w-3xl mx-auto leading-relaxed px-2">
            {t('landing.subtitle')}
          </p>
          <p className="text-base sm:text-lg text-slate-400 mb-8 sm:mb-12 max-w-2xl mx-auto px-2">
            {t('landing.description')}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center">
            <Button 
              onClick={() => window.location.href = isAuthenticated ? '/dashboard' : '/login'}
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 sm:px-12 py-3 sm:py-4 rounded-xl font-semibold text-base sm:text-lg transition-all duration-300 shadow-2xl hover:shadow-purple-500/25 transform hover:scale-105"
              data-testid="button-get-started"
            >
              {isAuthenticated ? t('landing.goToDashboard') : t('landing.getStarted')}
              <ArrowRight className="w-4 sm:w-5 h-4 sm:h-5 ml-2" />
            </Button>
            <Button 
              onClick={() => window.location.href = '/pricing'}
              variant="outline"
              size="lg"
              className="w-full sm:w-auto border-2 border-purple-400/50 text-purple-200 hover:bg-purple-500/20 px-8 sm:px-12 py-3 sm:py-4 rounded-xl font-semibold text-base sm:text-lg transition-all duration-300"
              data-testid="button-view-pricing"
            >
              {t('landing.viewPricing')}
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mb-12 sm:mb-20 px-4 sm:px-0">
          <div className="group bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 p-6 sm:p-8 rounded-2xl hover:bg-slate-800/70 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:scale-110 transition-transform duration-300 relative">
              <div className="grid grid-cols-2 gap-1">
                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full opacity-95"></div>
                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full opacity-95"></div>
                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full opacity-95"></div>
                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full opacity-95"></div>
              </div>
              <svg className="absolute w-6 h-6 sm:w-8 sm:h-8" viewBox="0 0 20 20">
                <path d="M4 4 L16 16 M16 4 L4 16" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                <path d="M4 4 L16 4 M4 16 L16 16" stroke="white" strokeWidth="1" opacity="0.6"/>
              </svg>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4 text-center">{t('features.smartScheduling')}</h3>
            <p className="text-slate-300 text-center leading-relaxed text-sm sm:text-base">
              {t('features.smartSchedulingDesc')}
            </p>
          </div>

          <div className="group bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 p-6 sm:p-8 rounded-2xl hover:bg-slate-800/70 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:scale-110 transition-transform duration-300">
              <Users className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4 text-center">{t('features.clientIntelligence')}</h3>
            <p className="text-slate-300 text-center leading-relaxed text-sm sm:text-base">
              {t('features.clientIntelligenceDesc')}
            </p>
          </div>

          <div className="group bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 p-6 sm:p-8 rounded-2xl hover:bg-slate-800/70 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/10">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 group-hover:scale-110 transition-transform duration-300">
              <BarChart3 className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-3 sm:mb-4 text-center">{t('features.growthAnalytics')}</h3>
            <p className="text-slate-300 text-center leading-relaxed text-sm sm:text-base">
              {t('features.growthAnalyticsDesc')}
            </p>
          </div>
        </div>

        {/* Enhanced Features Section */}
        <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-2xl sm:rounded-3xl p-6 sm:p-12 mb-12 sm:mb-20 mx-4 sm:mx-0">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-center mb-8 sm:mb-12 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            {t('landing.everythingYouNeed')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="text-center">
              <Shield className="w-10 h-10 sm:w-12 sm:h-12 text-purple-400 mx-auto mb-3 sm:mb-4" />
              <h4 className="font-semibold text-white mb-2 text-sm sm:text-base">{t('features.enterpriseSecurity')}</h4>
              <p className="text-slate-400 text-xs sm:text-sm">{t('features.enterpriseSecurityDesc')}</p>
            </div>
            <div className="text-center">
              <CheckCircle className="w-10 h-10 sm:w-12 sm:h-12 text-green-400 mx-auto mb-3 sm:mb-4" />
              <h4 className="font-semibold text-white mb-2 text-sm sm:text-base">{t('features.uptime')}</h4>
              <p className="text-slate-400 text-xs sm:text-sm">{t('features.uptimeDesc')}</p>
            </div>
            <div className="text-center">
              <Calendar className="w-10 h-10 sm:w-12 sm:h-12 text-blue-400 mx-auto mb-3 sm:mb-4" />
              <h4 className="font-semibold text-white mb-2 text-sm sm:text-base">{t('features.calendarSync')}</h4>
              <p className="text-slate-400 text-xs sm:text-sm">{t('features.calendarSyncDesc')}</p>
            </div>
            <div className="text-center">
              <BarChart3 className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-400 mx-auto mb-3 sm:mb-4" />
              <h4 className="font-semibold text-white mb-2 text-sm sm:text-base">{t('features.realTimeAnalytics')}</h4>
              <p className="text-slate-400 text-xs sm:text-sm">{t('features.realTimeAnalyticsDesc')}</p>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center px-4">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            {t('landing.readyToTransform')}
          </h2>
          <p className="text-lg sm:text-xl text-slate-300 mb-8 sm:mb-10 max-w-2xl mx-auto px-2">
            {t('landing.joinThousands')}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center">
            <Button 
              onClick={() => window.location.href = isAuthenticated ? '/dashboard' : '/login'}
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 sm:px-16 py-4 sm:py-6 rounded-2xl font-bold text-lg sm:text-xl transition-all duration-300 shadow-2xl hover:shadow-purple-500/30 transform hover:scale-105"
              data-testid="button-start-free"
            >
              {isAuthenticated ? t('landing.goToDashboard') : t('landing.startFreeTrial')}
              <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 ml-2 sm:ml-3" />
            </Button>
            <div className="flex flex-col text-center">
              <span className="text-slate-400 text-xs sm:text-sm mb-2">{t('landing.noCreditCard')}</span>
              <div className="flex items-center justify-center space-x-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-400 fill-current" />
                ))}
                <span className="text-slate-300 text-xs sm:text-sm ml-2">{t('landing.rating')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 mt-12 sm:mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="text-center text-slate-400">
            <div className="mb-3 sm:mb-4">
              <Link 
                href="/contact" 
                className="text-purple-400 hover:text-purple-300 transition-colors cursor-pointer underline hover:underline text-sm sm:text-base"
                data-testid="link-contact-footer"
              >
                Contact Us
              </Link>
            </div>
            <p className="text-xs sm:text-sm">&copy; 2025 Nexsys IA Consulting. All rights reserved.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}
