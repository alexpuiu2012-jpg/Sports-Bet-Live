import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Ticket, Trophy, Clock, X, Minus, TrendingUp } from "lucide-react";
import { formatOdds, formatCurrency } from "@/lib/betting";
import { useAuth } from "@/context/AuthContext";
import type { Bet, Parlay } from "@shared/schema";

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, { label: string; className: string }> = {
    pending: { label: "Pending", className: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" },
    won: { label: "Won", className: "bg-green-500/10 text-green-500 border-green-500/20" },
    lost: { label: "Lost", className: "bg-red-500/10 text-red-500 border-red-500/20" },
    push: { label: "Push", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  };
  const v = variants[status] || variants.pending;
  return (
    <Badge variant="outline" className={v.className} data-testid={`badge-status-${status}`}>
      {status === "pending" && <Clock className="h-3 w-3 mr-1" />}
      {status === "won" && <Trophy className="h-3 w-3 mr-1" />}
      {status === "lost" && <X className="h-3 w-3 mr-1" />}
      {status === "push" && <Minus className="h-3 w-3 mr-1" />}
      {v.label}
    </Badge>
  );
}

function formatBetDescription(bet: Bet) {
  const team =
    bet.selection === "home"
      ? bet.game.homeTeam
      : bet.selection === "away"
      ? bet.game.awayTeam
      : bet.selection;

  switch (bet.betType) {
    case "moneyline":
      return `${team} to win`;
    case "spread":
      return `${team} ${bet.line && bet.line > 0 ? "+" : ""}${bet.line}`;
    case "total":
      return `${bet.selection.toUpperCase()} ${bet.line}`;
    default:
      return team;
  }
}

function BetCard({ bet }: { bet: Bet }) {
  return (
    <Card className="bg-card" data-testid={`card-bet-${bet.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">{formatBetDescription(bet)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {bet.game.awayTeam} @ {bet.game.homeTeam}
            </p>
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              <span className="capitalize">{bet.betType}</span>
              <span>{formatOdds(bet.odds)}</span>
              <span>{new Date(bet.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <StatusBadge status={bet.status} />
            <div className="mt-2 space-y-0.5">
              <p className="text-xs text-muted-foreground">
                Stake: <span className="font-medium text-foreground">{formatCurrency(bet.stake)}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Payout:{" "}
                <span className={`font-medium ${bet.status === "won" ? "text-primary" : "text-foreground"}`}>
                  {formatCurrency(bet.potentialPayout)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ParlayCard({ parlay }: { parlay: Parlay }) {
  return (
    <Card className="bg-card" data-testid={`card-parlay-${parlay.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span className="font-medium text-sm">
              {parlay.selections.length}-Leg Same-Game Parlay
            </span>
          </div>
          <StatusBadge status={parlay.status} />
        </div>
        <div className="space-y-1.5 mb-3">
          {parlay.selections.map((sel) => (
            <div
              key={sel.id}
              className="text-xs text-muted-foreground flex items-center gap-1.5"
            >
              <span className="h-1 w-1 rounded-full bg-muted-foreground shrink-0" />
              {sel.betType === "moneyline"
                ? `${sel.selection === "home" ? sel.game.homeTeam : sel.game.awayTeam} to win`
                : sel.betType === "spread"
                ? `${sel.selection === "home" ? sel.game.homeTeam : sel.game.awayTeam} ${sel.line && sel.line > 0 ? "+" : ""}${sel.line}`
                : `${sel.selection.toUpperCase()} ${sel.line}`}
              <span className="ml-auto font-medium text-foreground">{formatOdds(sel.odds)}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>
              Stake: <span className="font-medium text-foreground">{formatCurrency(parlay.stake)}</span>
            </span>
            <span>
              Odds: <span className="font-medium text-primary">{formatOdds(parlay.totalOdds)}</span>
            </span>
          </div>
          <span>
            Payout:{" "}
            <span className={`font-medium ${parlay.status === "won" ? "text-primary" : "text-foreground"}`}>
              {formatCurrency(parlay.potentialPayout)}
            </span>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingCards() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="bg-card">
          <CardContent className="p-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function MyBets() {
  const { user } = useAuth();

  const { data: bets = [], isLoading: betsLoading } = useQuery<Bet[]>({
    queryKey: ["/api/bets"],
    enabled: !!user,
  });

  const { data: parlays = [], isLoading: parlaysLoading } = useQuery<Parlay[]>({
    queryKey: ["/api/parlays"],
    enabled: !!user,
  });

  const pendingBets = bets.filter((b) => b.status === "pending");
  const settledBets = bets.filter((b) => b.status !== "pending");
  const pendingParlays = parlays.filter((p) => p.status === "pending");
  const settledParlays = parlays.filter((p) => p.status !== "pending");

  const totalWon = [
    ...bets.filter((b) => b.status === "won").map((b) => b.potentialPayout - b.stake),
    ...parlays.filter((p) => p.status === "won").map((p) => p.potentialPayout - p.stake),
  ].reduce((sum, v) => sum + v, 0);

  const totalLost = [
    ...bets.filter((b) => b.status === "lost").map((b) => b.stake),
    ...parlays.filter((p) => p.status === "lost").map((p) => p.stake),
  ].reduce((sum, v) => sum + v, 0);

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">My Bets</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Your personal betting history
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="bg-card">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Total Bets</p>
            <p className="text-xl font-bold" data-testid="text-total-bets">
              {bets.length + parlays.length}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Net Profit</p>
            <p
              className={`text-xl font-bold ${totalWon - totalLost >= 0 ? "text-primary" : "text-destructive"}`}
              data-testid="text-net-profit"
            >
              {totalWon - totalLost >= 0 ? "+" : ""}
              {formatCurrency(totalWon - totalLost)}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Pending</p>
            <p className="text-xl font-bold text-yellow-500" data-testid="text-pending-count">
              {pendingBets.length + pendingParlays.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bet History Tabs */}
      <Tabs defaultValue="all">
        <TabsList className="mb-4">
          <TabsTrigger value="all" data-testid="tab-mybets-all">
            All ({bets.length + parlays.length})
          </TabsTrigger>
          <TabsTrigger value="pending" data-testid="tab-mybets-pending">
            Pending ({pendingBets.length + pendingParlays.length})
          </TabsTrigger>
          <TabsTrigger value="settled" data-testid="tab-mybets-settled">
            Settled ({settledBets.length + settledParlays.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-0 space-y-3">
          {betsLoading || parlaysLoading ? (
            <LoadingCards />
          ) : bets.length === 0 && parlays.length === 0 ? (
            <Card className="bg-card">
              <CardContent className="p-8 text-center text-muted-foreground">
                <Ticket className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No bets placed yet</p>
                <p className="text-xs mt-1">Head back to the home page to place your first bet</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {parlays.map((p) => <ParlayCard key={p.id} parlay={p} />)}
              {bets.map((b) => <BetCard key={b.id} bet={b} />)}
            </>
          )}
        </TabsContent>

        <TabsContent value="pending" className="mt-0 space-y-3">
          {pendingBets.length === 0 && pendingParlays.length === 0 ? (
            <Card className="bg-card">
              <CardContent className="p-8 text-center text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No pending bets</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {pendingParlays.map((p) => <ParlayCard key={p.id} parlay={p} />)}
              {pendingBets.map((b) => <BetCard key={b.id} bet={b} />)}
            </>
          )}
        </TabsContent>

        <TabsContent value="settled" className="mt-0 space-y-3">
          {settledBets.length === 0 && settledParlays.length === 0 ? (
            <Card className="bg-card">
              <CardContent className="p-8 text-center text-muted-foreground">
                <Trophy className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No settled bets yet</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {settledParlays.map((p) => <ParlayCard key={p.id} parlay={p} />)}
              {settledBets.map((b) => <BetCard key={b.id} bet={b} />)}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
