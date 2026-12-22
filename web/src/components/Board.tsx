import { useDroppable } from "@dnd-kit/react";
import { COL_COUNT, ROW_COUNT } from "@torpedo/shared/globals.ts";
import { BOARD_DROPPABLE_ID } from "../lib/globals";
import { TileState, type GridTile } from "@torpedo/shared/types.ts";
import { useBoardContext } from "../context/BoardContext";
import { usePlacementContext } from "../context/PlacementContext";
import { getInvalidShipIds } from "../lib/ship-placement";
import { DraggableShip } from "./Ship";
import Tile from "./Tile";
import { socket } from "../lib/websocket";
import { useEffect } from "react";

interface BoardProps {
    isEnemy?: boolean;
}

export default function Board({ isEnemy = false }: BoardProps): React.JSX.Element {
    const { boardState, setBoardState } = useBoardContext()!;
    const placementContext = usePlacementContext();

    useDroppable({
        id: isEnemy ? "enemy-board" : BOARD_DROPPABLE_ID,
        disabled: isEnemy,
        element: !isEnemy ? placementContext?.boardRef : undefined,
    });

    useEffect(() => {
        socket.on("game:attacked", (board: GridTile[][]) => {
            setBoardState(board);
            console.log("WS updated player board state");
        });

        return () => {
            socket.off("game:attacked");
        }
    }, [boardState, setBoardState]);

    const placedShips = isEnemy || !placementContext ? [] : placementContext.placedShips;
    const visiblePlacedShips = placedShips.filter(
        (ship) => ship.id !== placementContext?.activeDragShipId,
    );

    const invalidShipIds = getInvalidShipIds(visiblePlacedShips);

    const displayBoardState = function() {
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
    }();

    return (
        <div
            ref={!isEnemy ? placementContext?.boardRef : undefined}
            className="relative grid grid-cols-12 w-fit"
        >
            {displayBoardState.map((row, i) =>
                row.map((tile, j) => <Tile key={`${i}-${j}`} state={tile.state} />),
            )}

            {!isEnemy &&
                placedShips.map((ship) => {
                    if (!ship.boardPosition) return null;
                    const { row, col } = ship.boardPosition;
                    const isBeingDragged = ship.id === placementContext?.activeDragShipId;
                    return (
                        <DraggableShip
                            key={ship.id}
                            ship={ship}
                            isHidden={isBeingDragged}
                            isInvalid={!isBeingDragged && invalidShipIds.has(ship.id)}
                            onTileClick={(e, localRow, localCol) =>
                                placementContext?.onShipTileClick?.(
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
