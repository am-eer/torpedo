import { createContext, use, useCallback, useMemo, useRef, useState } from "react";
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
    const [bridge, setBridge] = useState<PlacementBridgeState>({
        placedShips: [],
        activeDragShipId: null,
        onShipTilePointerDown: null,
    });

    const setBridgeState = useCallback((next: PlacementBridgeState) => {
        setBridge(next);
    }, []);

    const value = useMemo(
        () => ({
            boardRef,
            ...bridge,
            setBridgeState,
        }),
        [bridge, setBridgeState],
    );

    return (
        <PlacementContext value={value}>
            {children}
        </PlacementContext>
    );
}
