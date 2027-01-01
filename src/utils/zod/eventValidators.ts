import z from "zod";

export const eventCategorySchema = z.enum(["movie", "concert", "sport", "train"]);
export const sortSchema = z.enum(["title","category","createdAt"])

export const eventQueryScehma = z.object({
    category:eventCategorySchema.optional(),
    sort:sortSchema.optional()
})

export const eventSchema = z.object({
    id: z.uuid(),
    title: z.string().trim().min(1).max(200),
    category: eventCategorySchema,
    description: z.string().trim().min(1).max(2000),
    createdAt: z.iso.datetime()
});

// id and createdAt are set by the server
export const createEventSchema = eventSchema.omit({ id: true, createdAt: true });
