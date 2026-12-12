import { COL_COUNT, ROW_COUNT, shipTypeFromId } from "@torpedo/shared/globals.ts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PlaceReqBodyBuilder } from "../lib/types";
import type { ShipId, TileCoordinate, Result, APIResponse } from "@torpedo/shared/types.ts";
import Ship from "./Ship";
import { ZodError } from "zod";
import { usePlacementContext } from "../context/PlacementContext";
import {
    addFuelTileToShip,
    buildPlaceReqBody,
    createInitialShips,
    getInvalidShipIds,
    rotateShipInstance,
    type ActiveDragState,
    type ShipInstance,
} from "../lib/shipPlacement";
import Button from "../ui/Button";
import { PlaceReqBodySchema } from "@torpedo/shared/schemas.ts";
import { apiRequest } from "../lib/network";
import { useToast } from "../ui/Toast";
import type { PlaceResDTO } from "@torpedo/shared/dto.ts";

const DRAG_THRESHOLD_PX = 5;
const DOUBLE_CLICK_DELAY_MS = 500;

interface ShipPlacerProps {
    gameId?: string;
    playerId?: string;
}

function computeDragSnap(
    clientX: number,
    clientY: number,
    grabOffsetX: number,
    grabOffsetY: number,
    shipWidth: number,
    shipHeight: number,
    localRow: number,
    localCol: number,
    boardEl: HTMLDivElement | null,
): {
    rawLeft: number;
    rawTop: number;
    snappedPosition: TileCoordinate | null;
    snappedClientPos: { left: number; top: number } | null;
} {
    const rawLeft = clientX - grabOffsetX;
    const rawTop = clientY - grabOffsetY;

    if (!boardEl) {
        return { rawLeft, rawTop, snappedPosition: null, snappedClientPos: null };
    }

    const boardRect = boardEl.getBoundingClientRect();
    const tileWidth = boardRect.width / COL_COUNT;
    const tileHeight = boardRect.height / ROW_COUNT;

    const overlapX = Math.min(rawLeft + shipWidth, boardRect.right) - Math.max(rawLeft, boardRect.left);
    const overlapY = Math.min(rawTop + shipHeight, boardRect.bottom) - Math.max(rawTop, boardRect.top);

    const pointerInBoard =
        clientX >= boardRect.left &&
        clientX <= boardRect.right &&
        clientY >= boardRect.top &&
        clientY <= boardRect.bottom;

    const hasBoardOverlap = overlapX > tileWidth * 0.5 && overlapY > tileHeight * 0.5;

    if (!hasBoardOverlap && !pointerInBoard) {
        return { rawLeft, rawTop, snappedPosition: null, snappedClientPos: null };
    }

    let snappedRow: number;
    let snappedCol: number;

    if (hasBoardOverlap) {
        snappedRow = Math.round((rawTop - boardRect.top) / tileHeight) || 0;
        snappedCol = Math.round((rawLeft - boardRect.left) / tileWidth) || 0;
    } else {
        const pointerRow = Math.min(
            ROW_COUNT - 1,
            Math.max(0, Math.floor((clientY - boardRect.top) / tileHeight)),
        );
        const pointerCol = Math.min(
            COL_COUNT - 1,
            Math.max(0, Math.floor((clientX - boardRect.left) / tileWidth)),
        );
        snappedRow = pointerRow - localRow;
        snappedCol = pointerCol - localCol;
    }

    return {
        rawLeft,
        rawTop,
        snappedPosition: { row: snappedRow, col: snappedCol },
        snappedClientPos: {
            left: boardRect.left + snappedCol * tileWidth,
            top: boardRect.top + snappedRow * tileHeight,
        },
    };
}

