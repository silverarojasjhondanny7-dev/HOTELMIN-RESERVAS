// pages/api/payments/mercadopago/webhook.js
import { handleMercadoPagoWebhook } from '@/controller/paymentController';

export default async function handler(req, res) {
  // Los webhooks de MercadoPago solo usan POST
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      message: `Método ${req.method} no permitido` 
    });
  }

  try {
    return await handleMercadoPagoWebhook(req, res);
  } catch (error) {
    console.error('Error en webhook handler:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
}

// Configuración para Next.js
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
};