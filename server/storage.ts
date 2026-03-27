import type { 
  Game, 
  Bet, 
  Parlay, 
  InsertBet, 
  InsertParlay, 
  UserBalance,
  Sport,
  GameStatus,
  BetStatus,
  BetSelection,
  BetType,
  User,
  InsertGame,
  UpdateOdds,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { calculateParlayOdds, calculateParlayPayout, calculatePayout } from "./betting-utils";

function determineBetResult(
  betType: BetType,
  selection: string,
  line: number | undefined,
  homeScore: number,
  awayScore: number
): BetStatus {
  switch (betType) {
    case "moneyline": {
      if (homeScore === awayScore) return "push";
      if (homeScore > awayScore) return selection === "home" ? "won" : "lost";
      return selection === "away" ? "won" : "lost";
    }
    case "spread": {
      const betLine = line ?? 0;
      const diff = selection === "home"
        ? homeScore + betLine - awayScore
        : awayScore + betLine - homeScore;
      if (diff > 0) return "won";
      if (diff < 0) return "lost";
      return "push";
    }
    case "total": {
      const total = homeScore + awayScore;
      const betLine = line ?? 0;
      if (selection === "over") {
        if (total > betLine) return "won";
        if (total < betLine) return "lost";
        return "push";
      } else {
        if (total < betLine) return "won";
        if (total > betLine) return "lost";
        return "push";
      }
    }
    default:
      return "push";
  }
}

export interface IStorage {
  // Users
  createUser(username: string, passwordHash: string): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserById(id: string): Promise<User | undefined>;

  // Games
  getGames(sport?: Sport, status?: GameStatus): Promise<Game[]>;
  getGame(id: string): Promise<Game | undefined>;
  updateGame(id: string, updates: Partial<Game>): Promise<Game | undefined>;
  createGame(data: InsertGame): Promise<Game>;
  updateGameOdds(id: string, updates: UpdateOdds): Promise<Game | undefined>;
  settleGame(id: string, homeScore: number, awayScore: number): Promise<{ settledBets: number; settledParlays: number }>;

  // Admin
  getAllBets(): Promise<Bet[]>;
  getAllParlays(): Promise<Parlay[]>;
  
  // Bets (per-user)
  getBets(userId: string): Promise<Bet[]>;
  getBet(id: string): Promise<Bet | undefined>;
  createBet(userId: string, bet: InsertBet): Promise<Bet>;
  updateBetStatus(id: string, status: BetStatus): Promise<Bet | undefined>;
  
  // Parlays (per-user)
  getParlays(userId: string): Promise<Parlay[]>;
  getParlay(id: string): Promise<Parlay | undefined>;
  createParlay(userId: string, parlay: InsertParlay): Promise<Parlay>;
  updateParlayStatus(id: string, status: BetStatus): Promise<Parlay | undefined>;
  
  // Balance (per-user)
  getBalance(userId: string): Promise<UserBalance>;
  updateBalance(userId: string, amount: number): Promise<UserBalance>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private games: Map<string, Game>;
  private bets: Map<string, Bet>;
  private parlays: Map<string, Parlay>;
  private balances: Map<string, number>;
  private pendingBetsMap: Map<string, number>;

  constructor() {
    this.users = new Map();
    this.games = new Map();
    this.bets = new Map();
    this.parlays = new Map();
    this.balances = new Map();
    this.pendingBetsMap = new Map();
    this.initializeGames();
  }

  // Users
  async createUser(username: string, passwordHash: string): Promise<User> {
    const id = randomUUID();
    const isAdmin = username.toLowerCase() === "admin";
    const user: User = { id, username, passwordHash, isAdmin };
    this.users.set(id, user);
    this.balances.set(id, 1000);
    this.pendingBetsMap.set(id, 0);
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
  }

  async getUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  private initializeGames() {
    const now = new Date();
    const games: Game[] = [
      // NFL Games
      {
        id: "nfl-1",
        sport: "nfl",
        homeTeam: "Kansas City Chiefs",
        awayTeam: "Buffalo Bills",
        homeScore: 21,
        awayScore: 17,
        status: "live",
        startTime: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
        quarter: "3rd Quarter",
        timeRemaining: "8:42",
        odds: {
          homeMoneyline: -145,
          awayMoneyline: 125,
          spread: -3.5,
          spreadHome: -110,
          spreadAway: -110,
          total: 51.5,
          overOdds: -110,
          underOdds: -110,
        },
      },
      {
        id: "nfl-2",
        sport: "nfl",
        homeTeam: "San Francisco 49ers",
        awayTeam: "Philadelphia Eagles",
        homeScore: 0,
        awayScore: 0,
        status: "upcoming",
        startTime: new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString(),
        odds: {
          homeMoneyline: -120,
          awayMoneyline: 100,
          spread: -1.5,
          spreadHome: -110,
          spreadAway: -110,
          total: 47.5,
          overOdds: -108,
          underOdds: -112,
        },
      },
      {
        id: "nfl-3",
        sport: "nfl",
        homeTeam: "Dallas Cowboys",
        awayTeam: "New York Giants",
        homeScore: 14,
        awayScore: 7,
        status: "live",
        startTime: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString(),
        quarter: "2nd Quarter",
        timeRemaining: "2:15",
        odds: {
          homeMoneyline: -280,
          awayMoneyline: 230,
          spread: -7.5,
          spreadHome: -110,
          spreadAway: -110,
          total: 44.5,
          overOdds: -105,
          underOdds: -115,
        },
      },
      // NBA Games
      {
        id: "nba-1",
        sport: "nba",
        homeTeam: "Los Angeles Lakers",
        awayTeam: "Boston Celtics",
        homeScore: 88,
        awayScore: 92,
        status: "live",
        startTime: new Date(now.getTime() - 1.5 * 60 * 60 * 1000).toISOString(),
        quarter: "4th Quarter",
        timeRemaining: "4:30",
        odds: {
          homeMoneyline: 140,
          awayMoneyline: -165,
          spread: 3.5,
          spreadHome: -110,
          spreadAway: -110,
          total: 224.5,
          overOdds: -110,
          underOdds: -110,
        },
      },
      {
        id: "nba-2",
        sport: "nba",
        homeTeam: "Golden State Warriors",
        awayTeam: "Phoenix Suns",
        homeScore: 0,
        awayScore: 0,
        status: "upcoming",
        startTime: new Date(now.getTime() + 5 * 60 * 60 * 1000).toISOString(),
        odds: {
          homeMoneyline: -135,
          awayMoneyline: 115,
          spread: -2.5,
          spreadHome: -110,
          spreadAway: -110,
          total: 232.5,
          overOdds: -110,
          underOdds: -110,
        },
      },
      {
        id: "nba-3",
        sport: "nba",
        homeTeam: "Milwaukee Bucks",
        awayTeam: "Miami Heat",
        homeScore: 0,
        awayScore: 0,
        status: "upcoming",
        startTime: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        odds: {
          homeMoneyline: -180,
          awayMoneyline: 155,
          spread: -4.5,
          spreadHome: -110,
          spreadAway: -110,
          total: 218.5,
          overOdds: -108,
          underOdds: -112,
        },
      },
      // MLB Games
      {
        id: "mlb-1",
        sport: "mlb",
        homeTeam: "New York Yankees",
        awayTeam: "Boston Red Sox",
        homeScore: 3,
        awayScore: 5,
        status: "live",
        startTime: new Date(now.getTime() - 2.5 * 60 * 60 * 1000).toISOString(),
        quarter: "7th Inning",
        timeRemaining: "",
        odds: {
          homeMoneyline: 165,
          awayMoneyline: -190,
          spread: 1.5,
          spreadHome: -130,
          spreadAway: 110,
          total: 9.5,
          overOdds: -110,
          underOdds: -110,
        },
      },
      {
        id: "mlb-2",
        sport: "mlb",
        homeTeam: "Los Angeles Dodgers",
        awayTeam: "San Diego Padres",
        homeScore: 0,
        awayScore: 0,
        status: "upcoming",
        startTime: new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString(),
        odds: {
          homeMoneyline: -155,
          awayMoneyline: 135,
          spread: -1.5,
          spreadHome: 105,
          spreadAway: -125,
          total: 8.5,
          overOdds: -105,
          underOdds: -115,
        },
      },
      // Soccer Games
      {
        id: "soccer-1",
        sport: "soccer",
        homeTeam: "Manchester United",
        awayTeam: "Liverpool",
        homeScore: 1,
        awayScore: 1,
        status: "live",
        startTime: new Date(now.getTime() - 0.75 * 60 * 60 * 1000).toISOString(),
        quarter: "2nd Half",
        timeRemaining: "68'",
        odds: {
          homeMoneyline: 280,
          awayMoneyline: 165,
          spread: 0.5,
          spreadHome: -120,
          spreadAway: 100,
          total: 2.5,
          overOdds: -135,
          underOdds: 115,
        },
      },
      {
        id: "soccer-2",
        sport: "soccer",
        homeTeam: "Real Madrid",
        awayTeam: "Barcelona",
        homeScore: 0,
        awayScore: 0,
        status: "upcoming",
        startTime: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
        odds: {
          homeMoneyline: 125,
          awayMoneyline: 185,
          spread: -0.5,
          spreadHome: -105,
          spreadAway: -115,
          total: 2.5,
          overOdds: -125,
          underOdds: 105,
        },
      },
      {
        id: "soccer-3",
        sport: "soccer",
        homeTeam: "Arsenal",
        awayTeam: "Chelsea",
        homeScore: 0,
        awayScore: 0,
        status: "upcoming",
        startTime: new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString(),
        odds: {
          homeMoneyline: -110,
          awayMoneyline: 240,
          spread: -0.5,
          spreadHome: -130,
          spreadAway: 110,
          total: 2.5,
          overOdds: -110,
          underOdds: -110,
        },
      },
    ];

    games.forEach((game) => {
      this.games.set(game.id, game);
    });
  }

  async getGames(sport?: Sport, status?: GameStatus): Promise<Game[]> {
    let games = Array.from(this.games.values());
    
    if (sport) {
      games = games.filter((g) => g.sport === sport);
    }
    
    if (status) {
      games = games.filter((g) => g.status === status);
    }
    
    games.sort((a, b) => {
      if (a.status === "live" && b.status !== "live") return -1;
      if (a.status !== "live" && b.status === "live") return 1;
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });
    
    return games;
  }

  async getGame(id: string): Promise<Game | undefined> {
    return this.games.get(id);
  }

  async updateGame(id: string, updates: Partial<Game>): Promise<Game | undefined> {
    const game = this.games.get(id);
    if (!game) return undefined;
    
    const updatedGame = { ...game, ...updates };
    this.games.set(id, updatedGame);
    return updatedGame;
  }

  async createGame(data: InsertGame): Promise<Game> {
    const id = `custom-${randomUUID().slice(0, 8)}`;
    const game: Game = {
      id,
      sport: data.sport,
      homeTeam: data.homeTeam,
      awayTeam: data.awayTeam,
      homeScore: 0,
      awayScore: 0,
      status: data.status ?? "upcoming",
      startTime: data.startTime,
      odds: {
        homeMoneyline: data.homeMoneyline,
        awayMoneyline: data.awayMoneyline,
        spread: data.spread,
        spreadHome: data.spreadHome,
        spreadAway: data.spreadAway,
        total: data.total,
        overOdds: data.overOdds,
        underOdds: data.underOdds,
      },
    };
    this.games.set(id, game);
    return game;
  }

  async updateGameOdds(id: string, updates: UpdateOdds): Promise<Game | undefined> {
    const game = this.games.get(id);
    if (!game) return undefined;

    const updatedGame: Game = {
      ...game,
      status: updates.status ?? game.status,
      quarter: updates.quarter ?? game.quarter,
      timeRemaining: updates.timeRemaining ?? game.timeRemaining,
      odds: {
        ...game.odds,
        ...(updates.homeMoneyline !== undefined && { homeMoneyline: updates.homeMoneyline }),
        ...(updates.awayMoneyline !== undefined && { awayMoneyline: updates.awayMoneyline }),
        ...(updates.spread !== undefined && { spread: updates.spread }),
        ...(updates.spreadHome !== undefined && { spreadHome: updates.spreadHome }),
        ...(updates.spreadAway !== undefined && { spreadAway: updates.spreadAway }),
        ...(updates.total !== undefined && { total: updates.total }),
        ...(updates.overOdds !== undefined && { overOdds: updates.overOdds }),
        ...(updates.underOdds !== undefined && { underOdds: updates.underOdds }),
      },
    };

    this.games.set(id, updatedGame);
    return updatedGame;
  }

  async settleGame(id: string, homeScore: number, awayScore: number): Promise<{ settledBets: number; settledParlays: number }> {
    const game = await this.getGame(id);
    if (!game) throw new Error("Game not found");

    // Mark game as finished with final scores
    await this.updateGame(id, { status: "finished", homeScore, awayScore });

    let settledBets = 0;
    let settledParlays = 0;

    // Settle single bets
    for (const bet of this.bets.values()) {
      if (bet.gameId !== id || bet.status !== "pending") continue;
      const result = determineBetResult(bet.betType, bet.selection, bet.line, homeScore, awayScore);
      await this.updateBetStatus(bet.id, result);
      settledBets++;
    }

    // Settle parlays (same-game parlays have all legs from this game)
    for (const parlay of this.parlays.values()) {
      if (parlay.status !== "pending") continue;
      // Only settle if ALL legs are from this game
      const allFromGame = parlay.selections.every((s) => s.gameId === id);
      if (!allFromGame) continue;

      const legResults = parlay.selections.map((sel) =>
        determineBetResult(sel.betType, sel.selection, sel.line, homeScore, awayScore)
      );

      let parlayResult: BetStatus;
      if (legResults.some((r) => r === "lost")) {
        parlayResult = "lost";
      } else if (legResults.every((r) => r === "push")) {
        parlayResult = "push";
      } else {
        parlayResult = "won";
      }

      await this.updateParlayStatus(parlay.id, parlayResult);
      settledParlays++;
    }

    return { settledBets, settledParlays };
  }

  async getAllBets(): Promise<Bet[]> {
    return Array.from(this.bets.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getAllParlays(): Promise<Parlay[]> {
    return Array.from(this.parlays.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getBets(userId: string): Promise<Bet[]> {
    return Array.from(this.bets.values())
      .filter((b) => b.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getBet(id: string): Promise<Bet | undefined> {
    return this.bets.get(id);
  }

  async createBet(userId: string, insertBet: InsertBet): Promise<Bet> {
    const game = await this.getGame(insertBet.gameId);
    if (!game) {
      throw new Error("Game not found");
    }

    const balance = this.balances.get(userId) ?? 0;
    if (balance < insertBet.stake) {
      throw new Error("Insufficient balance");
    }

    const id = randomUUID();
    const potentialPayout = calculatePayout(insertBet.stake, insertBet.odds);
    
    const bet: Bet = {
      id,
      userId,
      gameId: insertBet.gameId,
      game,
      betType: insertBet.betType,
      selection: insertBet.selection,
      odds: insertBet.odds,
      line: insertBet.line,
      stake: insertBet.stake,
      potentialPayout,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    this.bets.set(id, bet);
    this.balances.set(userId, balance - insertBet.stake);
    this.pendingBetsMap.set(userId, (this.pendingBetsMap.get(userId) ?? 0) + insertBet.stake);
    
    return bet;
  }

  async updateBetStatus(id: string, status: BetStatus): Promise<Bet | undefined> {
    const bet = this.bets.get(id);
    if (!bet) return undefined;

    const updatedBet = { ...bet, status };
    this.bets.set(id, updatedBet);

    if (bet.status === "pending") {
      const userId = bet.userId;
      this.pendingBetsMap.set(userId, (this.pendingBetsMap.get(userId) ?? 0) - bet.stake);
      if (status === "won") {
        this.balances.set(userId, (this.balances.get(userId) ?? 0) + bet.potentialPayout);
      } else if (status === "push") {
        this.balances.set(userId, (this.balances.get(userId) ?? 0) + bet.stake);
      }
    }

    return updatedBet;
  }

  async getParlays(userId: string): Promise<Parlay[]> {
    return Array.from(this.parlays.values())
      .filter((p) => p.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getParlay(id: string): Promise<Parlay | undefined> {
    return this.parlays.get(id);
  }

  async createParlay(userId: string, insertParlay: InsertParlay): Promise<Parlay> {
    if (insertParlay.selections.length < 2) {
      throw new Error("Parlay must have at least 2 selections");
    }

    const balance = this.balances.get(userId) ?? 0;
    if (balance < insertParlay.stake) {
      throw new Error("Insufficient balance");
    }

    const selections: BetSelection[] = await Promise.all(
      insertParlay.selections.map(async (sel) => {
        const game = await this.getGame(sel.gameId);
        if (!game) {
          throw new Error(`Game ${sel.gameId} not found`);
        }
        return {
          id: `${sel.gameId}-${sel.betType}-${sel.selection}`,
          gameId: sel.gameId,
          game,
          betType: sel.betType,
          selection: sel.selection,
          odds: sel.odds,
          line: sel.line,
        };
      })
    );

    const id = randomUUID();
    const totalOdds = calculateParlayOdds(selections);
    const potentialPayout = calculateParlayPayout(insertParlay.stake, selections);

    const parlay: Parlay = {
      id,
      userId,
      selections,
      stake: insertParlay.stake,
      totalOdds,
      potentialPayout,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    this.parlays.set(id, parlay);
    this.balances.set(userId, balance - insertParlay.stake);
    this.pendingBetsMap.set(userId, (this.pendingBetsMap.get(userId) ?? 0) + insertParlay.stake);

    return parlay;
  }

  async updateParlayStatus(id: string, status: BetStatus): Promise<Parlay | undefined> {
    const parlay = this.parlays.get(id);
    if (!parlay) return undefined;

    const updatedParlay = { ...parlay, status };
    this.parlays.set(id, updatedParlay);

    if (parlay.status === "pending") {
      const userId = parlay.userId;
      this.pendingBetsMap.set(userId, (this.pendingBetsMap.get(userId) ?? 0) - parlay.stake);
      if (status === "won") {
        this.balances.set(userId, (this.balances.get(userId) ?? 0) + parlay.potentialPayout);
      } else if (status === "push") {
        this.balances.set(userId, (this.balances.get(userId) ?? 0) + parlay.stake);
      }
    }

    return updatedParlay;
  }

  async getBalance(userId: string): Promise<UserBalance> {
    return {
      balance: this.balances.get(userId) ?? 0,
      pendingBets: this.pendingBetsMap.get(userId) ?? 0,
    };
  }

  async updateBalance(userId: string, amount: number): Promise<UserBalance> {
    this.balances.set(userId, (this.balances.get(userId) ?? 0) + amount);
    return this.getBalance(userId);
  }
}

export const storage = new MemStorage();
