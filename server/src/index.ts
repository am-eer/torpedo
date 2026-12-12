import express, { type Request, type Response } from "express";
import { PORT } from "./lib/globals.ts";
import { LogLevel, type ShipId, type ShipPlacement, type APIResponse } from "@torpedo/shared/types.ts";
import { validateAttackReqBody, validateJoinReqBody, validatePlaceReqBody } from "@torpedo/shared/validation.ts";
import { log } from "./lib/logging.ts";
import Game from "./Game.ts";
import rateLimit from "./lib/rate-limit.ts";
import { validateGameAndPlayer, validatePlacements, validateTurn } from "./lib/middleware.ts";
import type { AttackResDTO, HostResDTO, JoinResDTO, PlaceResDTO } from "@torpedo/shared/dto.ts";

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

    if (!game.getIsFull()) {
        const player2Id = game!.getPlayer2Id();
        game.setIsFull(true);
        res.json({
            ok: true,
            data: {
                gameId,
                playerId: player2Id,
            },
        } as APIResponse<JoinResDTO>);
    } else {
        res.json({
            ok: false,
            error: `Game of ID ${gameId} is full`,
        } as APIResponse<never>)
    }
});

mainRouter.post("/place", validatePlaceReqBody, validateGameAndPlayer, validatePlacements, (req: Request, res: Response): void => {
    const { game, player, ships } = req.body;

    for (const [shipId, placement] of Object.entries(ships) as [ShipId, ShipPlacement][]) {
        const addShipResult = player.board.addShip(
            shipId,
            placement.shipStart,
            placement.shipEnd,
            placement.fuelTile1,
            placement.fuelTile2,
        );

        if (!addShipResult.ok) {
            res.status(400).json({
                ok: false,
                error: `Ship with id '${shipId}' overlaps with another ship`,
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

app.listen(PORT, (): void => {
    log(LogLevel.INFO, `Server started on port ${PORT}`);
});
