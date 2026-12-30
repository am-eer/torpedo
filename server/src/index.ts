import express, { type Request, type Response } from "express";
import { PORT } from "./lib/globals.ts";
import {
    LogLevel,
    type ShipId,
    type ShipInstance,
    type APIResponse,
    type ClientToServerEvents,
    type ServerToClientEvents,
    type InterServerEvents,
    type SocketData,
} from "@torpedo/shared/types.ts";
import {
    validateAttackReqBody,
    validateJoinReqBody,
    validatePlaceReqBody,
} from "./lib/middleware.ts";
import { log } from "./lib/logging.ts";
import Game from "./Game.ts";
import rateLimit from "./lib/rate-limit.ts";
import {
    validateGameAndPlayer,
    validatePlacements,
    validateTurn,
} from "./lib/middleware.ts";
import type {
    AttackResDTO,
    HostResDTO,
    JoinResDTO,
    PlaceResDTO,
} from "@torpedo/shared/dto.ts";
import http from "node:http";
import { Server, Socket } from "socket.io";
import { playerSocketMaps, registerWsHandlers } from "./lib/websocket.ts";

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

mainRouter.post(
    "/join",
    validateJoinReqBody,
    (req: Request, res: Response): void => {
        const gameId = req.body.gameId;
        const game = Game.games.get(gameId);
        if (game === undefined) {
            res.status(400).json({
                ok: false,
                error: `Game of ID ${gameId} does not exist`,
            } as APIResponse<never>);
            return;
        }

        if (game.isFull()) {
            res.json({
                ok: false,
                error: `Game of ID ${gameId} is full`,
            } as APIResponse<never>);
            return;
        }

        const player2Id = game!.getPlayer2Id();
        game.incrementPlayerCount();
        res.json({
            ok: true,
            data: {
                playerId: player2Id,
            },
        } as APIResponse<JoinResDTO>);
    },
);

mainRouter.post(
    "/place",
    validatePlaceReqBody,
    validateGameAndPlayer,
    validatePlacements,
    (req: Request, res: Response): void => {
        const { game, player, ships } = req.body;

        for (const [shipId, shipInstance] of Object.entries(ships) as [
            ShipId,
            ShipInstance,
        ][]) {
            const addShipResult = player.board.addShip(shipId, shipInstance);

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
    },
);

mainRouter.post(
    "/attack",
    validateAttackReqBody,
    validateGameAndPlayer,
    validateTurn,
    (req: Request, res: Response): void => {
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
            const socketIdResult = playerSocketMaps.socketIdFrom(
                player.getid(),
            );
            if (socketIdResult.ok) {
                const socketId = socketIdResult.value;
                const io: Server = req.app.get("io");
                const socket: Socket | undefined =
                    io.sockets.sockets.get(socketId);
                if (socket !== undefined) {
                    socket.to(game.getId()).emit("game:attacked", {
                        board: enemy.board.getGrid(),
                        isGameOver,
                    });
                }
            }
        }

        if (isGameOver) {
            // todo:
        }

        res.json({
            ok: true,
            data: {
                enemyMaskedBoard: enemy.board.getMaskedGrid(),
                hasEnemyLost: isGameOver,
            },
        } as APIResponse<AttackResDTO>);
    },
);

mainRouter.post("/leave", (req: Request, res: Response): void => {
    // todo: implement
});

export const app = express();
app.use("/api/v1", mainRouter);
const httpServer = http.createServer(app);

const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>(httpServer);
registerWsHandlers(io);

httpServer.listen(PORT, (): void => {
    log(LogLevel.INFO, `Server started on port ${PORT}`);
});
