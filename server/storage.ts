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
  BetSelection
} from "@shared/schema";
import { randomUUID } from "crypto";
import { calculateParlayOdds, calculateParlayPayout, calculatePayout } from "./betting-utils";

export interface IStorage {
  // Games
  getGames(sport?: Sport, status?: GameStatus): Promise<Game[]>;
  getGame(id: string): Promise<Game | undefined>;
  updateGame(id: string, updates: Partial<Game>): Promise<Game | undefined>;
  
  // Bets
  getBets(): Promise<Bet[]>;
  getBet(id: string): Promise<Bet | undefined>;
  createBet(bet: InsertBet): Promise<Bet>;
  updateBetStatus(id: string, status: BetStatus): Promise<Bet | undefined>;
  
  // Parlays
  getParlays(): Promise<Parlay[]>;
  getParlay(id: string): Promise<Parlay | undefined>;
  createParlay(parlay: InsertParlay): Promise<Parlay>;
  updateParlayStatus(id: string, status: BetStatus): Promise<Parlay | undefined>;
  
  // Balance
  getBalance(): Promise<UserBalance>;
  updateBalance(amount: number): Promise<UserBalance>;
}

export class MemStorage implements IStorage {
  private games: Map<string, Game>;
  private bets: Map<string, Bet>;
  private parlays: Map<string, Parlay>;
  private balance: number = 1000;
  private pendingBets: number = 0;

  constructor() {
    this.games = new Map();
    this.bets = new Map();
    this.parlays = new Map();
    this.initializeGames();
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
    
    // Sort: live first, then by start time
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

  async getBets(): Promise<Bet[]> {
    return Array.from(this.bets.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getBet(id: string): Promise<Bet | undefined> {
    return this.bets.get(id);
  }

  async createBet(insertBet: InsertBet): Promise<Bet> {
    const game = await this.getGame(insertBet.gameId);
    if (!game) {
      throw new Error("Game not found");
    }

    if (this.balance < insertBet.stake) {
      throw new Error("Insufficient balance");
    }

    const id = randomUUID();
    const potentialPayout = calculatePayout(insertBet.stake, insertBet.odds);
    
    const bet: Bet = {
      id,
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
    this.balance -= insertBet.stake;
    this.pendingBets += insertBet.stake;
    
    return bet;
  }

  async updateBetStatus(id: string, status: BetStatus): Promise<Bet | undefined> {
    const bet = this.bets.get(id);
    if (!bet) return undefined;

    const updatedBet = { ...bet, status };
    this.bets.set(id, updatedBet);

    // Update balance based on result
    if (bet.status === "pending") {
      this.pendingBets -= bet.stake;
      if (status === "won") {
        this.balance += bet.potentialPayout;
      } else if (status === "push") {
        this.balance += bet.stake;
      }
    }

    return updatedBet;
  }

  async getParlays(): Promise<Parlay[]> {
    return Array.from(this.parlays.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getParlay(id: string): Promise<Parlay | undefined> {
    return this.parlays.get(id);
  }

  async createParlay(insertParlay: InsertParlay): Promise<Parlay> {
    if (insertParlay.selections.length < 2) {
      throw new Error("Parlay must have at least 2 selections");
    }

    if (this.balance < insertParlay.stake) {
      throw new Error("Insufficient balance");
    }

    // Fetch games for all selections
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
      selections,
      stake: insertParlay.stake,
      totalOdds,
      potentialPayout,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    this.parlays.set(id, parlay);
    this.balance -= insertParlay.stake;
    this.pendingBets += insertParlay.stake;

    return parlay;
  }

  async updateParlayStatus(id: string, status: BetStatus): Promise<Parlay | undefined> {
    const parlay = this.parlays.get(id);
    if (!parlay) return undefined;

    const updatedParlay = { ...parlay, status };
    this.parlays.set(id, updatedParlay);

    // Update balance based on result
    if (parlay.status === "pending") {
      this.pendingBets -= parlay.stake;
      if (status === "won") {
        this.balance += parlay.potentialPayout;
      } else if (status === "push") {
        this.balance += parlay.stake;
      }
    }

    return updatedParlay;
  }

  async getBalance(): Promise<UserBalance> {
    return {
      balance: this.balance,
      pendingBets: this.pendingBets,
    };
  }

  async updateBalance(amount: number): Promise<UserBalance> {
    this.balance += amount;
    return this.getBalance();
  }
}

export const storage = new MemStorage();
