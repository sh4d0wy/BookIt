import z from "zod";

export const eventCategorySchema = z.enum(["movie", "concert", "sport", "train"]);
export const sortSchema = z.enum(["title","category","createdAt"])

export const eventQueryScehma = z.object({
    category:eventCategorySchema.optional(),
    sort:sortSchema.optional()
})

export const eventSchema = z.object({
    id: z.uuid(),
    title: z.string().trim().min(1),
    category: eventCategorySchema,
    description: z.string().trim().min(1),
    createdAt: z.iso.datetime()
});

// id and createdAt are set by the server
export const createEventSchema = eventSchema.omit({ id: true, createdAt: true });
