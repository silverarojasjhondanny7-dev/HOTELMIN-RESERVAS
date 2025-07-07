// pages/api/payments/index.jsx
import { createPayment, getPaymentsByReservation } from '@/controller/paymentController';

export default async function handler(req, res) {
  // Permitir GET para obtener pagos y POST para crear pagos
  if (req.method === 'GET') {
    return getPaymentsByReservation(req, res);
  } else if (req.method === 'POST') {
    try {
      const result = await createPayment(req.body);
      return res.status(200).json(result);
    } catch (error) {
      console.error('Error en API de pagos:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Error al procesar el pago'
      });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).json({ 
    success: false, 
    message: `Método ${req.method} no permitido` 
  });
}