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

export type InsertBet = z.infer<typeof insertBetSchema>;
export type InsertParlay = z.infer<typeof insertParlaySchema>;

// Users table for basic user tracking
export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
