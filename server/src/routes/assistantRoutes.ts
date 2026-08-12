import express from 'express';
import { handleAssistant } from '../controllers/assistantController';
import authenticate from '../middleware/authMiddleware';

const router = express.Router();

router.post('/', authenticate, handleAssistant);

export default router;
