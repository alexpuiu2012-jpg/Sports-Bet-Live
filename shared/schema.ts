import { pgTable, text, varchar, integer, real, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Sports types
export type Sport = "nfl" | "nba" | "mlb" | "soccer";

export const sports: { id: Sport; name: string; icon: string }[] = [
  { id: "nfl", name: "NFL", icon: "football" },
  { id: "nba", name: "NBA", icon: "basketball" },
  { id: "mlb", name: "MLB", icon: "baseball" },
  { id: "soccer", name: "Soccer", icon: "soccer" },
];

// Game status
export type GameStatus = "upcoming" | "live" | "finished";

// Bet types
export type BetType = "moneyline" | "spread" | "total";

// Bet status
export type BetStatus = "pending" | "won" | "lost" | "push";

// Game interface (used for in-memory storage)
export interface Game {
  id: string;
  sport: Sport;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  status: GameStatus;
  startTime: string;
  quarter?: string;
  timeRemaining?: string;
  odds: {
    homeMoneyline: number;
    awayMoneyline: number;
    spread: number;
    spreadHome: number;
    spreadAway: number;
    total: number;
    overOdds: number;
    underOdds: number;
  };
}

// Bet selection for bet slip
export interface BetSelection {
  id: string;
  gameId: string;
  game: Game;
  betType: BetType;
  selection: string;
  odds: number;
  line?: number;
}

// Parlay interface
export interface Parlay {
  id: string;
  userId: string;
  selections: BetSelection[];
  stake: number;
  totalOdds: number;
  potentialPayout: number;
  status: BetStatus;
  createdAt: string;
}

// Single bet interface
export interface Bet {
  id: string;
  userId: string;
  gameId: string;
  game: Game;
  betType: BetType;
  selection: string;
  odds: number;
  line?: number;
  stake: number;
  potentialPayout: number;
  status: BetStatus;
  createdAt: string;
}

// User balance
export interface UserBalance {
  balance: number;
  pendingBets: number;
}

// User interface
export interface User {
  id: string;
  username: string;
  passwordHash: string;
}

// Insert schemas for validation
export const insertBetSchema = z.object({
  gameId: z.string(),
  betType: z.enum(["moneyline", "spread", "total"]),
  selection: z.string(),
  odds: z.number(),
  line: z.number().optional(),
  stake: z.number().min(1),
});

export const insertParlaySchema = z.object({
  selections: z.array(z.object({
    gameId: z.string(),
    betType: z.enum(["moneyline", "spread", "total"]),
    selection: z.string(),
    odds: z.number(),
    line: z.number().optional(),
  })),
  stake: z.number().min(1),
});

export const registerSchema = z.object({
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers and underscores"),
  password: z.string().min(6),
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export type InsertBet = z.infer<typeof insertBetSchema>;
export type InsertParlay = z.infer<typeof insertParlaySchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
