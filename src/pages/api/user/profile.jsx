// src/pages/api/user/profile.jsx
import Guest from '@/models/Guest.js';
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";

export default async function handler(req, res) {
  if (req.method !== 'PUT') {
    res.setHeader('Allow', ['PUT']);
    return res.status(405).json({ message: 'Método no permitido' });
  }

  try {
    // Verificar autenticación
    const session = await getServerSession(req, res, authOptions);
    const guestCookie = req.cookies.guestSession;
    
    let guestId = null;
    
    if (session?.user?.email) {
      // Usuario autenticado con OAuth
      const guest = await Guest.findByEmail(session.user.email);
      if (guest) {
        guestId = guest.IDCuenta;
      }
    } else if (guestCookie) {
      // Usuario autenticado con sesión tradicional
      try {
        const guestData = JSON.parse(guestCookie);
        guestId = guestData.IDCuenta;
      } catch (error) {
        return res.status(401).json({ message: 'Sesión inválida' });
      }
    }
    
    if (!guestId) {
      return res.status(401).json({ message: 'No autenticado' });
    }

    const { nombres, apellidos, telefono, procedencia } = req.body;
    
    // Validar campos requeridos
    if (!nombres || !apellidos) {
      return res.status(400).json({ 
        message: 'Los campos nombres y apellidos son requeridos' 
      });
    }

    // Actualizar perfil web (solo CuentaHuesped)
    const updatedGuest = await Guest.updateWebUserProfile({
      IDCuenta: guestId,
      nombres,
      apellidos,
      telefono,
      procedencia
    });

    res.status(200).json({ 
      message: 'Perfil actualizado exitosamente',
      guest: updatedGuest
    });
    
  } catch (error) {
    console.error('Error al actualizar perfil:', error);
    
    // Manejar errores específicos
    if (error.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(500).json({ message: 'Error en la estructura de la base de datos' });
    }
    
    res.status(500).json({ message: 'Error interno del servidor' });
  }
}