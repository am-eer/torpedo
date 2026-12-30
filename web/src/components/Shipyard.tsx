import { DragOverlay, useDragDropMonitor } from "@dnd-kit/react";
import type { PlaceResDTO } from "@torpedo/shared/dto.ts";
import { PlaceReqBodySchema } from "@torpedo/shared/schemas.ts";
import type {
    APIResponse,
    Result,
    ShipId,
    ShipInstance,
    TileCoordinate,
} from "@torpedo/shared/types.ts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBoardContext } from "../context/BoardContext";
import { usePlacementContext } from "../context/PlacementContext";
import { DOUBLE_CLICK_DELAY_MS } from "../lib/globals";
import { apiRequest } from "../lib/network";
import {
    addFuelTileToShip,
    computeBoardSnap,
    createShipIdToInstanceMap,
    getInvalidShipIds,
    rotateShipInstance,
    type BoardSnapResult,
} from "../lib/ship-placement";
import { showToast } from "../lib/toast";
import Button from "../ui/Button";
import Ship, { DraggableShip } from "./Ship";
import { pickRandomLayout } from "../lib/board-layouts";
import { ArrowRight, Shuffle, Undo2 } from "lucide-react";

function isShipSnapInvalid(
    ship: ShipInstance,
    snappedPosition: TileCoordinate | null,
    shipIdToInstanceMap: Record<ShipId, ShipInstance>,
): boolean {
    if (!snappedPosition) return false;
    const candidate: ShipInstance = {
        ...ship,
        boardPosition: snappedPosition,
    };
    const otherPlaced = Object.values(shipIdToInstanceMap).filter(
        (s) => s.id !== ship.id && s.boardPosition !== null,
    );
    return getInvalidShipIds([...otherPlaced, candidate]).has(ship.id);
}

