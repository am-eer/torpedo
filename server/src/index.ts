import express, { type Request, type Response } from "express";
import { PORT } from "./lib/globals.ts";
import { LogLevel, type ShipId, type ShipInstance, type APIResponse } from "@torpedo/shared/types.ts";
import { validateAttackReqBody, validateJoinReqBody, validatePlaceReqBody } from "./lib/middleware.ts";
import { log } from "./lib/logging.ts";
import Game from "./Game.ts";
import rateLimit from "./lib/rate-limit.ts";
import { validateGameAndPlayer, validatePlacements, validateTurn } from "./lib/middleware.ts";
import type { AttackResDTO, HostResDTO, JoinResDTO, PlaceResDTO } from "@torpedo/shared/dto.ts";
import http from "node:http";
import { Server } from "socket.io";

const mainRouter = express.Router();
mainRouter.use(express.json());
mainRouter.use(rateLimit);

mainRouter.get("/", (_req: Request, res: Response): void => {
    res.json({
        ok: true,
        message: "Welcome to Torpedo, a battleship-like game",
    } as APIResponse<never>);
});

mainRouter.post("/host", (_req: Request, res: Response): void => {
    const game = new Game();
    res.json({
        ok: true,
        data: {
            gameId: game.getId(),
            playerId: game.getPlayer1Id(),
        },
    } as APIResponse<HostResDTO>);
});

mainRouter.post("/join", validateJoinReqBody, (req: Request, res: Response): void => {
    const gameId = req.body.gameId;
    const game = Game.games.get(gameId);
    if (game === undefined) {
        res.status(400).json({
            ok: false,
            error: `Game of ID ${gameId} does not exist`,
        } as APIResponse<never>);
        return;
    }

    if(game.getIsFull()) {
        res.json({
            ok: false,
            error: `Game of ID ${gameId} is full`,
        } as APIResponse<never>);
        return;
    }

    const player2Id = game!.getPlayer2Id();
    game.setIsFull(true);
    res.json({
        ok: true,
        data: {
            gameId,
            playerId: player2Id,
        },
    } as APIResponse<JoinResDTO>);
});

mainRouter.post("/place", validatePlaceReqBody, validateGameAndPlayer, validatePlacements, (req: Request, res: Response): void => {
    const { game, player, ships } = req.body;

    for (const [shipId, shipInstance] of Object.entries(ships) as [ShipId, ShipInstance][]) {
        const addShipResult = player.board.addShip(
            shipId,
            shipInstance,
        );

        if (!addShipResult.ok) {
            res.status(400).json({
                ok: false,
                error: addShipResult.error.message,
            } as APIResponse<never>);
            return;
        }
    }

    res.json({
        ok: true,
        data: { board: player.board.getGrid() },
    } as APIResponse<PlaceResDTO>);
});

mainRouter.post("/attack", validateAttackReqBody, validateGameAndPlayer, validateTurn, (req: Request, res: Response): void => {
    const { game, player, attackTile } = req.body;

    const enemyLookupResult = game.getEnemy(player);
    if (!enemyLookupResult.ok) {
        res.status(400).json({
            ok: false,
            error: enemyLookupResult.error.message,
        } as APIResponse<never>);
        return;
    }

    const enemy = enemyLookupResult.value;
    const { isLegitAttack, isGameOver } = enemy.board.attack(attackTile);
    if (isLegitAttack) {
        game.toggleTurn();
    }
    // todo: after websockets: delete game object, maybe use game.isGameOver 

    res.json({
        ok: true,
        data: {
            enemyMaskedBoard: enemy.board.getMaskedGrid(),
            hasEnemyLost: isGameOver,
            // todo: after websockets: remove this line
            board: player.board.getGrid(),
        },
    } as APIResponse<AttackResDTO>);
});

export const app = express();
app.use("/api/v1", mainRouter);

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
    // cors: { origin: "http://127.0.0.1:5173" },
});

io.on("connection", (socket) => {
  socket.on("game:join", async (data, callback) => {
    if(data === undefined || data === null || Array.isArray(data) || typeof data !== "object") {
        callback?.({
            ok: false,
            error: "Invalid data sent",
        });
        return;
    }
    const { gameId, playerId } = data;

    if(gameId === undefined || playerId === undefined) {
        callback?.({
            ok: false,
            error: "Missing gameId and/or playerId",
        });
        return;
    }
    
    const gameLookupResult = Game.getGameHavingId(gameId);
    if(!gameLookupResult.ok) {
        callback?.({
            ok: false,
            error: "Invalid gameId",
        });
        return;
    }

    const game = gameLookupResult.value;
    const playerLookupResult = game.getPlayer(playerId);
    if(!playerLookupResult.ok) {
        callback?.({
            ok: false,
            error: playerLookupResult.error,
        });
        return;
    }

    await socket.join(gameId);
    socket.to(gameId).emit('room:joined', { playerId });
    callback?.({ 
        ok: true,
        message: "Joined game",
    });
  });

  socket.on("disconnect", () => {
    // Socket.IO automatically removes socket from all rooms, no manual cleanup needed
  });
});

httpServer.listen(PORT, (): void => {
    log(LogLevel.INFO, `Server started on port ${PORT}`);
});
