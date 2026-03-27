import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, Trash2, Ticket, ChevronUp, ChevronDown, LogIn } from "lucide-react";
import { useBetSlip } from "@/context/BetSlipContext";
import { useAuth } from "@/context/AuthContext";
import { formatOdds, calculatePayout, formatCurrency } from "@/lib/betting";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { BetSelection } from "@shared/schema";

export function BetSlip() {
  const {
    selections,
    stake,
    isParlay,
    isSameGameParlay,
    removeSelection,
    clearSelections,
    setStake,
    toggleParlay,
    parlayOdds,
    parlayPayout,
    isBetSlipOpen,
    closeBetSlip,
    openBetSlip,
  } = useBetSlip();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const placeBetMutation = useMutation({
    mutationFn: async () => {
      if (isParlay && selections.length >= 2 && isSameGameParlay) {
        return apiRequest("POST", "/api/parlays", {
          selections: selections.map((s) => ({
            gameId: s.gameId,
            betType: s.betType,
            selection: s.selection,
            odds: s.odds,
            line: s.line,
          })),
          stake,
        });
      } else {
        const promises = selections.map((s) =>
          apiRequest("POST", "/api/bets", {
            gameId: s.gameId,
            betType: s.betType,
            selection: s.selection,
            odds: s.odds,
            line: s.line,
            stake,
          })
        );
        return Promise.all(promises);
      }
    },
    onSuccess: () => {
      toast({
        title: "Bet Placed!",
        description: isParlay
          ? `Parlay placed with ${selections.length} legs`
          : `${selections.length} bet(s) placed successfully`,
      });
      clearSelections();
      queryClient.invalidateQueries({ queryKey: ["/api/bets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/parlays"] });
      queryClient.invalidateQueries({ queryKey: ["/api/balance"] });
    },
    onError: (err: any) => {
      toast({
        title: "Error",
        description: err.message || "Failed to place bet. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (selections.length === 0) {
    return (
      <Card className="p-4 bg-card">
        <div className="flex items-center gap-2 mb-4">
          <Ticket className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Bet Slip</h3>
        </div>
        <div className="text-center py-8 text-muted-foreground">
          <Ticket className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No selections yet</p>
          <p className="text-xs mt-1">Click odds to add to your bet slip</p>
        </div>
      </Card>
    );
  }

  const totalPotentialPayout = isParlay
    ? parlayPayout
    : selections.reduce((acc, s) => acc + calculatePayout(stake, s.odds), 0);

  return (
    <Card className="bg-card flex flex-col max-h-[calc(100vh-200px)]">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Bet Slip</h3>
            <Badge variant="secondary" className="text-xs">
              {selections.length}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSelections}
            className="text-muted-foreground hover:text-destructive"
            data-testid="button-clear-betslip"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-3">
          {selections.map((selection) => (
            <BetSlipItem
              key={selection.id}
              selection={selection}
              onRemove={() => removeSelection(selection.id)}
              stake={stake}
            />
          ))}
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-border space-y-4">
        {selections.length >= 2 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="parlay-toggle" className="text-sm font-medium">
                Same-Game Parlay
              </Label>
              <Switch
                id="parlay-toggle"
                checked={isParlay}
                onCheckedChange={toggleParlay}
                data-testid="switch-parlay"
              />
            </div>
            {isParlay && !isSameGameParlay && (
              <p className="text-xs text-destructive">
                Same-game parlays require all selections from the same game
              </p>
            )}
          </div>
        )}

        {isParlay && selections.length >= 2 && isSameGameParlay && (
          <div className="p-3 rounded-md bg-muted/50">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Parlay Odds</span>
              <span className="font-bold text-primary">
                {formatOdds(parlayOdds)}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="stake-input" className="text-sm">
            Stake
          </Label>
          <div className="flex gap-2">
            <Input
              id="stake-input"
              type="number"
              min={1}
              value={stake}
              onChange={(e) => setStake(Math.max(1, Number(e.target.value)))}
              className="flex-1"
              data-testid="input-stake"
            />
            <div className="flex gap-1">
              {[10, 25, 50, 100].map((amount) => (
                <Button
                  key={amount}
                  variant="outline"
                  size="sm"
                  onClick={() => setStake(amount)}
                  className={cn(
                    "text-xs px-2",
                    stake === amount && "border-primary text-primary"
                  )}
                  data-testid={`button-stake-${amount}`}
                >
                  ${amount}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <Separator />

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total Stake</span>
            <span className="font-medium">
              {formatCurrency(isParlay ? stake : stake * selections.length)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Potential Payout
            </span>
            <span className="text-lg font-bold text-primary">
              {formatCurrency(totalPotentialPayout)}
            </span>
          </div>
        </div>

        {user ? (
          <Button
            className="w-full"
            size="lg"
            onClick={() => placeBetMutation.mutate()}
            disabled={
              placeBetMutation.isPending ||
              (isParlay && !isSameGameParlay && selections.length >= 2)
            }
            data-testid="button-place-bet"
          >
            {placeBetMutation.isPending
              ? "Placing Bet..."
              : isParlay && selections.length >= 2 && isSameGameParlay
              ? `Place Same-Game Parlay (${selections.length} legs)`
              : `Place ${selections.length} Bet${selections.length > 1 ? "s" : ""}`}
          </Button>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground text-center">
              Sign in to place your bets
            </p>
            <Button
              className="w-full"
              size="lg"
              variant="outline"
              onClick={() => setLocation("/login")}
              data-testid="button-login-to-bet"
            >
              <LogIn className="h-4 w-4 mr-2" />
              Sign In to Bet
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

interface BetSlipItemProps {
  selection: BetSelection;
  onRemove: () => void;
  stake: number;
}

function BetSlipItem({ selection, onRemove, stake }: BetSlipItemProps) {
  const getBetDescription = () => {
    const { betType, selection: sel, game, line } = selection;
    const team = sel === "home" ? game.homeTeam : sel === "away" ? game.awayTeam : sel;

    switch (betType) {
      case "moneyline":
        return `${team} to win`;
      case "spread":
        return `${team} ${line && line > 0 ? "+" : ""}${line}`;
      case "total":
        return `${sel.toUpperCase()} ${line}`;
      default:
        return team;
    }
  };

  return (
    <div className="p-3 rounded-md bg-muted/30 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{getBetDescription()}</p>
          <p className="text-xs text-muted-foreground truncate">
            {selection.game.awayTeam} @ {selection.game.homeTeam}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs font-bold">
            {formatOdds(selection.odds)}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-muted-foreground hover:text-destructive"
            onClick={onRemove}
            data-testid={`button-remove-${selection.id}`}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>To win: {formatCurrency(calculatePayout(stake, selection.odds) - stake)}</span>
      </div>
    </div>
  );
}

export function MobileBetSlipButton() {
  const { selections, isBetSlipOpen, openBetSlip, closeBetSlip } = useBetSlip();

  if (selections.length === 0) return null;

  return (
    <Button
      className="fixed bottom-4 right-4 z-50 shadow-lg md:hidden"
      size="lg"
      onClick={isBetSlipOpen ? closeBetSlip : openBetSlip}
      data-testid="button-mobile-betslip"
    >
      <Ticket className="h-5 w-5 mr-2" />
      Bet Slip ({selections.length})
      {isBetSlipOpen ? (
        <ChevronDown className="h-4 w-4 ml-2" />
      ) : (
        <ChevronUp className="h-4 w-4 ml-2" />
      )}
    </Button>
  );
}
