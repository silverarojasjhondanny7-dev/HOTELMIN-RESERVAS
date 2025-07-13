// pages/api/rooms/[id].js
import { getRoomById } from '@/controller/roomController.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return getRoomById(req, res);
  }

  res.setHeader('Allow', ['GET']);
  res.status(405).json({ 
    success: false, 
    message: `Método ${req.method} no permitido` 
  });
}