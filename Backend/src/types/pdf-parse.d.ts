declare module "pdf-parse/lib/pdf-parse.js" {
  import type { Buffer } from "node:buffer";
  export default function pdf(
    data: Buffer,
  ): Promise<{ text: string; numpages: number }>;
}
