import { COL_COUNT, ROW_COUNT, shipSpecs, shipTypeFromId } from "@torpedo/shared/globals.ts";
import type { PlaceReqBodyBuilder } from "./types";
import type { ShipId, TileCoordinate } from "@torpedo/shared/types.ts";
import type { ShipsSchema } from "@torpedo/shared/schemas.ts";
import type z from "zod";

export interface ShipInstance {
    id: ShipId;
    /** Current orientation dimensions as [rows, cols] */
    dimensions: [number, number];
    /** Local fuel tile coordinates (0-indexed within ship bounds), ordered oldest to newest */
    fuelTiles: TileCoordinate[];
    /** Top-left coordinate on the Board grid, or null if still in ShipPlacer */
    boardPosition: TileCoordinate | null;
}

export interface ActiveDragState {
    shipId: ShipId;
    rawLeft: number;
    rawTop: number;
    snappedPosition: TileCoordinate | null;
    snappedClientPos: { left: number; top: number } | null;
}

export function createInitialShips(): Record<ShipId, ShipInstance> {
    const ships = {} as Record<ShipId, ShipInstance>;
    for (const shipId of Object.keys(shipTypeFromId) as ShipId[]) {
        const [rows, cols] = shipSpecs[shipTypeFromId[shipId]].dimensions;
        ships[shipId] = {
            id: shipId,
            dimensions: [rows, cols],
            fuelTiles: [],
            boardPosition: null,
        };
    }
    return ships;
}

export function rotateShipInstance(ship: ShipInstance): ShipInstance {
    const [rows, cols] = ship.dimensions;
    return {
        ...ship,
        dimensions: [cols, rows],
        fuelTiles: ship.fuelTiles.map((ft) => ({
            row: ft.col,
            col: rows - 1 - ft.row,
        })),
    };
}

export function addFuelTileToShip(ship: ShipInstance, localRow: number, localCol: number): ShipInstance {
    const maxFuel = shipSpecs[shipTypeFromId[ship.id]].fuelCount;
    if (maxFuel <= 0) return ship;

    const alreadyFuel = ship.fuelTiles.some((ft) => ft.row === localRow && ft.col === localCol);
    if (alreadyFuel) return ship;

    const nextFuelTiles = [...ship.fuelTiles, { row: localRow, col: localCol }];
    if (nextFuelTiles.length > maxFuel) {
        nextFuelTiles.shift();
    }

    return {
        ...ship,
        fuelTiles: nextFuelTiles,
    };
}

export function isWithinBoardBounds(position: TileCoordinate, dimensions: [number, number]): boolean {
    const [rows, cols] = dimensions;
    return (
        position.row >= 0 &&
        position.col >= 0 &&
        position.row + rows <= ROW_COUNT &&
        position.col + cols <= COL_COUNT
    );
}

export function shipsOverlap(
    posA: TileCoordinate,
    dimA: [number, number],
    posB: TileCoordinate,
    dimB: [number, number],
): boolean {
    const [rowsA, colsA] = dimA;
    const [rowsB, colsB] = dimB;

    return !(
        posA.row + rowsA <= posB.row ||
        posB.row + rowsB <= posA.row ||
        posA.col + colsA <= posB.col ||
        posB.col + colsB <= posA.col
    );
}

/**
 * Validates placed ships on the Board component:
 * - all tiles need to be inside the board's grid
 * - no overlap with other ships
 */
export function getInvalidShipIds(placedShips: ShipInstance[]): Set<ShipId> {
    const invalid = new Set<ShipId>();

    for (let i = 0; i < placedShips.length; i++) {
        const ship = placedShips[i];
        if (!ship.boardPosition) continue;

        if (!isWithinBoardBounds(ship.boardPosition, ship.dimensions)) {
            invalid.add(ship.id);
        }

        for (let j = i + 1; j < placedShips.length; j++) {
            const other = placedShips[j];
            if (!other.boardPosition) continue;

            if (shipsOverlap(ship.boardPosition, ship.dimensions, other.boardPosition, other.dimensions)) {
                invalid.add(ship.id);
                invalid.add(other.id);
            }
        }
    }

    return invalid;
}

export function buildPlaceReqBody(
    shipsById: Record<ShipId, ShipInstance>,
    gameId = "",
    playerId = "",
): PlaceReqBodyBuilder {
    const placedShips = Object.values(shipsById).filter((s) => s.boardPosition !== null);
    const invalidIds = getInvalidShipIds(placedShips);
    const ships: PlaceReqBodyBuilder["ships"] = {};

    for (const ship of placedShips) {
        if (!ship.boardPosition || invalidIds.has(ship.id)) continue;

        const { row, col } = ship.boardPosition;
        const [rows, cols] = ship.dimensions;
        const shipStart: TileCoordinate = { row, col };
        const shipEnd: TileCoordinate = { row: row + rows - 1, col: col + cols - 1 };
        const shipType = shipTypeFromId[ship.id];

        if (shipType === "patrol-boat" || shipType === "submarine") {
            const patrolOrSubId = ship.id as
                | "patrol-boat-0"
                | "patrol-boat-1"
                | "patrol-boat-2"
                | "patrol-boat-3"
                | "submarine-0"
                | "submarine-1"
                | "submarine-2";
            ships[patrolOrSubId] = { shipStart, shipEnd };
        } else if (shipType === "warship") {
            const warshipId = ship.id as "warship-0" | "warship-1";
            const fuelTile1 = ship.fuelTiles[0]
                ? { row: row + ship.fuelTiles[0].row, col: col + ship.fuelTiles[0].col }
                : undefined;
            ships[warshipId] = {
                shipStart,
                shipEnd,
                ...(fuelTile1 ? { fuelTile1 } : {}),
            } as z.infer<typeof ShipsSchema>["warship-0"];
        } else if (shipType === "aircraft-carrier") {
            const fuelTile1 = ship.fuelTiles[0]
                ? { row: row + ship.fuelTiles[0].row, col: col + ship.fuelTiles[0].col }
                : undefined;
            const fuelTile2 = ship.fuelTiles[1]
                ? { row: row + ship.fuelTiles[1].row, col: col + ship.fuelTiles[1].col }
                : undefined;
            ships["aircraft-carrier-0"] = {
                shipStart,
                shipEnd,
                ...(fuelTile1 ? { fuelTile1 } : {}),
                ...(fuelTile2 ? { fuelTile2 } : {}),
            } as z.infer<typeof ShipsSchema>["aircraft-carrier-0"];
        }
    }

    return {
        gameId,
        playerId,
        ships,
    };
}
