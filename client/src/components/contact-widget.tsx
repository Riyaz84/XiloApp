import { useState } from "react";
import { useForm } from "react-hook-form";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Mail, MessageSquare, HelpCircle, Building, User, Phone, Send, X } from "lucide-react";
import { Link } from "wouter";
import { z } from "zod";

// Simplified schema without captcha for quick contact
const quickContactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  subject: z.string().min(5, "Subject must be at least 5 characters"),
  message: z.string().min(10, "Message must be at least 10 characters"),
  assistanceType: z.enum(["technical", "sales", "general", "billing"]).default("general"),
});

type QuickContactData = z.infer<typeof quickContactSchema>;

interface ContactWidgetProps {
  trigger?: React.ReactNode;
  className?: string;
}

export function ContactWidget({ trigger, className = "" }: ContactWidgetProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<QuickContactData>({
    resolver: zodResolver(quickContactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
      assistanceType: "general",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: QuickContactData) => {
      // Convert to the full contact form format
      const fullData = {
        ...data,
        phone: "",
        company: "",
        priority: "medium" as const,
        captchaToken: "widget-bypass", // Special token for widget submissions
      };
      return await apiRequest("POST", "/api/contact", fullData);
    },
    onSuccess: () => {
      toast({
        title: "Message Sent!",
        description: "We'll get back to you soon.",
      });
      form.reset();
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: QuickContactData) => {
    mutation.mutate(data);
  };

  const defaultTrigger = (
    <Button 
      variant="outline" 
      className={`bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 border-0 shadow-lg ${className}`}
      data-testid="button-contact-support"
    >
      <MessageSquare className="w-4 h-4 mr-2" />
      Contact Support
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" data-testid="dialog-contact-widget">
        <DialogHeader className="flex flex-row items-center justify-between">
          <div>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-500" />
              Quick Contact
            </DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Need help? Send us a message!
            </p>
          </div>
          <Link href="/contact">
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-blue-600 hover:text-blue-700 p-1"
              data-testid="link-full-contact"
            >
              Full Form
            </Button>
          </Link>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Your name" 
                        {...field}
                        data-testid="input-widget-name"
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
                    <FormLabel className="text-sm">Email</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="your@email.com" 
                        {...field}
                        data-testid="input-widget-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="assistanceType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">How can we help?</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger data-testid="select-widget-assistance">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General Questions</SelectItem>
                        <SelectItem value="technical">Technical Support</SelectItem>
                        <SelectItem value="sales">Sales Inquiry</SelectItem>
                        <SelectItem value="billing">Billing Support</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm">Subject</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Brief description of your inquiry" 
                      {...field}
                      data-testid="input-widget-subject"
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
                  <FormLabel className="text-sm">Message</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Tell us more about how we can help..."
                      className="min-h-[80px] resize-none"
                      {...field}
                      data-testid="textarea-widget-message"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-3 pt-2">
              <Button 
                type="submit" 
                disabled={mutation.isPending}
                className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                data-testid="button-widget-submit"
              >
                <Send className="w-4 h-4 mr-2" />
                {mutation.isPending ? "Sending..." : "Send Message"}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsOpen(false)}
                data-testid="button-widget-cancel"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Form>

        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-700 text-center">
            For complex issues, use our{" "}
            <Link href="/contact" className="underline hover:text-blue-800">
              full contact form
            </Link>{" "}
            with detailed options and security verification.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ContactWidget;