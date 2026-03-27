import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/betting";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import type { UserBalance } from "@shared/schema";

export function BalanceDisplay() {
  const { user } = useAuth();

  const { data: balance, isLoading } = useQuery<UserBalance>({
    queryKey: ["/api/balance"],
    enabled: !!user,
  });

  if (!user) return null;

  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <Skeleton className="h-5 w-5" />
        <Skeleton className="h-4 w-20" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/50">
      <Wallet className="h-4 w-4 text-primary" />
      <span className="text-sm font-medium" data-testid="text-balance">
        {formatCurrency(balance?.balance || 0)}
      </span>
    </div>
  );
}
