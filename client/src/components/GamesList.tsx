import { useQuery } from "@tanstack/react-query";
import { GameCard } from "./GameCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import type { Game, Sport } from "@shared/schema";

interface GamesListProps {
  sport: Sport | "all";
  filter?: "live" | "upcoming" | "all";
}

export function GamesList({ sport, filter = "all" }: GamesListProps) {
  const { data: games, isLoading, error } = useQuery<Game[]>({
    queryKey: ["/api/games", sport, filter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (sport !== "all") params.set("sport", sport);
      if (filter !== "all") params.set("status", filter);
      const res = await fetch(`/api/games?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch games");
      return res.json();
    },
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <GamesListSkeleton />;
  }

  if (error) {
    return (
      <Card className="p-6 text-center">
        <AlertCircle className="h-12 w-12 mx-auto mb-3 text-destructive opacity-50" />
        <p className="text-muted-foreground">Failed to load games</p>
        <p className="text-sm text-muted-foreground mt-1">Please try again later</p>
      </Card>
    );
  }

  if (!games || games.length === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">No games available</p>
        <p className="text-sm text-muted-foreground mt-1">
          Check back later for upcoming events
        </p>
      </Card>
    );
  }

  const liveGames = games.filter((g) => g.status === "live");
  const upcomingGames = games.filter((g) => g.status === "upcoming");

  return (
    <div className="space-y-6">
      {liveGames.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
            Live Now
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {liveGames.map((game) => (
              <GameCard key={game.id} game={game} showSport={sport === "all"} />
            ))}
          </div>
        </section>
      )}

      {upcomingGames.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Upcoming</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {upcomingGames.map((game) => (
              <GameCard key={game.id} game={game} showSport={sport === "all"} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function GamesListSkeleton() {
  return (
    <div className="space-y-6">
      <section>
        <Skeleton className="h-6 w-32 mb-3" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Card key={i} className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-24" />
              </div>
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-6 w-8" />
                  </div>
                  <div className="flex justify-between">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-6 w-8" />
                  </div>
                </div>
                <div className="pt-2 border-t border-border">
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((j) => (
                      <div key={j} className="space-y-1">
                        <Skeleton className="h-3 w-12 mx-auto" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
