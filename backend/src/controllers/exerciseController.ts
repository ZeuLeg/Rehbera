import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const createExerciseMetric = async (req: Request, res: Response) => {
  try {
    const { leftArmSpeed, rightArmSpeed, successRate } = req.body;

    const metric = await prisma.exerciseMetric.create({
      data: {
        leftArmSpeed: parseFloat(leftArmSpeed),
        rightArmSpeed: parseFloat(rightArmSpeed),
        successRate: parseFloat(successRate)
      }
    });

    res.status(201).json({ success: true, data: metric });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Metrik kaydedilemedi.' });
  }
};

export const getExerciseHistory = async (_req: Request, res: Response) => {
  try {
    const history = await prisma.exerciseMetric.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10 // Son 10 egzersizi getir (Dashboard için yeterli)
    });
    res.status(200).json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Geçmiş veriler alınamadı.' });
  }
};