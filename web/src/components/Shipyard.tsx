import { COL_COUNT, ROW_COUNT, shipTypeFromId } from "@torpedo/shared/globals.ts";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PlaceReqBodyBuilder } from "../lib/types";
import type { ShipId, TileCoordinate, Result, APIResponse } from "@torpedo/shared/types.ts";
import Ship from "./Ship";
import { usePlacementContext } from "../context/PlacementContext";
import { useBoardContext } from "../context/BoardContext";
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
import { showToast } from "../lib/toast";
import type { PlaceResDTO } from "@torpedo/shared/dto.ts";
import { ZodError } from "zod";
import { DOUBLE_CLICK_DELAY_MS, DRAG_THRESHOLD_PX, ENABLE_DEBUG_LOGS } from "../lib/globals";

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

interface ShipyardProps {
    gameId?: string;
    playerId?: string;
}

export default function Shipyard({
    gameId = "-temp-gameId-for-testing-pls-ignore-",
    playerId = "-temp-player1-for-testing-pls-ignore",
}: ShipyardProps): React.JSX.Element {
    const [shipPool, setShipPool] = useState<ShipId[]>(Object.keys(shipTypeFromId) as ShipId[]);
    const [placements, setPlacements] = useState<PlaceReqBodyBuilder | null>(null);
    const [shipsById, setShipsById] = useState<Record<ShipId, ShipInstance>>(createInitialShips);
    const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
    const { boardRef, setBridgeState } = usePlacementContext()!;
    const { setBoardState } = useBoardContext()!;
    const isDragging = activeDrag !== null;
    const isStartBtnEnabled = !isDragging && validatePlacements();

    const pendingClickRef = useRef<{
        shipId: ShipId;
        localRow: number;
        localCol: number;
        timerId: ReturnType<typeof setTimeout>;
    } | null>(null);
    const cleanupDragListenersRef = useRef<(() => void) | null>(null);
    const activeDragShip = activeDrag ? shipsById[activeDrag.shipId] : null;
    const activeDragIsInvalid = function() {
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
    }();
    const placedCount = placements ? Object.keys(placements.ships).length : 0;

    function validatePlacements(): boolean {
        try {
            PlaceReqBodySchema.parse(placements);
            return true;
        } catch(err) {
            // if (err instanceof ZodError) {
            //     if(ENABLE_DEBUG_LOGS) {
            //         err.issues.map((issue) => console.log({
            //             path: issue.path.join('.'),
            //             message: issue.message,
            //         }));
            //     }
            // };
            return false;
        }
    }

    function handleStartBtnClick(): void {
        if(!validatePlacements()) {
            showToast("Please place all ships on board");
            return;
        }
        // console.log(placements);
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
            setBoardState(board);
            // todo: remove Shipyard at this point and start showing enemy board
        });
    }

    function placeRandomly(): void {
        const shipsById = createInitialShips();
        const nextShipsById = {
            "patrol-boat-0": {
                ...shipsById["patrol-boat-0"],
                dimensions: shipsById["patrol-boat-0"].dimensions.slice().reverse() as [number,number],
                boardPosition: {
                    row: 0,
                    col: 0,
                },
            },
            "patrol-boat-1": {
                ...shipsById["patrol-boat-1"],
                dimensions: shipsById["patrol-boat-1"].dimensions.slice().reverse() as [number,number],
                boardPosition: {
                    row: 1,
                    col: 0,
                },
            },
            "patrol-boat-2": {
                ...shipsById["patrol-boat-2"],
                dimensions: shipsById["patrol-boat-2"].dimensions.slice().reverse() as [number,number],
                boardPosition: {
                    row: 2,
                    col: 0,
                },
            },
            "patrol-boat-3": {
                ...shipsById["patrol-boat-3"],
                dimensions: shipsById["patrol-boat-3"].dimensions.slice().reverse() as [number,number],
                boardPosition: {
                    row: 3,
                    col: 0,
                },
            },
            "submarine-0": {
                ...shipsById["submarine-0"],
                dimensions: shipsById["submarine-0"].dimensions.slice().reverse() as [number,number],
                boardPosition: {
                    row: 4,
                    col: 0,
                },
            },
            "submarine-1": {
                ...shipsById["submarine-1"],
                dimensions: shipsById["submarine-1"].dimensions.slice().reverse() as [number,number],
                boardPosition: {
                    row: 5,
                    col: 0,
                },
            },
            "submarine-2": {
                ...shipsById["submarine-2"],
                dimensions: shipsById["submarine-2"].dimensions.slice().reverse() as [number,number],
                boardPosition: {
                    row: 6,
                    col: 0,
                },
            },
            "warship-0": {
                ...shipsById["warship-0"],
                dimensions: shipsById["warship-0"].dimensions.slice().reverse() as [number,number],
                fuelTiles: [{ row: 0, col: 0, }],
                boardPosition: {
                    row: 7,
                    col: 0,
                },
            },
            "warship-1": {
                ...shipsById["warship-1"],
                dimensions: shipsById["warship-1"].dimensions.slice().reverse() as [number,number],
                fuelTiles: [{ row: 0, col: 0, }],
                boardPosition: {
                    row: 8,
                    col: 0,
                },
            },
            "aircraft-carrier-0": {
                ...shipsById["aircraft-carrier-0"],
                dimensions: shipsById["aircraft-carrier-0"].dimensions.slice().reverse() as [number,number],
                fuelTiles: [{ row: 0, col: 0, }, { row: 1, col: 0, }],
                boardPosition: {
                    row: 9,
                    col: 0,
                },
            },
        };

        const nextPlacement = {
            gameId,
            playerId,
            ships: {
                "patrol-boat-0": {
                    "shipStart": {"row": 0, "col": 0},
                    "shipEnd": {"row": 0, "col": 1},
                },
                "patrol-boat-1": {
                    "shipStart": {"row": 1, "col": 0},
                    "shipEnd": {"row": 1, "col": 1},
                },
                "patrol-boat-2": {
                    "shipStart": {"row": 2, "col": 0},
                    "shipEnd": {"row": 2, "col": 1},
                },
                "patrol-boat-3": {
                    "shipStart": {"row": 3, "col": 0},
                    "shipEnd": {"row": 3, "col": 1},
                },
                "submarine-0": {
                    "shipStart": {"row": 4, "col": 0},
                    "shipEnd": {"row": 4, "col": 2},
                },
                "submarine-1": {
                    "shipStart": {"row": 5, "col": 0},
                    "shipEnd": {"row": 5, "col": 2},
                },
                "submarine-2": {
                    "shipStart": {"row": 6, "col": 0},
                    "shipEnd": {"row": 6, "col": 2},
                },
                "warship-0": {
                    "shipStart": {"row": 7, "col": 0},
                    "shipEnd": {"row": 7, "col": 3},
                    "fuelTile1": {"row": 7, "col": 0},
                },
                "warship-1": {
                    "shipStart": {"row": 8, "col": 0},
                    "shipEnd": {"row": 8, "col": 3},
                    "fuelTile1": {"row": 8, "col": 0},
                },
                "aircraft-carrier-0": {
                    "shipStart": {"row": 9, "col": 0},
                    "shipEnd": {"row": 10, "col": 4},
                    "fuelTile1": {"row": 9, "col": 1},
                    "fuelTile2": {"row": 10, "col": 1},
                }
            }
        };

        setShipPool([]);
        setShipsById(nextShipsById);
        setPlacements(nextPlacement);
    }

    function resetPlacements(): void {
        setShipPool(Object.keys(shipTypeFromId) as ShipId[]);
        setShipsById(createInitialShips());
        setPlacements({
            gameId,
            playerId,
            ships: {}
        });
    }

    function handleRotateShip(shipId: ShipId): void {
        const prev = shipsById;
        const target = prev[shipId];
        if (!target) return;

        const rotated = rotateShipInstance(target);
        const next = { ...prev, [shipId]: rotated };
        setShipsById(next);

        if (rotated.boardPosition !== null) {
            setPlacements(buildPlaceReqBody(next, gameId, playerId));
        }
    };

    function handlePlaceFuelTile(shipId: ShipId, localRow: number, localCol: number) {
        const prev = shipsById;
        const target = prev[shipId];
        if (!target) return;

        const updated = addFuelTileToShip(target, localRow, localCol);
        if (updated === target) return;

        const next = { ...prev, [shipId]: updated };
        setShipsById(next);

        if (updated.boardPosition !== null) {
            setPlacements(buildPlaceReqBody(next, gameId, playerId));
        }
    };

    // useCallback is required on handleShipTilePointerDown to prevent infinite renders caused by the useEffect that updates PlacementContext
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

            function onPointerMove(moveEvent: PointerEvent) {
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

            function cleanup() {
                window.removeEventListener("pointermove", onPointerMove);
                window.removeEventListener("pointerup", onPointerUp);
                window.removeEventListener("pointercancel", onPointerCancel);
                cleanupDragListenersRef.current = null;
            };

            function onPointerUp(endEvent: PointerEvent) {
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

                    const prev = shipsById;
                    const target = prev[shipId];
                    if (!target) return;

                    if (snap.snappedPosition !== null) {
                        const nextShip: ShipInstance = {
                            ...target,
                            boardPosition: snap.snappedPosition,
                        };
                        const next = { ...prev, [shipId]: nextShip };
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

            function onPointerCancel() {
                cleanup();
                setActiveDrag(null);
            };

            cleanupDragListenersRef.current?.();
            cleanupDragListenersRef.current = cleanup;
            window.addEventListener("pointermove", onPointerMove);
            window.addEventListener("pointerup", onPointerUp);
            window.addEventListener("pointercancel", onPointerCancel);
        }, [boardRef, gameId, handlePlaceFuelTile, handleRotateShip, playerId, shipsById]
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

    useEffect(() => {
        return () => {
            if (pendingClickRef.current) {
                clearTimeout(pendingClickRef.current.timerId);
            }
            cleanupDragListenersRef.current?.();
        };
    }, []);

    return (
        <div className="grid grid-rows-[9fr_1fr] gap-y-3 size-168">
            <div className="flex flex-wrap gap-3 items-start p-3 border border-gray-300 relative" data-placed-count={placedCount}>
                <div className="absolute inset-0 m-auto opacity-15 text-6xl size-fit select-none">Shipyard</div>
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
            <div className="flex gap-4 justify-center">
                <Button className="w-1/4" variant="normal" onClick={placeRandomly}>Random</Button>
                <Button className="w-1/4" variant="arrow" disabled={!isStartBtnEnabled} onClick={handleStartBtnClick}>Start</Button>
                <Button className="w-1/4" variant="normal" onClick={resetPlacements}>Reset</Button>
            </div>
        </div>
    );
}
