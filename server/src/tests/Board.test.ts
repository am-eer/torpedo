import { describe, it, expect } from "vitest";
import Board from "../Board.ts";
import { TileState, type TileCoordinate } from "@torpedo/shared/types.ts";

// describe("Board", () => {
//     it("Normal attack on 1 ship tile must explode 1 tile", () => {
//         const board = new Board();
//         // board.display();

//         const shipStart: TileCoordinate = { row: 2, col: 2 };
//         const shipEnd: TileCoordinate = { row: 2, col: 4 };
//         const attackTile: TileCoordinate = { row: 2, col: 3 };
//         board.addShip("submarine-0", shipStart, shipEnd);
//         // board.display();

//         board.attack(attackTile);
//         // board.display();

//         expect(board.getTileState(attackTile)).toBe(TileState.HIT);
//     });

//     it("Attack on fuel tile must explode all tiles around it on a 1 tile radius", () => {
//         const board = new Board();
//         // board.display();

//         const shipStart: TileCoordinate = { row: 2, col: 2 };
//         const shipEnd: TileCoordinate = { row: 2, col: 5 };
//         const fuelTile: TileCoordinate = { row: 2, col: 3 };
//         board.addShip("warship-0", shipStart, shipEnd, fuelTile);
//         // board.display();

//         board.attack(fuelTile);
//         // board.display();

//         expect(board.getTileState(fuelTile)).toBe(TileState.HIT);
//         expect(
//             board.getTileState({
//                 row: fuelTile.row + 1,
//                 col: fuelTile.col + 1,
//             }),
//         ).toBe(TileState.MISS);
//         expect(
//             board.getTileState({ row: fuelTile.row + 1, col: fuelTile.col }),
//         ).toBe(TileState.MISS);
//         expect(
//             board.getTileState({
//                 row: fuelTile.row + 1,
//                 col: fuelTile.col - 1,
//             }),
//         ).toBe(TileState.MISS);
//         expect(
//             board.getTileState({ row: fuelTile.row, col: fuelTile.col + 1 }),
//         ).toBe(TileState.HIT);
//         expect(
//             board.getTileState({ row: fuelTile.row, col: fuelTile.col - 1 }),
//         ).toBe(TileState.HIT);
//         expect(
//             board.getTileState({
//                 row: fuelTile.row - 1,
//                 col: fuelTile.col + 1,
//             }),
//         ).toBe(TileState.MISS);
//         expect(
//             board.getTileState({ row: fuelTile.row - 1, col: fuelTile.col }),
//         ).toBe(TileState.MISS);
//         expect(
//             board.getTileState({
//                 row: fuelTile.row - 1,
//                 col: fuelTile.col - 1,
//             }),
//         ).toBe(TileState.MISS);
//     });
// });
