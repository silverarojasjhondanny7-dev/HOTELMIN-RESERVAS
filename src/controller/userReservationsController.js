// src/controller/userReservationsController.js
import Reservation from '@/models/Reservation.js';

export const getUserReservations = async (req, res) => {
  try {
    const { guestId, accountId } = req.query;
    
    let result;
    
    if (accountId) {
      // Usuario web (CuentaHuesped) - usar IDCuenta
      result = await Reservation.getReservationsByWebUser(accountId);
    } else if (guestId) {
      // Huésped físico - usar IDHuesped
      result = await Reservation.getReservationsByGuest(guestId);
    } else {
      return res.status(400).json({ 
        success: false, 
        message: 'ID de cuenta o huésped requerido' 
      });
    }
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    return res.status(200).json({
      success: true,
      reservations: result.reservations
    });
    
  } catch (error) {
    console.error('Error en getUserReservations:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error interno del servidor' 
    });
  }
};