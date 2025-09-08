import { useForm } from "react-hook-form";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertContactFormSchema, type InsertContactForm } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Phone, MessageSquare, HelpCircle, Building, User, Home, ArrowLeft } from "lucide-react";
import ReCAPTCHA from "react-google-recaptcha";
import { z } from "zod";
import { Link } from "wouter";
import { useLanguage } from "@/lib/i18n";

// Extended schema for client-side validation including captcha
const contactFormClientSchema = insertContactFormSchema.extend({
  captchaToken: z.string().min(1, "Please complete the captcha verification"),
});

type ContactFormData = z.infer<typeof contactFormClientSchema>;

export default function Contact() {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormClientSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
      phone: "",
      company: "",
      assistanceType: "general",
      priority: "medium",
      captchaToken: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: ContactFormData) => {
      return await apiRequest("POST", "/api/contact", data);
    },
    onSuccess: () => {
      toast({
        title: t("contact.successTitle"),
        description: t("contact.successMessage"),
      });
      form.reset();
      setRecaptchaToken(null);
    },
    onError: (error: any) => {
      toast({
        title: t("contact.errorTitle"),
        description: error.message || t("contact.errorMessage"),
        variant: "destructive",
      });
    },
  });

  const onRecaptchaChange = (token: string | null) => {
    setRecaptchaToken(token);
    form.setValue("captchaToken", token || "");
    if (token) {
      form.clearErrors("captchaToken");
    }
  };

  const onSubmit = (data: ContactFormData) => {
    if (!recaptchaToken) {
      form.setError("captchaToken", { message: t("contact.captchaError") });
      return;
    }
    mutation.mutate(data);
  };

  const assistanceTypes = [
    { value: "technical", label: t("contact.technical"), icon: HelpCircle },
    { value: "sales", label: t("contact.sales"), icon: Building },
    { value: "general", label: t("contact.general"), icon: MessageSquare },
    { value: "billing", label: t("contact.billing"), icon: Mail },
  ];

  const priorities = [
    { value: "low", label: t("contact.lowPriority") },
    { value: "medium", label: t("contact.mediumPriority") },
    { value: "high", label: t("contact.highPriority") },
    { value: "urgent", label: t("contact.urgent") },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(120,119,198,0.3),transparent_50%)]"></div>
      <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-purple-500/20 rounded-full filter blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-1/4 h-1/4 bg-blue-500/20 rounded-full filter blur-3xl"></div>
      
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-sm border-b border-white/20 sticky top-0 z-20 relative">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button 
                className="p-2 hover:bg-white/10 rounded-lg transition-colors lg:hidden"
                data-testid="button-panel-toggle"
                onClick={() => {
                  const sidebar = document.querySelector('aside');
                  if (sidebar) {
                    sidebar.classList.toggle('hidden');
                  }
                }}
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="flex items-center space-x-3">
                {/* Logo */}
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 via-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-lg relative">
                  <div className="grid grid-cols-2 gap-1">
                    <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                    <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                    <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                    <div className="w-1.5 h-1.5 bg-white rounded-full opacity-95"></div>
                  </div>
                  <svg className="absolute w-5 h-5" viewBox="0 0 20 20">
                    <path d="M2 10 L10 2 L18 10 L10 18 Z" fill="none" stroke="white" strokeWidth="0.5" opacity="0.3"/>
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{t("contact.title")}</h2>
                  <p className="text-white/70 text-sm">
                    {t("contact.subtitle")}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center">
              <Link href="/">
                <button className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/80 hover:text-white">
                  <Home className="w-5 h-5" />
                </button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6 relative z-10">
        <Card className="max-w-2xl mx-auto bg-white/10 backdrop-blur-sm border-white/20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-white">
              {t("contact.formTitle")}
            </CardTitle>
            <CardDescription className="text-white/70">
              {t("contact.formDescription")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Contact Information Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-white">
                        <User className="h-4 w-4" />
                        {t("contact.fullName")}
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder={t("contact.fullNamePlaceholder")} 
                          {...field}
                          data-testid="input-contact-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-white">
                        <Mail className="h-4 w-4" />
                        {t("contact.emailAddress")}
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder={t("contact.emailPlaceholder")} 
                          {...field}
                          data-testid="input-contact-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-white">
                        <Phone className="h-4 w-4" />
                        {t("contact.phoneNumber")}
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="tel" 
                          placeholder={t("contact.phonePlaceholder")} 
                          {...field}
                          value={field.value || ""}
                          data-testid="input-contact-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="company"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-white">
                        <Building className="h-4 w-4" />
                        {t("contact.company")}
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder={t("contact.companyPlaceholder")} 
                          {...field}
                          value={field.value || ""}
                          data-testid="input-contact-company"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Request Details Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <FormField
                  control={form.control}
                  name="assistanceType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white">{t("contact.assistanceType")}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-assistance-type">
                            <SelectValue placeholder={t("contact.selectAssistance")} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {assistanceTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              <div className="flex items-center gap-2">
                                <type.icon className="h-4 w-4" />
                                {type.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white">{t("contact.priorityLevel")}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-priority">
                            <SelectValue placeholder={t("contact.selectPriority")} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {priorities.map((priority) => (
                            <SelectItem key={priority.value} value={priority.value}>
                              {priority.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white">{t("contact.subject")}</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder={t("contact.subjectPlaceholder")} 
                        {...field}
                        data-testid="input-contact-subject"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white">{t("contact.message")}</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder={t("contact.messagePlaceholder")}
                        className="min-h-[120px]"
                        {...field}
                        data-testid="textarea-contact-message"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* reCAPTCHA */}
              <FormField
                control={form.control}
                name="captchaToken"
                render={() => (
                  <FormItem>
                    <FormLabel className="text-white">{t("contact.securityVerification")}</FormLabel>
                    <FormControl>
                      <div className="flex justify-center">
                        <ReCAPTCHA
                          sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                          onChange={onRecaptchaChange}
                          data-testid="recaptcha-verification"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-3 text-lg shadow-lg"
                disabled={mutation.isPending}
                data-testid="button-submit-contact"
              >
                {mutation.isPending ? t("contact.sending") : t("contact.sendMessage")}
              </Button>
            </form>
          </Form>

          {/* Contact Information */}
          <div className="mt-8 pt-6 border-t border-white/20">
            <h3 className="text-lg font-semibold text-white mb-4">{t("contact.otherWays")}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-white/80">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-purple-400" />
                <span>support@xilo.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-purple-400" />
                <span>+1 (555) 123-XILO</span>
              </div>
            </div>
            <p className="mt-3 text-xs text-white/60">
              {t("contact.responseTime")}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
    </div>
  );
}