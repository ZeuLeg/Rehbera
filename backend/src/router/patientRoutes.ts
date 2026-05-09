import { Router } from 'express';
import { createPatientRecord, getLatestRecords } from '../controllers/patientController.js';

const router = Router();

// POST: Veri kaydetmek için
router.post('/records', createPatientRecord);

// GET: Verileri çekmek için (BU SATIRI EKLE)
router.get('/records', getLatestRecords);

export default router;