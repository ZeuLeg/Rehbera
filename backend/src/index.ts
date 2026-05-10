import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import patientRoutes from './router/patientRoutes.js';
import exerciseRoutes from './router/exerciseRoutes.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(express.json());

// API Katmanları
app.use('/api/patient', patientRoutes);
app.use('/api/exercise', exerciseRoutes);

app.listen(PORT, () => {
  console.log(`[Rehbera-API] 🚀 Server running at http://localhost:${PORT}`);
});