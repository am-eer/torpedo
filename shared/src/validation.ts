import type { Request, Response, NextFunction } from "express";
import type { SchemaValidator, ShipType, TileCoordinate, ZodClientError } from "@torpedo/shared/types.ts";
import { shipSpecs } from "@torpedo/shared/globals.ts";
import { ZodError } from "zod";
import { AttackReqBodySchema, JoinReqBodySchema, PlaceReqBodySchema } from "@torpedo/shared/schemas.ts";

export const validateJoinReqBody = generateSchemaValidator(JoinReqBodySchema);
export const validatePlaceReqBody = generateSchemaValidator(PlaceReqBodySchema);
export const validateAttackReqBody = generateSchemaValidator(AttackReqBodySchema);

// todo: add type to schema
export function generateSchemaValidator(schema: any): SchemaValidator {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            req.body = await schema.parseAsync(req.body);
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                res.status(400).json({
                    ok: false,
                    error: error.issues.map((issue) => ({
                        path: issue.path.join('.'),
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
    }
}

export function validateDimensions(start: TileCoordinate, end: TileCoordinate, shipType: ShipType, occurrences: Record<ShipType, number>): boolean {
    const givenDimensions = [Math.abs(start.row - end.row) + 1, Math.abs(start.col - end.col) + 1]
    const targetDimensions = shipSpecs[shipType].dimensions;
    if (
        Math.max(...targetDimensions) === Math.max(...givenDimensions)
        && Math.min(...targetDimensions) === Math.min(...givenDimensions)
    ) {
        occurrences[shipType]++;
        return true;
    } else {
        return false;
    }
}

export function validateFuelTile(shipStart: TileCoordinate, shipEnd: TileCoordinate, fuelTile: TileCoordinate | undefined): boolean {
    if (fuelTile === undefined) return true;

    // note: start and end might be any order
    const rowCoordinates = [shipStart.row, shipEnd.row];
    const colCoordinates = [shipStart.col, shipEnd.col];
    return (
        Math.min(...rowCoordinates) <= fuelTile.row
        && fuelTile.row <= Math.max(...rowCoordinates)
        && Math.min(...colCoordinates) <= fuelTile.col
        && fuelTile.col <= Math.max(...colCoordinates)
    );
}