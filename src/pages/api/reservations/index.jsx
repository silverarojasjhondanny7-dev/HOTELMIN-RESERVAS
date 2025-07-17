// pages/api/reservations/index.js
import { createReservation } from '@/controller/reservationController.js';

export default async function handler(req, res) {
  if (req.method === 'POST') {
    return createReservation(req, res);
  }

  res.setHeader('Allow', ['POST']);
  res.status(405).json({ 
    success: false, 
    message: `Método ${req.method} no permitido` 
  });
}
