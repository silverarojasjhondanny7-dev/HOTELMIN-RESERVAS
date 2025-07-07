// src/controller/paymentController.jsx
import pool from '@/utils/db';
import { MercadoPagoConfig, Payment, Preference } from 'mercadopago';
import Reservation from '@/models/Reservation';

// Configuración de MercadoPago
const client = new MercadoPagoConfig({ 
  accessToken: process.env.MP_ACCESS_TOKEN,
  options: { timeout: 5000 }
});

// Función para crear un nuevo registro de pago en la base de datos
export const createPayment = async (paymentData) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    const { 
      reservationId,
      paymentMethod,
      status,
      amount,
      transactionId,
      paymentData: additionalData
    } = paymentData;

    // Validar datos requeridos
    if (!reservationId || !amount) {
      throw new Error('reservationId y amount son requeridos');
    }

    // Insertar el pago en la base de datos
    const [result] = await connection.query(`
      INSERT INTO pago (IDEstancia, montoPago, fechaPago) 
      VALUES (?, ?, NOW())
    `, [reservationId, amount]);

    const paymentId = result.insertId;

    // Actualizar el estado de la reserva directamente en la misma transacción
    if (status === 'approved' || status === 'completed') {
      let newStatus;
      
      switch (status) {
        case 'approved':
        case 'completed':
          newStatus = 'Activa';
          break;
        case 'pending':
          newStatus = 'Reservada';
          break;
        case 'rejected':
        case 'cancelled':
          newStatus = 'Cancelada';
          break;
        default:
          newStatus = 'Reservada';
      }

      const [updateResult] = await connection.query(`
        UPDATE Estancia 
        SET estado = ? 
        WHERE IDEstancia = ?
      `, [newStatus, reservationId]);

      if (updateResult.affectedRows === 0) {
        throw new Error(`No se encontró la reserva con ID ${reservationId}`);
      }
    }

    await connection.commit();

    return {
      success: true,
      paymentId,
      message: 'Pago registrado exitosamente'
    };
  } catch (error) {
    await connection.rollback();
    console.error('Error en createPayment:', error);
    throw error;
  } finally {
    connection.release();
  }
};

// Función para procesar pagos con MercadoPago
export const processMercadoPagoPayment = async (paymentData) => {
  try {
    const {
      token,
      payment_method_id,
      issuer_id,
      installments,
      amount,
      reservationId,
      payer
    } = paymentData;

    // Validar datos requeridos básicos
    if (!payment_method_id || !amount) {
      throw new Error('Datos requeridos faltantes: payment_method_id y amount son obligatorios');
    }

    // Para tarjetas de crédito/débito, el token es obligatorio
    if ((payment_method_id === 'visa' || payment_method_id === 'master' || payment_method_id === 'amex' || payment_method_id.includes('card')) && !token) {
      throw new Error('Token requerido para pagos con tarjeta');
    }

    // Crear el pago en MercadoPago
    const payment = new Payment(client);
    
    const paymentRequest = {
      transaction_amount: Number(amount),
      description: reservationId ? `Reserva de Hotel #${reservationId}` : 'Pago de Reserva de Hotel',
      installments: Number(installments) || 1,
      payment_method_id: payment_method_id,
      payer: {
        email: payer?.email || 'test@test.com',
        identification: payer?.identification || {
          type: 'DNI',
          number: '123456789'
        }
      }
      // notification_url: `${process.env.NEXTAUTH_URL}/api/payments/mercadopago/webhook` // Comentado para desarrollo
    };

    // Agregar external_reference solo si reservationId existe
    if (reservationId) {
      paymentRequest.external_reference = reservationId.toString();
    }

    // Agregar token solo si está presente (requerido para tarjetas)
    if (token) {
      paymentRequest.token = token;
    }

    // Agregar issuer_id solo si está presente
    if (issuer_id) {
      paymentRequest.issuer_id = issuer_id;
    }

    console.log('Creando pago en MercadoPago:', {
      amount: paymentRequest.transaction_amount,
      payment_method_id: paymentRequest.payment_method_id,
      reservationId: reservationId || 'null (se creará después)'
    });

    const result = await payment.create({ body: paymentRequest });

    // Solo guardar el pago en la base de datos si tenemos reservationId
    let paymentRecord = null;
    if (reservationId) {
      paymentRecord = await createPayment({
        reservationId: reservationId,
        paymentMethod: `mercadopago_${payment_method_id}`,
        status: result.status,
        amount: amount,
        transactionId: result.id.toString(),
        paymentData: {
          id: result.id,
          status: result.status,
          status_detail: result.status_detail,
          payment_method_id: result.payment_method_id,
          transaction_amount: result.transaction_amount,
          date_created: result.date_created
        }
      });
    }

    return {
      success: true,
      data: {
        id: result.id,
        status: result.status,
        status_detail: result.status_detail,
        payment_method_id: result.payment_method_id,
        transaction_amount: result.transaction_amount,
        paymentRecord: paymentRecord
      }
    };

  } catch (error) {
    console.error('Error en processMercadoPagoPayment:', error);
    
    // Manejo de errores específicos de MercadoPago
    if (error.cause && error.cause.length > 0) {
      const errorDetail = error.cause[0];
      console.error('Detalle del error MercadoPago:', errorDetail);
      
      switch (errorDetail.code) {
        case '205':
          throw new Error('Ingresa el número de tu tarjeta');
        case '208':
        case '209':
          throw new Error('Elige un mes válido');
        case '212':
        case '213':
          throw new Error('Elige un año válido');
        case '214':
          throw new Error('Ingresa el código de seguridad');
        case '220':
        case '221':
          throw new Error('Ingresa tu documento');
        case '224':
          throw new Error('Ingresa tu email');
        case '316':
          throw new Error('Ingresa un nombre válido');
        case '322':
        case '323':
        case '324':
          throw new Error('Revisa tu documento');
        case '325':
        case '326':
          throw new Error('Revisa la fecha');
        case '2067':
          throw new Error('Token de tarjeta inválido');
        case '3034':
          throw new Error('Método de pago no disponible');
        default:
          throw new Error(errorDetail.description || 'Error al procesar el pago');
      }
    }
    
    throw new Error(error.message || 'Error al procesar el pago');
  }
};

