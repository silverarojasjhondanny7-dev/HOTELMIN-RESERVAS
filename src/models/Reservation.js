// src/models/Reservation.js
import pool from '@/utils/db.js';
import { sendReservationConfirmation, sendReservationStatusUpdate } from '@/services/emailService.js';
import { crearNotif } from '@/services/notifService.js';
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
        paymentStatus,
        transactionId
      } = reservationData;

      // Validaciones de seguridad críticas
      if (!roomId || !checkIn || !checkOut || !totalAmount) {
        throw new Error('Datos de reserva incompletos - validación de seguridad fallida');
      }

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
          await connection.query(`
            ALTER TABLE Estancia 
            ADD COLUMN IDCuenta INT NULL,
            ADD FOREIGN KEY (IDCuenta) REFERENCES CuentaHuesped(IDCuenta)
          `);
        }
      }

      let guestId = null;
      let guestEmail = null;
      let guestName = null;
      
      // Crear/actualizar el huésped cuando hay guestData
      if (guestData && guestData.document) {
        guestId = guestData.document;
        guestEmail = guestData.email;
        guestName = `${guestData.firstName} ${guestData.lastName}`;
        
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
          accountId || null
        ]);
      }

      // Si no hay guestData, buscar email del usuario autenticado
      if (!guestEmail && accountId) {
        const [accountData] = await connection.query(`
          SELECT email, name FROM CuentaHuesped WHERE IDCuenta = ?
        `, [accountId]);
        
        if (accountData.length > 0) {
          guestEmail = accountData[0].email;
          guestName = accountData[0].name || 'Usuario';
        }
      }

      // Validación de seguridad final
      const finalAvailabilityCheck = await this.checkAvailability(roomId, checkIn, checkOut);
      if (!finalAvailabilityCheck.success || !finalAvailabilityCheck.available) {
        throw new Error('La habitación ya no está disponible - validación de seguridad fallida');
      }

      // LÓGICA CORREGIDA PARA EL ESTADO Y PAGO
      let estado;
      let finalPaymentStatus;
      
      if (paymentMethod === 'online') {
        // Para pagos online, usar el estado del pago recibido
        estado = paymentStatus === 'approved' ? 'Confirmado' : 'Fallida';
        finalPaymentStatus = paymentStatus; // 'approved', 'pending', 'failed', etc.
      } else if (paymentMethod === 'hotel') {
        // Para pago en hotel, la reserva está confirmada pero el pago está pendiente
        estado = 'Reservado'; // Estado de la reserva
        finalPaymentStatus = 'pending'; // Estado del pago: PENDIENTE
      } else {
        estado = 'Reservado';
        finalPaymentStatus = 'pending';
      }

      // Crear estancia (reserva) con la lógica corregida
      let stayResult;
      if (paymentMethod === 'online') {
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
          finalPaymentStatus, // Usar el estado de pago correcto
          transactionId
        ]);
      } else {
        // Para pago en hotel, NO incluir transactionId y marcar como pending
        [stayResult] = await connection.query(`
          INSERT INTO Estancia ( 
            tipoEstancia, 
            fechEntrada, 
            fechSalida, 
            estado, 
            montoTotal, 
            observaciones,
            IDCuenta,
            paymentStatus
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          'Reserva',
          checkIn,
          checkOut,
          estado, // 'Reservado'
          totalAmount,
          observations || null,
          accountId || null,
          finalPaymentStatus // 'pending' - NO PAGADO AÚN
        ]);
      }

      const stayId = stayResult.insertId;

      // Crear relación EstanciaHuesped si hay guestId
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

      // Obtener información de la habitación para el email
      const [roomData] = await connection.query(`
        SELECT h.NumeroHabitacion, t.NombreTipo
        FROM Habitacion h
        JOIN TipoHabitacion t ON h.IDTipo = t.IDTipo
        WHERE h.IDHabitacion = ?
      `, [roomId]);

      await connection.commit();
      
      // CREAR NOTIFICACIÓN PARA ADMIN
      const notifData = {
        reservationId: stayId,
        roomNumber: roomData[0]?.NumeroHabitacion || 'N/A',
        roomType: roomData[0]?.NombreTipo || 'Estándar',
        guestName: guestName || 'Usuario',
        checkIn,
        checkOut,
        totalAmount,
        paymentMethod,
        paymentStatus: finalPaymentStatus
      };

      // Mensaje diferente según el método de pago
      let notifMsg;
      if (paymentMethod === 'hotel') {
        notifMsg = `Nueva reserva (Pago pendiente): Habitación ${notifData.roomNumber} - ${notifData.guestName}`;
      } else {
        notifMsg = `Nueva reserva: Habitación ${notifData.roomNumber} - ${notifData.guestName}`;
      }

      // Crear notificación de forma asíncrona
      setImmediate(async () => {
        try {
          await crearNotif('nueva_reserva', notifMsg, notifData);
          console.log('✅ Notificación creada para admin');
        } catch (error) {
          console.error('❌ Error creando notificación:', error);
        }
      });

      // ========== ENVIAR EMAIL DE CONFIRMACIÓN - MEJORADO ==========
      if (guestEmail) {
        const emailData = {
          guestEmail,
          guestName: guestName || 'Usuario',
          roomNumber: roomData[0]?.NumeroHabitacion || 'N/A',
          roomType: roomData[0]?.NombreTipo || 'Estándar',
          checkIn,
          checkOut,
          totalAmount,
          reservationId: stayId,
          status: estado,
          paymentMethod,
          paymentStatus: finalPaymentStatus
        };

        // ENVIAR EMAIL DE FORMA SÍNCRONA PARA DETECTAR ERRORES
        try {
          console.log('📧 Intentando enviar email de confirmación a:', guestEmail);
          console.log('📧 Datos del email:', {
            reservationId: stayId,
            guestName,
            roomNumber: emailData.roomNumber,
            timestamp: new Date().toISOString()
          });

          const emailResult = await sendReservationConfirmation(emailData);
          
          if (emailResult.success) {
            console.log('✅ Email de confirmación enviado exitosamente:', {
              messageId: emailResult.messageId,
              reservationId: stayId
            });
          } else {
            console.error('❌ Error enviando email:', {
              error: emailResult.message,
              reservationId: stayId,
              guestEmail
            });
            
            // REINTENTO AUTOMÁTICO DESPUÉS DE 5 SEGUNDOS
            setTimeout(async () => {
              try {
                console.log('🔄 Reintentando envío de email para reserva:', stayId);
                const retryResult = await sendReservationConfirmation(emailData);
                if (retryResult.success) {
                  console.log('✅ Email enviado exitosamente en segundo intento');
                } else {
                  console.error('❌ Error en segundo intento de email:', retryResult.message);
                }
              } catch (retryError) {
                console.error('❌ Error crítico en reintento de email:', retryError);
              }
            }, 5000);
          }
        } catch (error) {
          console.error('❌ Error crítico enviando email de confirmación:', {
            error: error.message,
            stack: error.stack,
            reservationId: stayId,
            guestEmail,
            timestamp: new Date().toISOString()
          });
          
          // REINTENTO DIFERIDO EN CASO DE ERROR CRÍTICO
          setTimeout(async () => {
            try {
              console.log('🔄 Reintentando email después de error crítico para reserva:', stayId);
              const retryResult = await sendReservationConfirmation(emailData);
              if (retryResult.success) {
                console.log('✅ Email enviado exitosamente después de error crítico');
              }
            } catch (retryError) {
              console.error('❌ Error final en reintento de email:', retryError);
            }
          }, 10000);
        }
      } else {
        console.warn('⚠️ No se pudo enviar email: dirección de correo no encontrada', {
          reservationId: stayId,
          accountId,
          guestData: !!guestData
        });
      }
      
      // Mensaje de respuesta diferente según el método de pago
      let responseMessage;
      if (paymentMethod === 'hotel') {
        responseMessage = 'Reserva creada exitosamente. El pago se realizará en el hotel. Se ha enviado un email de confirmación.';
      } else {
        responseMessage = 'Reserva creada exitosamente. Se ha enviado un email de confirmación.';
      }
      
      return { 
        success: true, 
        reservationId: stayId,
        totalAmount: totalAmount,
        status: estado,
        paymentStatus: finalPaymentStatus,
        message: responseMessage
      };
      
    } catch (error) {
      await connection.rollback();
      console.error('🚨 SEGURIDAD: Error en createReservation:', {
        error: error.message,
        stack: error.stack,
        reservationData: {
          roomId: reservationData?.roomId,
          checkIn: reservationData?.checkIn,
          checkOut: reservationData?.checkOut,
          totalAmount: reservationData?.totalAmount,
          paymentMethod: reservationData?.paymentMethod
        },
        timestamp: new Date().toISOString()
      });
      return { success: false, message: error.message };
    } finally {
      connection.release();
    }
  }  // Actualizar función para incluir notificaciones por email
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
      
      // Obtener datos del huésped antes de actualizar
      const [reservationData] = await connection.query(`
        SELECT 
          e.IDEstancia,
          e.estado as currentStatus,
          h.email,
          CONCAT(h.nombres, ' ', h.apellidos) as guestName,
          c.email as accountEmail,
          c.name as accountName
        FROM Estancia e
        LEFT JOIN EstanciaHuesped eh ON e.IDEstancia = eh.IDEstancia
        LEFT JOIN Huesped h ON eh.IDHuesped = h.IDHuesped
        LEFT JOIN CuentaHuesped c ON e.IDCuenta = c.IDCuenta
        WHERE e.IDEstancia = ?
      `, [reservationId]);

      if (reservationData.length === 0) {
        throw new Error(`No se encontró la reserva con ID ${reservationId}`);
      }

      const currentReservation = reservationData[0];
      
      // Solo enviar email si el estado realmente cambió
      if (currentReservation.currentStatus !== newStatus) {
        const [result] = await connection.query(`
          UPDATE Estancia 
          SET estado = ? 
          WHERE IDEstancia = ?
        `, [newStatus, reservationId]);

        if (result.affectedRows === 0) {
          await connection.rollback();
          throw new Error(`No se pudo actualizar la reserva con ID ${reservationId}`);
        }

        await connection.commit();

        // Enviar email de actualización
        const guestEmail = currentReservation.email || currentReservation.accountEmail;
        const guestName = currentReservation.guestName || currentReservation.accountName || 'Usuario';

        if (guestEmail) {
          const emailData = {
            guestEmail,
            guestName,
            reservationId
          };

          // Enviar email de forma asíncrona
          setImmediate(async () => {
            try {
              const emailResult = await sendReservationStatusUpdate(emailData, newStatus);
              if (emailResult.success) {
                console.log('✅ Email de actualización de estado enviado exitosamente');
              } else {
                console.error('❌ Error enviando email de actualización:', emailResult.message);
              }
            } catch (error) {
              console.error('❌ Error crítico enviando email de actualización:', error);
            }
          });
        }
      }
      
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