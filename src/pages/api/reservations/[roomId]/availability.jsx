// pages/api/reservations/[roomId]/availability.js
import { checkAvailability } from '@/controller/reservationController.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return checkAvailability(req, res);
  }

  res.setHeader('Allow', ['GET']);
  res.status(405).json({ 
    success: false, 
    message: `Método ${req.method} no permitido` 
  });
}