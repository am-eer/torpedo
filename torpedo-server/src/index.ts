import express, { type Request, type Response } from "express";
import { PORT } from "./globals.ts";
import Player from "./Player.ts";
import { LogLevel, type ShipId, type ShipPlacement } from "./types.ts";
import { validatePlacements } from "./validation.ts";
import { log } from "./logging.ts";

const app = express();
app.use(express.json());

let newId = 0;
const players: Player[] = [];

app.get("/", (_req: Request, res: Response): void => {
    res.json({
        message: "Welcome to Torpedo, a battleship-like game",
    });
});

app.post("/place", validatePlacements, (req: Request, res: Response): void => {
    const playerId = newId;
    newId++;
    const player = new Player(playerId);

    const ships: Record<ShipId,ShipPlacement> = req.body.ships;
    for(const [shipId, placement] of Object.entries(ships) as [ShipId, ShipPlacement][]) {
        const clientError = player.board.addShip(
            shipId,
            placement.shipStart,
            placement.shipEnd,
            placement.fuelTile1,
            placement.fuelTile2,
        );

        if(clientError.success === false) {
            res.status(400).json({
                success: false,
                error: `Ship with id '${shipId}' overlaps with another ship`,
            });
            return;
        }
    }

    // todo: remove this later
    if(players.length >= 2) {
        players.length = 0;
    }
    
    players.push(player);

    res.json({
        success: true,
        data: {
            playerId: playerId,
            board: player.board.getGrid(),
        }
    });
});

app.post("/attack", (req: Request, res: Response): void => {
    // todo: validate and add types for req.body
    const { playerId, attackTile } = req.body;
    const enemyId = playerId === 0 ? 1 : 0;

    if(players[enemyId] !== undefined) {
        players[enemyId]!.board.attack(attackTile);
    } else {
        res.status(400).json({
            success: false,
            message: "One player has not placed their ships yet",
        });
        return;
    }
    
    res.json({
        enemyMaskedBoard: players[enemyId]!.board.getMaskedGrid(),
        // todo: remove after implementing websockets
        board: players[playerId]!.board.getGrid(),
    });
});

app.listen(PORT, (): void => {
    log(LogLevel.Info, `Server started on port ${PORT}`);
});
