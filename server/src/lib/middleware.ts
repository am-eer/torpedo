import type {
    APIResponse,
    SchemaValidator,
    ShipId,
    ShipInstance,
    ShipType,
    TileCoordinate,
    ZodClientError,
} from "@torpedo/shared/types.ts";
import Game from "../Game.ts";
import type { Request, Response, NextFunction } from "express";
import { shipSpecs, shipTypeFromId } from "@torpedo/shared/globals.ts";
import {
    AttackReqBodySchema,
    JoinReqBodySchema,
    PlaceReqBodySchema,
} from "@torpedo/shared/schemas.ts";
import { ZodError } from "zod";

export const validateJoinReqBody = generateSchemaValidator(JoinReqBodySchema);
export const validatePlaceReqBody = generateSchemaValidator(PlaceReqBodySchema);
export const validateAttackReqBody =
    generateSchemaValidator(AttackReqBodySchema);

// todo: add type to schema
function generateSchemaValidator(schema: any): SchemaValidator {
    return async (
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        try {
            req.body = await schema.parseAsync(req.body);
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                res.status(400).json({
                    ok: false,
                    error: error.issues.map((issue) => ({
                        path: issue.path.join("."),
                        message: issue.message,
                    })),
                } as ZodClientError);
                return;
            }

            res.status(500).json({
                ok: false,
                message: "Internal server error",
            });
            return;
        }
    };
}

function validateDimensions(
    dimensions: [number, number],
    shipType: ShipType,
    occurrences: Record<ShipType, number>,
): boolean {
    const targetDimensions = shipSpecs[shipType].dimensions;
    if (
        Math.max(...targetDimensions) === Math.max(...dimensions) &&
        Math.min(...targetDimensions) === Math.min(...dimensions)
    ) {
        occurrences[shipType]++;
        return true;
    } else {
        return false;
    }
}

function validateFuelTiles(shipInstance: ShipInstance): boolean {
    if (
        shipInstance.fuelTiles === undefined ||
        shipInstance.fuelTiles.length === 0
    )
        return true;
    if (2 < shipInstance.fuelTiles.length) return false;

    let areFuelTilesValid = true;
    const [rowCount, colCount] = shipInstance.dimensions;
    if (1 <= shipInstance.fuelTiles.length) {
        const fuelTile1 = shipInstance.fuelTiles[0]!;
        areFuelTilesValid =
            areFuelTilesValid && 0 <= fuelTile1.row && fuelTile1.row < rowCount;
        areFuelTilesValid =
            areFuelTilesValid && 0 <= fuelTile1.col && fuelTile1.col < colCount;
    }

    if (shipInstance.fuelTiles.length === 2) {
        const fuelTile2 = shipInstance.fuelTiles[1]!;
        areFuelTilesValid =
            areFuelTilesValid && 0 <= fuelTile2.row && fuelTile2.row < rowCount;
        areFuelTilesValid =
            areFuelTilesValid && 0 <= fuelTile2.col && fuelTile2.col < colCount;
    }

    return areFuelTilesValid;
}

export function validateGameAndPlayer(
    req: Request,
    res: Response,
    next: NextFunction,
): void {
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

export function validateTurn(
    req: Request,
    res: Response,
    next: NextFunction,
): void {
    if (!req.body.game.isTurnOf(req.body.player)) {
        res.status(400).json({
            ok: false,
            error: "It is not your turn yet",
        } as APIResponse<never>);
        return;
    }
    next();
}

export async function validatePlacements(
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> {
    const occurrences: Record<ShipType, number> = {
        "patrol-boat": 0,
        submarine: 0,
        warship: 0,
        "aircraft-carrier": 0,
    };

    const ships: Record<ShipId, ShipInstance> = req.body.ships;
    for (const [shipId, shipInstance] of Object.entries(ships) as [
        ShipId,
        ShipInstance,
    ][]) {
        if (
            !validateDimensions(
                shipInstance.dimensions,
                shipTypeFromId[shipId],
                occurrences,
            )
        ) {
            res.status(400).json({
                ok: false,
                error: `Ship with id '${shipId}' has invalid ship dimensions`,
            } as APIResponse<never>);
            return;
        }
        if (!validateFuelTiles(shipInstance)) {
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
