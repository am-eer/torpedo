import { LogLevel, TileState } from "@torpedo/shared/types.ts";
import type { AttackResult } from "./lib/types.ts";
import type { GridTile, Result, ShipId, TileCoordinate } from "@torpedo/shared/types.ts";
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

    addShip(shipId: ShipId, shipStart: TileCoordinate, shipEnd: TileCoordinate, fuelTile1?: TileCoordinate, fuelTile2?: TileCoordinate): Result<void, Error> {
        for (let i = shipStart.row; i <= shipEnd.row; i++) {
            for (let j = shipStart.col; j <= shipEnd.col; j++) {
                if (this.#grid[i]![j]!.state !== TileState.WATER) {
                    this.reset();

                    return {
                        ok: false,
                        error: new Error(`Invalid placement, ship with id ${shipId} causes collision at tile {row: ${i}, col: ${j}}`),
                    };
                }

                this.#grid[i]![j] = {
                    state: TileState.SHIP,
                    shipId,
                };
            }
        }

        if (fuelTile1 !== undefined) {
            this.#grid[fuelTile1.row]![fuelTile1.col] = {
                state: TileState.FUEL,
                shipId,
            };
        }
        if (fuelTile2 !== undefined) {
            this.#grid[fuelTile2.row]![fuelTile2.col] = {
                state: TileState.FUEL,
                shipId,
            };
        }

        this.#state.initializeCorners(shipId, shipStart, shipEnd);

        return {
            ok: true,
            value: undefined,
        };
    }

    explodeShip(shipId: ShipId) {
        const { shipStart: tile1, shipEnd: tile2 } = this.#state.getCorners(shipId);
        const { row: shipStartRow, col: shipStartCol } = tile1!;
        const { row: shipEndRow, col: shipEndCol } = tile2!;

        const explosionStart = {
            row: Math.min(shipStartRow, shipEndRow) - 1,
            col: Math.min(shipStartCol, shipEndCol) - 1,
        }
        const explosionEnd = {
            row: Math.max(shipStartRow, shipEndRow) + 1,
            col: Math.max(shipStartCol, shipEndCol) + 1,
        }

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
        if (tile.row < 0 || ROW_COUNT <= tile.row || tile.col < 0 || COL_COUNT <= tile.col) return { isLegitAttack: false, isGameOver: false };
        if (this.#grid[tile.row]![tile.col]!.state === TileState.MISS || this.#grid[tile.row]![tile.col]!.state === TileState.HIT) return { isLegitAttack: false, isGameOver: false };

        switch (this.#grid[tile.row]![tile.col]!.state) {
            case TileState.WATER: {
                this.#grid[tile.row]![tile.col]!.state = TileState.MISS;
                return { isLegitAttack: true, isGameOver: false };
            }

            case TileState.SHIP: {
                if (this.#grid[tile.row]![tile.col]!.shipId === undefined) {
                    log(LogLevel.ERROR, `Ship tile ${JSON.stringify(tile)} is missing shipId`);
                    return { isLegitAttack: true, isGameOver: false };
                } else {
                    this.#grid[tile.row]![tile.col]!.state = TileState.HIT;
                    this.#state.update(this.#grid[tile.row]![tile.col]!.shipId!);
                    if (this.#state.isGameLost()) {
                        return { isLegitAttack: true, isGameOver: true };
                    } else {
                        return { isLegitAttack: true, isGameOver: false };
                    }
                }
            }

            case TileState.FUEL: {
                if (this.#grid[tile.row]![tile.col]!.shipId === undefined) {
                    log(LogLevel.ERROR, `Fuel tile ${JSON.stringify(tile)} is missing shipId`);
                    return { isLegitAttack: true, isGameOver: false };
                } else {
                    this.#grid[tile.row]![tile.col]!.state = TileState.HIT;
                    this.#state.update(this.#grid[tile.row]![tile.col]!.shipId!);
                    if (this.#state.isGameLost()) {
                        return { isLegitAttack: true, isGameOver: true };
                    } else {
                        if (
                            this.attack({ row: tile.row - 1, col: tile.col - 1 }).isGameOver ||
                            this.attack({ row: tile.row - 1, col: tile.col }).isGameOver ||
                            this.attack({ row: tile.row - 1, col: tile.col + 1 }).isGameOver ||
                            this.attack({ row: tile.row, col: tile.col + 1 }).isGameOver ||
                            this.attack({ row: tile.row + 1, col: tile.col + 1 }).isGameOver ||
                            this.attack({ row: tile.row + 1, col: tile.col }).isGameOver ||
                            this.attack({ row: tile.row + 1, col: tile.col - 1 }).isGameOver ||
                            this.attack({ row: tile.row, col: tile.col - 1 }).isGameOver
                        ) {
                            return { isLegitAttack: true, isGameOver: true };
                        } else {
                            return { isLegitAttack: true, isGameOver: false };
                        }
                    }
                }
            }

            default: {
                log(LogLevel.FINE, "Default case entered unexpectedly in attack switch statement");
                return { isLegitAttack: false, isGameOver: false };
            }
        }
    }
}