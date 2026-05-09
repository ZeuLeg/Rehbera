import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { generateCaregiverAdvice } from '../services/ai.js';

export const createPatientRecord = async (req: Request, res: Response) => {
  try {
    const { water, meds, mood } = req.body;

    const record = await prisma.patientRecord.create({
      data: { water, meds, mood }
    });

    const advice = await generateCaregiverAdvice(water, meds, mood);

    res.status(201).json({ success: true, data: record, aiAdvice: advice });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Kayıt işlenemedi.' });
  }
};

export const getLatestRecords = async (_req: Request, res: Response) => {
  try {
    const records = await prisma.patientRecord.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5
    });
    res.status(200).json({ success: true, data: records });
  } catch (error) {
    console.error('[Get Records Error]:', error);
    res.status(500).json({ success: false, error: 'Veriler çekilemedi.' });
  }
};