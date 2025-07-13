// controller/googleAuthController.js
import Guest from '@/models/Guest.js';

const googleAuthController = {
  async callback(req, res) {
    try {
      const { email, name, image } = req.body;

      if (!email || !name) {
        return res.status(400).json({ message: 'Datos de Google incompletos' });
      }

      const guest = await Guest.findOrCreateFromOAuth({ email, name, image });

      const { password: _, ...guestWithoutPassword } = guest;
      
      res.status(200).json({ 
        message: 'Autenticación con Google exitosa', 
        guest: guestWithoutPassword 
      });
    } catch (error) {
      console.error('Error en callback de Google:', error);
      res.status(500).json({ message: 'Error en el servidor', error: error.message });
    }
  }
};

export default googleAuthController;