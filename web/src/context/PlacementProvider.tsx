import { useCallback, useMemo, useRef, useState } from "react";
import { PlacementContext, type PlacementBridgeState } from "./PlacementContext";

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
        <PlacementContext.Provider value={value}>
            {children}
        </PlacementContext.Provider>
    );
}