export default function ShipPlacer({
    gameId = "",
    playerId = "",
}: ShipPlacerProps): React.JSX.Element {
    const [shipPool, setShipPool] = useState<ShipId[]>(Object.keys(shipTypeFromId) as ShipId[]);
    const [placements, setPlacements] = useState<PlaceReqBodyBuilder | null>(null);
    const [shipsById, setShipsById] = useState<Record<ShipId, ShipInstance>>(createInitialShips);
    const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
    const { showToast } = useToast();

    const placementContext = usePlacementContext();
    const boardRef = placementContext?.boardRef;
    const setBridgeState = placementContext?.setBridgeState;

    // const shipsByIdRef = useRef<Record<ShipId, ShipInstance>>(shipsById);
    const pendingClickRef = useRef<{
        shipId: ShipId;
        localRow: number;
        localCol: number;
        timerId: ReturnType<typeof setTimeout>;
    } | null>(null);
    const cleanupDragListenersRef = useRef<(() => void) | null>(null);

    // useEffect(() => {
    //     shipsByIdRef.current = shipsById;
    // }, [shipsById]);

    const validatePlacements = (): boolean => {
        try {
            PlaceReqBodySchema.parse(placements);
            return true;
        } catch(err) {
            if (err instanceof ZodError) {
                err.issues.map((issue) => console.log({
                        path: issue.path.join('.'),
                        message: issue.message,
                    }));
                };
            return false;
        }
    }

    const handleStartBtnClick = (): void => {
        if(!validatePlacements()) {
            showToast("Please place all ships on board");
            return;
        }

        apiRequest<PlaceResDTO>("place", "POST", placements!).then((result: Result<APIResponse<PlaceResDTO>,Error>) => {
            if(!result.ok) {
                console.error(result.error);
                showToast("Network error, please try later");
                return;
            }

            const apiResBody = result.value;
            if(!apiResBody.ok) {
                showToast(apiResBody.error);
                return;
            }

            const { board } = apiResBody.data;
            // todo: temp line to prevent board being unused. remove after testing.
            console.log(board);
            // todo: lift board component's boardState state variable into a context so that here, we can set that state using board state received from server
        });
    }

    useEffect(() => {
        return () => {
            if (pendingClickRef.current) {
                clearTimeout(pendingClickRef.current.timerId);
            }
            cleanupDragListenersRef.current?.();
        };
    }, []);

    const handleRotateShip = useCallback(
        (shipId: ShipId) => {
            // const prev = shipsByIdRef.current;
            const prev = shipsById;
            const target = prev[shipId];
            if (!target) return;

            const rotated = rotateShipInstance(target);
            const next = { ...prev, [shipId]: rotated };
            // shipsByIdRef.current = next;
            setShipsById(next);

            if (rotated.boardPosition !== null) {
                setPlacements(buildPlaceReqBody(next, gameId, playerId));
            }
        },
        [gameId, playerId, shipsById],
    );

    const handlePlaceFuelTile = useCallback(
        (shipId: ShipId, localRow: number, localCol: number) => {
            // const prev = shipsByIdRef.current;
            const prev = shipsById;
            const target = prev[shipId];
            if (!target) return;

            const updated = addFuelTileToShip(target, localRow, localCol);
            if (updated === target) return;

            const next = { ...prev, [shipId]: updated };
            // shipsByIdRef.current = next;
            setShipsById(next);

            if (updated.boardPosition !== null) {
                setPlacements(buildPlaceReqBody(next, gameId, playerId));
            }
        },
        [gameId, playerId, shipsById],
    );

    const handleShipTilePointerDown = useCallback(
        (
            shipId: ShipId,
            e: React.PointerEvent<HTMLDivElement>,
            localRow: number,
            localCol: number,
        ) => {
            if (e.button !== 0) return;
            e.preventDefault();

            const shipEl = e.currentTarget.parentElement;
            if (!shipEl) return;

            const shipRect = shipEl.getBoundingClientRect();
            const startX = e.clientX;
            const startY = e.clientY;
            const grabOffsetX = e.clientX - shipRect.left;
            const grabOffsetY = e.clientY - shipRect.top;
            const shipWidth = shipRect.width;
            const shipHeight = shipRect.height;

            let hasDragged = false;

            const onPointerMove = (moveEvent: PointerEvent) => {
                const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
                if (!hasDragged && dist <= DRAG_THRESHOLD_PX) return;

                if (!hasDragged) {
                    hasDragged = true;
                    if (pendingClickRef.current) {
                        clearTimeout(pendingClickRef.current.timerId);
                        pendingClickRef.current = null;
                    }
                }

                const snap = computeDragSnap(
                    moveEvent.clientX,
                    moveEvent.clientY,
                    grabOffsetX,
                    grabOffsetY,
                    shipWidth,
                    shipHeight,
                    localRow,
                    localCol,
                    boardRef?.current ?? null,
                );

                setActiveDrag({
                    shipId,
                    rawLeft: snap.rawLeft,
                    rawTop: snap.rawTop,
                    snappedPosition: snap.snappedPosition,
                    snappedClientPos: snap.snappedClientPos,
                });
            };

            const cleanup = () => {
                window.removeEventListener("pointermove", onPointerMove);
                window.removeEventListener("pointerup", onPointerUp);
                window.removeEventListener("pointercancel", onPointerCancel);
                cleanupDragListenersRef.current = null;
            };

            const onPointerUp = (endEvent: PointerEvent) => {
                // console.log("click released");
                cleanup();

                if (hasDragged) {
                    // console.log("dragged");
                    const snap = computeDragSnap(
                        endEvent.clientX,
                        endEvent.clientY,
                        grabOffsetX,
                        grabOffsetY,
                        shipWidth,
                        shipHeight,
                        localRow,
                        localCol,
                        boardRef?.current ?? null,
                    );

                    setActiveDrag(null);

                    // const prev = shipsByIdRef.current;
                    const prev = shipsById;
                    const target = prev[shipId];
                    if (!target) return;

                    if (snap.snappedPosition !== null) {
                        const nextShip: ShipInstance = {
                            ...target,
                            boardPosition: snap.snappedPosition,
                        };
                        const next = { ...prev, [shipId]: nextShip };
                        // shipsByIdRef.current = next;
                        setShipsById(next);
                        setShipPool((pool) => pool.filter((id) => id !== shipId));
                        setPlacements(buildPlaceReqBody(next, gameId, playerId));
                        // console.log("placed");
                    } else if (target.boardPosition !== null) {
                        const nextShip: ShipInstance = {
                            ...target,
                            boardPosition: null,
                        };
                        const next = { ...prev, [shipId]: nextShip };
                        // shipsByIdRef.current = next;
                        setShipsById(next);
                        setShipPool((pool) => (pool.includes(shipId) ? pool : [...pool, shipId]));
                        setPlacements(buildPlaceReqBody(next, gameId, playerId));
                        // console.log("removed");
                    }
                    return;
                }

                // Single-click rotates, double-click places a fuel tile
                const pending = pendingClickRef.current;
                if (
                    pending &&
                    pending.shipId === shipId &&
                    pending.localRow === localRow &&
                    pending.localCol === localCol
                ) {
                    clearTimeout(pending.timerId);
                    pendingClickRef.current = null;
                    handlePlaceFuelTile(shipId, localRow, localCol);
                } else {
                    if (pending) {
                        clearTimeout(pending.timerId);
                        pendingClickRef.current = null;
                    }
                    const timerId = setTimeout(() => {
                        pendingClickRef.current = null;
                        handleRotateShip(shipId);
                    }, DOUBLE_CLICK_DELAY_MS);
                    pendingClickRef.current = { shipId, localRow, localCol, timerId };
                }
            };

            const onPointerCancel = () => {
                cleanup();
                setActiveDrag(null);
            };

            cleanupDragListenersRef.current?.();
            cleanupDragListenersRef.current = cleanup;
            window.addEventListener("pointermove", onPointerMove);
            window.addEventListener("pointerup", onPointerUp);
            window.addEventListener("pointercancel", onPointerCancel);
        },
        [boardRef, gameId, handlePlaceFuelTile, handleRotateShip, playerId, shipsById],
    );

    useEffect(() => {
        if (!setBridgeState) return;
        const placedShips = Object.values(shipsById).filter((s) => s.boardPosition !== null);
        setBridgeState({
            placedShips,
            activeDragShipId: activeDrag?.shipId ?? null,
            onShipTilePointerDown: handleShipTilePointerDown,
        });
    }, [setBridgeState, shipsById, activeDrag?.shipId, handleShipTilePointerDown]);

    const activeDragShip = activeDrag ? shipsById[activeDrag.shipId] : null;
    const activeDragIsInvalid = useMemo(() => {
        if (!activeDrag?.snappedPosition) return false;
        const target = shipsById[activeDrag.shipId];
        if (!target) return false;

        const candidate: ShipInstance = {
            ...target,
            boardPosition: activeDrag.snappedPosition,
        };
        const otherPlaced = Object.values(shipsById).filter(
            (s) => s.id !== activeDrag.shipId && s.boardPosition !== null,
        );
        return getInvalidShipIds([...otherPlaced, candidate]).has(activeDrag.shipId);
    }, [activeDrag, shipsById]);

    const placedCount = placements ? Object.keys(placements.ships).length : 0;

    return (
        <div className="grid grid-rows-[9fr_1fr] row-gap-2 size-168">
            <div className="flex flex-wrap gap-3 items-start" data-placed-count={placedCount}>
                {shipPool.map((shipId) => {
                    const ship = shipsById[shipId];
                    const isBeingDragged = activeDrag?.shipId === shipId;
                    return (
                        <Ship
                            key={shipId}
                            shipId={shipId}
                            dimensions={ship.dimensions}
                            fuelTiles={ship.fuelTiles}
                            onTilePointerDown={(e, localRow, localCol) =>
                                handleShipTilePointerDown(shipId, e, localRow, localCol)
                            }
                            className={isBeingDragged ? "opacity-0 pointer-events-none" : undefined}
                        />
                    );
                })}

                {activeDrag && activeDragShip && (
                    <Ship
                        shipId={activeDragShip.id}
                        dimensions={activeDragShip.dimensions}
                        fuelTiles={activeDragShip.fuelTiles}
                        isInvalid={activeDragIsInvalid}
                        className="fixed z-50 pointer-events-none"
                        style={{
                            left: activeDrag.snappedClientPos?.left ?? activeDrag.rawLeft,
                            top: activeDrag.snappedClientPos?.top ?? activeDrag.rawTop,
                        }}
                    />
                )}
            </div>
            <Button className="w-5/16 mx-auto" disabled={!validatePlacements()} onClick={handleStartBtnClick}>Start</Button>
        </div>
    );
}
