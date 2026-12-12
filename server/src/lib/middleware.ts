import type { APIResponse, ShipId, ShipPlacement, ShipType } from "@torpedo/shared/types.ts";
import Game from "../Game.ts";
import type { Request, Response, NextFunction } from "express";
import { shipSpecs, shipTypeFromId } from "@torpedo/shared/globals.ts";
import { validateDimensions, validateFuelTile } from "@torpedo/shared/validation.ts";

export function validateGameAndPlayer(req: Request, res: Response, next: NextFunction): void {
    const gameId = req.body.gameId;
    const gameLookupResult = Game.getGameHavingId(gameId);
    if (!gameLookupResult.ok) {
        res.status(400).json({
            success: false,
            error: gameLookupResult.error.message,
        });
        return;
    }
    const game = gameLookupResult.value;

    const playerId = req.body.playerId;
    const playerLookupResult = game.getPlayer(playerId);
    if (!playerLookupResult.ok) {
        res.status(400).json({
            ok: false,
            error: playerLookupResult.error.message,
        } as APIResponse<never>);
        return;
    }
    const player = playerLookupResult.value;

    req.body.game = game;
    req.body.player = player;
    next();
}

export function validateTurn(req: Request, res: Response, next: NextFunction): void {
    if (!req.body.game.isTurnOf(req.body.player)) {
        res.status(400).json({
            ok: false,
            error: "It is not your turn yet",
        } as APIResponse<never>);
        return;
    }
    next();
}

export async function validatePlacements(req: Request, res: Response, next: NextFunction): Promise<void> {
    const occurrences: Record<ShipType, number> = {
        "patrol-boat": 0,
        "submarine": 0,
        "warship": 0,
        "aircraft-carrier": 0,
    }

    const ships: Record<ShipId, ShipPlacement> = req.body.ships;
    for (const [shipId, placement] of Object.entries(ships) as [ShipId, ShipPlacement][]) {
        if (!validateDimensions(placement.shipStart, placement.shipEnd, shipTypeFromId[shipId], occurrences)) {
            res.status(400).json({
                ok: false,
                error: `Ship with id '${shipId}' has invalid ship dimensions`,
            } as APIResponse<never>);
            return;
        }
        if (
            !validateFuelTile(placement.shipStart, placement.shipEnd, placement.fuelTile1)
            || !validateFuelTile(placement.shipStart, placement.shipEnd, placement.fuelTile2)
        ) {
            res.status(400).json({
                ok: false,
                error: `Ship with id '${shipId}' has a fuel tile outside its bounds`,
            } as APIResponse<never>);
            return;
        }
    }

    for (const [shipType, shipCount] of Object.entries(occurrences)) {
        const expectedShipCount = shipSpecs[shipType as ShipType].shipCount;
        if (expectedShipCount !== shipCount) {
            res.status(400).json({
                ok: false,
                error: `Ship type '${shipType}' needs to have exactly ${expectedShipCount} ships`,
            } as APIResponse<never>);
            return;
        }
    }

    next();
}