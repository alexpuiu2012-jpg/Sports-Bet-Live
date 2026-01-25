import { Button } from "@/components/ui/button";
import { SportIcon } from "./SportIcon";
import { sports, type Sport } from "@shared/schema";
import { cn } from "@/lib/utils";
import { Flame } from "lucide-react";

interface SportsNavProps {
  selectedSport: Sport | "all";
  onSelectSport: (sport: Sport | "all") => void;
}

export function SportsNav({ selectedSport, onSelectSport }: SportsNavProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
      <Button
        variant={selectedSport === "all" ? "default" : "secondary"}
        size="sm"
        onClick={() => onSelectSport("all")}
        className="shrink-0"
        data-testid="button-sport-all"
      >
        <Flame className="h-4 w-4 mr-1" />
        All Sports
      </Button>
      {sports.map((sport) => (
        <Button
          key={sport.id}
          variant={selectedSport === sport.id ? "default" : "secondary"}
          size="sm"
          onClick={() => onSelectSport(sport.id)}
          className="shrink-0"
          data-testid={`button-sport-${sport.id}`}
        >
          <SportIcon sport={sport.id} className="h-4 w-4 mr-1" />
          {sport.name}
        </Button>
      ))}
    </div>
  );
}

interface SportsTabsProps {
  selectedSport: Sport | "all";
  onSelectSport: (sport: Sport | "all") => void;
  className?: string;
}

export function SportsTabs({ selectedSport, onSelectSport, className }: SportsTabsProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <button
        onClick={() => onSelectSport("all")}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors hover-elevate",
          selectedSport === "all"
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground/70"
        )}
        data-testid="tab-sport-all"
      >
        <Flame className="h-4 w-4" />
        All Sports
      </button>
      {sports.map((sport) => (
        <button
          key={sport.id}
          onClick={() => onSelectSport(sport.id)}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors hover-elevate",
            selectedSport === sport.id
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground/70"
          )}
          data-testid={`tab-sport-${sport.id}`}
        >
          <SportIcon sport={sport.id} className="h-4 w-4" />
          {sport.name}
        </button>
      ))}
    </div>
  );
}
