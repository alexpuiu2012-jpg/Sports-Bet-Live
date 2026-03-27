import { ThemeToggle } from "./ThemeToggle";
import { BalanceDisplay } from "./BalanceDisplay";
import { Button } from "@/components/ui/button";
import { Zap, History, LogOut, User, Ticket, Shield } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BettingHistory } from "./BettingHistory";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "wouter";

export function Header() {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();

  async function handleLogout() {
    await logout();
    setLocation("/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Logo */}
          <button
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            onClick={() => setLocation("/")}
            data-testid="link-home"
          >
            <div className="flex items-center justify-center h-8 w-8 rounded-md bg-primary">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">BetPro</span>
          </button>

          {/* Right Side */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <BalanceDisplay />

                {/* My Bets nav link - desktop */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden md:flex gap-1.5 text-sm"
                  onClick={() => setLocation("/my-bets")}
                  data-testid="link-my-bets"
                >
                  <Ticket className="h-4 w-4" />
                  My Bets
                </Button>

                {/* Mobile History Button */}
                <Sheet>
                  <SheetTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="lg:hidden"
                      data-testid="button-mobile-history"
                    >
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

                {/* User Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5"
                      data-testid="button-user-menu"
                    >
                      <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                        <span className="text-xs font-bold text-primary-foreground">
                          {user.username.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="hidden sm:block text-sm font-medium" data-testid="text-username">
                        {user.username}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => setLocation("/my-bets")}
                      data-testid="menu-my-bets"
                    >
                      <Ticket className="h-4 w-4 mr-2" />
                      My Bets
                    </DropdownMenuItem>
                    {user.isAdmin && (
                      <DropdownMenuItem
                        onClick={() => setLocation("/admin")}
                        data-testid="menu-admin"
                      >
                        <Shield className="h-4 w-4 mr-2" />
                        Admin Panel
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="text-destructive focus:text-destructive"
                      data-testid="menu-logout"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Button
                size="sm"
                onClick={() => setLocation("/login")}
                data-testid="button-login"
              >
                <User className="h-4 w-4 mr-1.5" />
                Sign In
              </Button>
            )}

            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
