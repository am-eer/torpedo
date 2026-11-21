import { ENABLE_FINE_LOGS, ENABLE_INFO_LOGS, ENABLE_ERROR_LOGS } from "./globals.ts";
import { LogLevel } from "./types.ts";

export function log(level: LogLevel, text: string) {
    const timestamp = new Date().toISOString();

    switch(level) {
        case LogLevel.Fine:
            if(!ENABLE_FINE_LOGS) return;
            console.log(`[${timestamp}] [FINE] ${text}`);
            break;
        
        case LogLevel.Error:
            if(!ENABLE_ERROR_LOGS) return;
            console.error(`[${timestamp}] [ERROR] ${text}`);
            break;

        case LogLevel.Info:
        default:
            if(!ENABLE_INFO_LOGS) return;
            console.log(`[${timestamp}] [INFO] ${text}`);
    }
}