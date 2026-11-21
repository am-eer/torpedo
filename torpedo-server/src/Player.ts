import Board from "./Board.ts";

export default class Player {
    #id: number;
    board: Board;

    // constructor() {
    //     this.#id = crypto.randomUUID();
    //     this.board = new Board();
    // }

    constructor(id: number) {
        this.#id = id;
        this.board = new Board();
    }

    getId(): number {
        return this.#id;
    }
}