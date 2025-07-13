// src/pages/api/user/reservations.jsx
import { getUserReservations } from '@/controller/userReservationsController.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return getUserReservations(req, res);
  }

  res.setHeader('Allow', ['GET']);
  res.status(405).json({ 
    success: false, 
    message: `Método ${req.method} no permitido` 
  });
}