// pages/api/guest-auth.js - VERSIÓN CORREGIDA
import guestAuthController from '@/controller/guestAuthController';
import googleAuthController from '@/controller/googleAuthController';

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
          // Configuración mejorada para logout
          const isProduction = process.env.NODE_ENV === 'production';
          const cookieOptions = [
            'guestSession=',
            'Path=/',
            'HttpOnly',
            'Max-Age=0',
            isProduction ? 'Secure' : '',
            isProduction ? 'SameSite=None' : 'SameSite=Lax'
          ].filter(Boolean).join('; ');
          
          res.setHeader('Set-Cookie', cookieOptions);
          return res.status(200).json({ message: 'Sesión cerrada' });
        default:
          return res.status(400).json({ message: 'Acción no válida' });
      }
    case 'GET':
      const guestCookie = req.cookies.guestSession;
      if (guestCookie) {
        try {
          const guestData = JSON.parse(guestCookie);
          return res.status(200).json({ guest: guestData });
        } catch (error) {
          console.error('Error parsing guest cookie:', error);
          // Limpiar cookie corrupta
          const isProduction = process.env.NODE_ENV === 'production';
          const cookieOptions = [
            'guestSession=',
            'Path=/',
            'HttpOnly',
            'Max-Age=0',
            isProduction ? 'Secure' : '',
            isProduction ? 'SameSite=None' : 'SameSite=Lax'
          ].filter(Boolean).join('; ');
          
          res.setHeader('Set-Cookie', cookieOptions);
        }
      }
      return res.status(401).json({ message: 'No autenticado' });
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ message: 'Método no permitido' });
  }
}