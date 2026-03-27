import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertBetSchema, insertParlaySchema, registerSchema, loginSchema, insertGameSchema, updateOddsSchema, settleGameSchema } from "@shared/schema";
import type { Sport, GameStatus, Game } from "@shared/schema";
import { hashPassword, verifyPassword } from "./auth-utils";

// Middleware to require authentication
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

// Middleware to require admin role
async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const user = await storage.getUserById(req.session.userId);
  if (!user?.isAdmin) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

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
      const shouldUpdate = Math.random() > 0.7;
      if (!shouldUpdate) continue;

      const oddsChange = (Math.random() - 0.5) * 10;
      const newOdds = {
        ...game.odds,
        homeMoneyline: Math.round(game.odds.homeMoneyline + oddsChange),
        awayMoneyline: Math.round(game.odds.awayMoneyline - oddsChange),
      };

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

  // ── Auth endpoints ──────────────────────────────────────────────

  app.post("/api/auth/register", async (req, res) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }

      const { username, password } = parsed.data;
      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(409).json({ error: "Username already taken" });
      }

      const passwordHash = await hashPassword(password);
      const user = await storage.createUser(username, passwordHash);

      req.session.userId = user.id;
      res.status(201).json({ id: user.id, username: user.username });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid credentials" });
      }

      const { username, password } = parsed.data;
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ ok: true });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const user = await storage.getUserById(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    res.json({ id: user.id, username: user.username, isAdmin: user.isAdmin });
  });

  // ── Games endpoints ─────────────────────────────────────────────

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

  // ── Bets endpoints (require auth) ───────────────────────────────

  app.get("/api/bets", requireAuth, async (req, res) => {
    try {
      const bets = await storage.getBets(req.session.userId!);
      res.json(bets);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bets" });
    }
  });

  app.post("/api/bets", requireAuth, async (req, res) => {
    try {
      const parsed = insertBetSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const bet = await storage.createBet(req.session.userId!, parsed.data);
      res.status(201).json(bet);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to create bet" });
    }
  });

  // ── Parlays endpoints (require auth) ────────────────────────────

  app.get("/api/parlays", requireAuth, async (req, res) => {
    try {
      const parlays = await storage.getParlays(req.session.userId!);
      res.json(parlays);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch parlays" });
    }
  });

  app.post("/api/parlays", requireAuth, async (req, res) => {
    try {
      const parsed = insertParlaySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const parlay = await storage.createParlay(req.session.userId!, parsed.data);
      res.status(201).json(parlay);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to create parlay" });
    }
  });

  // ── Balance endpoint (require auth) ─────────────────────────────

  app.get("/api/balance", requireAuth, async (req, res) => {
    try {
      const balance = await storage.getBalance(req.session.userId!);
      res.json(balance);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch balance" });
    }
  });

  // ── Admin endpoints ─────────────────────────────────────────────

  // Get all games (admin uses public endpoint, same as players)

  // Create a new game
  app.post("/api/admin/games", requireAdmin, async (req, res) => {
    try {
      const parsed = insertGameSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }
      const game = await storage.createGame(parsed.data);
      res.status(201).json(game);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to create game" });
    }
  });

  // Update game odds/status
  app.patch("/api/admin/games/:id", requireAdmin, async (req, res) => {
    try {
      const parsed = updateOddsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }
      const game = await storage.updateGameOdds(req.params.id, parsed.data);
      if (!game) return res.status(404).json({ error: "Game not found" });
      res.json(game);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to update game" });
    }
  });

  // Delete a game
  app.delete("/api/admin/games/:id", requireAdmin, async (req, res) => {
    try {
      const game = await storage.getGame(req.params.id);
      if (!game) return res.status(404).json({ error: "Game not found" });
      // Just mark as finished
      await storage.updateGame(req.params.id, { status: "finished" });
      res.json({ ok: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to delete game" });
    }
  });

  // Settle a game (set result + auto-settle all bets)
  app.post("/api/admin/games/:id/settle", requireAdmin, async (req, res) => {
    try {
      const parsed = settleGameSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }
      const result = await storage.settleGame(req.params.id, parsed.data.homeScore, parsed.data.awayScore);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to settle game" });
    }
  });

  // Admin: get all bets across all users
  app.get("/api/admin/bets", requireAdmin, async (req, res) => {
    try {
      const bets = await storage.getAllBets();
      res.json(bets);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bets" });
    }
  });

  // Admin: get all parlays across all users
  app.get("/api/admin/parlays", requireAdmin, async (req, res) => {
    try {
      const parlays = await storage.getAllParlays();
      res.json(parlays);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch parlays" });
    }
  });

  return httpServer;
}
