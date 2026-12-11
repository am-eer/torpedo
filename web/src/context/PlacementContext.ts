import { createContext, useContext } from "react";
import type { ShipId } from "@torpedo/shared/types.ts";
import type { ShipInstance } from "../utils/shipPlacement";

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
    setBridgeState: (next: PlacementBridgeState) => void;
}

export const PlacementContext = createContext<PlacementContextValue | null>(null);

export function usePlacementContext(): PlacementContextValue | null {
    return useContext(PlacementContext);
}
