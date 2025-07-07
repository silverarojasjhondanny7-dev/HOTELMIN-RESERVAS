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
    
    // Validar datos requeridos
    if (!reservationData.roomId || !reservationData.checkIn || !reservationData.checkOut) {
      return res.status(400).json({ 
        success: false, 
        message: 'Datos de reserva incompletos' 
      });
    }

    // Extraer accountId de las cookies de sesión si es un usuario web
    let accountId = null;
    if (req.cookies && req.cookies.guestSession) {
      try {
        const guestSession = JSON.parse(req.cookies.guestSession);
        if (guestSession.IDCuenta) {
          accountId = guestSession.IDCuenta;
        }
      } catch (error) {
        console.log('No se pudo extraer accountId de la sesión:', error.message);
      }
    }

    // Agregar accountId a los datos de reserva
    const reservationDataWithAccount = {
      ...reservationData,
      accountId
    };

    const result = await Reservation.createReservation(reservationDataWithAccount);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    return res.status(201).json(result);
    
  } catch (error) {
    console.error('Error en createReservation:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error interno del servidor' 
    });
  }
};