import { z } from "zod";

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name must be at most 100 characters")
      .optional(),
    image: z
      .string()
      .trim()
      .url("Image must be a valid URL")
      .max(2048, "Image URL is too long")
      .nullable()
      .optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.image !== undefined, {
    message: "At least one profile field is required",
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
