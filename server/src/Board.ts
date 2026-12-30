import {
    LogLevel,
    TileState,
    type ShipInstance,
} from "@torpedo/shared/types.ts";
import type { AttackResult } from "./lib/types.ts";
import type {
    GridTile,
    Result,
    ShipId,
    TileCoordinate,
} from "@torpedo/shared/types.ts";
import StateManager from "./StateManager.ts";
import { ROW_COUNT, COL_COUNT } from "@torpedo/shared/globals.ts";
import { log } from "./lib/logging.ts";

export default class Board {
    readonly #grid: GridTile[][];
    readonly #state: StateManager;

    constructor() {
        this.#grid = [] as GridTile[][];
        for (let i = 0; i < ROW_COUNT; i++) {
            const row: GridTile[] = [];
            for (let j = 0; j < COL_COUNT; j++) {
                row.push({
                    state: TileState.WATER,
                });
            }
            this.#grid.push(row);
        }

        this.#state = new StateManager();
    }

    getGrid(): GridTile[][] {
        return this.#grid;
    }

    getMaskedGrid(): GridTile[][] {
        const maskedGrid: GridTile[][] = [];
        const maskedStates = new Set([TileState.SHIP, TileState.FUEL]);
        for (let i = 0; i < ROW_COUNT; i++) {
            const row: GridTile[] = [];
            for (let j = 0; j < COL_COUNT; j++) {
                if (maskedStates.has(this.#grid[i]![j]!.state)) {
                    row.push({ state: TileState.WATER });
                } else {
                    row.push({ state: this.#grid[i]![j]!.state });
                }
            }
            maskedGrid.push(row);
        }

        return maskedGrid;
    }

    getTileState(tile: TileCoordinate): TileState | -1 {
        const { row, col } = tile;
        if (row < 0 || ROW_COUNT <= row || col < 0 || COL_COUNT <= col) {
            return -1;
        } else {
            return this.#grid[row]![col]!.state;
        }
    }

    reset() {
        for (let i = 0; i < ROW_COUNT; i++) {
            for (let j = 0; j < COL_COUNT; j++) {
                this.#grid[i]![j] = { state: TileState.WATER };
            }
        }
    }

    addShip(shipId: ShipId, shipInstance: ShipInstance): Result<void> {
        const startRow = shipInstance.boardPosition!.row;
        const endRow = startRow + shipInstance.dimensions[0] - 1;
        const startCol = shipInstance.boardPosition!.col;
        const endCol = startCol + shipInstance.dimensions[1] - 1;

        for (let i = startRow; i <= endRow; i++) {
            for (let j = startCol; j <= endCol; j++) {
                if (this.#grid[i]![j]!.state !== TileState.WATER) {
                    this.reset();

                    return {
                        ok: false,
                        error: new Error(
                            `Invalid placement, ship with id ${shipId} causes collision at tile {row: ${i}, col: ${j}}`,
                        ),
                    };
                }

                this.#grid[i]![j] = {
                    state: TileState.SHIP,
                    shipId,
                };
            }
        }

        if (1 <= shipInstance.fuelTiles.length) {
            const fuelTile = shipInstance.fuelTiles[0]!;
            const row = startRow + fuelTile.row;
            const col = startCol + fuelTile.col;

            this.#grid[row]![col] = {
                state: TileState.FUEL,
                shipId,
            };
        }
        if (shipInstance.fuelTiles.length === 2) {
            const fuelTile = shipInstance.fuelTiles[1]!;
            const row = startRow + fuelTile.row;
            const col = startCol + fuelTile.col;

            this.#grid[row]![col] = {
                state: TileState.FUEL,
                shipId,
            };
        }

        this.#state.addShipInstance(shipId, shipInstance);

        return {
            ok: true,
            value: undefined,
        };
    }

