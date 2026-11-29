import { z } from "zod";

export const updateAppearanceSchema = z
  .object({
    theme: z.enum(["light", "dark", "system"]),
  })
  .strict();

export type UpdateAppearanceInput = z.infer<typeof updateAppearanceSchema>;
