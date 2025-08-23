import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Crown, Shield } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function SubscriptionBadge() {
  const { isAuthenticated } = useAuth();
  
  const { data: subscription } = useQuery<{
    status: string;
    hasActive: boolean;
    plan: { id: string; name: string; price: number; features: string[] };
  }>({
    queryKey: ["/api/subscription/status"],
    enabled: isAuthenticated,
    retry: false,
  });

  if (!subscription) return null;

  const isPro = subscription.status === "active";

  return (
    <Badge 
      className={`
        ${isPro 
          ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-gray-900' 
          : 'bg-gray-100 text-gray-600'
        }
      `}
      data-testid="subscription-badge"
    >
      {isPro ? (
        <>
          <Crown className="w-3 h-3 mr-1" />
          Pro
        </>
      ) : (
        <>
          <Shield className="w-3 h-3 mr-1" />
          Free
        </>
      )}
    </Badge>
  );
}