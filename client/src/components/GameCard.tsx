import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LiveIndicator } from "./LiveIndicator";
import { OddsButton } from "./OddsButton";
import { SportIcon } from "./SportIcon";
import { formatTime, formatDate, getSpreadDisplay } from "@/lib/betting";
import type { Game } from "@shared/schema";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: Game;
  showSport?: boolean;
}

export function GameCard({ game, showSport = false }: GameCardProps) {
  const isLive = game.status === "live";
  const isUpcoming = game.status === "upcoming";

  return (
    <Card 
      className={cn(
        "p-4 hover-elevate transition-all",
        isLive && "border-l-4 border-l-destructive"
      )}
      data-testid={`card-game-${game.id}`}
    >
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2">
          {showSport && (
            <Badge variant="secondary" className="text-xs">
              <SportIcon sport={game.sport} className="h-3 w-3 mr-1" />
              {game.sport.toUpperCase()}
            </Badge>
          )}
          {isLive ? (
            <LiveIndicator />
          ) : (
            <Badge variant="outline" className="text-xs text-muted-foreground">
              {formatDate(game.startTime)} {formatTime(game.startTime)}
            </Badge>
          )}
        </div>
        {isLive && game.quarter && (
          <span className="text-xs text-muted-foreground">
            {game.quarter} {game.timeRemaining && `- ${game.timeRemaining}`}
          </span>
        )}
      </div>

      <div className="space-y-3">
        {/* Teams and Scores */}
        <div className="space-y-2">
          <TeamRow
            team={game.awayTeam}
            score={isLive || game.status === "finished" ? game.awayScore : undefined}
            isLive={isLive}
          />
          <TeamRow
            team={game.homeTeam}
            score={isLive || game.status === "finished" ? game.homeScore : undefined}
            isLive={isLive}
            isHome
          />
        </div>

        {/* Betting Options */}
        {(isLive || isUpcoming) && (
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
            {/* Spread */}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground text-center block">Spread</span>
              <div className="flex flex-col gap-1">
                <OddsButton
                  game={game}
                  betType="spread"
                  selection="away"
                  label={getSpreadDisplay(game.odds.spread, false)}
                  odds={game.odds.spreadAway}
                  line={-game.odds.spread}
                />
                <OddsButton
                  game={game}
                  betType="spread"
                  selection="home"
                  label={getSpreadDisplay(game.odds.spread, true)}
                  odds={game.odds.spreadHome}
                  line={game.odds.spread}
                />
              </div>
            </div>

            {/* Moneyline */}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground text-center block">Moneyline</span>
              <div className="flex flex-col gap-1">
                <OddsButton
                  game={game}
                  betType="moneyline"
                  selection="away"
                  label={game.awayTeam.split(" ").pop() || ""}
                  odds={game.odds.awayMoneyline}
                />
                <OddsButton
                  game={game}
                  betType="moneyline"
                  selection="home"
                  label={game.homeTeam.split(" ").pop() || ""}
                  odds={game.odds.homeMoneyline}
                />
              </div>
            </div>

            {/* Total */}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground text-center block">Total</span>
              <div className="flex flex-col gap-1">
                <OddsButton
                  game={game}
                  betType="total"
                  selection="over"
                  label={`O ${game.odds.total}`}
                  odds={game.odds.overOdds}
                  line={game.odds.total}
                />
                <OddsButton
                  game={game}
                  betType="total"
                  selection="under"
                  label={`U ${game.odds.total}`}
                  odds={game.odds.underOdds}
                  line={game.odds.total}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

interface TeamRowProps {
  team: string;
  score?: number;
  isLive?: boolean;
  isHome?: boolean;
}

function TeamRow({ team, score, isLive, isHome }: TeamRowProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        {isHome && (
          <span className="text-xs text-muted-foreground shrink-0">@</span>
        )}
        <span className="font-medium truncate">{team}</span>
      </div>
      {score !== undefined && (
        <span className={cn(
          "text-lg font-bold tabular-nums",
          isLive && "text-primary"
        )}>
          {score}
        </span>
      )}
    </div>
  );
}
