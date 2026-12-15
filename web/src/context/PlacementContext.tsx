import { createContext, use, useRef, useState } from "react";
import type { PlacementBridgeState, PlacementContextValue } from "../lib/types";

const PlacementContext = createContext<PlacementContextValue | null>(null);

export function usePlacementContext(): PlacementContextValue | null {
    const context = use(PlacementContext);
    if (context === null) {
        throw new Error("usePlacementContext must be used within PlacementProvider");
    }
    return context;
}

export function PlacementProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
    const boardRef = useRef<HTMLDivElement | null>(null);
    const [bridgeState, setBridgeState] = useState<PlacementBridgeState>({
        placedShips: [],
        activeDragShipId: null,
        onShipTilePointerDown: null,
    });

    const value = {
        boardRef,
        ...bridgeState,
        setBridgeState,
    };

    return (
        <PlacementContext value={value}>
            {children}
        </PlacementContext>
    );
}
