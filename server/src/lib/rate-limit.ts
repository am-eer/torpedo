import type { Request, Response, NextFunction } from "express";
import {
    ipTokenCountMap,
    TOKEN_BUCKET_CAPACITY,
    TOKEN_BUCKET_REPLENISH_RATE_PER_SEC,
} from "@torpedo/shared/globals.ts";

// todo: write unit test
export default function rateLimit(
    req: Request,
    res: Response,
    next: NextFunction,
): void {
    const now = Date.now();
    const ip = req.ip!;

    if (!ipTokenCountMap.has(ip)) {
        ipTokenCountMap.set(ip, {
            lastWithdrawnAt: now,
            tokensLeftAfterWithdrawal: TOKEN_BUCKET_CAPACITY - 1,
        });
        next();
    } else {
        const timeElapsed = now - ipTokenCountMap.get(ip)!.lastWithdrawnAt!;
        const newTokenCount = Math.min(
            TOKEN_BUCKET_CAPACITY,
            ipTokenCountMap.get(ip)!.tokensLeftAfterWithdrawal +
                Math.floor(
                    (timeElapsed * TOKEN_BUCKET_REPLENISH_RATE_PER_SEC) / 1000,
                ),
        );
        if (newTokenCount < 1) {
            res.status(429).json({
                ok: false,
                error: "Too many requests",
            });
            return;
        }
        ipTokenCountMap.set(ip, {
            lastWithdrawnAt: now,
            tokensLeftAfterWithdrawal: newTokenCount - 1,
        });
        next();
    }
}
