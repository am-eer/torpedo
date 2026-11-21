import type { Request, Response, NextFunction } from "express";
import { type ClientError, type ShipId, type ShipPlacement, type ShipType, type TileCoordinate, type ZodClientError } from "./types.ts";
import { ROW_COUNT, COL_COUNT, shipSpecs, shipTypeFromId } from "./globals.ts";
import z, { ZodError } from "zod";

const TileCoordinateSchema = z.object({
    row: z.int().min(0).max(ROW_COUNT-1),
    col: z.int().min(0).max(COL_COUNT-1),
}).strict();

const PatrolBoatSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
}).strict();

const SubmarineSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
}).strict();

const WarshipSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
    fuelTile1: TileCoordinateSchema,
}).strict();

const AircraftCarrierSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
    fuelTile1: TileCoordinateSchema,
    fuelTile2: TileCoordinateSchema,
}).strict();

const ShipsSchema = z.object({
    "patrol-boat-0": PatrolBoatSchema,
    "patrol-boat-1": PatrolBoatSchema,
    "patrol-boat-2": PatrolBoatSchema,
    "patrol-boat-3": PatrolBoatSchema,
    // -------------------------------
    "submarine-0": SubmarineSchema,
    "submarine-1": SubmarineSchema,
    "submarine-2": SubmarineSchema,
    // -------------------------------
    "warship-0": WarshipSchema,
    "warship-1": WarshipSchema,
    // -------------------------------
    "aircraft-carrier-0": AircraftCarrierSchema,
}).strict();

const PlacementsSchema = z.object({
    ships: ShipsSchema,
}).strict();

const occurrences: Record<ShipType,number> = {
    "patrol-boat": 0,
    "submarine": 0,
    "warship": 0,
    "aircraft-carrier": 0,
}

function resetOccurences(): void {    
    for(const key of Object.keys(occurrences) as ShipType[]) {
        occurrences[key] = 0;
    }
}

function validateDimensions(start: TileCoordinate, end: TileCoordinate, shipType: ShipType): boolean {
    const givenDimensions = [Math.abs(start.row - end.row) + 1, Math.abs(start.col - end.col) + 1]
    const targetDimensions = shipSpecs[shipType].dimensions;
    if(
        Math.max(...targetDimensions) === Math.max(...givenDimensions) 
        && Math.min(...targetDimensions) === Math.min(...givenDimensions)
    ) {
        occurrences[shipType]++;
        return true;
    } else {
        return false;
    }
}

function validateFuelTile(shipStart: TileCoordinate, shipEnd: TileCoordinate, fuelTile: TileCoordinate | undefined): boolean {
    if(fuelTile === undefined) return true;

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

export async function validatePlacements(req: Request, res: Response, next: NextFunction): Promise<void> {
    // zod validations
    try {
        req.body = await PlacementsSchema.parseAsync(req.body);
    } catch (error) {
        if (error instanceof ZodError) {
            res.status(400).json({
                success: false,
                error: error.issues.map((issue) => ({
                    path: issue.path.join('.'),
                    message: issue.message,
                })),
            } as ZodClientError);
            return;
        }
        res.status(500).json({ status: "error", message: "Internal server error" });
        return;
    }

    // other validations
    resetOccurences();
    
    const ships: Record<ShipId,ShipPlacement> = req.body.ships;
    for(const [shipId, placement] of Object.entries(ships) as [ShipId, ShipPlacement][]) {
        if(!validateDimensions(placement.shipStart, placement.shipEnd, shipTypeFromId[shipId])) {
            res.status(400).json({
                success: false,
                message: `Ship with id '${shipId}' has invalid ship dimensions`,
            } as ClientError);
            return;
        }
        if(
            !validateFuelTile(placement.shipStart, placement.shipEnd, placement.fuelTile1)
            || !validateFuelTile(placement.shipStart, placement.shipEnd, placement.fuelTile2)
        ) {
            res.status(400).json({
                success: false,
                message: `Ship with id '${shipId}' has a fuel tile outside its bounds`,
            } as ClientError);
            return;
        }
    }

    for(const [shipType, shipCount] of Object.entries(occurrences)) {
        const expectedShipCount = shipSpecs[shipType as ShipType].shipCount;
        if(expectedShipCount !== shipCount) {
            res.status(400).json({
                success: false,
                message: `Ship type '${shipType}' needs to have exactly ${expectedShipCount} ships`,
            } as ClientError);
            return;
        }
    }
    
    next();
}