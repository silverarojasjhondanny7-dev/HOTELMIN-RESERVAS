// src/models/Payment.jsx
import { executeQuery } from '@/config/db';

class Payment {
  static async createPayment(paymentData) {
    try {
      const { reservationId, amount, paymentMethod, paymentStatus, transactionId, paymentDetails } = paymentData;
      
      // Convertir paymentDetails a JSON si es un objeto
      const details = typeof paymentDetails === 'object' ? JSON.stringify(paymentDetails) : paymentDetails;
      
      const result = await executeQuery({
        query: `
          INSERT INTO pago (IDEstancia, montoPago, fechaPago) 
          VALUES (?, ?, NOW())
        `,
        values: [reservationId, amount]
      });
      
      if (result.insertId) {
        return {
          success: true,
          paymentId: result.insertId,
          message: 'Pago creado exitosamente'
        };
      }
      
      throw new Error('No se pudo crear el registro de pago');
    } catch (error) {
      console.error('Error al crear pago:', error);
      throw error;
    }
  }
  
  static async getPaymentsByReservation(reservationId) {
    try {
      const payments = await executeQuery({
        query: `
          SELECT IDPago, IDEstancia, montoPago, fechaPago 
          FROM pago 
          WHERE IDEstancia = ? 
          ORDER BY fechaPago DESC
        `,
        values: [reservationId]
      });
      
      return payments.map(payment => ({
        id: payment.IDPago,
        reservationId: payment.IDEstancia,
        amount: payment.montoPago,
        paymentDate: payment.fechaPago
      }));
    } catch (error) {
      console.error('Error al obtener pagos por reserva:', error);
      throw error;
    }
  }
  
  static async getPaymentById(paymentId) {
    try {
      const [payment] = await executeQuery({
        query: `
          SELECT IDPago, IDEstancia, montoPago, fechaPago 
          FROM pago 
          WHERE IDPago = ?
        `,
        values: [paymentId]
      });
      
      if (!payment) {
        return null;
      }
      
      return {
        id: payment.IDPago,
        reservationId: payment.IDEstancia,
        amount: payment.montoPago,
        paymentDate: payment.fechaPago
      };
    } catch (error) {
      console.error('Error al obtener pago por ID:', error);
      throw error;
    }
  }
  
  // Método eliminado: updatePaymentStatus ya que la tabla no tiene columna estadoPago
}

export default Payment;