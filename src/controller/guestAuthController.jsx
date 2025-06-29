// controller/guestAuthController.js 
import bcrypt from 'bcryptjs';
import Guest from '@/models/Guest';

const guestAuthController = {
  async login(req, res) {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña son requeridos' });
    }

    try {
      const guest = await Guest.findByEmail(email);
      
      if (!guest) {
        return res.status(401).json({ message: 'Credenciales inválidas' });
      }
      
      if (!guest.estado) {
        return res.status(403).json({ message: 'Cuenta inhabilitada' });
      }

      const isMatch = await bcrypt.compare(password, guest.password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Credenciales inválidas' });
      }

      const { password: _, ...guestWithoutPassword } = guest;
      
      // Configuración mejorada de cookies para producción
      const isProduction = process.env.NODE_ENV === 'production';
      const cookieValue = JSON.stringify(guestWithoutPassword);
      
      const cookieOptions = [
        `guestSession=${cookieValue}`,
        'Path=/',
        'HttpOnly',
        'Max-Age=86400', // 24 horas
        isProduction ? 'Secure' : '',
        isProduction ? 'SameSite=None' : 'SameSite=Lax'
      ].filter(Boolean).join('; ');
      
      res.setHeader('Set-Cookie', cookieOptions);
      
      res.status(200).json({ 
        message: 'Login exitoso', 
        guest: guestWithoutPassword 
      });
    } catch (error) {
      console.error('Error en login:', error);
      res.status(500).json({ message: 'Error en el servidor' });
    }
  },

  async register(req, res) {
    const { email, password, nombres, apellidos, tipoDocumento, IDHuesped, procedencia } = req.body;
    
    if (!email || !password || !nombres || !apellidos || !tipoDocumento || !IDHuesped) {
      return res.status(400).json({ message: 'Todos los campos son requeridos' });
    }

    try {
      const guestData = {
        email,
        password,
        nombres,
        apellidos,
        tipoDocumento,
        IDHuesped,
        procedencia: procedencia || 'No especificado'
      };

      const newGuest = await Guest.create(guestData);
      
      res.status(201).json({ 
        message: 'Cuenta creada exitosamente',
        guest: newGuest
      });
    } catch (error) {
      console.error('Error en registro:', error);
      
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: error.message || 'El email ya está registrado' });
      }
      
      if (error.code === 'ER_DUP_DOCUMENT') {
        return res.status(409).json({ message: error.message || 'El documento ya está registrado' });
      }
      
      res.status(500).json({ message: 'Error al crear cuenta' });
    }
  }
};

export default guestAuthController;