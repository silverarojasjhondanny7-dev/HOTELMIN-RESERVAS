// pages/api/Rooms.js
import { getAllRooms } from '@/controller/roomController.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return getAllRooms(req, res); 
  }

  res.setHeader('Allow', ['GET']);
  res.status(405).json({ 
    success: false, 
    message: `Método ${req.method} no permitido` 
  });
}