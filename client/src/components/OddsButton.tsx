import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatOdds } from "@/lib/betting";
import { cn } from "@/lib/utils";
import { useBetSlip } from "@/context/BetSlipContext";
import type { Game, BetType } from "@shared/schema";

interface OddsButtonProps {
  game: Game;
  betType: BetType;
  selection: string;
  label: string;
  odds: number;
  line?: number;
  className?: string;
}

export function OddsButton({
  game,
  betType,
  selection,
  label,
  odds,
  line,
  className,
}: OddsButtonProps) {
  const { addSelection, hasSelection, isParlay, canAddToParlay } = useBetSlip();
  const isSelected = hasSelection(game.id, betType, selection);
  const canAdd = canAddToParlay(game.id);
  const isDisabledByParlay = isParlay && !canAdd && !isSelected;

  const handleClick = () => {
    if (isDisabledByParlay) return;
    addSelection({
      gameId: game.id,
      game,
      betType,
      selection,
      odds,
      line,
    });
  };

  const button = (
    <Button
      variant={isSelected ? "default" : "secondary"}
      className={cn(
        "flex flex-col items-center justify-center h-auto py-2 px-3 min-w-[70px] transition-all",
        isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
        isDisabledByParlay && "opacity-50 cursor-not-allowed",
        className
      )}
      onClick={handleClick}
      disabled={isDisabledByParlay}
      data-testid={`button-odds-${game.id}-${betType}-${selection}`}
    >
      <span className="text-xs text-muted-foreground truncate max-w-full">{label}</span>
      <span className={cn(
        "text-sm font-bold",
        odds > 0 && "text-primary",
        odds < 0 && "text-foreground"
      )}>
        {formatOdds(odds)}
      </span>
    </Button>
  );

  if (isDisabledByParlay) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="cursor-not-allowed">{button}</span>
        </TooltipTrigger>
        <TooltipContent>
          <p>Same-game parlay: select from the same game only</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return button;
}
