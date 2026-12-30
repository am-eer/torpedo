import Board from "./Board.ts";

export default class Player {
    static #names: string[] = [
        "Mathew",
        "Mark",
        "Luke",
        "John",
        "Peter",
        "James",
        "Simon",
        "Richard",
        "Steve",
        "Jill",
        "Joana",
        "Casey",
        "Mary",
        "Martha",
    ];
    static #namesIdx = 0;

    #id: string;
    #name: string;
    board: Board;

    constructor(playerId?: string) {
        if (playerId !== undefined) {
            this.#id = playerId;
        } else {
            this.#id = crypto.randomUUID();
        }
        this.#name = Player.#names[Player.#namesIdx]!;
        Player.#namesIdx = (Player.#namesIdx + 1) % Player.#names.length;
        this.board = new Board();
    }

    getId(): string {
        return this.#id;
    }

    getName(): string {
        return this.#name;
    }

    getFilePoolName(): string {
        return this.#name;
    }
}
