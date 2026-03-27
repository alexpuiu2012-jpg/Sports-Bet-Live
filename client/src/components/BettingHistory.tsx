import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatOdds, formatCurrency, formatDate, formatTime } from "@/lib/betting";
import { Clock, CheckCircle, XCircle, MinusCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { Bet, Parlay, BetStatus } from "@shared/schema";

export function BettingHistory() {
  const { user } = useAuth();

  const { data: bets, isLoading: betsLoading } = useQuery<Bet[]>({
    queryKey: ["/api/bets"],
    enabled: !!user,
  });

  const { data: parlays, isLoading: parlaysLoading } = useQuery<Parlay[]>({
    queryKey: ["/api/parlays"],
    enabled: !!user,
  });

  const isLoading = betsLoading || parlaysLoading;

  return (
    <Card className="p-4">
      <h3 className="font-semibold mb-4">Betting History</h3>
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-4">
          <TabsTrigger value="all" data-testid="tab-history-all">All</TabsTrigger>
          <TabsTrigger value="singles" data-testid="tab-history-singles">Singles</TabsTrigger>
          <TabsTrigger value="parlays" data-testid="tab-history-parlays">Parlays</TabsTrigger>
        </TabsList>

        <ScrollArea className="h-[400px]">
          <TabsContent value="all" className="space-y-3 mt-0">
            {isLoading ? (
              <HistorySkeletons />
            ) : (
              <>
                {(!bets || bets.length === 0) && (!parlays || parlays.length === 0) ? (
                  <EmptyState />
                ) : (
                  <>
                    {parlays?.map((parlay) => (
                      <ParlayHistoryItem key={parlay.id} parlay={parlay} />
                    ))}
                    {bets?.map((bet) => (
                      <BetHistoryItem key={bet.id} bet={bet} />
                    ))}
                  </>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="singles" className="space-y-3 mt-0">
            {betsLoading ? (
              <HistorySkeletons />
            ) : !bets || bets.length === 0 ? (
              <EmptyState />
            ) : (
              bets.map((bet) => <BetHistoryItem key={bet.id} bet={bet} />)
            )}
          </TabsContent>

          <TabsContent value="parlays" className="space-y-3 mt-0">
            {parlaysLoading ? (
              <HistorySkeletons />
            ) : !parlays || parlays.length === 0 ? (
              <EmptyState />
            ) : (
              parlays.map((parlay) => (
                <ParlayHistoryItem key={parlay.id} parlay={parlay} />
              ))
            )}
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </Card>
  );
}

function BetHistoryItem({ bet }: { bet: Bet }) {
  const getBetDescription = () => {
    const { betType, selection, game, line } = bet;
    const team = selection === "home" ? game.homeTeam : selection === "away" ? game.awayTeam : selection;

    switch (betType) {
      case "moneyline":
        return `${team} ML`;
      case "spread":
        return `${team} ${line && line > 0 ? "+" : ""}${line}`;
      case "total":
        return `${selection.toUpperCase()} ${line}`;
      default:
        return team;
    }
  };

  return (
    <div
      className="p-3 rounded-md bg-muted/30 space-y-2"
      data-testid={`history-bet-${bet.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={bet.status} />
            <span className="text-xs text-muted-foreground">
              {formatDate(bet.createdAt)} {formatTime(bet.createdAt)}
            </span>
          </div>
          <p className="font-medium text-sm">{getBetDescription()}</p>
          <p className="text-xs text-muted-foreground truncate">
            {bet.game.awayTeam} @ {bet.game.homeTeam}
          </p>
        </div>
        <div className="text-right">
          <Badge variant="outline" className="text-xs mb-1">
            {formatOdds(bet.odds)}
          </Badge>
          <p className="text-xs text-muted-foreground">
            Stake: {formatCurrency(bet.stake)}
          </p>
          <p className="text-sm font-medium text-primary">
            {bet.status === "won"
              ? `+${formatCurrency(bet.potentialPayout - bet.stake)}`
              : bet.status === "lost"
              ? `-${formatCurrency(bet.stake)}`
              : formatCurrency(bet.potentialPayout)}
          </p>
        </div>
      </div>
    </div>
  );
}

function ParlayHistoryItem({ parlay }: { parlay: Parlay }) {
  return (
    <div
      className="p-3 rounded-md bg-muted/30 space-y-2"
      data-testid={`history-parlay-${parlay.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={parlay.status} />
            <Badge variant="secondary" className="text-xs">
              {parlay.selections.length}-Leg Parlay
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatDate(parlay.createdAt)}
            </span>
          </div>
          <div className="space-y-1 mt-2">
            {parlay.selections.slice(0, 3).map((sel, i) => (
              <p key={i} className="text-xs text-muted-foreground truncate">
                {sel.game.awayTeam} @ {sel.game.homeTeam}
              </p>
            ))}
            {parlay.selections.length > 3 && (
              <p className="text-xs text-muted-foreground">
                +{parlay.selections.length - 3} more
              </p>
            )}
          </div>
        </div>
        <div className="text-right">
          <Badge variant="outline" className="text-xs mb-1">
            {formatOdds(parlay.totalOdds)}
          </Badge>
          <p className="text-xs text-muted-foreground">
            Stake: {formatCurrency(parlay.stake)}
          </p>
          <p className="text-sm font-medium text-primary">
            {parlay.status === "won"
              ? `+${formatCurrency(parlay.potentialPayout - parlay.stake)}`
              : parlay.status === "lost"
              ? `-${formatCurrency(parlay.stake)}`
              : formatCurrency(parlay.potentialPayout)}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: BetStatus }) {
  switch (status) {
    case "pending":
      return (
        <Badge variant="secondary" className="text-xs gap-1">
          <Clock className="h-3 w-3" />
          Pending
        </Badge>
      );
    case "won":
      return (
        <Badge className="text-xs gap-1 bg-primary">
          <CheckCircle className="h-3 w-3" />
          Won
        </Badge>
      );
    case "lost":
      return (
        <Badge variant="destructive" className="text-xs gap-1">
          <XCircle className="h-3 w-3" />
          Lost
        </Badge>
      );
    case "push":
      return (
        <Badge variant="outline" className="text-xs gap-1">
          <MinusCircle className="h-3 w-3" />
          Push
        </Badge>
      );
    default:
      return null;
  }
}

function EmptyState() {
  return (
    <div className="text-center py-8 text-muted-foreground">
      <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
      <p className="text-sm">No bets yet</p>
      <p className="text-xs mt-1">Your betting history will appear here</p>
    </div>
  );
}

function HistorySkeletons() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-3 rounded-md bg-muted/30 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-4 w-32 mb-1" />
              <Skeleton className="h-3 w-40" />
            </div>
            <div>
              <Skeleton className="h-5 w-16 mb-1" />
              <Skeleton className="h-3 w-12 mb-1" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
