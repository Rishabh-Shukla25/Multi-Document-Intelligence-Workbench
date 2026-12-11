import "dotenv/config";

export const config = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:5173",

  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
  GEMINI_MODEL:
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite,gemini-3.5-flash",

  MAX_FILE_MB: Number(process.env.MAX_FILE_MB) || 10,
  MAX_CHARS_PER_DOC: Number(process.env.MAX_CHARS_PER_DOC) || 40000,
  AI_MOCK: process.env.AI_MOCK === "true",
};
