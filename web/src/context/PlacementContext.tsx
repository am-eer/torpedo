import { Modifier, type DragOperation } from "@dnd-kit/abstract";
import { DragDropManager, PointerActivationConstraints } from "@dnd-kit/dom";
import { DragDropProvider, PointerSensor } from "@dnd-kit/react";
import { createContext, use, useMemo, useRef, useState } from "react";
import { DRAG_THRESHOLD_PX } from "../lib/globals";
import {
    computeBoardSnap,
    createShipIdToInstanceMap,
} from "../lib/ship-placement";
import type { PlacementBridgeState, PlacementContextValue } from "../lib/types";
import type { ShipId, ShipInstance } from "@torpedo/shared/types.ts";

interface SnapModifierOptions {
    boardRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Snaps the dragged ship's overlay transform directly to Board tiles in real time
 * without triggering React re-renders on pointer move.
 */
class SnapToBoardModifier extends Modifier<
    DragDropManager,
    SnapModifierOptions
> {
    apply(operation: DragOperation): { x: number; y: number } {
        const { shape, transform, source } = operation;
        const boardEl = this.options?.boardRef.current ?? null;
        const ship = source?.data?.ship as ShipInstance | undefined;

        if (!shape || !ship || !boardEl) {
            return transform;
        }

        const initRect = shape.initial.boundingRectangle;
        const rawLeft = initRect.left + transform.x;
        const rawTop = initRect.top + transform.y;

        const snap = computeBoardSnap(
            rawLeft,
            rawTop,
            initRect.width,
            initRect.height,
            boardEl,
        );

        if (!snap.snappedClientPos) {
            return transform;
        }

        return {
            x: snap.snappedClientPos.left - initRect.left,
            y: snap.snappedClientPos.top - initRect.top,
        };
    }
}

const PlacementContext = createContext<PlacementContextValue | null>(null);

export function usePlacementContext(): PlacementContextValue | null {
    const context = use(PlacementContext);
    if (context === null) {
        throw new Error(
            "usePlacementContext must be used within PlacementProvider",
        );
    }
    return context;
}

export function PlacementProvider({
    children,
}: {
    children: React.ReactNode;
}): React.JSX.Element {
    const boardRef = useRef<HTMLDivElement | null>(null);
    const [bridgeState, setBridgeState] = useState<PlacementBridgeState>({
        placedShips: [],
        activeDragShipId: null,
        onShipTileClick: null,
    });
    const [shipIdToInstanceMap, setShipIdToInstanceMap] = useState<
        Record<ShipId, ShipInstance>
    >(createShipIdToInstanceMap);

    const sensors = useMemo(
        () => [
            PointerSensor.configure({
                activationConstraints: () => [
                    new PointerActivationConstraints.Distance({
                        value: DRAG_THRESHOLD_PX,
                    }),
                ],
            }),
        ],
        [],
    );

    const modifiers = useMemo(
        () => [SnapToBoardModifier.configure({ boardRef })],
        [],
    );

    const value = useMemo(
        () => ({
            boardRef,
            ...bridgeState,
            setBridgeState,
            shipIdToInstanceMap,
            setShipIdToInstanceMap,
        }),
        [bridgeState, shipIdToInstanceMap],
    );

    return (
        <PlacementContext value={value}>
            <DragDropProvider sensors={sensors} modifiers={modifiers}>
                {children}
            </DragDropProvider>
        </PlacementContext>
    );
}
