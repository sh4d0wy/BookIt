import z from "zod";

export const seatIdSchema = z.string().regex(/^[A-Z][1-9]\d*$/, "Seat id must look like A1");

export const seatStatusSchema = z.enum(["available", "held", "booked"]);

export const seatSchema = z.object({
    id: seatIdSchema,
    showId: z.uuid(),
    status: seatStatusSchema,
});
