// pages/api/reservations/update-payment-status.js
import Reservation from '@/models/Reservation.js';

export default async function handler(req, res) {
  if (req.method === 'PUT') {
    try {
      const { reservationId, transactionId, paymentStatus } = req.body;
      
      if (!reservationId || !transactionId || !paymentStatus) {
        return res.status(400).json({ 
          success: false, 
          message: 'Datos requeridos: reservationId, transactionId, paymentStatus' 
        });
      }
      
      const result = await Reservation.updateReservationPaymentStatus(
        reservationId, 
        transactionId, 
        paymentStatus
      );
      
      if (!result.success) {
        return res.status(400).json(result);
      }
      
      res.status(200).json(result);
    } catch (error) {
      console.error('Error en updateReservationPaymentStatus:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Error al actualizar el estado de pago' 
      });
    }
  } else {
    res.setHeader('Allow', ['PUT']);
    res.status(405).json({ 
      success: false, 
      message: `Método ${req.method} no permitido` 
    });
  }
}