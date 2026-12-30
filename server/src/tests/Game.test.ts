import { describe, it, expect } from "vitest";
import { app } from "../index.ts";
import request from "supertest";
import placePlayer0ReqBody from "./json/place-player-0-req.json" with { type: "json" };
import placePlayer0ResBody from "./json/place-player-0-res.json" with { type: "json" };
import placePlayer1ReqBody from "./json/place-player-1-req.json" with { type: "json" };
import placePlayer1ResBody from "./json/place-player-1-res.json" with { type: "json" };
import attackPlayer0ReqBody from "./json/attack-player-0-req.json" with { type: "json" };
import attackPlayer0ResBody from "./json/attack-player-0-res.json" with { type: "json" };
import attackPlayer1ReqBody from "./json/attack-player-1-req.json" with { type: "json" };
import attackPlayer1ResBody from "./json/attack-player-1-res.json" with { type: "json" };

// todo: update game testing to account for ship explosion
describe("Game", () => {
    it("Place and land 1 attack each", async () => {
        const placePlayer0Response = await request(app)
            .post("/place")
            .send(placePlayer0ReqBody)
            .expect(200);
        expect(placePlayer0Response.body).toEqual(placePlayer0ResBody);

        const placePlayer1Response = await request(app)
            .post("/place")
            .send(placePlayer1ReqBody)
            .expect(200);
        expect(placePlayer1Response.body).toEqual(placePlayer1ResBody);

        const attackPlayer0Response = await request(app)
            .post("/attack")
            .send(attackPlayer0ReqBody)
            .expect(200);
        expect(attackPlayer0Response.body).toEqual(attackPlayer0ResBody);

        const attackPlayer1Response = await request(app)
            .post("/attack")
            .send(attackPlayer1ReqBody)
            .expect(200);
        expect(attackPlayer1Response.body).toEqual(attackPlayer1ResBody);
    });
});
