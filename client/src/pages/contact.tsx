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

// Extended schema for client-side validation including captcha
const contactFormClientSchema = insertContactFormSchema.extend({
  captchaToken: z.string().min(1, "Please complete the captcha verification"),
});

type ContactFormData = z.infer<typeof contactFormClientSchema>;

export default function Contact() {
  const { toast } = useToast();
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
        title: "Message Sent Successfully!",
        description: "Thank you for contacting us. We'll get back to you within 24 hours.",
      });
      form.reset();
      setRecaptchaToken(null);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Message",
        description: error.message || "Please try again later.",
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
      form.setError("captchaToken", { message: "Please complete the captcha verification" });
      return;
    }
    mutation.mutate(data);
  };

  const assistanceTypes = [
    { value: "technical", label: "Technical Support", icon: HelpCircle },
    { value: "sales", label: "Sales Inquiry", icon: Building },
    { value: "general", label: "General Questions", icon: MessageSquare },
    { value: "billing", label: "Billing Support", icon: Mail },
  ];

  const priorities = [
    { value: "low", label: "Low Priority" },
    { value: "medium", label: "Medium Priority" },
    { value: "high", label: "High Priority" },
    { value: "urgent", label: "Urgent" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-4 sm:p-6 flex items-center justify-center">
      {/* Navigation Header */}
      <div className="absolute top-6 left-6 z-10">
        <Link href="/">
          <Button 
            variant="outline" 
            className="bg-white/90 backdrop-blur-sm border-white/20 text-gray-700 hover:bg-white hover:text-gray-900 shadow-lg"
            data-testid="button-home"
          >
            <Home className="w-4 h-4 mr-2" />
            Home
          </Button>
        </Link>
      </div>
      
      <Card className="w-full max-w-2xl bg-white/95 backdrop-blur-sm shadow-2xl border-0 mx-4 sm:mx-0 relative">
        <CardHeader className="text-center pb-6 sm:pb-8 px-4 sm:px-6 relative">
          <Link href="/dashboard">
            <Button 
              variant="ghost" 
              size="sm"
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
              data-testid="button-dashboard"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Dashboard
            </Button>
          </Link>
          <CardTitle className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
            Contact Xilo Support
          </CardTitle>
          <CardDescription className="text-base sm:text-lg text-gray-600">
            Need assistance? We're here to help! Fill out the form below and we'll get back to you promptly.
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Contact Information Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Full Name
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your full name" 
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
                      <FormLabel className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Email Address
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="your.email@example.com" 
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
                      <FormLabel className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        Phone Number (Optional)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="tel" 
                          placeholder="+1 (555) 123-4567" 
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
                      <FormLabel className="flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        Company (Optional)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Your company name" 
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
                      <FormLabel>Type of Assistance</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-assistance-type">
                            <SelectValue placeholder="Select assistance type" />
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
                      <FormLabel>Priority Level</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-priority">
                            <SelectValue placeholder="Select priority" />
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
                    <FormLabel>Subject</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Brief description of your request" 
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
                    <FormLabel>Message</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Please provide detailed information about your request..."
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
                    <FormLabel>Security Verification</FormLabel>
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
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 text-lg"
                disabled={mutation.isPending}
                data-testid="button-submit-contact"
              >
                {mutation.isPending ? "Sending Message..." : "Send Message"}
              </Button>
            </form>
          </Form>

          {/* Contact Information */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Other Ways to Reach Us</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-600" />
                <span>support@xilo.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-600" />
                <span>+1 (555) 123-XILO</span>
              </div>
            </div>
            <p className="mt-3 text-xs text-gray-500">
              We typically respond within 24 hours during business days (Monday-Friday, 9 AM - 6 PM EST).
              For urgent issues, please mark your request as "Urgent" priority.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}