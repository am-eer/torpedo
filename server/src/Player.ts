import Board from "./Board.ts";

export default class Player {
    #id: string;
    board: Board;

    constructor(playerId?: string) {
        if(playerId !== undefined) {
            this.#id = playerId;
        } else {
            this.#id = crypto.randomUUID();
        }
        this.board = new Board();
    }

    getId(): string {
        return this.#id;
    }
}