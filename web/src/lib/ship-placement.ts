import {
    COL_COUNT,
    ROW_COUNT,
    shipSpecs,
    shipTypeFromId,
} from "@torpedo/shared/globals.ts";
import type {
    ShipId,
    ShipInstance,
    TileCoordinate,
} from "@torpedo/shared/types.ts";

export interface BoardSnapResult {
    snappedPosition: TileCoordinate | null;
    snappedClientPos: { left: number; top: number } | null;
}

export function computeBoardSnap(
    rawLeft: number,
    rawTop: number,
    shipWidth: number,
    shipHeight: number,
    boardEl: Element | null,
): BoardSnapResult {
    if (!boardEl) {
        return { snappedPosition: null, snappedClientPos: null };
    }

    const boardRect = boardEl.getBoundingClientRect();
    const tileWidth = boardRect.width / COL_COUNT;
    const tileHeight = boardRect.height / ROW_COUNT;

    const overlapX =
        Math.min(rawLeft + shipWidth, boardRect.right) -
        Math.max(rawLeft, boardRect.left);
    const overlapY =
        Math.min(rawTop + shipHeight, boardRect.bottom) -
        Math.max(rawTop, boardRect.top);

    const hasBoardOverlap =
        overlapX > tileWidth * 0.5 && overlapY > tileHeight * 0.5;

    let snappedRow: number;
    let snappedCol: number;

    if (!hasBoardOverlap) {
        return { snappedPosition: null, snappedClientPos: null };
    } else {
        snappedRow = Math.round((rawTop - boardRect.top) / tileHeight) || 0;
        snappedCol = Math.round((rawLeft - boardRect.left) / tileWidth) || 0;
    }

    return {
        snappedPosition: { row: snappedRow, col: snappedCol },
        snappedClientPos: {
            left: boardRect.left + snappedCol * tileWidth,
            top: boardRect.top + snappedRow * tileHeight,
        },
    };
}

export function createShipIdToInstanceMap(): Record<ShipId, ShipInstance> {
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

export function addFuelTileToShip(
    ship: ShipInstance,
    localRow: number,
    localCol: number,
): ShipInstance {
    const maxFuel = shipSpecs[shipTypeFromId[ship.id]].fuelCount;
    if (maxFuel <= 0) return ship;

    const alreadyFuel = ship.fuelTiles.some(
        (ft) => ft.row === localRow && ft.col === localCol,
    );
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

export function isWithinBoardBounds(
    position: TileCoordinate,
    dimensions: [number, number],
): boolean {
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

            if (
                shipsOverlap(
                    ship.boardPosition,
                    ship.dimensions,
                    other.boardPosition,
                    other.dimensions,
                )
            ) {
                invalid.add(ship.id);
                invalid.add(other.id);
            }
        }
    }

    return invalid;
}
