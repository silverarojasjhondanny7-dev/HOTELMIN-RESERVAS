// pages/api/chatbot/index.js
import ChatbotService from '@/services/chatbotService.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ 
      success: false, 
      message: `Método ${req.method} no permitido` 
    });
  }

  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'El mensaje es requerido'
      });
    }

    // Validar longitud del mensaje
    if (message.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'El mensaje es demasiado largo'
      });
    }

    // Procesar mensaje con el chatbot
    const result = await ChatbotService.processMessage(
      message.trim(), 
      conversationHistory
    );

    if (!result.success) {
      return res.status(500).json(result);
    }

    res.status(200).json({
      success: true,
      message: result.response,
      sqlUsed: result.sqlUsed, // Para debugging, remover en producción
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error en API del chatbot:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor. Por favor, intenta nuevamente.'
    });
  }
}

// Configuración para aumentar el tiempo límite si es necesario
export const config = {
  api: {
    responseLimit: '1mb',
  },
};