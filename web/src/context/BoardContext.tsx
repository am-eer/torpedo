import { COL_COUNT, ROW_COUNT } from "@torpedo/shared/globals.ts";
import { TileState, type GridTile } from "@torpedo/shared/types.ts";
import { createContext, use, useState } from "react";
import type { BoardContextValue } from "../lib/types";

const BoardContext = createContext<BoardContextValue | null>(null);

export function useBoardContext(): BoardContextValue | null {
    const context = use(BoardContext);
    if (context === null) {
        throw new Error("useBoardContext must be used within BoardProvider");
    }
    return context;
}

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

export function BoardProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
    const [boardState, setBoardState] = useState<GridTile[][]>(getInitialBoardState);
    const value = {
        boardState,
        setBoardState,
    };

    return (
        <BoardContext value={value}>
            {children}
        </BoardContext>
    );
}
