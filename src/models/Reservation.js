// src/models/Reservation.js
import pool from '@/utils/db.js';

// Función para asegurar que las columnas de pago existan
const ensureEstadoColumnLength = async (connection) => {
    try {
        const [rows] = await connection.query(`
            SELECT CHARACTER_MAXIMUM_LENGTH 
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'Estancia' 
            AND COLUMN_NAME = 'estado'
        `);

        if (rows.length > 0 && rows[0].CHARACTER_MAXIMUM_LENGTH < 20) {
            await connection.query('ALTER TABLE Estancia MODIFY COLUMN estado VARCHAR(20)');
        }
    } catch (error) {
        console.error('Error ensuring estado column length:', error);
        // No lanzar error para no interrumpir el flujo principal
    }
};

const ensurePaymentColumnsExist = async (connection) => {
    try {
        await connection.query('SELECT paymentStatus, transactionId FROM Estancia LIMIT 1');
    } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR') {
            await connection.query(`
                ALTER TABLE Estancia
                ADD COLUMN paymentStatus VARCHAR(20) DEFAULT 'pending',
                ADD COLUMN transactionId VARCHAR(255) NULL
            `);
        }
    }
};

export default class Reservation {
  static async getBookedDates(roomId) {
    try {
      const [rows] = await pool.query(`
        SELECT 
        e.fechEntrada,
        e.fechSalida,
        e.estado
        FROM Estancia e
        JOIN EstanciaHabitacion eh ON e.IDEstancia = eh.IDEstancia
        WHERE eh.IDHabitacion = ? 
        AND e.estado IN ('Reservada', 'Activa', 'Confirmado', 'Reservado', 'Pendiente')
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
          t.NombreTipo
        FROM Estancia e
        JOIN EstanciaHuesped eh ON e.IDEstancia = eh.IDEstancia
        JOIN EstanciaHabitacion ehab ON e.IDEstancia = ehab.IDEstancia
        JOIN Habitacion h ON ehab.IDHabitacion = h.IDHabitacion
        JOIN TipoHabitacion t ON h.IDTipo = t.IDTipo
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
      // En producción, no intentar modificar la estructura de la base de datos
      if (process.env.NODE_ENV !== 'production') {
        // Asegurar que las columnas de pago y de cuenta existan solo en desarrollo
        await ensurePaymentColumnsExist(connection);
        try {
          await connection.query('SELECT IDCuenta FROM Estancia LIMIT 1');
        } catch (error) {
          if (error.code === 'ER_BAD_FIELD_ERROR') {
            await connection.query(`
              ALTER TABLE Estancia 
              ADD COLUMN IDCuenta INT NULL,
              ADD FOREIGN KEY (IDCuenta) REFERENCES CuentaHuesped(IDCuenta)
            `);
          }
        }
      }
      
      // Intentar la consulta con IDCuenta primero
      let query = `
        SELECT 
          e.IDEstancia,
          e.fechEntrada,
          e.fechSalida,
          e.estado,
          e.montoTotal,
          e.observaciones,
          h.NumeroHabitacion,
          h.IDHabitacion,
          t.NombreTipo
        FROM Estancia e
        JOIN EstanciaHabitacion ehab ON e.IDEstancia = ehab.IDEstancia
        JOIN Habitacion h ON ehab.IDHabitacion = h.IDHabitacion
        JOIN TipoHabitacion t ON h.IDTipo = t.IDTipo
        WHERE e.IDCuenta = ? 
        ORDER BY e.fechEntrada DESC
      `;
      
      try {
        const [rows] = await connection.query(query, [accountId]);
        return { success: true, reservations: rows };
      } catch (error) {
        // Si falla por columna IDCuenta no existente, buscar por huésped asociado
        if (error.code === 'ER_BAD_FIELD_ERROR') {
          console.log('IDCuenta column not found, searching by guest association');
          
          // Buscar reservas a través de la relación con huéspedes
          const fallbackQuery = `
            SELECT 
              e.IDEstancia,
              e.fechEntrada,
              e.fechSalida,
              e.estado,
              e.montoTotal,
              e.observaciones,
              h.NumeroHabitacion,
              h.IDHabitacion,
              t.NombreTipo
            FROM Estancia e
            JOIN EstanciaHuesped eh ON e.IDEstancia = eh.IDEstancia
            JOIN Huesped hu ON eh.IDHuesped = hu.IDHuesped
            JOIN EstanciaHabitacion ehab ON e.IDEstancia = ehab.IDEstancia
            JOIN Habitacion h ON ehab.IDHabitacion = h.IDHabitacion
            JOIN TipoHabitacion t ON h.IDTipo = t.IDTipo
            WHERE hu.IDCuenta = ? 
            ORDER BY e.fechEntrada DESC
          `;
          
          const [fallbackRows] = await connection.query(fallbackQuery, [accountId]);
          return { success: true, reservations: fallbackRows };
        }
        throw error;
      }
      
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
        AND e.estado IN ('Reservada', 'Activa', 'Confirmado', 'Reservado', 'Pendiente')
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

  static async calculateTotalAmount(roomId, checkIn, checkOut) {
    try {
      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);

      if (checkOutDate <= checkInDate) {
        return { success: false, message: 'La fecha de salida debe ser posterior a la fecha de entrada.' };
      }

      const nights = (checkOutDate - checkInDate) / (1000 * 60 * 60 * 24);

      const { default: Room } = await import('./Room.js'); // Importación local para evitar ciclos
      const roomData = await Room.getRoomById(roomId);

      if (!roomData.success) {
        return { success: false, message: 'No se pudo encontrar la habitación.' };
      }

      const totalAmount = nights * roomData.room.Precio;

      return { success: true, totalAmount };
    } catch (error) {
      console.error('Error en calculateTotalAmount:', error);
      return { success: false, message: 'Error al calcular el monto total.' };
    }
  }

  static async createReservation(reservationData) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      await ensureEstadoColumnLength(connection);
      await ensurePaymentColumnsExist(connection);
      
      const { 
        roomId, 
        guestData, 
        checkIn, 
        checkOut, 
        totalAmount,
        observations,
        accountId, 
        paymentMethod = 'online',
        paymentStatus, // 'approved', 'rejected', 'not_required'
        transactionId
      } = reservationData;

      // Validaciones de seguridad críticas
      if (!roomId || !checkIn || !checkOut || !totalAmount) {
        throw new Error('Datos de reserva incompletos - validación de seguridad fallida');
      }

      // Validar que el monto sea positivo
      if (totalAmount <= 0) {
        throw new Error('El monto de la reserva debe ser mayor a cero');
      }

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
      
      // CORRECCIÓN: Siempre crear/actualizar el huésped cuando hay guestData
      if (guestData && guestData.document) {
        guestId = guestData.document;
        
        // Insertar o actualizar datos del huésped
        await connection.query(`
          INSERT INTO Huesped (IDHuesped, tipoDocumento, nombres, apellidos, telefono, email, procedencia, IDCuenta)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
          nombres = VALUES(nombres),
          apellidos = VALUES(apellidos),
          telefono = VALUES(telefono),
          email = VALUES(email),
          procedencia = VALUES(procedencia),
          IDCuenta = VALUES(IDCuenta)
        `, [
          guestId,
          guestData.documentType || 'DNI',
          guestData.firstName,
          guestData.lastName,
          guestData.phone,
          guestData.email,
          guestData.origin,
          accountId || null // Vincular con la cuenta si existe
        ]);
      }

      // VALIDACIÓN DE SEGURIDAD CRÍTICA: Verificar disponibilidad nuevamente
      const finalAvailabilityCheck = await this.checkAvailability(roomId, checkIn, checkOut);
      if (!finalAvailabilityCheck.success || !finalAvailabilityCheck.available) {
        throw new Error('La habitación ya no está disponible - validación de seguridad fallida');
      }

      let estado;
      if (paymentMethod === 'online') {
        estado = paymentStatus === 'approved' ? 'Confirmado' : 'Fallida';
      } else if (paymentMethod === 'hotel') {
        estado = 'Reservado';
      } else {
        estado = 'Reservado';
      }

      // Crear estancia (reserva)
      let stayResult;
      if (paymentMethod === 'online') {
        // Para pagos online, incluir datos de pago
        [stayResult] = await connection.query(`
          INSERT INTO Estancia ( 
            tipoEstancia, 
            fechEntrada, 
            fechSalida, 
            estado, 
            montoTotal, 
            observaciones,
            IDCuenta,
            paymentStatus,
            transactionId
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          'Reserva',
          checkIn,
          checkOut,
          estado,
          totalAmount,
          observations || null,
          accountId || null,
          paymentStatus,
          transactionId
        ]);
      } else {
        // Para pagos en hotel, no incluir datos de pago
        [stayResult] = await connection.query(`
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
          estado,
          totalAmount,
          observations || null,
          accountId || null
        ]);
      }

      const stayId = stayResult.insertId;

      // CORRECCIÓN: Crear relación EstanciaHuesped SIEMPRE que haya guestId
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
      
      // Log de seguridad
      // Reserva creada con estado de seguridad validado
      
      return { 
        success: true, 
        reservationId: stayId,
        totalAmount: totalAmount,
        status: estado,
        message: 'Reserva creada exitosamente'
      };
      
    } catch (error) {
      await connection.rollback();
      console.error('🚨 SEGURIDAD: Error en createReservation:', error);
      return { success: false, message: error.message };
    } finally {
      connection.release();
    }
  }



  // Nueva función para actualizar el estado de la reserva después del pago
  static async updateReservationStatus(reservationId, status) {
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
        case 'pending_validation':
          newStatus = 'Pendiente';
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
      
      // Log de seguridad para auditoría
      // Estado de reserva actualizado con validación de seguridad
      
      return { 
        success: true, 
        message: `Estado de reserva actualizado a ${newStatus}`,
        newStatus 
      };
    } catch (error) {
      await connection.rollback();
      console.error('🚨 SEGURIDAD: Error en updateReservationStatus:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // Función para actualizar el estado de pago y transactionId de la reserva
  static async updateReservationPaymentStatus(reservationId, transactionId, paymentStatus) {
    const connection = await pool.getConnection();
    
    try {
      await ensurePaymentColumnsExist(connection);
      await connection.beginTransaction();
      
      let estado;
      switch (paymentStatus) {
        case 'approved':
          estado = 'Confirmado';
          break;
        case 'rejected':
          estado = 'Fallida';
          break;
        default:
          estado = 'Pendiente';
      }

      // Actualizar estado en la tabla Estancia
      const [result] = await connection.query(`
        UPDATE Estancia 
        SET paymentStatus = ?, transactionId = ?, estado = ?
        WHERE IDEstancia = ?
      `, [paymentStatus, transactionId, estado, reservationId]);

      if (result.affectedRows === 0) {
        await connection.rollback();
        throw new Error(`No se encontró la reserva con ID ${reservationId}`);
      }

      // Si el pago fue aprobado, registrar también en la tabla Pago
      if (paymentStatus === 'approved') {
        // Obtener el monto total de la estancia
        const [estanciaData] = await connection.query(`
          SELECT montoTotal FROM Estancia WHERE IDEstancia = ?
        `, [reservationId]);
        
        if (estanciaData.length > 0) {
          const montoTotal = estanciaData[0].montoTotal;
          
          // Insertar registro en la tabla Pago
          await connection.query(`
            INSERT INTO Pago (fechaPago, montoPago, IDEstancia)
            VALUES (NOW(), ?, ?)
          `, [montoTotal, reservationId]);
          
          // Registro de pago creado correctamente
        }
      }

      await connection.commit();
      
      // Estado de pago actualizado con validación de seguridad
      
      return { 
        success: true, 
        message: `Estado de pago actualizado a ${paymentStatus}`,
        paymentStatus,
        transactionId,
        estado
      };
    } catch (error) {
      await connection.rollback();
      console.error('🚨 SEGURIDAD: Error en updateReservationPaymentStatus:', error);
      throw error;
    } finally {
      connection.release();
    }
  }
}