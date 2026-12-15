import type { GridTile, ShipId } from "@torpedo/shared/types.ts";
import type { ShipInstance } from "../lib/shipPlacement";
import type { ShipsSchema } from "@torpedo/shared/schemas.ts";
import z from "zod";
import type { Dispatch, SetStateAction } from "react";

export type ShipTilePointerDownHandler = (
    shipId: ShipId,
    e: React.PointerEvent<HTMLDivElement>,
    localRow: number,
    localCol: number,
) => void;

export interface PlacementBridgeState {
    placedShips: ShipInstance[];
    activeDragShipId: ShipId | null;
    onShipTilePointerDown: ShipTilePointerDownHandler | null;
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