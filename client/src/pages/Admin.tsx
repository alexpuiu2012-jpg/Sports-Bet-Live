import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Shield, Plus, Edit, Trophy, CheckCircle, XCircle, Clock,
  ChevronLeft, Users, Ticket, TrendingUp, AlertCircle
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { formatOdds, formatCurrency } from "@/lib/betting";
import type { Game, Bet, Parlay, Sport } from "@shared/schema";

// ── Helpers ──────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    live: { label: "LIVE", className: "bg-red-500/10 text-red-500 border-red-500/20 animate-pulse" },
    upcoming: { label: "Upcoming", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
    finished: { label: "Finished", className: "bg-gray-500/10 text-gray-400 border-gray-500/20" },
    pending: { label: "Pending", className: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" },
    won: { label: "Won", className: "bg-green-500/10 text-green-500 border-green-500/20" },
    lost: { label: "Lost", className: "bg-red-500/10 text-red-500 border-red-500/20" },
    push: { label: "Push", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  };
  const v = map[status] || map.upcoming;
  return (
    <Badge variant="outline" className={v.className}>
      {v.label}
    </Badge>
  );
}

// ── Edit Odds Dialog ──────────────────────────────────────────────

function EditOddsDialog({ game, open, onClose }: { game: Game; open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    homeMoneyline: game.odds.homeMoneyline,
    awayMoneyline: game.odds.awayMoneyline,
    spread: game.odds.spread,
    spreadHome: game.odds.spreadHome,
    spreadAway: game.odds.spreadAway,
    total: game.odds.total,
    overOdds: game.odds.overOdds,
    underOdds: game.odds.underOdds,
    status: game.status,
    quarter: game.quarter || "",
    timeRemaining: game.timeRemaining || "",
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/admin/games/${game.id}`, {
        ...form,
        quarter: form.quarter || undefined,
        timeRemaining: form.timeRemaining || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Game updated", description: "Odds and status saved successfully." });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      onClose();
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  function field(key: keyof typeof form, label: string, type: "number" | "text" = "number") {
    return (
      <div className="space-y-1">
        <Label className="text-xs">{label}</Label>
        <Input
          type={type}
          value={form[key]}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              [key]: type === "number" ? Number(e.target.value) : e.target.value,
            }))
          }
          className="h-8 text-sm"
          data-testid={`input-odds-${key}`}
        />
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Game</DialogTitle>
          <DialogDescription>
            {game.awayTeam} @ {game.homeTeam}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Status */}
          <div className="space-y-1">
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as any }))}>
              <SelectTrigger className="h-8 text-sm" data-testid="select-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="live">Live</SelectItem>
                <SelectItem value="finished">Finished</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.status === "live" && (
            <div className="grid grid-cols-2 gap-3">
              {field("quarter", "Period / Quarter", "text")}
              {field("timeRemaining", "Time Remaining", "text")}
            </div>
          )}

          <Separator />
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Moneyline</p>
          <div className="grid grid-cols-2 gap-3">
            {field("homeMoneyline", `${game.homeTeam} ML`)}
            {field("awayMoneyline", `${game.awayTeam} ML`)}
          </div>

          <Separator />
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Spread</p>
          <div className="grid grid-cols-3 gap-3">
            {field("spread", "Home Spread")}
            {field("spreadHome", "Home Odds")}
            {field("spreadAway", "Away Odds")}
          </div>

          <Separator />
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Total (O/U)</p>
          <div className="grid grid-cols-3 gap-3">
            {field("total", "Total Line")}
            {field("overOdds", "Over Odds")}
            {field("underOdds", "Under Odds")}
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} data-testid="button-save-odds">
            {mutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Settle Game Dialog ────────────────────────────────────────────

function SettleDialog({ game, open, onClose }: { game: Game; open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [homeScore, setHomeScore] = useState(game.homeScore);
  const [awayScore, setAwayScore] = useState(game.awayScore);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/admin/games/${game.id}/settle`, { homeScore, awayScore });
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Game Settled!",
        description: `${data.settledBets} bet(s) and ${data.settledParlays} parlay(s) settled.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/parlays"] });
      onClose();
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Settle Game</DialogTitle>
          <DialogDescription>
            Enter the final score to settle all pending bets and parlays for this game.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <p className="text-sm font-medium text-center mb-4">
            {game.awayTeam} @ {game.homeTeam}
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1 text-center">
              <Label className="text-xs text-muted-foreground">{game.homeTeam}</Label>
              <Input
                type="number"
                min={0}
                value={homeScore}
                onChange={(e) => setHomeScore(Number(e.target.value))}
                className="text-center text-lg font-bold"
                data-testid="input-home-score"
              />
            </div>
            <div className="space-y-1 text-center">
              <Label className="text-xs text-muted-foreground">{game.awayTeam}</Label>
              <Input
                type="number"
                min={0}
                value={awayScore}
                onChange={(e) => setAwayScore(Number(e.target.value))}
                className="text-center text-lg font-bold"
                data-testid="input-away-score"
              />
            </div>
          </div>

          <div className="mt-4 p-3 rounded-md bg-yellow-500/10 border border-yellow-500/20 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-yellow-500 shrink-0 mt-0.5" />
            <p className="text-xs text-yellow-500">
              This will settle all pending bets for this game and update player balances. This cannot be undone.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            data-testid="button-settle-confirm"
          >
            {mutation.isPending ? "Settling..." : "Settle Game"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Add Game Form ─────────────────────────────────────────────────

function AddGameForm() {
  const { toast } = useToast();
  const [form, setForm] = useState({
    sport: "nfl" as Sport,
    homeTeam: "",
    awayTeam: "",
    startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16),
    status: "upcoming" as "upcoming" | "live" | "finished",
    homeMoneyline: -110,
    awayMoneyline: -110,
    spread: -1.5,
    spreadHome: -110,
    spreadAway: -110,
    total: 45.5,
    overOdds: -110,
    underOdds: -110,
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/games", {
        ...form,
        startTime: new Date(form.startTime).toISOString(),
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Game Created", description: `${form.awayTeam} @ ${form.homeTeam} added.` });
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      setForm((f) => ({ ...f, homeTeam: "", awayTeam: "" }));
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  function field(key: keyof typeof form, label: string, type: "number" | "text" | "datetime-local" = "number") {
    return (
      <div className="space-y-1">
        <Label className="text-xs">{label}</Label>
        <Input
          type={type}
          value={String(form[key])}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              [key]: type === "number" ? Number(e.target.value) : e.target.value,
            }))
          }
          className="h-9"
          data-testid={`input-game-${key}`}
        />
      </div>
    );
  }

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add New Game
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Teams */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Sport</Label>
            <Select value={form.sport} onValueChange={(v) => setForm((f) => ({ ...f, sport: v as Sport }))}>
              <SelectTrigger className="h-9" data-testid="select-sport">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nfl">NFL</SelectItem>
                <SelectItem value="nba">NBA</SelectItem>
                <SelectItem value="mlb">MLB</SelectItem>
                <SelectItem value="soccer">Soccer</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {field("startTime", "Start Time", "datetime-local")}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("homeTeam", "Home Team", "text")}
          {field("awayTeam", "Away Team", "text")}
        </div>

        <Separator />
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Moneyline</p>
        <div className="grid grid-cols-2 gap-3">
          {field("homeMoneyline", "Home ML")}
          {field("awayMoneyline", "Away ML")}
        </div>

        <Separator />
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Spread</p>
        <div className="grid grid-cols-3 gap-3">
          {field("spread", "Home Spread")}
          {field("spreadHome", "Home Odds")}
          {field("spreadAway", "Away Odds")}
        </div>

        <Separator />
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Total (O/U)</p>
        <div className="grid grid-cols-3 gap-3">
          {field("total", "Total")}
          {field("overOdds", "Over Odds")}
          {field("underOdds", "Under Odds")}
        </div>

        <Button
          className="w-full"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !form.homeTeam || !form.awayTeam}
          data-testid="button-create-game"
        >
          {mutation.isPending ? "Creating..." : "Create Game"}
        </Button>
      </CardContent>
    </Card>
  );
}

// ── Games Tab ─────────────────────────────────────────────────────

function GamesTab() {
  const { data: games = [], isLoading } = useQuery<Game[]>({
    queryKey: ["/api/games"],
  });
  const [editGame, setEditGame] = useState<Game | null>(null);
  const [settleGame, setSettleGame] = useState<Game | null>(null);

  const nonFinished = games.filter((g) => g.status !== "finished");
  const finished = games.filter((g) => g.status === "finished");

  function GameRow({ game }: { game: Game }) {
    return (
      <div
        className="flex items-center gap-3 p-3 rounded-md bg-muted/30 hover:bg-muted/50 transition-colors"
        data-testid={`row-game-${game.id}`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <StatusBadge status={game.status} />
            <span className="text-xs text-muted-foreground uppercase font-medium">{game.sport}</span>
          </div>
          <p className="text-sm font-medium truncate">
            {game.awayTeam} @ {game.homeTeam}
          </p>
          {game.status === "live" && (
            <p className="text-xs text-muted-foreground">
              {game.quarter} · {game.timeRemaining} · {game.homeScore}–{game.awayScore}
            </p>
          )}
          {game.status === "finished" && (
            <p className="text-xs text-muted-foreground font-medium">
              Final: {game.homeTeam} {game.homeScore} – {game.awayScore} {game.awayTeam}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-0.5">
            ML: {formatOdds(game.odds.homeMoneyline)} / {formatOdds(game.odds.awayMoneyline)} ·
            Spread: {game.odds.spread} · Total: {game.odds.total}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditGame(game)}
            data-testid={`button-edit-${game.id}`}
          >
            <Edit className="h-3.5 w-3.5 mr-1" />
            Edit
          </Button>
          {game.status !== "finished" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSettleGame(game)}
              data-testid={`button-settle-${game.id}`}
            >
              <Trophy className="h-3.5 w-3.5 mr-1" />
              Settle
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AddGameForm />

      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Active Games ({nonFinished.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : nonFinished.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No active games</p>
          ) : (
            <div className="space-y-2">
              {nonFinished.map((g) => <GameRow key={g.id} game={g} />)}
            </div>
          )}
        </CardContent>
      </Card>

      {finished.length > 0 && (
        <Card className="bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-muted-foreground">Finished Games ({finished.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {finished.map((g) => <GameRow key={g.id} game={g} />)}
            </div>
          </CardContent>
        </Card>
      )}

      {editGame && (
        <EditOddsDialog game={editGame} open onClose={() => setEditGame(null)} />
      )}
      {settleGame && (
        <SettleDialog game={settleGame} open onClose={() => setSettleGame(null)} />
      )}
    </div>
  );
}

// ── Bets Tab ──────────────────────────────────────────────────────

function BetsTab() {
  const { data: bets = [], isLoading: bLoading } = useQuery<Bet[]>({
    queryKey: ["/api/admin/bets"],
  });
  const { data: parlays = [], isLoading: pLoading } = useQuery<Parlay[]>({
    queryKey: ["/api/admin/parlays"],
  });

  const pendingBets = bets.filter((b) => b.status === "pending").length;
  const pendingParlays = parlays.filter((p) => p.status === "pending").length;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Total Bets", value: bets.length, icon: Ticket },
          { label: "Total Parlays", value: parlays.length, icon: TrendingUp },
          { label: "Pending Bets", value: pendingBets, icon: Clock },
          { label: "Pending Parlays", value: pendingParlays, icon: Clock },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="bg-card">
            <CardContent className="p-3 text-center">
              <Icon className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bets List */}
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">All Bets</CardTitle>
        </CardHeader>
        <CardContent>
          {bLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : bets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No bets placed yet</p>
          ) : (
            <div className="space-y-2">
              {bets.map((bet) => (
                <div
                  key={bet.id}
                  className="flex items-center justify-between p-3 rounded-md bg-muted/30 text-sm"
                  data-testid={`admin-bet-${bet.id}`}
                >
                  <div>
                    <p className="font-medium">
                      {bet.selection === "home" ? bet.game.homeTeam :
                       bet.selection === "away" ? bet.game.awayTeam : bet.selection.toUpperCase()}{" "}
                      · {bet.betType}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {bet.game.awayTeam} @ {bet.game.homeTeam} · {formatOdds(bet.odds)}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={bet.status} />
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatCurrency(bet.stake)} → {formatCurrency(bet.potentialPayout)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Parlays List */}
      {parlays.length > 0 && (
        <Card className="bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">All Parlays</CardTitle>
          </CardHeader>
          <CardContent>
            {pLoading ? (
              <div className="space-y-2">{[1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : (
              <div className="space-y-2">
                {parlays.map((parlay) => (
                  <div
                    key={parlay.id}
                    className="flex items-center justify-between p-3 rounded-md bg-muted/30 text-sm"
                    data-testid={`admin-parlay-${parlay.id}`}
                  >
                    <div>
                      <p className="font-medium">{parlay.selections.length}-Leg Parlay</p>
                      <p className="text-xs text-muted-foreground">
                        {formatOdds(parlay.totalOdds)} · {parlay.selections.length} selections
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={parlay.status} />
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatCurrency(parlay.stake)} → {formatCurrency(parlay.potentialPayout)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Main Admin Page ───────────────────────────────────────────────

export default function Admin() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user?.isAdmin) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <Shield className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-30" />
        <h1 className="text-xl font-bold mb-2">Admin Access Required</h1>
        <p className="text-muted-foreground text-sm">You need an admin account to view this page.</p>
        <Button className="mt-4" onClick={() => setLocation("/")} variant="outline">
          Go Home
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/")} data-testid="button-admin-back">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
            <Shield className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold leading-tight">Admin Panel</h1>
            <p className="text-xs text-muted-foreground">Manage games, odds, and settlements</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="games">
        <TabsList className="mb-6">
          <TabsTrigger value="games" data-testid="tab-admin-games">
            Games & Odds
          </TabsTrigger>
          <TabsTrigger value="bets" data-testid="tab-admin-bets">
            All Tickets
          </TabsTrigger>
        </TabsList>

        <TabsContent value="games" className="mt-0">
          <GamesTab />
        </TabsContent>

        <TabsContent value="bets" className="mt-0">
          <BetsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
