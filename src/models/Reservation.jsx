// src/models/Reservation.js
import pool from '@/utils/db';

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
  
  static async getReservationsByGuest(guestId) {
    try {
      const [rows] = await pool.query(`
        SELECT 
          e.IDEstancia,
          e.fechEntrada,
          e.fechSalida,
          e.estado,
          e.montoTotal,
          e.observaciones,
          h.NumeroHabitacion,
          h.IDHabitacion,
          t.NombreTipo,
          (SELECT COUNT(*) FROM pago p WHERE p.IDEstancia = e.IDEstancia) as hasPagos
        FROM Estancia e
        JOIN EstanciaHuesped eh ON e.IDEstancia = eh.IDEstancia
        JOIN EstanciaHabitacion ehab ON e.IDEstancia = ehab.IDEstancia
        JOIN habitacion h ON ehab.IDHabitacion = h.IDHabitacion
        JOIN tipohabitacion t ON h.IDTipo = t.IDTipo
        WHERE eh.IDHuesped = ? 
        ORDER BY e.fechEntrada DESC
      `, [guestId]);
      
      return { success: true, reservations: rows };
    } catch (error) {
      console.error('Error en getReservationsByGuest:', error);
      return { success: false, message: error.message };
    }
  }

  static async getReservationsByWebUser(accountId) {
    const connection = await pool.getConnection();
    try {
      // Verificar si la columna IDCuenta existe en la tabla Estancia
      try {
        await connection.query('SELECT IDCuenta FROM Estancia LIMIT 1');
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR') {
          // Agregar la columna IDCuenta si no existe
          await connection.query(`
            ALTER TABLE Estancia 
            ADD COLUMN IDCuenta INT NULL,
            ADD FOREIGN KEY (IDCuenta) REFERENCES CuentaHuesped(IDCuenta)
          `);
        }
      }
      
      const [rows] = await connection.query(`
        SELECT 
          e.IDEstancia,
          e.fechEntrada,
          e.fechSalida,
          e.estado,
          e.montoTotal,
          e.observaciones,
          h.NumeroHabitacion,
          h.IDHabitacion,
          t.NombreTipo,
          (SELECT COUNT(*) FROM pago p WHERE p.IDEstancia = e.IDEstancia) as hasPagos
        FROM Estancia e
        JOIN EstanciaHabitacion ehab ON e.IDEstancia = ehab.IDEstancia
        JOIN habitacion h ON ehab.IDHabitacion = h.IDHabitacion
        JOIN tipohabitacion t ON h.IDTipo = t.IDTipo
        WHERE e.IDCuenta = ? 
        ORDER BY e.fechEntrada DESC
      `, [accountId]);
      
      return { success: true, reservations: rows };
    } catch (error) {
      console.error('Error en getReservationsByWebUser:', error);
      return { success: false, message: error.message };
    } finally {
      connection.release();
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
        observations,
        accountId, // Nuevo parámetro para usuarios web
        paymentMethod = null // Nuevo parámetro para determinar el estado inicial
      } = reservationData;

      const availability = await this.checkAvailability(roomId, checkIn, checkOut);
      if (!availability.success || !availability.available) {
        throw new Error('La habitación no está disponible para las fechas seleccionadas');
      }

      // Verificar si la columna IDCuenta existe en la tabla Estancia
      try {
        await connection.query('SELECT IDCuenta FROM Estancia LIMIT 1');
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR') {
          // Agregar la columna IDCuenta si no existe
          await connection.query(`
            ALTER TABLE Estancia 
            ADD COLUMN IDCuenta INT NULL,
            ADD FOREIGN KEY (IDCuenta) REFERENCES CuentaHuesped(IDCuenta)
          `);
        }
      }

      let guestId = null;
      
      // Solo crear registro en Huesped si no es un usuario web (accountId)
      if (!accountId && guestData.document) {
        guestId = guestData.document;
        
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
      }

      // Determinar el estado inicial basado en el método de pago
      // Solo crear como 'Pendiente' para evitar bloquear fechas antes del pago
      const initialStatus = 'Reservada';

      // Crear estancia (reserva) incluyendo IDCuenta para usuarios web
      const [stayResult] = await connection.query(`
        INSERT INTO Estancia (
          tipoEstancia, 
          fechEntrada, 
          fechSalida, 
          estado, 
          montoTotal, 
          observaciones,
          IDCuenta
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        'Reserva',
        checkIn,
        checkOut,
        initialStatus,
        totalAmount,
        observations || null,
        accountId || null
      ]);

      const stayId = stayResult.insertId;

      // Solo crear relación EstanciaHuesped si hay guestId (huésped físico)
      if (guestId) {
        await connection.query(`
          INSERT INTO EstanciaHuesped (IDEstancia, IDHuesped)
          VALUES (?, ?)
        `, [stayId, guestId]);
      }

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

  // Nueva función para actualizar el estado de la reserva después del pago
  static async updateReservationStatus(reservationId, status, paymentMethod = null) {
    const connection = await pool.getConnection();
    
    try {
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

      await connection.beginTransaction();
      
      const [result] = await connection.query(`
        UPDATE Estancia 
        SET estado = ? 
        WHERE IDEstancia = ?
      `, [newStatus, reservationId]);

      if (result.affectedRows === 0) {
        await connection.rollback();
        throw new Error(`No se encontró la reserva con ID ${reservationId}`);
      }

      await connection.commit();
      
      return { 
        success: true, 
        message: `Estado de reserva actualizado a ${newStatus}`,
        newStatus 
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error en updateReservationStatus:', error);
      throw error;
    } finally {
      connection.release();
    }
  }
}+9