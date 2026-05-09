import { Router } from 'express';
import { createExerciseMetric, getExerciseHistory } from '../controllers/exerciseController.js';

const router = Router();

router.post('/metrics', createExerciseMetric);
router.get('/history', getExerciseHistory);

export default router;