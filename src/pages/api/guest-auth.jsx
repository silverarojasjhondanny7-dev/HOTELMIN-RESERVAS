// pages/api/guest-auth.js
import guestAuthController from '@/controller/guestAuthController.js';
import googleAuthController from '@/controller/googleAuthController.js';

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
          res.setHeader('Set-Cookie', [
            'guestSession=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
            'next-auth.session-token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
          ]);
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
        }
      }
      return res.status(401).json({ message: 'No autenticado' });
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ message: 'Método no permitido' });
  }
}