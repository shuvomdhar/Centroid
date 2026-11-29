import { z } from "zod";

export const applicationKeyParamSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "Application key is required")
    .max(64, "Application key is too long")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Application key must be a lowercase slug"
    ),
});

export type ApplicationKeyParam = z.infer<typeof applicationKeyParamSchema>;