    explodeShip(shipId: ShipId): void {
        const shipInstance = this.#state.getShipInstance(shipId);

        const shipStartRow = shipInstance.boardPosition!.row;
        const shipEndRow = shipStartRow + shipInstance.dimensions[0] - 1;
        const shipStartCol = shipInstance.boardPosition!.col;
        const shipEndCol = shipStartCol + shipInstance.dimensions[1] - 1;

        const explosionStart = {
            row: Math.min(shipStartRow, shipEndRow) - 1,
            col: Math.min(shipStartCol, shipEndCol) - 1,
        };
        const explosionEnd = {
            row: Math.max(shipStartRow, shipEndRow) + 1,
            col: Math.max(shipStartCol, shipEndCol) + 1,
        };

        for (let i = explosionStart.row; i <= explosionEnd.row; i++) {
            this.attack({ row: i, col: explosionStart.col });
            this.attack({ row: i, col: explosionEnd.col });
        }

        for (let j = explosionStart.col + 1; j <= explosionEnd.col - 1; j++) {
            this.attack({ row: explosionStart.row, col: j });
            this.attack({ row: explosionEnd.row, col: j });
        }
    }

    attack(tile: TileCoordinate): AttackResult {
        // base cases
        if (
            tile.row < 0 ||
            ROW_COUNT <= tile.row ||
            tile.col < 0 ||
            COL_COUNT <= tile.col
        )
            return { isLegitAttack: false, isGameOver: false };
        if (
            this.#grid[tile.row]![tile.col]!.state === TileState.MISS ||
            this.#grid[tile.row]![tile.col]!.state === TileState.HIT
        )
            return { isLegitAttack: false, isGameOver: false };

        switch (this.#grid[tile.row]![tile.col]!.state) {
            case TileState.WATER: {
                this.#grid[tile.row]![tile.col]!.state = TileState.MISS;
                return { isLegitAttack: true, isGameOver: false };
            }

            case TileState.SHIP: {
                if (this.#grid[tile.row]![tile.col]!.shipId === undefined) {
                    log(
                        LogLevel.ERROR,
                        `Ship tile ${JSON.stringify(tile)} is missing shipId`,
                    );
                    return { isLegitAttack: true, isGameOver: false };
                } else {
                    this.#grid[tile.row]![tile.col]!.state = TileState.HIT;
                    this.#state.update(
                        this.#grid[tile.row]![tile.col]!.shipId!,
                    );
                    if (this.#state.isGameLost()) {
                        return { isLegitAttack: true, isGameOver: true };
                    } else {
                        return { isLegitAttack: true, isGameOver: false };
                    }
                }
            }

            case TileState.FUEL: {
                if (this.#grid[tile.row]![tile.col]!.shipId === undefined) {
                    log(
                        LogLevel.ERROR,
                        `Fuel tile ${JSON.stringify(tile)} is missing shipId`,
                    );
                    return { isLegitAttack: true, isGameOver: false };
                } else {
                    this.#grid[tile.row]![tile.col]!.state = TileState.HIT;
                    this.#state.update(
                        this.#grid[tile.row]![tile.col]!.shipId!,
                    );
                    if (this.#state.isGameLost()) {
                        return { isLegitAttack: true, isGameOver: true };
                    } else {
                        if (
                            this.attack({
                                row: tile.row - 1,
                                col: tile.col - 1,
                            }).isGameOver ||
                            this.attack({ row: tile.row - 1, col: tile.col })
                                .isGameOver ||
                            this.attack({
                                row: tile.row - 1,
                                col: tile.col + 1,
                            }).isGameOver ||
                            this.attack({ row: tile.row, col: tile.col + 1 })
                                .isGameOver ||
                            this.attack({
                                row: tile.row + 1,
                                col: tile.col + 1,
                            }).isGameOver ||
                            this.attack({ row: tile.row + 1, col: tile.col })
                                .isGameOver ||
                            this.attack({
                                row: tile.row + 1,
                                col: tile.col - 1,
                            }).isGameOver ||
                            this.attack({ row: tile.row, col: tile.col - 1 })
                                .isGameOver
                        ) {
                            return { isLegitAttack: true, isGameOver: true };
                        } else {
                            return { isLegitAttack: true, isGameOver: false };
                        }
                    }
                }
            }

            default: {
                log(
                    LogLevel.FINE,
                    "Default case entered unexpectedly in attack switch statement",
                );
                return { isLegitAttack: false, isGameOver: false };
            }
        }
    }
}
