import { Router } from "express";
import multer from "multer";
import { config } from "../config/config.js";
import {
  createDocuments,
  createAnalysis,
} from "../controllers/document.controller.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.MAX_FILE_MB * 1024 * 1024, files: 10 },
});

export const router = Router();

// POST /api/documents
router.post("/documents", upload.array("files", 10), createDocuments);
// POST /api/analyses
router.post("/analyses", createAnalysis);
