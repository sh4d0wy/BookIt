import type { Show, ShowRepository } from "../types.ts";
import { memoryRepository } from "./base.ts";

export function memoryShowRepository(initial: Show[] = []): ShowRepository {
    const shows = new Map<string, Show>();
    return {
        ...memoryRepository(initial, shows),
        async incrementVersion(id) {
            const show = shows.get(id);
            if (!show) return undefined;
            show.version += 1;
            return structuredClone(show);
        },
    };
}
