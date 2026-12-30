import { z } from 'zod';

export const envSchema = z
  .object({
    TMDB_API_TOKEN: z.string().trim().min(1, {
      message: 'TMDB_API_TOKEN is required',
    }),

    GEMINI_API_KEY: z.string().trim().min(1, {
      message: 'GEMINI_API_KEY is required',
    }),


    GEMINI_MODEL: z.string().default('gemini-3.5-flash'),
  })
  .passthrough();

export type EnvConfig = z.infer<typeof envSchema>;