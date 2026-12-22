import type { GridTile, ShipId, ShipInstance } from "@torpedo/shared/types.ts";
import type { ShipsSchema } from "@torpedo/shared/schemas.ts";
import z from "zod";
import type { Dispatch, SetStateAction } from "react";

export type ShipTileClickHandler = (
    shipId: ShipId,
    e: React.MouseEvent<HTMLDivElement>,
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
    setBridgeState: Dispatch<SetStateAction<PlacementBridgeState>>;
}

export interface BoardContextValue {
    boardState: GridTile[][];
    setBoardState: (next: GridTile[][]) => void;
}

export interface PlaceReqBodyBuilder {
    gameId: string,
    playerId: string,
    ships: Partial<z.infer<typeof ShipsSchema>>,
}

export interface Ids {
    gameId: string,
    playerId: string,
}