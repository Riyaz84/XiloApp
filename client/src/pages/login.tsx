import { useState } from "react";
import { useLocation, Link } from "wouter";
import { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Calendar, Eye, EyeOff } from "lucide-react";
import ReCAPTCHA from "react-google-recaptcha";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

// Form schemas
const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signUpSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Password must be at least 6 characters"),
  recaptcha: z.string().min(1, "Please complete the CAPTCHA verification"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

type LoginForm = z.infer<typeof loginSchema>;
type SignUpForm = z.infer<typeof signUpSchema>;
type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [currentTab, setCurrentTab] = useState("login");
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const signUpForm = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      recaptcha: "",
    },
  });

  const forgotPasswordForm = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      await signInWithGoogle();
      toast({
        title: "Success",
        description: "Successfully signed in with Google",
      });
      setLocation("/dashboard");
    } catch (error: any) {
      console.error("Google sign-in failed:", error);
      toast({
        title: "Sign in failed",
        description: error?.message || "Failed to sign in with Google",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignIn = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      await signInWithEmail(data.email, data.password);
      toast({
        title: "Success",
        description: "Successfully signed in",
      });
      setLocation("/dashboard");
    } catch (error: any) {
      console.error("Email sign-in failed:", error);
      toast({
        title: "Sign in failed",
        description: error?.message || "Invalid email or password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignUp = async (data: SignUpForm) => {
    if (!recaptchaToken) {
      toast({
        title: t('login.captchaRequired'),
        description: t('login.captchaMessage'),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const user = await signUpWithEmail(data.email, data.password);
      
      // Send welcome email
      try {
        await fetch('/api/email/send-welcome', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userEmail: data.email,
            userName: user?.displayName || user?.email?.split('@')[0] || 'User'
          }),
        });
      } catch (emailError) {
        console.warn('Welcome email failed to send:', emailError);
        // Don't block registration if email fails
      }
      
      toast({
        title: "Success",
        description: "Account created successfully! You are now signed in.",
      });
      setLocation("/dashboard");
    } catch (error: any) {
      console.error("Email sign-up failed:", error);
      toast({
        title: "Sign up failed",
        description: error?.message || "Failed to create account",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (data: ForgotPasswordForm) => {
    setIsLoading(true);
    try {
      await resetPassword(data.email);
      
      // Note: Firebase handles the password reset email automatically
      // But we could also send a custom email via our SendGrid service
      // if we wanted more branded/customized reset emails
      
      toast({
        title: "Password reset sent",
        description: "Check your email for password reset instructions",
      });
      setCurrentTab("login");
    } catch (error: any) {
      console.error("Password reset failed:", error);
      toast({
        title: "Password reset failed",
        description: error?.message || "Failed to send password reset email",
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
            <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3 bg-slate-800/70 border border-slate-700/50">
                <TabsTrigger value="login" className="text-slate-200 font-medium data-[state=active]:bg-purple-600 data-[state=active]:text-white">{t('login.tabLogin')}</TabsTrigger>
                <TabsTrigger value="signup" className="text-slate-200 font-medium data-[state=active]:bg-purple-600 data-[state=active]:text-white">{t('login.tabSignUp')}</TabsTrigger>
                <TabsTrigger value="forgot" className="text-slate-200 font-medium data-[state=active]:bg-purple-600 data-[state=active]:text-white">{t('login.tabForgot')}</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="space-y-4">
                <form onSubmit={loginForm.handleSubmit(handleEmailSignIn)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email" className="text-white font-medium text-sm">{t('form.email')}</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder={t('login.emailPlaceholder')}
                      className="bg-slate-800/70 border-slate-600/50 text-white placeholder:text-slate-300 h-11 text-base focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...loginForm.register("email")}
                      data-testid="input-login-email"
                    />
                    {loginForm.formState.errors.email && (
                      <p className="text-red-300 text-sm font-medium">{loginForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="login-password" className="text-white font-medium text-sm">{t('form.password')}</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder={t('login.passwordPlaceholder')}
                        className="bg-slate-800/70 border-slate-600/50 text-white placeholder:text-slate-300 pr-10 h-11 text-base focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                        {...loginForm.register("password")}
                        data-testid="input-login-password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 text-slate-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-slate-400" />
                        )}
                      </Button>
                    </div>
                    {loginForm.formState.errors.password && (
                      <p className="text-red-300 text-sm font-medium">{loginForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold text-base h-11 shadow-lg"
                    data-testid="button-email-signin"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {t('login.signIn')}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="signup" className="space-y-4">
                <form onSubmit={signUpForm.handleSubmit(handleEmailSignUp)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-white">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder={t('login.emailPlaceholder')}
                      className="bg-slate-800/50 border-purple-500/30 text-white placeholder:text-slate-400"
                      {...signUpForm.register("email")}
                      data-testid="input-signup-email"
                    />
                    {signUpForm.formState.errors.email && (
                      <p className="text-red-400 text-sm">{signUpForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-white">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="Create a password"
                      className="bg-slate-800/50 border-purple-500/30 text-white placeholder:text-slate-400"
                      {...signUpForm.register("password")}
                      data-testid="input-signup-password"
                    />
                    {signUpForm.formState.errors.password && (
                      <p className="text-red-400 text-sm">{signUpForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password" className="text-white">Confirm Password</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      placeholder="Confirm your password"
                      className="bg-slate-800/50 border-purple-500/30 text-white placeholder:text-slate-400"
                      {...signUpForm.register("confirmPassword")}
                      data-testid="input-confirm-password"
                    />
                    {signUpForm.formState.errors.confirmPassword && (
                      <p className="text-red-400 text-sm">{signUpForm.formState.errors.confirmPassword.message}</p>
                    )}
                  </div>
                  
                  {/* reCAPTCHA */}
                  <div className="flex justify-center">
                    <ReCAPTCHA
                      sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY || ""}
                      theme="dark"
                      onChange={(token) => {
                        setRecaptchaToken(token);
                        signUpForm.setValue("recaptcha", token || "");
                      }}
                      onExpired={() => {
                        setRecaptchaToken(null);
                        signUpForm.setValue("recaptcha", "");
                      }}
                      data-testid="recaptcha-signup"
                    />
                  </div>
                  {signUpForm.formState.errors.recaptcha && (
                    <p className="text-red-400 text-sm text-center">{signUpForm.formState.errors.recaptcha.message}</p>
                  )}
                  
                  <Button
                    type="submit"
                    disabled={isLoading || !recaptchaToken}
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white disabled:opacity-50"
                    data-testid="button-email-signup"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {t('login.createAccount')}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="forgot" className="space-y-4">
                <form onSubmit={forgotPasswordForm.handleSubmit(handleForgotPassword)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="forgot-email" className="text-white">Email</Label>
                    <Input
                      id="forgot-email"
                      type="email"
                      placeholder={t('login.emailPlaceholder')}
                      className="bg-slate-800/50 border-purple-500/30 text-white placeholder:text-slate-400"
                      {...forgotPasswordForm.register("email")}
                      data-testid="input-forgot-email"
                    />
                    {forgotPasswordForm.formState.errors.email && (
                      <p className="text-red-400 text-sm">{forgotPasswordForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
                    data-testid="button-reset-password"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Send Reset Email
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-purple-500/30" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-slate-800/50 px-2 text-slate-400">Or continue with</span>
              </div>
            </div>
            
            <Button
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              variant="outline"
              className="w-full border-purple-500/30 bg-slate-800/50 text-white hover:bg-purple-500/20"
              data-testid="button-google-signin"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              )}
              {t('login.continueWithGoogle')}
            </Button>
            
            <div className="text-center text-sm text-slate-300 mt-6 leading-relaxed">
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