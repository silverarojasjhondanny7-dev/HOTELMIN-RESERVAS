// src/models/Reservation.js
import pool from '@/utils/db.js';

export default class Reservation {
  static async getBookedDates(roomId) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          e.fechEntrada,
          e.fechSalida
        FROM Estancia e
        JOIN EstanciaHabitacion eh ON e.IDEstancia = eh.IDEstancia
        WHERE eh.IDHabitacion = ? 
        AND e.estado IN ('Reservada', 'Activa')
        AND e.fechSalida >= CURDATE()
      `, [roomId]);
      
      return { success: true, bookedDates: rows };
    } catch (error) {
      console.error('Error en getBookedDates:', error);
      return { success: false, message: error.message };
    }
  }

  static async checkAvailability(roomId, checkIn, checkOut) {
    try {
      const [rows] = await pool.query(`
        SELECT COUNT(*) as conflicts
        FROM Estancia e
        JOIN EstanciaHabitacion eh ON e.IDEstancia = eh.IDEstancia
        WHERE eh.IDHabitacion = ?
        AND e.estado IN ('Reservada', 'Activa')
        AND (
          (e.fechEntrada <= ? AND e.fechSalida > ?) OR
          (e.fechEntrada < ? AND e.fechSalida >= ?) OR
          (e.fechEntrada >= ? AND e.fechEntrada < ?)
        )
      `, [roomId, checkIn, checkIn, checkOut, checkOut, checkIn, checkOut]);
      
      return { 
        success: true, 
        available: rows[0].conflicts === 0 
      };
    } catch (error) {
      console.error('Error en checkAvailability:', error);
      return { success: false, message: error.message };
    }
  }

  static async createReservation(reservationData) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      const { 
        roomId, 
        guestData, 
        checkIn, 
        checkOut, 
        totalAmount,
        observations 
      } = reservationData;

      const availability = await this.checkAvailability(roomId, checkIn, checkOut);
      if (!availability.success || !availability.available) {
        throw new Error('La habitación no está disponible para las fechas seleccionadas');
      }

      let guestId = guestData.document;
      
      await connection.query(`
        INSERT INTO Huesped (IDHuesped, tipoDocumento, nombres, apellidos, telefono, email, procedencia)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        nombres = VALUES(nombres),
        apellidos = VALUES(apellidos),
        telefono = VALUES(telefono),
        email = VALUES(email),
        procedencia = VALUES(procedencia)
      `, [
        guestId,
        guestData.documentType,
        guestData.firstName,
        guestData.lastName,
        guestData.phone,
        guestData.email,
        guestData.origin
      ]);

      // Crear estancia (reserva)
      const [stayResult] = await connection.query(`
        INSERT INTO Estancia (
          tipoEstancia, 
          fechEntrada, 
          fechSalida, 
          estado, 
          montoTotal, 
          observaciones
        ) VALUES (?, ?, ?, 'Reservada', ?, ?)
      `, [
        'Reserva',
        checkIn,
        checkOut,
        totalAmount,
        observations || null
      ]);

      const stayId = stayResult.insertId;

      await connection.query(`
        INSERT INTO EstanciaHuesped (IDEstancia, IDHuesped)
        VALUES (?, ?)
      `, [stayId, guestId]);

      await connection.query(`
        INSERT INTO EstanciaHabitacion (IDEstancia, IDHabitacion)
        VALUES (?, ?)
      `, [stayId, roomId]);

      await connection.commit();
      
      return { 
        success: true, 
        reservationId: stayId,
        message: 'Reserva creada exitosamente' 
      };
      
    } catch (error) {
      await connection.rollback();
      console.error('Error en createReservation:', error);
      return { success: false, message: error.message };
    } finally {
      connection.release();
    }
  }
}+9