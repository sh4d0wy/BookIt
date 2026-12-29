import z from "zod";

export const showSchema = z.object({
    id: z.uuid(),
    eventId: z.uuid(),
    venueId: z.uuid(),
    startsAt: z.iso.datetime(),
    priceCents: z.int().min(0),
    version: z.int().min(0),
});

export const createShowSchema = showSchema.omit({ id: true, version: true });
