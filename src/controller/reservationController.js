// src/controllers/reservationController.js
import Reservation from '@/models/Reservation.js';

export const getBookedDates = async (req, res) => {
  try {
    const { roomId } = req.query;
    
    if (!roomId) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID de habitación requerido' 
      });
    }
    
    const result = await Reservation.getBookedDates(roomId);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Error en getBookedDates:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener fechas reservadas' 
    });
  }
};

export const checkAvailability = async (req, res) => {
  try {
    const { roomId, checkIn, checkOut } = req.query;
    
    if (!roomId || !checkIn || !checkOut) {
      return res.status(400).json({ 
        success: false, 
        message: 'Datos requeridos: roomId, checkIn, checkOut' 
      });
    }
    
    const result = await Reservation.checkAvailability(roomId, checkIn, checkOut);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Error en checkAvailability:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al verificar disponibilidad' 
    });
  }
};

import { createSessionToken } from './paymentController.js';

// Función para obtener la IP del cliente de forma segura
const getClientIp = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
        const ips = typeof forwarded === 'string' ? forwarded.split(',') : [forwarded[0]];
        return ips[0].trim();
    }
    return req.socket?.remoteAddress || req.ip;
};

export const createPaymentSession = async (req, res) => {
    try {
        const { roomId, checkIn, checkOut } = req.body;

        if (!roomId || !checkIn || !checkOut) {
            return res.status(400).json({ success: false, message: 'Datos incompletos para la sesión de pago' });
        }

        const amountResult = await Reservation.calculateTotalAmount(roomId, checkIn, checkOut);

        if (!amountResult.success) {
            return res.status(400).json(amountResult);
        }

        // Generar purchaseNumber único de máximo 12 dígitos (Niubiz requirement)
        // Combinamos timestamp con número aleatorio para evitar duplicados
        const timestamp = Math.floor(Date.now() / 1000); // Timestamp en segundos
        const randomSuffix = Math.floor(Math.random() * 1000); // 3 dígitos aleatorios
        const purchaseNumber = parseInt(`${timestamp}${randomSuffix.toString().padStart(3, '0')}`.slice(-12)); // Máximo 12 dígitos

        let sessionResponse = {};
        const mockRes = {
            status: (statusCode) => ({
                json: (data) => {
                    sessionResponse = { statusCode, data };
                }
            }),
        };

        const clientIp = getClientIp(req);

        const mockReq = {
            body: {
                amount: amountResult.totalAmount,
                purchaseNumber: purchaseNumber,
                antifraud: {
                    clientIp: clientIp,
                    merchantDefineData: {
                        MDD4: 'integraciones@niubiz.com.pe',
                        MDD32: purchaseNumber.toString(),
                        MDD75: 'Registrado',
                        MDD77: 458 // Número sin comillas según ejemplo Postman
                    }
                },
                dataMap: {
                    cardholderCity: 'Lima',
                    cardholderCountry: 'PE',
                    cardholderAddress: 'Av Jose Pardo 831',
                    cardholderPostalCode: '12345',
                    cardholderState: 'LIM',
                    cardholderPhoneNumber: '987654321'
                }
            },
            ip: clientIp
        };

        await createSessionToken(mockReq, mockRes);

        if (sessionResponse.statusCode !== 200) {
            return res.status(sessionResponse.statusCode).json(sessionResponse.data);
        }

        return res.status(200).json({
            success: true,
            sessionKey: sessionResponse.data.sessionKey,
            totalAmount: amountResult.totalAmount,
            purchaseNumber: purchaseNumber
        });

    } catch (error) {
        console.error('Error en createPaymentSession:', error);
        return res.status(500).json({ success: false, message: 'Error al crear la sesión de pago' });
    }
};

export const createReservation = async (req, res) => {
    try {
        const { paymentMethod, paymentStatus, ...reservationData } = req.body;

        if (!reservationData.roomId || !reservationData.checkIn || !reservationData.checkOut) {
            return res.status(400).json({ success: false, message: 'Datos de reserva incompletos' });
        }

        let accountId = null;
        if (req.cookies && req.cookies.guestSession) {
            try {
                const guestSession = JSON.parse(req.cookies.guestSession);
                if (guestSession.IDCuenta) {
                    accountId = guestSession.IDCuenta;
                }
            } catch (error) {
                // Silently handle session parsing errors
            }
        }

        const finalReservationData = {
            ...reservationData,
            paymentMethod,
            accountId,
            paymentStatus: paymentMethod === 'online' ? paymentStatus : 'not_required',
            transactionId: reservationData.transactionId || null
        };

        // Si es un pago online, se requiere que el estado sea 'approved'
        if (paymentMethod === 'online' && finalReservationData.paymentStatus !== 'approved') {
            return res.status(400).json({ 
                success: false, 
                message: 'El pago debe ser aprobado para crear la reserva online.' 
            });
        }

        const result = await Reservation.createReservation(finalReservationData);

        if (!result.success) {
            return res.status(400).json(result);
        }

        return res.status(201).json(result);

    } catch (error) {
        console.error('Error en createReservation:', error);
        return res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
};