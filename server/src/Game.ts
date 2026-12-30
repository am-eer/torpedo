import {
    TEST_GAME_ID,
    TEST_PLAYER1_ID,
    TEST_PLAYER2_ID,
} from "@torpedo/shared/globals.ts";
import { GAME_COUNT_CAPACITY } from "./lib/globals.ts";
import Player from "./Player.ts";
import type { Result } from "@torpedo/shared/types.ts";

export default class Game {
    static PLAYER_COUNT_LIMIT = 2;
    static games = new Map<string, Game>();

    static {
        const testGameId = TEST_GAME_ID;
        const testPlayer1Id = TEST_PLAYER1_ID;
        const testPlayer2Id = TEST_PLAYER2_ID;
        Game.games.set(
            testGameId,
            new Game(testGameId, testPlayer1Id, testPlayer2Id),
        );
    }

    static registerGame(game: Game): void {
        if (Game.games.size === GAME_COUNT_CAPACITY) {
            const firstGameId = Game.games.keys().next().value!;
            Game.games.delete(firstGameId);
        }

        Game.games.set(game.#id, game);
    }

    static getGameHavingId(gameId: string): Result<Game> {
        const game = Game.games.get(gameId);
        if (game === undefined)
            return {
                ok: false,
                error: new Error(`Game with id ${gameId} does not exist`),
            };
        return { ok: true, value: game };
    }

    #id: string;
    #player1: Player;
    #player2: Player;
    #isPlayer1Turn: boolean;
    #playerCount: number;

    constructor(gameId?: string, player1Id?: string, player2Id?: string) {
        if (
            gameId !== undefined &&
            player1Id !== undefined &&
            player2Id !== undefined
        ) {
            this.#id = gameId;
            this.#player1 = new Player(player1Id);
            this.#player2 = new Player(player2Id);
        } else {
            this.#id = crypto.randomUUID();
            this.#player1 = new Player();
            this.#player2 = new Player();
        }

        this.#isPlayer1Turn = true;
        this.#playerCount = 0;

        Game.registerGame(this);
    }

    getId(): string {
        return this.#id;
    }

    getPlayer1Id(): string {
        return this.#player1.getId();
    }

    getPlayer2Id(): string {
        return this.#player2.getId();
    }

    getPlayer(playerId: string): Result<Player> {
        switch (playerId) {
            case this.getPlayer1Id():
                return { ok: true, value: this.#player1 };
            case this.getPlayer2Id():
                return { ok: true, value: this.#player2 };
            default:
                return {
                    ok: false,
                    error: new Error(
                        `Player with id ${playerId} is not part of game with id ${this.#id}`,
                    ),
                };
        }
    }

    getPlayers(): Player[] {
        switch (this.#playerCount) {
            default:
            case 0:
                return [];
            case 1:
                return [this.#player1];
            case 2:
                return [this.#player1, this.#player2];
        }
    }

    isPlayer1Turn(): boolean {
        return this.#isPlayer1Turn;
    }

    isTurnOf(player: Player): boolean {
        return (
            (this.#player1 === player && this.#isPlayer1Turn) ||
            (this.#player2 === player && !this.#isPlayer1Turn)
        );
    }

    toggleTurn(): void {
        this.#isPlayer1Turn = !this.#isPlayer1Turn;
    }

    incrementPlayerCount(): boolean {
        if (this.#playerCount === Game.PLAYER_COUNT_LIMIT) return false;
        this.#playerCount++;
        return true;
    }

    decrementPlayerCount(): boolean {
        if (this.#playerCount === 0) return false;
        this.#playerCount--;
        return true;
    }

    isFull(): boolean {
        return this.#playerCount === Game.PLAYER_COUNT_LIMIT;
    }

    getEnemy(player: Player): Result<Player> {
        switch (player) {
            case this.#player1:
                return { ok: true, value: this.#player2 };
            case this.#player2:
                return { ok: true, value: this.#player1 };
            default:
                return {
                    ok: false,
                    error: new Error(
                        `Player with id ${player.getId()} is not part of game with id ${this.#id}`,
                    ),
                };
        }
    }
}
