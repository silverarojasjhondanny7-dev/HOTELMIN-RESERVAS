export const guestAuthMiddleware = (handler) => {
  return async (req, res) => {
    const token = req.cookies.guestToken || req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ success: false, message: 'No autorizado' });
    }

    try {
      // Verificar token JWT si estás usando jwt
      // const decoded = jwt.verify(token, process.env.JWT_SECRET);
      // req.guest = decoded;
      
      // O simplemente verificar la sesión
      req.guest = JSON.parse(token);
      return handler(req, res);
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Token inválido' });
    }
  };
};