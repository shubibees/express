import express from 'express';
import { uploadFile, uploadMiddleware } from '../controllers/upload.controller.js';

const router = express.Router();

// Upload route
router.post('/', uploadMiddleware, uploadFile);

export default router;
