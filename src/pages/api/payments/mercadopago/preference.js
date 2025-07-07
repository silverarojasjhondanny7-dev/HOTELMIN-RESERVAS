// pages/api/payments/mercadopago/preference.js
import { MercadoPagoConfig, Preference } from 'mercadopago';

const client = new MercadoPagoConfig({ 
  accessToken: process.env.MP_ACCESS_TOKEN,
  options: { timeout: 5000 }
});

const preference = new Preference(client);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      message: `Método ${req.method} no permitido` 
    });
  }

  try {
    const { amount, reservationId, customerEmail = 'test@test.com' } = req.body;

    if (!amount || !reservationId) {
      return res.status(400).json({
        success: false,
        message: 'Faltan parámetros requeridos: amount, reservationId'
      });
    }

    // Configuración específica para Checkout Bricks
    // No necesita back_urls ni auto_return ya que el pago se procesa en la misma página
    const preferenceData = {
      items: [
        {
          id: reservationId.toString(),
          title: `Reserva Hotel Valle de los Celajes - #${reservationId}`,
          description: 'Pago de reserva de habitación',
          quantity: 1,
          unit_price: parseFloat(amount),
          currency_id: 'PEN'
        }
      ],
      payer: {
        email: customerEmail
      },
      // Webhook para notificaciones de estado de pago
      notification_url: `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/payments/mercadopago/webhook`,
      // Referencia externa para identificar el pago
      external_reference: reservationId.toString(),
      // Descriptor que aparece en el estado de cuenta
      statement_descriptor: 'HOTEL VALLE CELAJES',
      // Configuración de expiración
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 horas
    };

    console.log('Creando preferencia para Checkout Bricks:', {
      reservationId,
      amount,
      customerEmail
    });

    const result = await preference.create({ body: preferenceData });

    console.log('Preferencia creada exitosamente:', {
      id: result.id,
      external_reference: result.external_reference
    });

    return res.status(200).json({
      success: true,
      data: {
        preferenceId: result.id,
        external_reference: result.external_reference
      }
    });

  } catch (error) {
    console.error('Error al crear preferencia de MercadoPago:', error);
    
    return res.status(500).json({
      success: false,
      message: 'Error al crear la preferencia de pago',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}