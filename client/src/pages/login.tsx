import { useState } from "react";
import { useLocation, Link } from "wouter";
import { signInWithGoogle } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const user = await signInWithGoogle();
      
      // Send welcome email for new users
      if (user) {
        try {
          await fetch('/api/email/send-welcome', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userEmail: user.email,
              userName: user.displayName || user.email?.split('@')[0] || 'User'
            }),
          });
        } catch (emailError) {
          console.warn('Welcome email failed to send:', emailError);
          // Don't block login if email fails
        }
      }
      
      toast({
        title: t('login.success'),
        description: t('login.signInSuccess'),
      });
      setLocation("/dashboard");
    } catch (error: any) {
      console.error("Google sign-in failed:", error);
      toast({
        title: t('login.signInFailed'),
        description: error?.message || t('login.googleSignInError'),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(120,119,198,0.3),transparent_50%)]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,106,173,0.2),transparent_50%)]"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full filter blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/20 rounded-full filter blur-3xl"></div>
      
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      
      <div className="relative z-10 flex items-center justify-center min-h-screen p-4">
        <Card className="w-full max-w-md bg-gradient-to-br from-slate-800/50 to-purple-900/30 backdrop-blur-sm border border-purple-500/20">
          <CardHeader className="text-center">
            <Link href="/" className="flex items-center justify-center space-x-3 mb-6 cursor-pointer group transition-all duration-200 hover:scale-105">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl flex items-center justify-center group-hover:shadow-lg group-hover:shadow-purple-500/25 transition-all duration-200">
                <Calendar className="w-7 h-7 text-white" />
              </div>
              <span className="text-3xl font-bold text-white group-hover:text-purple-200 transition-colors duration-200">Zilo</span>
            </Link>
            <CardTitle className="text-2xl font-semibold text-white leading-tight">{t('login.title')}</CardTitle>
            <CardDescription className="text-slate-200 text-base leading-relaxed mt-2">
              {t('login.subtitle')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center space-y-6">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-white">{t('login.signInToGetStarted')}</h3>
                <p className="text-slate-300 text-sm">{t('login.accessYourDashboard')}</p>
              </div>
              
              <Button
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                size="lg"
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-4 text-base shadow-lg hover:shadow-purple-500/25 transition-all duration-200"
                data-testid="button-google-signin"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin mr-3" />
                ) : (
                  <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                )}
                {t('login.continueWithGoogle')}
              </Button>
              
              <div className="text-center text-sm text-slate-300 leading-relaxed">
                {t('login.termsAgreement')}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-purple-500/20 bg-gradient-to-r from-slate-900/80 to-purple-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <p className="text-slate-400 text-sm">
              © 2025 Nexsys IA Consulting. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}