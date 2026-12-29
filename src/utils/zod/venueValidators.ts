import z from "zod";

export const venueSchema = z.object({
    id: z.uuid(),
    name: z.string().trim().min(1),
    city: z.string().trim().min(1),
    // rows are single letters, A to Z
    rows: z.int().min(1).max(26),
    seatsPerRow: z.int().min(1),
});

export const createVenueSchema = venueSchema.omit({ id: true });
