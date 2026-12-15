import { API_BASE } from "./globals.ts";
import { type APIResponse, type Result } from "@torpedo/shared/types.ts";

type HttpMethod = "GET" | "POST";

export async function apiRequest<T>(path: string, method: HttpMethod = "GET", body?: any): Promise<Result<APIResponse<T>,Error>> {
    const url = `${API_BASE}/${path}`;
    const options = {
        method,
        body: method === "POST" && body !== undefined ? JSON.stringify(body) : undefined,
        headers: {
            "Content-type": "application/json; charset=UTF-8"
        }
    };

    try {
        const res = await fetch(url, options);
        const resBody = await res.json();

        if(!res.ok) {
            return {
                ok: false,
                error: resBody.error,
            };
        } else {
            return {
                ok: true,
                value: resBody as APIResponse<T>,
            };
        }
    } catch(err) {
        if (err instanceof Error) {
            console.error("apiRequest failed, reason: ", err);
            return {
                ok: false,
                error: err,
            };
        } else {
            // Handle non-Error throws (e.g., strings or objects)
            console.error("apiRequest failed, reason: ", err);
            return {
                ok: false,
                error: new Error("Unexpected error"),
            };
        }
    }
}

