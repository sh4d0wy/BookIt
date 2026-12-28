import { randomUUID } from "node:crypto";
import type { Repository } from "../types.ts";

// Everything is cloned in and out, so callers can only change stored data through a method.
export function memoryRepository<T extends { id: string }>(initial: T[] = [], items = new Map<string, T>()): Repository<T> {
    for (const item of initial) items.set(item.id, item);
    return {
        async getById(id) {
            return structuredClone(items.get(id));
        },
        async list(filter = {}) {
            const matches = [...items.values()].filter((item) =>
                Object.entries(filter).every(([key, value]) => item[key as keyof T] === value),
            );
            return structuredClone(matches);
        },
        async create(data) {
            const item = { ...structuredClone(data), id: randomUUID() } as T;
            items.set(item.id, item);
            return structuredClone(item);
        },
        async update(id, patch) {
            const current = items.get(id);
            if (!current) return undefined;
            const next = { ...current, ...structuredClone(patch), id };
            items.set(id, next);
            return structuredClone(next);
        },
    };
}
