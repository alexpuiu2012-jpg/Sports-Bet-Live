import { createContext, useContext, useState, useCallback, useMemo } from "react";
import type { BetSelection, Game, BetType } from "@shared/schema";
import { calculateParlayOdds, calculateParlayPayout } from "@/lib/betting";

interface BetSlipContextType {
  selections: BetSelection[];
  stake: number;
  isParlay: boolean;
  isSameGameParlay: boolean;
  parlayGameId: string | null;
  addSelection: (selection: Omit<BetSelection, "id">) => void;
  removeSelection: (id: string) => void;
  clearSelections: () => void;
  setStake: (stake: number) => void;
  toggleParlay: () => void;
  hasSelection: (gameId: string, betType: BetType, selection: string) => boolean;
  canAddToParlay: (gameId: string) => boolean;
  parlayOdds: number;
  parlayPayout: number;
  isBetSlipOpen: boolean;
  openBetSlip: () => void;
  closeBetSlip: () => void;
}

const BetSlipContext = createContext<BetSlipContextType | undefined>(undefined);

export function BetSlipProvider({ children }: { children: React.ReactNode }) {
  const [selections, setSelections] = useState<BetSelection[]>([]);
  const [stake, setStake] = useState<number>(10);
  const [isParlay, setIsParlay] = useState(false);
  const [isBetSlipOpen, setIsBetSlipOpen] = useState(false);

  const isSameGameParlay = useMemo(() => {
    if (!isParlay || selections.length < 2) return false;
    const gameIds = new Set(selections.map(s => s.gameId));
    return gameIds.size === 1;
  }, [isParlay, selections]);

  const parlayGameId = useMemo(() => {
    if (isParlay && selections.length > 0) {
      return selections[0].gameId;
    }
    return null;
  }, [isParlay, selections]);

  const canAddToParlay = useCallback((gameId: string) => {
    if (!isParlay) return true;
    if (selections.length === 0) return true;
    return selections[0].gameId === gameId;
  }, [isParlay, selections]);

  const addSelection = useCallback((selection: Omit<BetSelection, "id">) => {
    const id = `${selection.gameId}-${selection.betType}-${selection.selection}`;
    
    setSelections((prev) => {
      // Check if already exists
      const exists = prev.find((s) => s.id === id);
      if (exists) {
        // Remove if clicking same selection
        return prev.filter((s) => s.id !== id);
      }
      
      // Remove any existing bet of same type on same game
      const filtered = prev.filter(
        (s) => !(s.gameId === selection.gameId && s.betType === selection.betType)
      );
      
      return [...filtered, { ...selection, id }];
    });
    
    setIsBetSlipOpen(true);
  }, []);

  const removeSelection = useCallback((id: string) => {
    setSelections((prev) => {
      const newSelections = prev.filter((s) => s.id !== id);
      return newSelections;
    });
  }, []);

  const clearSelections = useCallback(() => {
    setSelections([]);
    setIsParlay(false);
  }, []);

  const toggleParlay = useCallback(() => {
    setIsParlay((prev) => !prev);
  }, []);

  const hasSelection = useCallback(
    (gameId: string, betType: BetType, selection: string) => {
      const id = `${gameId}-${betType}-${selection}`;
      return selections.some((s) => s.id === id);
    },
    [selections]
  );

  const parlayOdds = calculateParlayOdds(selections);
  const parlayPayout = calculateParlayPayout(stake, selections);

  const openBetSlip = useCallback(() => setIsBetSlipOpen(true), []);
  const closeBetSlip = useCallback(() => setIsBetSlipOpen(false), []);

  return (
    <BetSlipContext.Provider
      value={{
        selections,
        stake,
        isParlay,
        isSameGameParlay,
        parlayGameId,
        addSelection,
        removeSelection,
        clearSelections,
        setStake,
        toggleParlay,
        hasSelection,
        canAddToParlay,
        parlayOdds,
        parlayPayout,
        isBetSlipOpen,
        openBetSlip,
        closeBetSlip,
      }}
    >
      {children}
    </BetSlipContext.Provider>
  );
}

export function useBetSlip() {
  const context = useContext(BetSlipContext);
  if (!context) {
    throw new Error("useBetSlip must be used within a BetSlipProvider");
  }
  return context;
}
