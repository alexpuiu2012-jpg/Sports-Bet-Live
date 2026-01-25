import { ThemeToggle } from "./ThemeToggle";
import { BalanceDisplay } from "./BalanceDisplay";
import { Button } from "@/components/ui/button";
import { Zap, History, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BettingHistory } from "./BettingHistory";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center h-8 w-8 rounded-md bg-primary">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">BetPro</span>
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2">
            <BalanceDisplay />

            {/* Mobile History Button */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" data-testid="button-mobile-history">
                  <History className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-full sm:max-w-md p-0">
                <SheetHeader className="p-4 border-b">
                  <SheetTitle>Betting History</SheetTitle>
                </SheetHeader>
                <div className="p-4 overflow-auto h-[calc(100vh-80px)]">
                  <BettingHistory />
                </div>
              </SheetContent>
            </Sheet>

            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
