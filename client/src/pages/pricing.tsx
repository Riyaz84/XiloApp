import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, Star, Calendar, Users, Shield, Video, Zap, Crown, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function Pricing() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'stripe' | 'paypal'>('stripe');

  // Check for payment parameter and auto-open payment dialog
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('payment') === 'true' && isAuthenticated) {
      setIsPaymentDialogOpen(true);
      // Clean up URL parameter
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, [isAuthenticated]);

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

  const planFeatures = [
    {
      icon: <Calendar className="w-5 h-5 text-blue-500" />,
      title: t('pricing.smartScheduling'),
      description: t('pricing.smartSchedulingDesc')
    },
    {
      icon: <Users className="w-5 h-5 text-green-500" />,
      title: t('pricing.advancedClientManagement'),
      description: t('pricing.advancedClientManagementDesc')
    },
    {
      icon: <Shield className="w-5 h-5 text-purple-500" />,
      title: t('pricing.enterpriseSecurity'),
      description: t('pricing.enterpriseSecurityDesc')
    },
    {
      icon: <Video className="w-5 h-5 text-red-500" />,
      title: t('pricing.videoConferencing'),
      description: t('pricing.videoConferencingDesc')
    },
    {
      icon: <Zap className="w-5 h-5 text-yellow-500" />,
      title: t('pricing.advancedAnalytics'),
      description: t('pricing.advancedAnalyticsDesc')
    }
  ];

  const handleUpgrade = () => {
    if (isAuthenticated) {
      // User is already logged in, open payment dialog directly
      setIsPaymentDialogOpen(true);
    } else {
      // User needs to login first, then redirect to payment
      window.location.href = '/login?upgrade=pro';
    }
  };

  const processStripePayment = async () => {
    try {
      toast({
        title: "Redirecting to Stripe",
        description: "Setting up your subscription...",
      });
      
      // This will be implemented once Stripe keys are provided
      const response = await fetch('/api/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        const data = await response.json();
        // Redirect to Stripe checkout or handle subscription
        window.location.href = data.checkoutUrl || '/dashboard';
      } else {
        throw new Error('Subscription creation failed');
      }
    } catch (error) {
      toast({
        title: "Payment Error",
        description: "Unable to process subscription. Please try again.",
        variant: "destructive"
      });
    }
  };

  const processPayPalPayment = async () => {
    try {
      toast({
        title: "Redirecting to PayPal",
        description: "Setting up your subscription...",
      });
      
      // This will be implemented once PayPal keys are provided
      const response = await fetch('/api/paypal/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        const data = await response.json();
        // Redirect to PayPal or handle subscription
        window.location.href = data.approvalUrl || '/dashboard';
      } else {
        throw new Error('PayPal subscription creation failed');
      }
    } catch (error) {
      toast({
        title: "Payment Error",
        description: "Unable to process PayPal subscription. Please try again.",
        variant: "destructive"
      });
    }
  };

  const currentPlan = user?.subscriptionStatus || 'free';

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
        <div className="text-center mb-12">
          <div className="inline-flex items-center space-x-2 bg-purple-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-6 py-3 mb-8">
            <Crown className="w-5 h-5 text-yellow-400" />
            <span className="text-sm font-medium">{t('pricing.premiumPlans')}</span>
          </div>
          <h1 className="text-6xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent">
            {t('pricing.chooseYourPlan')}
          </h1>
          <p className="text-xl lg:text-2xl text-slate-300 mb-4 max-w-3xl mx-auto leading-relaxed">
            {t('pricing.unlockPotential')}
          </p>
        </div>


        {/* Plan Comparison */}
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {/* Free Plan */}
          <Card className="relative bg-slate-800/50 backdrop-blur-sm border-slate-700/50 hover:bg-slate-800/70 transition-all duration-300">
            <CardHeader className="text-center pb-8">
              <CardTitle className="text-2xl font-bold text-white">{t('pricing.freePlan')}</CardTitle>
              <div className="mt-6 mb-4">
                <div className="flex items-baseline justify-center">
                  <span className="text-5xl font-extrabold text-white">$0</span>
                  <span className="text-xl font-medium text-slate-300 ml-2">/month</span>
                </div>
              </div>
              <p className="text-slate-300 mt-2">{t('pricing.perfectForGettingStarted')}</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-400 mr-3" />
                  <span className="text-slate-300">{t('pricing.basicMeetingScheduling')}</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-400 mr-3" />
                  <span className="text-slate-300">{t('pricing.upTo50Clients')}</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-400 mr-3" />
                  <span className="text-slate-300">{t('pricing.basicCalendarIntegration')}</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-400 mr-3" />
                  <span className="text-slate-300">{t('pricing.emailNotifications')}</span>
                </li>
              </ul>
              {currentPlan === 'free' && (
                <Badge className="mt-4 bg-slate-700 text-slate-200">{t('pricing.currentPlan')}</Badge>
              )}
            </CardContent>
          </Card>

          {/* Pro Plan */}
          <Card className="relative bg-slate-800/70 backdrop-blur-sm border-2 border-purple-500/50 shadow-2xl hover:shadow-purple-500/25 transition-all duration-300">
            <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
              <Badge className="bg-gradient-to-r from-purple-500 to-blue-500 text-white px-4 py-1">
                <Star className="w-4 h-4 mr-1" />
                {t('pricing.mostPopular')}
              </Badge>
            </div>
            <CardHeader className="text-center pb-8">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                {t('pricing.proPlan')}
              </CardTitle>
              <div className="mt-6 mb-4">
                <div className="flex items-baseline justify-center">
                  <span className="text-5xl font-extrabold text-white">$29</span>
                  <span className="text-xl font-medium text-slate-300 ml-2">{t('pricing.perMonth')}</span>
                </div>
                <div className="mt-2">
                  <span className="inline-block bg-green-500/20 text-green-400 text-sm font-medium px-3 py-1 rounded-full border border-green-500/30">
                    {t('pricing.saveVsCompetitors')}
                  </span>
                </div>
              </div>
              <p className="text-slate-300 mt-2">{t('pricing.everythingYouNeedToScale')}</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-400 mr-3" />
                  <span className="text-slate-300">{t('pricing.everythingInFree')}</span>
                </li>
                {planFeatures.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <div className="mr-3 mt-0.5">{feature.icon}</div>
                    <div>
                      <span className="font-semibold text-white">{feature.title}</span>
                      <p className="text-sm text-slate-300 mt-1">{feature.description}</p>
                    </div>
                  </li>
                ))}
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-400 mr-3" />
                  <span className="text-slate-300">{t('pricing.unlimitedClients')}</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-400 mr-3" />
                  <span className="text-slate-300">{t('pricing.prioritySupport')}</span>
                </li>
              </ul>
              
              {currentPlan === 'active' ? (
                <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">{t('pricing.currentPlan')}</Badge>
              ) : (
                <Button 
                  onClick={handleUpgrade}
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-semibold py-3 shadow-lg hover:shadow-purple-500/25 transition-all duration-200"
                  size="lg"
                  data-testid="button-upgrade-pro"
                >
                  {t('pricing.upgradeToPro')}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Feature Details */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-3xl p-12 mb-20">
          <h2 className="text-4xl font-bold text-center mb-12 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            {t('pricing.whatMakesZiloSpecial')}
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {planFeatures.slice(0, 3).map((feature, index) => (
              <div key={index} className="text-center group">
                <div className="flex justify-center mb-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    {feature.icon}
                  </div>
                </div>
                <h4 className="font-semibold text-white mb-4">{feature.title}</h4>
                <p className="text-slate-300 text-center leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-3xl p-12">
          <h2 className="text-4xl font-bold text-center mb-12 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
            {t('pricing.faq')}
          </h2>
          <div className="space-y-8 max-w-2xl mx-auto">
            <div className="group">
              <h4 className="font-semibold text-white mb-4 text-lg">{t('pricing.canICancelAnytime')}</h4>
              <p className="text-slate-300 leading-relaxed">{t('pricing.canICancelAnytimeAnswer')}</p>
            </div>
            <div className="group">
              <h4 className="font-semibold text-white mb-4 text-lg">{t('pricing.whatPaymentMethods')}</h4>
              <p className="text-slate-300 leading-relaxed">{t('pricing.whatPaymentMethodsAnswer')}</p>
            </div>
            <div className="group">
              <h4 className="font-semibold text-white mb-4 text-lg">{t('pricing.isDataSecure')}</h4>
              <p className="text-slate-300 leading-relaxed">{t('pricing.isDataSecureAnswer')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Method Selection Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="max-w-md bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">{t('pricing.choosePaymentMethod')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-slate-300">{t('pricing.selectPreferredPayment')}</p>
            
            <Tabs value={selectedPaymentMethod} onValueChange={(value) => setSelectedPaymentMethod(value as 'stripe' | 'paypal')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="stripe" data-testid="tab-stripe">
                  {t('pricing.creditCard')}
                </TabsTrigger>
                <TabsTrigger value="paypal" data-testid="tab-paypal">
                  {t('pricing.paypal')}
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="stripe" className="space-y-4">
                <div className="text-center py-4">
                  <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none">
                      <path d="M3 10h18v4H3v-4z" fill="#6366f1"/>
                      <path d="M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z" stroke="#6366f1" strokeWidth="2" fill="none"/>
                    </svg>
                  </div>
                  <h4 className="font-semibold mb-2">{t('pricing.secureCardPayment')}</h4>
                  <p className="text-sm text-gray-600">{t('pricing.paySecurelyWithCard')}</p>
                </div>
                <Button 
                  onClick={processStripePayment} 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  data-testid="button-pay-stripe"
                >
                  {t('pricing.continueWithStripe')}
                </Button>
              </TabsContent>
              
              <TabsContent value="paypal" className="space-y-4">
                <div className="text-center py-4">
                  <div className="w-16 h-16 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="#fbbf24">
                      <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944 2.79A.859.859 0 0 1 5.790 2h8.263c.734 0 1.434.155 2.029.428.539.25.1004.627 1.317 1.142.44.183.821.401 1.142.663.44.359.738.854.738 1.142v.001c0 .428-.185.919-.519 1.405-.334.486-.803.951-1.332 1.364-.529.413-1.117.765-1.742 1.034-.625.27-1.278.452-1.929.452H9.648a.859.859 0 0 0-.846.691l-.804 5.09H6.273a.641.641 0 0 1-.633-.74l.436-2.76z"/>
                    </svg>
                  </div>
                  <h4 className="font-semibold mb-2">{t('pricing.paypalPayment')}</h4>
                  <p className="text-sm text-gray-600">{t('pricing.payWithPaypalAccount')}</p>
                </div>
                <Button 
                  onClick={processPayPalPayment} 
                  className="w-full bg-yellow-500 hover:bg-yellow-600 text-gray-900"
                  data-testid="button-pay-paypal"
                >
                  {t('pricing.continueWithPaypal')}
                </Button>
              </TabsContent>
            </Tabs>
            
            <div className="text-xs text-slate-400 text-center">
              {t('pricing.securePaymentProcessing')}
            </div>
          </div>
        </DialogContent>
      </Dialog>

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