import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { TrendingUp, DollarSign, Calendar, User, Target, CreditCard, Lock, Building, Plus } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

interface Deal {
  id: string;
  title: string;
  clientName: string;
  value: number;
  stage: 'prospecting' | 'qualification' | 'proposal' | 'negotiation' | 'closed-won' | 'closed-lost';
  probability: number;
  expectedCloseDate: string;
  lastActivity: string;
  notes: string;
}

// Deal form schema
const dealSchema = z.object({
  title: z.string().min(1, "Deal title is required"),
  clientName: z.string().min(1, "Client name is required"),
  value: z.number().min(0, "Value must be positive"),
  stage: z.enum(['prospecting', 'qualification', 'proposal', 'negotiation', 'closed-won', 'closed-lost']),
  probability: z.number().min(0).max(100),
  expectedCloseDate: z.string().min(1, "Expected close date is required"),
  notes: z.string().optional(),
});

type DealFormData = z.infer<typeof dealSchema>;

export default function Deals() {
  const { firebaseUser, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const form = useForm<DealFormData>({
    resolver: zodResolver(dealSchema),
    defaultValues: {
      title: "",
      clientName: "",
      value: 0,
      stage: "prospecting",
      probability: 50,
      expectedCloseDate: "",
      notes: "",
    },
  });

  // Fetch subscription status
  const { data: subscription } = useQuery<{
    status: string;
    hasActive: boolean;
    plan: { id: string; name: string; price: number; features: string[] };
  }>({
    queryKey: ["/api/subscription/status", firebaseUser?.uid],
    queryFn: async () => {
      if (!firebaseUser?.uid) return null;
      const response = await fetch(`/api/subscription/status?firebaseUid=${firebaseUser.uid}`);
      return await response.json();
    },
    enabled: isAuthenticated && !!firebaseUser?.uid,
    retry: false,
  });

  const isPro = subscription?.status === "active";

  // Fetch deals data (only if pro)
  const { data: deals = [], isLoading } = useQuery<Deal[]>({
    queryKey: ["/api/crm/deals"],
    enabled: isPro && isAuthenticated,
    retry: false,
  });

  const getStageBadge = (stage: string) => {
    const styles = {
      prospecting: "bg-blue-100 text-blue-800 border-blue-200",
      qualification: "bg-purple-100 text-purple-800 border-purple-200",
      proposal: "bg-yellow-100 text-yellow-800 border-yellow-200",
      negotiation: "bg-orange-100 text-orange-800 border-orange-200",
      'closed-won': "bg-green-100 text-green-800 border-green-200",
      'closed-lost': "bg-red-100 text-red-800 border-red-200"
    };
    return styles[stage as keyof typeof styles] || styles.prospecting;
  };

  const getProbabilityColor = (probability: number) => {
    if (probability >= 80) return "text-green-600";
    if (probability >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Create deal mutation
  const createDealMutation = useMutation({
    mutationFn: async (data: DealFormData) => {
      return await apiRequest("POST", "/api/crm/deals", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/deals"] });
      toast({
        title: "Deal Created",
        description: "Your new deal has been added to the pipeline"
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create deal",
        variant: "destructive"
      });
    },
  });

  const onSubmit = (data: DealFormData) => {
    createDealMutation.mutate(data);
  };

  if (!isPro) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary-600 mb-2 flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-green-500" />
            Active Deals
            <Badge variant="outline" className="text-sm bg-gradient-to-r from-yellow-400 to-yellow-600 text-white border-yellow-500">
              Pro Feature
            </Badge>
          </h1>
          <p className="text-secondary-500">Manage your sales pipeline and track deal progress with advanced CRM tools.</p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-12 text-center">
            <div className="w-24 h-24 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock className="w-12 h-12 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-secondary-600 mb-4">Unlock Deal Management</h2>
            <p className="text-secondary-500 mb-8 max-w-md mx-auto">
              Track your sales pipeline, manage deal stages, forecast revenue, and analyze performance 
              with comprehensive deal management tools designed for growing businesses.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-left">
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📊 Pipeline Management</h3>
                <p className="text-sm text-secondary-500">Visual pipeline with customizable deal stages</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">💰 Revenue Forecasting</h3>
                <p className="text-sm text-secondary-500">Predict revenue based on deal probability</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">📈 Performance Analytics</h3>
                <p className="text-sm text-secondary-500">Track conversion rates and sales metrics</p>
              </div>
              <div className="border border-secondary-200 rounded-lg p-4">
                <h3 className="font-semibold text-secondary-600 mb-2">⏰ Activity Tracking</h3>
                <p className="text-sm text-secondary-500">Monitor deal progress and follow-up activities</p>
              </div>
            </div>

            <Button 
              onClick={() => window.location.href = '/pricing'}
              className="bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700 text-gray-900 text-lg px-8 py-6"
              size="lg"
            >
              <CreditCard className="w-5 h-5 mr-2" />
              Upgrade to Pro
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-secondary-600 mb-2 flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-green-500" />
            Active Deals
          </h1>
          <p className="text-secondary-500">Manage your sales pipeline and track deal progress with advanced CRM tools.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary-500 hover:bg-primary-600" data-testid="button-new-deal">
              <Plus className="w-4 h-4 mr-2" />
              New Deal
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Deal</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Deal Title *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter deal title" {...field} data-testid="input-deal-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="clientName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter client name" {...field} data-testid="input-client-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Deal Value ($)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="50000"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            data-testid="input-deal-value"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="probability"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Probability (%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="50"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 50)}
                            data-testid="input-deal-probability"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="stage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Deal Stage</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-deal-stage">
                              <SelectValue placeholder="Select deal stage" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="prospecting">Prospecting</SelectItem>
                            <SelectItem value="qualification">Qualification</SelectItem>
                            <SelectItem value="proposal">Proposal</SelectItem>
                            <SelectItem value="negotiation">Negotiation</SelectItem>
                            <SelectItem value="closed-won">Closed Won</SelectItem>
                            <SelectItem value="closed-lost">Closed Lost</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="expectedCloseDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Expected Close Date *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-close-date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea rows={3} placeholder="Deal notes..." {...field} data-testid="textarea-deal-notes" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end space-x-4 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createDealMutation.isPending} data-testid="button-save-deal">
                    {createDealMutation.isPending ? "Creating..." : "Create Deal"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-secondary-200 rounded w-3/4 mb-4"></div>
                <div className="h-8 bg-secondary-200 rounded w-1/2 mb-4"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-secondary-200 rounded w-full"></div>
                  <div className="h-3 bg-secondary-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : deals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <TrendingUp className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-secondary-600 mb-2">No Active Deals</h2>
            <p className="text-secondary-500">
              Start tracking your sales opportunities by creating your first deal.
            </p>
            <Button 
              onClick={() => window.location.href = '/clients'}
              className="mt-4 bg-primary-500 hover:bg-primary-600"
            >
              Create Deal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {deals.map((deal) => (
            <Card key={deal.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-secondary-600">{deal.title}</CardTitle>
                  <Badge className={`text-xs ${getStageBadge(deal.stage)} border`}>
                    {deal.stage.replace('-', ' ')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      <span className="font-bold text-lg text-secondary-600">
                        {formatCurrency(deal.value)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Target className="w-4 h-4" />
                      <span className={`text-sm font-medium ${getProbabilityColor(deal.probability)}`}>
                        {deal.probability}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-sm text-secondary-500">
                    <Building className="w-3 h-3" />
                    <span>{deal.clientName}</span>
                  </div>

                  <div className="flex items-center space-x-2 text-sm text-secondary-500">
                    <Calendar className="w-3 h-3" />
                    <span>Close: {deal.expectedCloseDate}</span>
                  </div>

                  <div className="text-sm text-secondary-600">
                    <p className="line-clamp-2">{deal.notes}</p>
                  </div>

                  <div className="text-xs text-secondary-400">
                    Last activity: {deal.lastActivity}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}