import z from "zod";
import { seatIdSchema } from "./seatValidators.ts";

export const bookingStatusSchema = z.enum(["pending", "confirmed", "cancelled"]);

export const bookingSchema = z.object({
    id: z.uuid(),
    showId: z.uuid(),
    seatIds: z.array(seatIdSchema).min(1),
    status: bookingStatusSchema,
    totalCents: z.int().min(0),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
});

// the server works out status and price, so a client cannot choose them
export const createBookingSchema = bookingSchema
    .pick({ showId: true, seatIds: true })
    .refine(({ seatIds }) => new Set(seatIds).size === seatIds.length, {
        message: "Seat ids must be unique",
        path: ["seatIds"],
    });
