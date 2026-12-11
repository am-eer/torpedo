import { TileState, type GridTile } from "@torpedo/shared/types.ts";
import Tile from "./Tile";
import Ship from "./Ship";
import { ROW_COUNT, COL_COUNT } from "@torpedo/shared/globals.ts";
import { useMemo, useState } from "react";
import { usePlacementContext } from "../context/PlacementContext";
import { getInvalidShipIds } from "../utils/shipPlacement";

function getInitialBoardState(): GridTile[][] {
    const boardState = [] as GridTile[][];

    for (let i = 0; i < ROW_COUNT; i++) {
        const row: GridTile[] = [];
        for (let j = 0; j < COL_COUNT; j++) {
            row.push({
                state: TileState.WATER,
            });
        }
        boardState.push(row);
    }

    return boardState;
}

interface BoardProps {
    isEnemy?: boolean;
}

export default function Board({ isEnemy = false }: BoardProps): React.JSX.Element {
    const [boardState] = useState<GridTile[][]>(getInitialBoardState);
    const placementContext = usePlacementContext();

    const visiblePlacedShips = useMemo(() => {
        if (isEnemy || !placementContext) return [];
        return placementContext.placedShips.filter(
            (ship) => ship.id !== placementContext.activeDragShipId,
        );
    }, [isEnemy, placementContext]);

    const invalidShipIds = useMemo(
        () => getInvalidShipIds(visiblePlacedShips),
        [visiblePlacedShips],
    );

    const displayBoardState = useMemo(() => {
        if (isEnemy || visiblePlacedShips.length === 0) return boardState;

        const nextGrid = boardState.map((row) => row.map((tile) => ({ ...tile })));
        for (const ship of visiblePlacedShips) {
            if (!ship.boardPosition || invalidShipIds.has(ship.id)) continue;

            const { row: startRow, col: startCol } = ship.boardPosition;
            const [rows, cols] = ship.dimensions;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const isFuel = ship.fuelTiles.some((ft) => ft.row === r && ft.col === c);
                    nextGrid[startRow + r][startCol + c] = {
                        state: isFuel ? TileState.FUEL : TileState.SHIP,
                        shipId: ship.id,
                    };
                }
            }
        }
        return nextGrid;
    }, [boardState, invalidShipIds, isEnemy, visiblePlacedShips]);

    return (
        <div
            ref={!isEnemy ? placementContext?.boardRef : undefined}
            data-testid="board-grid"
            className="relative grid grid-cols-12 w-fit"
        >
            {displayBoardState.map((row, i) =>
                row.map((tile, j) => <Tile key={`${i}-${j}`} state={tile.state} />),
            )}

            {!isEnemy &&
                visiblePlacedShips.map((ship) => {
                    if (!ship.boardPosition) return null;
                    const { row, col } = ship.boardPosition;
                    return (
                        <Ship
                            key={ship.id}
                            shipId={ship.id}
                            dimensions={ship.dimensions}
                            fuelTiles={ship.fuelTiles}
                            isInvalid={invalidShipIds.has(ship.id)}
                            onTilePointerDown={(e, localRow, localCol) =>
                                placementContext?.onShipTilePointerDown?.(
                                    ship.id,
                                    e,
                                    localRow,
                                    localCol,
                                )
                            }
                            className="absolute z-10"
                            style={{
                                top: `${(row / ROW_COUNT) * 100}%`,
                                left: `${(col / COL_COUNT) * 100}%`,
                            }}
                        />
                    );
                })}
        </div>
    );
}
