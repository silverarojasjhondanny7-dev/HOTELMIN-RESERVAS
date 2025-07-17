// src/models/Room.js
import pool from '@/utils/db.js';

export default class Room {
  static async getAllAvailableRooms() {
    let connection;
    try {
      // Get connection from pool with timeout
      connection = await pool.getConnection();
      
      const [rows] = await connection.query(`
        SELECT 
          h.IDHabitacion,
          h.NumeroHabitacion,
          h.Precio,
          h.IDEstado,
          th.IDTipo,
          th.NombreTipo,
          th.Descripcion,
          th.Capacidad,
          p.NumeroPiso,
          eh.NombreEstado AS Estado
        FROM Habitacion h
        JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo
        JOIN Piso p ON h.IDPiso = p.IDPiso
        JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado
        WHERE eh.NombreEstado = 'Disponible'
      `);
      
      // Batch fetch images for better performance
      const roomIds = rows.map(room => room.IDHabitacion);
      let allImages = [];
      
      if (roomIds.length > 0) {
        const placeholders = roomIds.map(() => '?').join(',');
        const [images] = await connection.query(`
          SELECT IDImagen, RutaImagen, EsPrincipal, IDHabitacion
          FROM RoomImage
          WHERE IDHabitacion IN (${placeholders})
          ORDER BY IDHabitacion, EsPrincipal DESC, IDImagen ASC
        `, roomIds);
        
        allImages = images;
      }
      
      // Group images by room
      for (let room of rows) {
        room.images = allImages.filter(img => img.IDHabitacion === room.IDHabitacion);
      }
      
      return { success: true, rooms: rows };
    } catch (error) {
      console.error('Error en Room.getAllAvailableRooms:', error);
      return { 
        success: false, 
        message: error.code === 'ETIMEDOUT' ? 'Database connection timeout' : error.message 
      };
    } finally {
      if (connection) connection.release();
    }
  }

  static async getAllRooms() {
    let connection;
    try {
      // Get connection from pool with timeout
      connection = await pool.getConnection();
      
      const [rows] = await connection.query(`
        SELECT 
          h.IDHabitacion,
          h.NumeroHabitacion,
          h.Precio,
          h.IDEstado,
          th.IDTipo,
          th.NombreTipo,
          th.Descripcion,
          th.Capacidad,
          p.NumeroPiso,
          eh.NombreEstado AS Estado
        FROM Habitacion h
        JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo
        JOIN Piso p ON h.IDPiso = p.IDPiso
        JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado
      `);
      
      // Batch fetch images for better performance
      const roomIds = rows.map(room => room.IDHabitacion);
      let allImages = [];
      
      if (roomIds.length > 0) {
        const placeholders = roomIds.map(() => '?').join(',');
        const [images] = await connection.query(`
          SELECT IDImagen, RutaImagen, EsPrincipal, IDHabitacion
          FROM RoomImage
          WHERE IDHabitacion IN (${placeholders})
          ORDER BY IDHabitacion, EsPrincipal DESC, IDImagen ASC
        `, roomIds);
        
        allImages = images;
      }
      
      // Group images by room
      for (let room of rows) {
        room.images = allImages.filter(img => img.IDHabitacion === room.IDHabitacion);
      }
      
      return { success: true, rooms: rows };
    } catch (error) {
      console.error('Error en Room.getAllRooms:', error);
      return { 
        success: false, 
        message: error.code === 'ETIMEDOUT' ? 'Database connection timeout' : error.message 
      };
    } finally {
      if (connection) connection.release();
    }
  }

  static async getRoomById(roomId) {
    let connection;
    try {
      connection = await pool.getConnection();
      
      const [rows] = await connection.query(`
        SELECT 
          h.IDHabitacion,
          h.NumeroHabitacion,
          h.Precio,
          h.IDEstado,
          th.IDTipo,
          th.NombreTipo,
          th.Descripcion,
          th.Capacidad,
          p.NumeroPiso,
          eh.NombreEstado AS Estado
        FROM Habitacion h
        JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo
        JOIN Piso p ON h.IDPiso = p.IDPiso
        JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado
        WHERE h.IDHabitacion = ?
      `, [roomId]);
      
      if (rows.length === 0) {
        return { success: false, message: 'Habitación no encontrada' };
      }
      
      // Obtener imágenes de la habitación
      const [images] = await connection.query(`
        SELECT IDImagen, RutaImagen, EsPrincipal
        FROM RoomImage
        WHERE IDHabitacion = ?
        ORDER BY EsPrincipal DESC, IDImagen ASC
      `, [roomId]);
      
      rows[0].images = images;
      
      return { success: true, room: rows[0] };
    } catch (error) {
      console.error('Error en Room.getRoomById:', error);
      return { 
        success: false, 
        message: error.code === 'ETIMEDOUT' ? 'Database connection timeout' : error.message 
      };
    } finally {
      if (connection) connection.release();
    }
  }
}