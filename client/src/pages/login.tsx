import { useState } from "react";
import { useLocation, Link } from "wouter";
import { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Calendar, Eye, EyeOff, Mail, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter both email and password",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const user = await signInWithEmail(email.trim(), password);
      
      toast({
        title: t('login.success'),
        description: t('login.signInSuccess'),
      });
      setLocation("/dashboard");
    } catch (error: any) {
      console.error("Email sign-in failed:", error);
      toast({
        title: t('login.signInFailed'),
        description: error?.message || "Invalid email or password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim() || !confirmPassword.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields",
        variant: "destructive"
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "Passwords do not match",
        variant: "destructive"
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Weak Password",
        description: "Password must be at least 6 characters long",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const user = await signUpWithEmail(email.trim(), password);
      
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
              userName: user.email?.split('@')[0] || 'User'
            }),
          });
        } catch (emailError) {
          console.warn('Welcome email failed to send:', emailError);
          // Don't block registration if email fails
        }
      }
      
      toast({
        title: "Account Created",
        description: "Successfully created your account!",
      });
      setLocation("/dashboard");
    } catch (error: any) {
      console.error("Email sign-up failed:", error);
      toast({
        title: "Registration Failed",
        description: error?.message || "Failed to create account",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword(email.trim());
      toast({
        title: "Reset Email Sent",
        description: "Check your email for password reset instructions",
      });
      setAuthMode('signin');
    } catch (error: any) {
      console.error("Password reset failed:", error);
      toast({
        title: "Reset Failed",
        description: error?.message || "Failed to send reset email",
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
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-xl flex items-center justify-center group-hover:shadow-lg group-hover:shadow-purple-500/25 transition-all duration-200 relative">
                <div className="grid grid-cols-2 gap-1">
                  <div className="w-2 h-2 bg-white rounded-full opacity-95"></div>
                  <div className="w-2 h-2 bg-white rounded-full opacity-95"></div>
                  <div className="w-2 h-2 bg-white rounded-full opacity-95"></div>
                  <div className="w-2 h-2 bg-white rounded-full opacity-95"></div>
                </div>
                <svg className="absolute w-6 h-6" viewBox="0 0 20 20">
                  <path d="M4 4 L16 16 M16 4 L4 16" stroke="white" strokeWidth="1.5" opacity="0.8"/>
                  <path d="M4 4 L16 4 M4 16 L16 16" stroke="white" strokeWidth="1" opacity="0.6"/>
                </svg>
              </div>
              <span className="text-3xl font-bold text-white group-hover:text-purple-200 transition-colors duration-200">Xilo</span>
            </Link>
            <CardTitle className="text-2xl font-semibold text-white leading-tight">{t('login.title')}</CardTitle>
            <CardDescription className="text-slate-200 text-base leading-relaxed mt-2">
              {t('login.subtitle')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Email/Password Authentication Forms */}
            {authMode === 'signin' && (
              <form onSubmit={handleEmailSignIn} className="space-y-4">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-white">Sign In to Your Account</h3>
                  <p className="text-slate-300 text-sm">Enter your credentials to access your dashboard</p>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-white">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="pl-10 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400"
                        required
                        data-testid="input-email"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-white">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="pl-10 pr-10 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400"
                        required
                        data-testid="input-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white"
                        data-testid="button-toggle-password"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
                
                <Button
                  type="submit"
                  disabled={isLoading}
                  size="lg"
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-4 text-base shadow-lg hover:shadow-purple-500/25 transition-all duration-200"
                  data-testid="button-email-signin"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin mr-3" />
                  ) : null}
                  Sign In
                </Button>
                
                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => setAuthMode('reset')}
                    className="text-purple-300 hover:text-purple-200 underline"
                    data-testid="button-forgot-password"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className="text-purple-300 hover:text-purple-200 underline"
                    data-testid="button-switch-to-signup"
                  >
                    Create account
                  </button>
                </div>
              </form>
            )}

            {authMode === 'signup' && (
              <form onSubmit={handleEmailSignUp} className="space-y-4">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-white">Create Your Account</h3>
                  <p className="text-slate-300 text-sm">Join Xilo to start managing your meetings</p>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-white">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <Input
                        id="signup-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="pl-10 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400"
                        required
                        data-testid="input-signup-email"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-white">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <Input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a password (min 6 characters)"
                        className="pl-10 pr-10 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400"
                        required
                        minLength={6}
                        data-testid="input-signup-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white"
                        data-testid="button-toggle-signup-password"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password" className="text-white">Confirm Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <Input
                        id="confirm-password"
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm your password"
                        className="pl-10 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400"
                        required
                        data-testid="input-confirm-password"
                      />
                    </div>
                  </div>
                </div>
                
                <Button
                  type="submit"
                  disabled={isLoading}
                  size="lg"
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-4 text-base shadow-lg hover:shadow-purple-500/25 transition-all duration-200"
                  data-testid="button-email-signup"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin mr-3" />
                  ) : null}
                  Create Account
                </Button>
                
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    className="text-purple-300 hover:text-purple-200 underline text-sm"
                    data-testid="button-switch-to-signin"
                  >
                    Already have an account? Sign in
                  </button>
                </div>
              </form>
            )}

            {authMode === 'reset' && (
              <form onSubmit={handlePasswordReset} className="space-y-4">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-white">Reset Your Password</h3>
                  <p className="text-slate-300 text-sm">Enter your email to receive reset instructions</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="reset-email" className="text-white">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="pl-10 bg-slate-800/50 border-slate-600 text-white placeholder:text-slate-400"
                      required
                      data-testid="input-reset-email"
                    />
                  </div>
                </div>
                
                <Button
                  type="submit"
                  disabled={isLoading}
                  size="lg"
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-4 text-base shadow-lg hover:shadow-purple-500/25 transition-all duration-200"
                  data-testid="button-reset-password"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin mr-3" />
                  ) : null}
                  Send Reset Email
                </Button>
                
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    className="text-purple-300 hover:text-purple-200 underline text-sm"
                    data-testid="button-back-to-signin"
                  >
                    Back to sign in
                  </button>
                </div>
              </form>
            )}
            
            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-600" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gradient-to-br from-slate-800/50 to-purple-900/30 text-slate-300">or</span>
              </div>
            </div>
            
            {/* Google Sign-In */}
            <Button
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              size="lg"
              variant="outline"
              className="w-full bg-white hover:bg-gray-50 text-gray-800 font-semibold py-4 text-base border-2 transition-all duration-200"
              data-testid="button-google-signin"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin mr-3" />
              ) : (
                <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              )}
              {t('login.continueWithGoogle')}
            </Button>
            
            <div className="text-center text-sm text-slate-300 leading-relaxed">
              {t('login.termsAgreement')}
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