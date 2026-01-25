import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertBetSchema, insertParlaySchema } from "@shared/schema";
import type { Sport, GameStatus, Game } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // WebSocket setup for real-time odds updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  const clients = new Set<WebSocket>();
  
  wss.on('connection', (ws) => {
    clients.add(ws);
    
    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  // Broadcast odds updates to all connected clients
  function broadcastOddsUpdate(game: Game) {
    const message = JSON.stringify({
      type: 'ODDS_UPDATE',
      payload: game,
    });
    
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // Simulate live odds updates for live games
  setInterval(async () => {
    const games = await storage.getGames(undefined, "live");
    
    for (const game of games) {
      // Random small odds movement
      const shouldUpdate = Math.random() > 0.7;
      if (!shouldUpdate) continue;

      const oddsChange = (Math.random() - 0.5) * 10;
      const newOdds = {
        ...game.odds,
        homeMoneyline: Math.round(game.odds.homeMoneyline + oddsChange),
        awayMoneyline: Math.round(game.odds.awayMoneyline - oddsChange),
      };

      // Occasionally update scores for live games
      const shouldUpdateScore = Math.random() > 0.85;
      let scoreUpdate = {};
      if (shouldUpdateScore) {
        const isHomeScore = Math.random() > 0.5;
        if (isHomeScore) {
          const points = game.sport === "nba" ? Math.floor(Math.random() * 3) + 1 : 
                        game.sport === "nfl" ? [3, 6, 7][Math.floor(Math.random() * 3)] :
                        game.sport === "mlb" ? 1 : 1;
          scoreUpdate = { homeScore: game.homeScore + points };
        } else {
          const points = game.sport === "nba" ? Math.floor(Math.random() * 3) + 1 : 
                        game.sport === "nfl" ? [3, 6, 7][Math.floor(Math.random() * 3)] :
                        game.sport === "mlb" ? 1 : 1;
          scoreUpdate = { awayScore: game.awayScore + points };
        }
      }

      const updatedGame = await storage.updateGame(game.id, {
        odds: newOdds,
        ...scoreUpdate,
      });

      if (updatedGame) {
        broadcastOddsUpdate(updatedGame);
      }
    }
  }, 5000);

  // Games endpoints
  app.get("/api/games", async (req, res) => {
    try {
      const sport = req.query.sport as Sport | undefined;
      const status = req.query.status as GameStatus | undefined;
      const games = await storage.getGames(sport, status);
      res.json(games);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch games" });
    }
  });

  app.get("/api/games/:id", async (req, res) => {
    try {
      const game = await storage.getGame(req.params.id);
      if (!game) {
        return res.status(404).json({ error: "Game not found" });
      }
      res.json(game);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch game" });
    }
  });

  // Bets endpoints
  app.get("/api/bets", async (req, res) => {
    try {
      const bets = await storage.getBets();
      res.json(bets);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bets" });
    }
  });

  app.post("/api/bets", async (req, res) => {
    try {
      const parsed = insertBetSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const bet = await storage.createBet(parsed.data);
      res.status(201).json(bet);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to create bet" });
    }
  });

  // Parlays endpoints
  app.get("/api/parlays", async (req, res) => {
    try {
      const parlays = await storage.getParlays();
      res.json(parlays);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch parlays" });
    }
  });

  app.post("/api/parlays", async (req, res) => {
    try {
      const parsed = insertParlaySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const parlay = await storage.createParlay(parsed.data);
      res.status(201).json(parlay);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to create parlay" });
    }
  });

  // Balance endpoint
  app.get("/api/balance", async (req, res) => {
    try {
      const balance = await storage.getBalance();
      res.json(balance);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch balance" });
    }
  });

  return httpServer;
}
