import { useState } from "react";
import { GamesList } from "@/components/GamesList";
import { SportsNav } from "@/components/SportsNav";
import { BetSlip, MobileBetSlipButton } from "@/components/BetSlip";
import { BettingHistory } from "@/components/BettingHistory";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useBetSlip } from "@/context/BetSlipContext";
import type { Sport } from "@shared/schema";
import { Flame, Clock, History } from "lucide-react";

export default function Home() {
  const [selectedSport, setSelectedSport] = useState<Sport | "all">("all");
  const { isBetSlipOpen, closeBetSlip, selections } = useBetSlip();

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Content */}
          <div className="flex-1 space-y-6">
            {/* Sports Navigation */}
            <SportsNav
              selectedSport={selectedSport}
              onSelectSport={setSelectedSport}
            />

            {/* Games Tabs */}
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="all" className="gap-1" data-testid="tab-games-all">
                  <Flame className="h-4 w-4" />
                  All
                </TabsTrigger>
                <TabsTrigger value="live" className="gap-1" data-testid="tab-games-live">
                  <span className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
                  Live
                </TabsTrigger>
                <TabsTrigger value="upcoming" className="gap-1" data-testid="tab-games-upcoming">
                  <Clock className="h-4 w-4" />
                  Upcoming
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-0">
                <GamesList sport={selectedSport} filter="all" />
              </TabsContent>
              <TabsContent value="live" className="mt-0">
                <GamesList sport={selectedSport} filter="live" />
              </TabsContent>
              <TabsContent value="upcoming" className="mt-0">
                <GamesList sport={selectedSport} filter="upcoming" />
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar - Desktop */}
          <div className="hidden lg:block w-80 space-y-6">
            <BetSlip />
            <BettingHistory />
          </div>
        </div>
      </div>

      {/* Mobile Bet Slip Button */}
      <MobileBetSlipButton />

      {/* Mobile Bet Slip Sheet */}
      <Sheet open={isBetSlipOpen && selections.length > 0} onOpenChange={(open) => !open && closeBetSlip()}>
        <SheetContent side="bottom" className="h-[80vh] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Bet Slip</SheetTitle>
          </SheetHeader>
          <div className="h-full overflow-auto p-4">
            <BetSlip />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
