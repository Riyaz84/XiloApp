import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, Star, Calendar, Users, Shield, Video, Zap, Crown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Pricing() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'stripe' | 'paypal'>('stripe');

  const planFeatures = [
    {
      icon: <Calendar className="w-5 h-5 text-blue-500" />,
      title: "Smart Scheduling",
      description: "AI-powered scheduling optimization and automatic conflict resolution"
    },
    {
      icon: <Users className="w-5 h-5 text-green-500" />,
      title: "Advanced Client Management",
      description: "Comprehensive client profiles, interaction history, and relationship tracking"
    },
    {
      icon: <Shield className="w-5 h-5 text-purple-500" />,
      title: "Enterprise Security",
      description: "End-to-end encryption, compliance reporting, and advanced access controls"
    },
    {
      icon: <Video className="w-5 h-5 text-red-500" />,
      title: "Video Conferencing",
      description: "High-quality video calls with screen sharing and recording capabilities"
    },
    {
      icon: <Zap className="w-5 h-5 text-yellow-500" />,
      title: "Advanced Analytics",
      description: "Detailed insights, performance metrics, and custom reporting dashboards"
    }
  ];

  const handleUpgrade = () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please log in to upgrade your plan.",
        variant: "destructive"
      });
      return;
    }
    setIsPaymentDialogOpen(true);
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <Crown className="w-8 h-8 text-yellow-500 mr-2" />
            <h1 className="text-4xl font-bold text-gray-900">RIA MeetSync</h1>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Unlock the full potential of your client meetings with our premium features
          </p>
        </div>

        {/* Plan Comparison */}
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {/* Free Plan */}
          <Card className="relative border-gray-200">
            <CardHeader className="text-center pb-8">
              <CardTitle className="text-2xl font-bold text-gray-900">Free Plan</CardTitle>
              <div className="mt-6 mb-4">
                <div className="flex items-baseline justify-center">
                  <span className="text-5xl font-extrabold text-gray-900">$0</span>
                  <span className="text-xl font-medium text-gray-500 ml-2">/month</span>
                </div>
              </div>
              <p className="text-gray-600 mt-2">Perfect for getting started</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600">Basic meeting scheduling</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600">Up to 50 clients</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600">Basic calendar integration</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600">Email notifications</span>
                </li>
              </ul>
              {currentPlan === 'free' && (
                <Badge className="mt-4 bg-gray-100 text-gray-600">Current Plan</Badge>
              )}
            </CardContent>
          </Card>

          {/* Pro Plan */}
          <Card className="relative border-2 border-gradient-to-r from-blue-500 to-purple-600 shadow-xl">
            <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
              <Badge className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-1">
                <Star className="w-4 h-4 mr-1" />
                Most Popular
              </Badge>
            </div>
            <CardHeader className="text-center pb-8">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Pro Plan
              </CardTitle>
              <div className="mt-6 mb-4">
                <div className="flex items-baseline justify-center">
                  <span className="text-5xl font-extrabold text-gray-900">$29</span>
                  <span className="text-xl font-medium text-gray-500 ml-2">/month</span>
                </div>
                <div className="mt-2">
                  <span className="inline-block bg-green-100 text-green-800 text-sm font-medium px-3 py-1 rounded-full">
                    Save $120/year vs competitors
                  </span>
                </div>
              </div>
              <p className="text-gray-600 mt-2">Everything you need to scale</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600">Everything in Free</span>
                </li>
                {planFeatures.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <div className="mr-3 mt-0.5">{feature.icon}</div>
                    <div>
                      <span className="font-semibold text-gray-900">{feature.title}</span>
                      <p className="text-sm text-gray-600 mt-1">{feature.description}</p>
                    </div>
                  </li>
                ))}
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600">Unlimited clients</span>
                </li>
                <li className="flex items-center">
                  <Check className="w-5 h-5 text-green-500 mr-3" />
                  <span className="text-gray-600">Priority support</span>
                </li>
              </ul>
              
              {currentPlan === 'active' ? (
                <Badge className="bg-green-100 text-green-600">Current Plan</Badge>
              ) : (
                <Button 
                  onClick={handleUpgrade}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-3"
                  size="lg"
                  data-testid="button-upgrade-pro"
                >
                  Upgrade to Pro
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Feature Details */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-12">
          <h3 className="text-2xl font-bold text-center mb-8 text-gray-900">
            What Makes RIA MeetSync Special?
          </h3>
          <div className="grid md:grid-cols-3 gap-8">
            {planFeatures.slice(0, 3).map((feature, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                    {feature.icon}
                  </div>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">{feature.title}</h4>
                <p className="text-gray-600 text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-gray-50 rounded-xl p-8">
          <h3 className="text-2xl font-bold text-center mb-8 text-gray-900">
            Frequently Asked Questions
          </h3>
          <div className="space-y-6 max-w-2xl mx-auto">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Can I cancel anytime?</h4>
              <p className="text-gray-600">Yes, you can cancel your subscription at any time. Your access will continue until the end of your billing period.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">What payment methods do you accept?</h4>
              <p className="text-gray-600">We accept all major credit cards through Stripe and PayPal payments for your convenience.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Is my data secure?</h4>
              <p className="text-gray-600">Absolutely. We use enterprise-grade encryption and security measures to protect your data and client information.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Method Selection Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Choose Payment Method</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-gray-600">Select your preferred payment method for RIA MeetSync:</p>
            
            <Tabs value={selectedPaymentMethod} onValueChange={(value) => setSelectedPaymentMethod(value as 'stripe' | 'paypal')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="stripe" data-testid="tab-stripe">
                  Credit Card
                </TabsTrigger>
                <TabsTrigger value="paypal" data-testid="tab-paypal">
                  PayPal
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
                  <h4 className="font-semibold mb-2">Secure Card Payment</h4>
                  <p className="text-sm text-gray-600">Pay securely with your credit or debit card</p>
                </div>
                <Button 
                  onClick={processStripePayment} 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  data-testid="button-pay-stripe"
                >
                  Continue with Stripe
                </Button>
              </TabsContent>
              
              <TabsContent value="paypal" className="space-y-4">
                <div className="text-center py-4">
                  <div className="w-16 h-16 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="#fbbf24">
                      <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944 2.79A.859.859 0 0 1 5.790 2h8.263c.734 0 1.434.155 2.029.428.539.25.1004.627 1.317 1.142.44.183.821.401 1.142.663.44.359.738.854.738 1.142v.001c0 .428-.185.919-.519 1.405-.334.486-.803.951-1.332 1.364-.529.413-1.117.765-1.742 1.034-.625.27-1.278.452-1.929.452H9.648a.859.859 0 0 0-.846.691l-.804 5.09H6.273a.641.641 0 0 1-.633-.74l.436-2.76z"/>
                    </svg>
                  </div>
                  <h4 className="font-semibold mb-2">PayPal Payment</h4>
                  <p className="text-sm text-gray-600">Pay with your PayPal account or credit card</p>
                </div>
                <Button 
                  onClick={processPayPalPayment} 
                  className="w-full bg-yellow-500 hover:bg-yellow-600 text-gray-900"
                  data-testid="button-pay-paypal"
                >
                  Continue with PayPal
                </Button>
              </TabsContent>
            </Tabs>
            
            <div className="text-xs text-gray-500 text-center">
              Secure payment processing. Cancel anytime.
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}