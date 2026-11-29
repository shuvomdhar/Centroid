import { ZodSchema, ZodError } from "zod";

export function validateSchema<T>(
  schema: ZodSchema<T>,
  data: unknown,
  errorCode: string = "VALIDATION_ERROR"
): T {
  try {
    return schema.parse(data);
  } catch (err) {
    if (err instanceof ZodError) {
      (err as any).errorCode = errorCode;
    }
    throw err;
  }
}
