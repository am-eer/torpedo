import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        globals: true,
        include: ["src/**/*.{test,spec}.ts", "tests/**/*.{test,spec}.ts"],
        exclude: [...configDefaults.exclude, "build/**", "dist/**"],
        coverage: {
            provider: "v8",
            exclude: [
                ...configDefaults!.coverage!.exclude!,
                "build/**",
                "dist/**",
                "**/*.d.ts",
            ],
        },
    },
});
