import type { GridTile, ShipId, ShipInstance } from "@torpedo/shared/types.ts";
import type { ShipsSchema } from "@torpedo/shared/schemas.ts";
import z from "zod";

export type ShipTileClickHandler = (
    shipId: ShipId,
    e: React.PointerEvent<HTMLDivElement>,
    localRow: number,
    localCol: number,
) => void;

export interface PlacementBridgeState {
    placedShips: ShipInstance[];
    activeDragShipId: ShipId | null;
    onShipTileClick: ShipTileClickHandler | null;
}

export interface PlacementContextValue extends PlacementBridgeState {
    boardRef: React.RefObject<HTMLDivElement | null>;
    setBridgeState: React.Dispatch<React.SetStateAction<PlacementBridgeState>>;
    shipIdToInstanceMap: Record<ShipId, ShipInstance>;
    setShipIdToInstanceMap: (next: Record<ShipId, ShipInstance>) => void;
}

export interface BoardContextValue {
    gameStatus: GameStatus;
    setGameStatus: React.Dispatch<React.SetStateAction<GameStatus>>;
    playerBoardState: GridTile[][];
    setPlayerBoardState: (next: GridTile[][]) => void;
    enemyBoardState: GridTile[][];
    setEnemyBoardState: (next: GridTile[][]) => void;
    gameId: string | null;
    setGameId: React.Dispatch<React.SetStateAction<string | null>>;
    playerId: string | null;
    setPlayerId: React.Dispatch<React.SetStateAction<string | null>>;
}

export interface PlaceReqBodyBuilder {
    gameId: string;
    playerId: string;
    ships: Partial<z.infer<typeof ShipsSchema>>;
}

export interface Ids {
    gameId: string;
    playerId: string;
}

export type GameStatus = "start" | "placing" | "playing" | "options" | "end";