// Función para manejar webhooks de MercadoPago
export const handleMercadoPagoWebhook = async (req, res) => {
  try {
    const { type, data } = req.body;
    
    console.log('Webhook recibido:', { type, data });
    
    // Solo procesar notificaciones de pago
    if (type !== 'payment') {
      return res.status(200).json({ message: 'Webhook recibido pero no procesado' });
    }
    
    const paymentId = data.id;
    
    // Obtener información del pago desde MercadoPago
    const payment = new Payment(client);
    const paymentInfo = await payment.get({ id: paymentId });
    
    const reservationId = paymentInfo.external_reference;
    
    if (!reservationId) {
      console.error('No se encontró external_reference en el pago');
      return res.status(400).json({ error: 'Referencia externa no encontrada' });
    }
    
    // Actualizar el estado del pago en la base de datos
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Buscar el pago existente
      const [existingPayments] = await connection.query(
        'SELECT IDPago, estadoPago FROM pago WHERE transactionId = ?',
        [paymentId.toString()]
      );
      
      if (existingPayments.length > 0) {
        // Actualizar pago existente
        await connection.query(
          'UPDATE pago SET estadoPago = ?, detallesPago = ? WHERE transactionId = ?',
          [
            paymentInfo.status,
            JSON.stringify({
              id: paymentInfo.id,
              status: paymentInfo.status,
              status_detail: paymentInfo.status_detail,
              payment_method_id: paymentInfo.payment_method_id,
              transaction_amount: paymentInfo.transaction_amount,
              date_approved: paymentInfo.date_approved
            }),
            paymentId.toString()
          ]
        );
      }
      
      // Si el pago fue aprobado, confirmar la reserva
      if (paymentInfo.status === 'approved') {
        await connection.query(
          'UPDATE reserva SET estadoReserva = "confirmada" WHERE IDReserva = ?',
          [reservationId]
        );
      }
      
      await connection.commit();
      console.log(`Webhook procesado exitosamente para pago ${paymentId}`);
      
    } catch (error) {
      await connection.rollback();
      console.error('Error al procesar webhook:', error);
      return res.status(500).json({ error: 'Error al procesar webhook' });
    } finally {
      connection.release();
    }
    
    return res.status(200).json({ success: true });
    
  } catch (error) {
    console.error('Error en handleMercadoPagoWebhook:', error);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// Función para obtener el historial de pagos de una reserva
export const getPaymentsByReservation = async (req, res) => {
  try {
    const { reservationId } = req.query;
    
    if (!reservationId) {
      return res.status(400).json({
        success: false,
        message: 'ID de reserva requerido'
      });
    }
    
    const [rows] = await pool.query(`
      SELECT 
        IDPago,
        IDEstancia,
        montoPago,
        fechaPago
      FROM pago
      WHERE IDEstancia = ?
      ORDER BY fechaPago DESC
    `, [reservationId]);
    
    // Mapear los datos para mantener compatibilidad con el frontend
    const mappedPayments = rows.map(payment => ({
      IDPago: payment.IDPago,
      IDEstancia: payment.IDEstancia,
      montoPago: parseFloat(payment.montoPago) || 0,
      fechaPago: payment.fechaPago,
      metodoPago: 'Hotel', // Valor por defecto para pagos en hotel
      estadoPago: 'Completado', // Valor por defecto
      transactionId: null,
      detallesPago: 'Pago realizado en el hotel'
    }));

    return res.status(200).json({
      success: true,
      payments: mappedPayments
    });
    
  } catch (error) {
    console.error('Error en getPaymentsByReservation:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error al obtener los pagos de la reserva' 
    });
  }
};