// pages/api/guest-auth.js - Configuración corregida
import guestAuthController from '@/controller/guestAuthController';
import googleAuthController from '@/controller/googleAuthController';

// Función helper para configurar cookies de manera segura
const setCookieHeader = (name, value, options = {}) => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  const cookieOptions = {
    Path: '/',
    HttpOnly: true,
    SameSite: 'lax', // Importante para cross-origin
    ...(isProduction && { Secure: true }), // Solo HTTPS en producción
    ...options
  };

  const cookieString = Object.entries(cookieOptions)
    .reduce((acc, [key, value]) => {
      if (value === true) return `${acc}; ${key}`;
      if (value !== false && value !== undefined) return `${acc}; ${key}=${value}`;
      return acc;
    }, `${name}=${value}`);

  return cookieString;
};

export default function handler(req, res) {
  switch (req.method) {
    case 'POST':
      switch (req.body.action) {
        case 'login':
          return guestAuthController.login(req, res);
        case 'register':
          return guestAuthController.register(req, res);
        case 'google':
          return googleAuthController.callback(req, res);
        case 'logout':
          // Configuración corregida para logout
          const logoutCookie = setCookieHeader('guestSession', '', { 
            'Max-Age': 0,
            Expires: 'Thu, 01 Jan 1970 00:00:00 GMT'
          });
          res.setHeader('Set-Cookie', logoutCookie);
          return res.status(200).json({ message: 'Sesión cerrada' });
        default:
          return res.status(400).json({ message: 'Acción no válida' });
      }
    case 'GET':
      const guestCookie = req.cookies.guestSession;
      console.log('Cookie recibida:', guestCookie); // Debug log
      
      if (guestCookie) {
        try {
          const guestData = JSON.parse(guestCookie);
          console.log('Datos parseados:', guestData); // Debug log
          return res.status(200).json({ guest: guestData });
        } catch (error) {
          console.error('Error parsing guest cookie:', error);
          // Limpiar cookie corrupta
          const clearCookie = setCookieHeader('guestSession', '', { 'Max-Age': 0 });
          res.setHeader('Set-Cookie', clearCookie);
        }
      }
      
      console.log('No hay cookie o cookie inválida'); // Debug log
      return res.status(401).json({ message: 'No autenticado' });
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ message: 'Método no permitido' });
  }
}