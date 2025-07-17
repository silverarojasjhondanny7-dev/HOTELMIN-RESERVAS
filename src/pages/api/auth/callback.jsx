import googleAuthController from '@/controller/googleAuthController.js';

export default function handler(req, res) {
  if (req.method === 'POST') {
    return googleAuthController.callback(req, res);
  }
  res.status(405).json({ message: 'Método no permitido' });
}