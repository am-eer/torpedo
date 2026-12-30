import { COL_COUNT, ROW_COUNT } from "@torpedo/shared/globals.ts";
import { TileState, type GridTile } from "@torpedo/shared/types.ts";
import { createContext, use, useState } from "react";
import type { BoardContextValue, GameStatus } from "../lib/types";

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

export function BoardProvider({
    children,
}: {
    children: React.ReactNode;
}): React.JSX.Element {
    const [gameStatus, setGameStatus] = useState<GameStatus>("start");
    const [playerBoardState, setPlayerBoardState] =
        useState<GridTile[][]>(getInitialBoardState);
    const [enemyBoardState, setEnemyBoardState] =
        useState<GridTile[][]>(getInitialBoardState);
    const [gameId, setGameId] = useState<string | null>(null);
    const [playerId, setPlayerId] = useState<string | null>(null);

    const value = {
        gameStatus,
        setGameStatus,
        playerBoardState,
        setPlayerBoardState,
        enemyBoardState,
        setEnemyBoardState,
        gameId,
        setGameId,
        playerId,
        setPlayerId,
    };

    return <BoardContext value={value}>{children}</BoardContext>;
}
