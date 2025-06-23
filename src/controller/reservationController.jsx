// src/controllers/reservationController.js
import Reservation from '@/models/Reservation';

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

export const createReservation = async (req, res) => {
  try {
    const reservationData = req.body;
    
    const required = ['roomId', 'guestData', 'checkIn', 'checkOut', 'totalAmount'];
    for (const field of required) {
      if (!reservationData[field]) {
        return res.status(400).json({
          success: false,
          message: `Campo requerido: ${field}`
        });
      }
    }
    
    const result = await Reservation.createReservation(reservationData);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.status(201).json(result);
  } catch (error) {
    console.error('Error en createReservation:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al crear la reserva' 
    });
  }
};