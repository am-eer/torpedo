import { LogLevel, shipIds, TileState } from "./types.ts";
import type { ClientError, GridTile, ShipId, TileCoordinate } from "./types.ts";
import StateManager from "./StateManager.ts";
import { ROW_COUNT, COL_COUNT } from "./globals.ts";
import { log } from "./logging.ts";

export default class Board {
    // fields
    readonly #grid: GridTile[][] = Array.from(
        { length: ROW_COUNT }, 
        () => Array(COL_COUNT).fill({state: TileState.Water})
    );
    readonly #state = new StateManager();

    getGrid(): GridTile[][] {
        return this.#grid;
    }

    getMaskedGrid(): GridTile[][] {
        const maskedGrid: GridTile[][] = [];
        const maskedStates = new Set([TileState.Ship, TileState.Fuel]);
        for(let i = 0; i < ROW_COUNT; i++) {
            const row: GridTile[] = [];
            for(let j = 0; j < COL_COUNT; j++) {
                if(maskedStates.has(this.#grid[i]![j]!.state)) {
                    row.push({state: TileState.Water});
                } else {
                    row.push({state: this.#grid[i]![j]!.state});
                }
            }
            maskedGrid.push(row);
        }
        
        return maskedGrid;
    }

    getTileState(tile: TileCoordinate): TileState | -1 {
        const { row, col } = tile;
        if(row < 0 || ROW_COUNT <= row || col < 0 || COL_COUNT <= col) {
            return -1;
        } else {
            return this.#grid[row]![col]!.state;
        }
    }

    reset() {
        for(let i = 0; i < ROW_COUNT; i++) {
            for(let j = 0; j < COL_COUNT; j++) {
                this.#grid[i]![j] = { state: TileState.Water };
            }
        }
    }

    addShip(clientShipId: string, shipStart: TileCoordinate, shipEnd: TileCoordinate, fuelTile1?: TileCoordinate, fuelTile2?: TileCoordinate): ClientError {
        const shipId = clientShipId as ShipId;

        for(let i = shipStart.row; i <= shipEnd.row; i++) {
            for(let j = shipStart.col; j <= shipEnd.col; j++) {
                if(this.#grid[i]![j]!.state !== TileState.Water) {
                    this.reset();

                    return {
                        success: false,
                        message: `Invalid placement, ship with id ${shipId} causes collision at tile {row: ${i}, col: ${j}}`,
                    };
                }

                this.#grid[i]![j] = {
                    state: TileState.Ship,
                    shipId,
                };
            }
        }

        if(fuelTile1 !== undefined) {
            // todo: validate fuelTile inside ship
            this.#grid[fuelTile1.row]![fuelTile1.col] = {
                state: TileState.Fuel,
                shipId,
            };
        }
        if(fuelTile2 !== undefined) {
            // todo: validate fuelTile inside ship
            this.#grid[fuelTile2.row]![fuelTile2.col] = {
                state: TileState.Fuel,
                shipId,
            };
        }

        return {
            success: true,
        };
    }

    attack(tile: TileCoordinate): void {
        if(tile.row === 11) log(LogLevel.Fine, `${JSON.stringify(tile)}`);

        // base cases
        if(tile.row < 0 || ROW_COUNT <= tile.row || tile.col < 0 || COL_COUNT <= tile.col) return;
        if(this.#grid[tile.row]![tile.col]!.state === TileState.Miss || this.#grid[tile.row]![tile.col]!.state === TileState.Hit) return;
        
        switch(this.#grid[tile.row]![tile.col]!.state) {
            case TileState.Water: {
                this.#grid[tile.row]![tile.col]!.state = TileState.Miss;
                break;
            }
            
            case TileState.Ship: {
                if(this.#grid[tile.row]![tile.col]!.shipId === undefined) {
                    log(LogLevel.Error, `Ship tile ${JSON.stringify(tile)} is missing shipId`);
                } else {
                    this.#grid[tile.row]![tile.col]!.state = TileState.Hit;
                    this.#state.update(this.#grid[tile.row]![tile.col]!.shipId!);
                    if(this.#state.isGameLost()) {
                        // todo: do something when game is lost
                    }
                }
                break;
            }
            
            case TileState.Fuel: {
                if(this.#grid[tile.row]![tile.col]!.shipId === undefined) {
                    log(LogLevel.Error, `Fuel tile ${JSON.stringify(tile)} is missing shipId`);
                } else {
                    this.#grid[tile.row]![tile.col]!.state = TileState.Hit;
                    this.#state.update(this.#grid[tile.row]![tile.col]!.shipId!);
                    if(this.#state.isGameLost()) {
                        // todo: do something when game is lost
                    }
                }
                this.attack({row:tile.row-1, col:tile.col-1});
                this.attack({row:tile.row-1, col:tile.col});
                this.attack({row:tile.row-1, col:tile.col+1});
                this.attack({row:tile.row, col:tile.col+1});
                this.attack({row:tile.row+1, col:tile.col+1});
                this.attack({row:tile.row+1, col:tile.col});
                this.attack({row:tile.row+1, col:tile.col-1});
                this.attack({row:tile.row, col:tile.col-1});
                break;
            }
            
            default: {
                log(LogLevel.Fine, `${JSON.stringify(tile)} reached default case`);
            }
        }
    }
}