export default function Shipyard(): React.JSX.Element {
    const [activeDragShipId, setActiveDragShipId] = useState<ShipId | null>(
        null,
    );
    const [isDragInvalid, setIsDragInvalid] = useState(false);

    const {
        boardRef,
        setBridgeState,
        shipIdToInstanceMap,
        setShipIdToInstanceMap,
    } = usePlacementContext()!;
    const { gameId, playerId, setPlayerBoardState } = useBoardContext()!;

    const shipyardShipIds: ShipId[] = (function (): ShipId[] {
        const shipyardShipIds: ShipId[] = [];
        for (const shipId of Object.keys(shipIdToInstanceMap) as ShipId[]) {
            const shipInstance = shipIdToInstanceMap[shipId];
            if (shipInstance.boardPosition === null)
                shipyardShipIds.push(shipId);
        }
        return shipyardShipIds;
    })();
    const isDragging = activeDragShipId !== null;
    const isStartBtnEnabled = !isDragging && validatePlacements();

    const pendingClickRef = useRef<{
        shipId: ShipId;
        localRow: number;
        localCol: number;
        timerId: ReturnType<typeof setTimeout>;
    } | null>(null);
    const dragInvalidRef = useRef(false);
    const lastDragEndAtRef = useRef(0);

    function validatePlacements(): boolean {
        try {
            PlaceReqBodySchema.parse({
                gameId,
                playerId,
                ships: shipIdToInstanceMap,
            });
            return true;
        } catch (err) {
            // console.log(err);
            return false;
        }
    }

    function handleStartBtnClick(): void {
        if (!validatePlacements()) {
            showToast("Please place all ships on board");
            return;
        }

        const placements = {
            gameId,
            playerId,
            ships: shipIdToInstanceMap,
        };

        if (gameId!.length < 36 || playerId!.length < 36) {
            showToast("Invalid gameId or playerId, please join a new room");
            return;
        }

        apiRequest<PlaceResDTO>("place", "POST", placements!).then(
            (result: Result<APIResponse<PlaceResDTO>>) => {
                if (!result.ok) {
                    console.error(result.error);
                    showToast("Network error, please try later");
                    return;
                }

                const apiResBody = result.value;
                if (!apiResBody.ok) {
                    showToast(apiResBody.error);
                    return;
                }

                const { board } = apiResBody.data!;
                setPlayerBoardState(board);
                // todo: remove Shipyard at this point and start showing enemy board
            },
        );
    }

    function placeRandomly(): void {
        setShipIdToInstanceMap(pickRandomLayout());
    }

    function resetPlacements(): void {
        setShipIdToInstanceMap(createShipIdToInstanceMap());
    }

    const handleRotateShip = useCallback(
        (shipId: ShipId): void => {
            const target = shipIdToInstanceMap[shipId];
            if (!target) return;

            const rotated = rotateShipInstance(target);
            const next = { ...shipIdToInstanceMap, [shipId]: rotated };
            setShipIdToInstanceMap(next);
        },
        [shipIdToInstanceMap],
    );

    const handlePlaceFuelTile = useCallback(
        (shipId: ShipId, localRow: number, localCol: number): void => {
            const target = shipIdToInstanceMap[shipId];
            if (!target) return;

            const updated = addFuelTileToShip(target, localRow, localCol);
            if (updated === target) return;

            const next = { ...shipIdToInstanceMap, [shipId]: updated };
            setShipIdToInstanceMap(next);
        },
        [shipIdToInstanceMap],
    );

    const handleShipTileClick = useCallback(
        (
            shipId: ShipId,
            e: React.PointerEvent<HTMLDivElement>,
            localRow: number,
            localCol: number,
        ) => {
            if (e.button !== 0 || e.defaultPrevented) return;
            if (performance.now() - lastDragEndAtRef.current < 50) return;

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
                pendingClickRef.current = {
                    shipId,
                    localRow,
                    localCol,
                    timerId,
                };
            }
        },
        [handlePlaceFuelTile, handleRotateShip],
    );

    const dragHandlers = useMemo(() => {
        function getSnapForOperation(
            operation: {
                source: { id: string | number } | null;
                shape: {
                    initial: {
                        boundingRectangle: {
                            left: number;
                            top: number;
                            width: number;
                            height: number;
                        };
                    };
                } | null;
                position: {
                    initial: { x: number; y: number };
                    current: { x: number; y: number };
                };
            },
            pointerOverride?: { x: number; y: number },
        ): { ship: ShipInstance; snap: BoardSnapResult } | null {
            const shipId = operation.source?.id as ShipId | undefined;
            const initShape = operation.shape?.initial;
            if (!shipId || !initShape) return null;

            const ship = shipIdToInstanceMap[shipId];
            if (!ship) return null;

            const initRect = initShape.boundingRectangle;
            const pointer = pointerOverride ?? operation.position.current;
            const deltaX = pointer.x - operation.position.initial.x;
            const deltaY = pointer.y - operation.position.initial.y;

            const snap = computeBoardSnap(
                initRect.left + deltaX,
                initRect.top + deltaY,
                initRect.width,
                initRect.height,
                boardRef?.current ?? null,
            );

            return { ship, snap };
        }

        return {
            onDragStart(event: {
                operation: { source: { id: string | number } | null };
            }) {
                if (pendingClickRef.current) {
                    clearTimeout(pendingClickRef.current.timerId);
                    pendingClickRef.current = null;
                }

                const shipId = event.operation.source?.id as ShipId | undefined;
                if (!shipId) return;

                setActiveDragShipId(shipId);
                const ship = shipIdToInstanceMap[shipId];
                const initialInvalid = ship
                    ? isShipSnapInvalid(
                          ship,
                          ship.boardPosition,
                          shipIdToInstanceMap,
                      )
                    : false;
                dragInvalidRef.current = initialInvalid;
                setIsDragInvalid(initialInvalid);
            },
            onDragMove(event: {
                to?: { x: number; y: number };
                by?: { x: number; y: number };
                operation: Parameters<typeof getSnapForOperation>[0];
            }) {
                const pointer =
                    event.to ??
                    (event.by
                        ? {
                              x:
                                  event.operation.position.current.x +
                                  event.by.x,
                              y:
                                  event.operation.position.current.y +
                                  event.by.y,
                          }
                        : event.operation.position.current);
                const result = getSnapForOperation(event.operation, pointer);
                if (!result) return;

                const nextInvalid = isShipSnapInvalid(
                    result.ship,
                    result.snap.snappedPosition,
                    shipIdToInstanceMap,
                );
                if (nextInvalid !== dragInvalidRef.current) {
                    dragInvalidRef.current = nextInvalid;
                    setIsDragInvalid(nextInvalid);
                }
            },
            onDragEnd(event: {
                canceled: boolean;
                operation: Parameters<typeof getSnapForOperation>[0];
            }) {
                lastDragEndAtRef.current = performance.now();
                setActiveDragShipId(null);
                dragInvalidRef.current = false;
                setIsDragInvalid(false);

                if (event.canceled) return;

                const result = getSnapForOperation(event.operation);
                if (!result) return;

                const { ship, snap } = result;

                if (snap.snappedPosition !== null) {
                    const nextShip: ShipInstance = {
                        ...ship,
                        boardPosition: snap.snappedPosition,
                    };
                    const next = {
                        ...shipIdToInstanceMap,
                        [ship.id]: nextShip,
                    };
                    setShipIdToInstanceMap(next);
                } else if (ship.boardPosition !== null) {
                    const nextShip: ShipInstance = {
                        ...ship,
                        boardPosition: null,
                    };
                    const next = {
                        ...shipIdToInstanceMap,
                        [ship.id]: nextShip,
                    };
                    setShipIdToInstanceMap(next);
                }
            },
        };
    }, [boardRef, shipIdToInstanceMap]);

    useDragDropMonitor(dragHandlers);

    useEffect(() => {
        if (!setBridgeState) return;
        const placedShips = Object.values(shipIdToInstanceMap).filter(
            (s) => s.boardPosition !== null,
        );
        setBridgeState({
            placedShips,
            activeDragShipId,
            onShipTileClick: handleShipTileClick,
        });
    }, [
        setBridgeState,
        shipIdToInstanceMap,
        activeDragShipId,
        handleShipTileClick,
    ]);

    useEffect(() => {
        return () => {
            if (pendingClickRef.current) {
                clearTimeout(pendingClickRef.current.timerId);
            }
        };
    }, []);

    return (
        <div className="grid grid-rows-[9fr_1fr] gap-y-3 size-156">
            <div className="flex flex-wrap gap-3 items-start p-3 border border-gray-300 relative">
                <div className="absolute inset-0 m-auto opacity-15 text-6xl size-fit select-none">
                    Shipyard
                </div>
                {shipyardShipIds.map((shipId) => {
                    const ship = shipIdToInstanceMap[shipId];
                    return (
                        <DraggableShip
                            key={shipId}
                            ship={ship}
                            onTileClick={(e, localRow, localCol) =>
                                handleShipTileClick(
                                    shipId,
                                    e,
                                    localRow,
                                    localCol,
                                )
                            }
                        />
                    );
                })}

                <DragOverlay dropAnimation={null}>
                    {(source) => {
                        const overlayShip =
                            shipIdToInstanceMap[source.id as ShipId];
                        if (!overlayShip) return null;
                        return (
                            <Ship
                                shipId={overlayShip.id}
                                dimensions={overlayShip.dimensions}
                                fuelTiles={overlayShip.fuelTiles}
                                isInvalid={isDragInvalid}
                                className="pointer-events-none"
                            />
                        );
                    }}
                </DragOverlay>
            </div>
            <div className="flex gap-4 justify-center">
                <Button
                    className="w-1/4"
                    onClick={placeRandomly}
                    Icon={Shuffle}
                >
                    Random
                </Button>
                <Button
                    className="w-1/4"
                    disabled={!isStartBtnEnabled}
                    onClick={handleStartBtnClick}
                    Icon={ArrowRight}
                >
                    Start
                </Button>
                <Button
                    className="w-1/4"
                    onClick={resetPlacements}
                    Icon={Undo2}
                >
                    Reset
                </Button>
            </div>
        </div>
    );
}
