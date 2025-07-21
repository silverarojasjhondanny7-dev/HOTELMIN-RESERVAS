// /services/notifService.js
import pool from '@/utils/db.js';

export const crearNotif = async (tipo, mensaje, datos = null, userId = null) => {
  const connection = await pool.getConnection();
  
  try {
    const [result] = await connection.query(`
      INSERT INTO Notif (tipo, mensaje, datos, IDUsuario)
      VALUES (?, ?, ?, ?)
    `, [tipo, mensaje, JSON.stringify(datos), userId]);

    const notifData = {
      IDNotif: result.insertId,
      tipo,
      mensaje,
      datos,
      leida: false,
      fechaCreada: new Date().toISOString(),
      IDUsuario: userId
    };

    // Emitir via WebSocket si está disponible
    if (global.emitNotifToAdmin) {
      global.emitNotifToAdmin(notifData);
    }

    return { success: true, notif: notifData };
  } catch (error) {
    console.error('Error creando notificación:', error);
    return { success: false, error: error.message };
  } finally {
    connection.release();
  }
};

export const obtenerNotifs = async (userId = null) => {
  try {
    let query = `
      SELECT * FROM Notif 
      WHERE (IDUsuario IS NULL OR IDUsuario = ?)
      ORDER BY fechaCreada DESC 
      LIMIT 50
    `;
    
    const [rows] = await pool.query(query, [userId]);
    
    return { success: true, notifs: rows };
  } catch (error) {
    console.error('Error obteniendo notificaciones:', error);
    return { success: false, error: error.message };
  }
};

export const marcarComoLeida = async (notifId) => {
  try {
    await pool.query('UPDATE Notif SET leida = TRUE WHERE IDNotif = ?', [notifId]);
    return { success: true };
  } catch (error) {
    console.error('Error marcando notificación como leída:', error);
    return { success: false, error: error.message };
  }
};

export const contarNoLeidas = async (userId = null) => {
  try {
    const [rows] = await pool.query(`
      SELECT COUNT(*) as count FROM Notif 
      WHERE leida = FALSE AND (IDUsuario IS NULL OR IDUsuario = ?)
    `, [userId]);
    
    return { success: true, count: rows[0].count };
  } catch (error) {
    console.error('Error contando notificaciones no leídas:', error);
    return { success: false, count: 0 };
  }
};