// src/models/Room.js
import pool from '@/utils/db.js';

export default class Room {
  static async getAllAvailableRooms() {
    try {
      const [rows] = await pool.query(`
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
      
      for (let room of rows) {
        const [images] = await pool.query(`
          SELECT IDImagen, RutaImagen, EsPrincipal
          FROM RoomImage
          WHERE IDHabitacion = ?
          ORDER BY EsPrincipal DESC, IDImagen ASC
        `, [room.IDHabitacion]);
        
        room.images = images;
      }
      
      return { success: true, rooms: rows };
    } catch (error) {
      console.error('Error en Room.getAllAvailableRooms:', error);
      return { success: false, message: error.message };
    }
  }

  static async getAllRooms() {
    try {
      const [rows] = await pool.query(`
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
      
      for (let room of rows) {
        const [images] = await pool.query(`
          SELECT IDImagen, RutaImagen, EsPrincipal
          FROM RoomImage
          WHERE IDHabitacion = ?
          ORDER BY EsPrincipal DESC, IDImagen ASC
        `, [room.IDHabitacion]);
        
        room.images = images;
      }
      
      return { success: true, rooms: rows };
    } catch (error) {
      console.error('Error en Room.getAllRooms:', error);
      return { success: false, message: error.message };
    }
  }

  static async getRoomById(roomId) {
    try {
      const [rows] = await pool.query(`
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
      const [images] = await pool.query(`
        SELECT IDImagen, RutaImagen, EsPrincipal
        FROM RoomImage
        WHERE IDHabitacion = ?
        ORDER BY EsPrincipal DESC, IDImagen ASC
      `, [roomId]);
      
      rows[0].images = images;
      
      return { success: true, room: rows[0] };
    } catch (error) {
      console.error('Error en Room.getRoomById:', error);
      return { success: false, message: error.message };
    }
  }
}