import { Badge } from "@/components/ui/badge";

interface LiveIndicatorProps {
  className?: string;
}

export function LiveIndicator({ className }: LiveIndicatorProps) {
  return (
    <Badge 
      variant="destructive" 
      className={`flex items-center gap-1 px-2 py-0.5 text-xs font-semibold ${className}`}
      data-testid="badge-live"
    >
      <span className="h-2 w-2 rounded-full bg-white animate-pulse-live" />
      LIVE
    </Badge>
  );
}
