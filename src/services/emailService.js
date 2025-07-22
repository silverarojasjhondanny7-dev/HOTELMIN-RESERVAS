// src/services/emailService.js
import { google } from 'googleapis';

// Configurar OAuth2 client para Gmail API
const createGmailClient = () => {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.NEXTAUTH_URL
  );

  // Token de refresh - necesitas generarlo una vez (ver instrucciones abajo)
  oauth2Client.setCredentials({
    refresh_token: process.env.GMAIL_REFRESH_TOKEN,
  });

  return google.gmail({ version: 'v1', auth: oauth2Client });
};

// Función para crear el mensaje de email en formato MIME
const createEmailMessage = (to, subject, htmlContent) => {
  const message = [
    `From: "Reservas Hotel" <${process.env.GMAIL_USER}>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/html; charset=utf-8',
    'MIME-Version: 1.0',
    '',
    htmlContent
  ].join('\n');

  return Buffer.from(message)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

// Plantilla HTML para confirmación de reserva (misma que tenías)
const getReservationEmailTemplate = (reservationData) => {
  const { 
    guestName, 
    roomNumber, 
    roomType, 
    checkIn, 
    checkOut, 
    totalAmount, 
    reservationId,
    status,
    paymentMethod 
  } = reservationData;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusMessage = (status, paymentMethod) => {
    if (paymentMethod === 'online') {
      return status === 'Confirmado' 
        ? '<span style="color: #10b981;">✅ Confirmada - Pago procesado exitosamente</span>'
        : '<span style="color: #f59e0b;">⏳ Pendiente de confirmación</span>';
    }
    return '<span style="color: #3b82f6;">📋 Reservada - Pago en hotel</span>';
  };

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Confirmacion de Reserva</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.4;
                margin: 0;
                padding: 0;
                background-color: #f4f4f4;
            }

            .container {
                max-width: 600px;
                margin: 0 auto;
                background: white;
                padding: 0;
                border-radius: 8px;
                box-shadow: 0 0 15px rgba(0,0,0,0.1);
                overflow: hidden;
            }

            .header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 20px;
                text-align: center;
            }

            .header h1 {
                margin: 0;
                font-size: 22px;
                font-weight: 300;
            }

            .header p {
                margin: 5px 0 0 0;
                font-size: 14px;
            }

            .content {
                padding: 20px;
            }

            .content h2 {
                margin: 0 0 10px 0;
                font-size: 18px;
            }

            .content p {
                margin: 8px 0;
                font-size: 14px;
            }

            .reservation-card {
                background: #f8fafc;
                border-left: 4px solid #667eea;
                padding: 15px;
                margin: 15px 0;
                border-radius: 5px;
            }

            .reservation-card h3 {
                margin: 0 0 10px 0;
                font-size: 16px;
            }

            .detail-row {
                display: flex;
                justify-content: space-between;
                margin: 6px 0;
                padding: 4px 0;
                border-bottom: 1px solid #e2e8f0;
                font-size: 14px;
            }

            .detail-label {
                font-weight: 600;
                color: #4a5568;
            }

            .detail-value {
                color: #2d3748;
            }

            .amount {
                font-size: 20px;
                font-weight: bold;
                color: #667eea;
                text-align: center;
                margin: 15px 0;
                padding: 12px;
                background: #f7fafc;
                border-radius: 6px;
            }

            .status {
                text-align: center;
                margin: 15px 0;
                padding: 12px;
                background: #f7fafc;
                border-radius: 6px;
                font-size: 16px;
                font-weight: 600;
            }

            .footer {
                background: #2d3748;
                color: white;
                padding: 15px;
                text-align: center;
                font-size: 12px;
            }

            .footer p {
                margin: 3px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Confirmacion de Reserva</h1>
                <p>¡Gracias por elegir nuestro hotel!</p>
            </div>
            
            <div class="content">
                <h2>Hola ${guestName},</h2>
                <p>Tu reserva ha sido procesada exitosamente. A continuación encontrarás los detalles:</p>
                
                <div class="status">
                    ${getStatusMessage(status, paymentMethod)}
                </div>
                
                <div class="reservation-card">
                    <h3>📋 Detalles de la Reserva</h3>
                    
                    <div class="detail-row">
                        <span class="detail-label">N° de Reserva:</span>
                        <span class="detail-value">#${reservationId}</span>
                    </div>
                    
                    <div class="detail-row">
                        <span class="detail-label">Habitación:</span>
                        <span class="detail-value">${roomNumber} - ${roomType}</span>
                    </div>
                    
                    <div class="detail-row">
                        <span class="detail-label">Fecha de Entrada:</span>
                        <span class="detail-value">${formatDate(checkIn)}</span>
                    </div>
                    
                    <div class="detail-row">
                        <span class="detail-label">Fecha de Salida:</span>
                        <span class="detail-value">${formatDate(checkOut)}</span>
                    </div>
                    
                    <div class="detail-row">
                        <span class="detail-label">Método de Pago:</span>
                        <span class="detail-value">${paymentMethod === 'online' ? 'Pago Online' : 'Pago en Hotel'}</span>
                    </div>
                </div>
                
                <div class="amount">
                    💰 Monto Total: S/ ${totalAmount.toFixed(2)}
                </div>
                
                ${paymentMethod === 'hotel' ? `
                <div style="background: #fef3cd; border: 1px solid #fbbf24; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <strong>📝 Importante:</strong> El pago se realizará directamente en el hotel al momento del check-in.
                </div>
                ` : ''}
                
                <div style="margin: 30px 0; padding: 20px; background: #ecfdf5; border-radius: 8px;">
                    <h4>📞 ¿Necesitas ayuda?</h4>
                    <p>Si tienes alguna pregunta o necesitas modificar tu reserva, no dudes en contactarnos:</p>
                    <ul>
                        <li>📧 Email: reservas@hotel.com</li>
                        <li>📱 Teléfono: +51 999 999 999</li>
                        <li>🕒 Horario: 24 horas, 7 días a la semana</li>
                    </ul>
                </div>
                
                <p>¡Esperamos recibirte pronto!</p>
                <p><strong>El Equipo del Hotel</strong></p>
            </div>
            
            <div class="footer">
                <p>Este es un correo automático, por favor no responder directamente.</p>
                <p>© 2025 Hotel. Todos los derechos reservados.</p>
            </div>
        </div>
    </body>
    </html>
  `;
};

// Función principal para enviar email de confirmación con Gmail API
export const sendReservationConfirmation = async (reservationData) => {
  try {
    const gmail = createGmailClient();
    
    const { guestEmail, guestName, reservationId } = reservationData;
    
    const subject = `Confirmacion de Reserva #${reservationId}`;
    const htmlContent = getReservationEmailTemplate(reservationData);
    
    const rawMessage = createEmailMessage(guestEmail, subject, htmlContent);
    
    const result = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: rawMessage,
      },
    });
    
    console.log('📧 Email de confirmación enviado:', {
      messageId: result.data.id,
      to: guestEmail,
      reservationId: reservationId
    });
    
    return {
      success: true,
      messageId: result.data.id,
      message: 'Email de confirmación enviado exitosamente'
    };
    
  } catch (error) {
    console.error('❌ Error enviando email de confirmación:', error);
    return {
      success: false,
      message: 'Error al enviar email de confirmación',
      error: error.message
    };
  }
};

// Función para enviar email de actualización de estado
export const sendReservationStatusUpdate = async (reservationData, newStatus) => {
  try {
    const gmail = createGmailClient();
    
    const { guestEmail, guestName, reservationId } = reservationData;
    
    const getStatusMessage = (status) => {
      const statusMessages = {
        'Confirmado': '✅ Tu reserva ha sido confirmada',
        'Cancelada': '❌ Tu reserva ha sido cancelada', 
        'Activa': '🏨 Tu reserva está activa',
        'Fallida': '⚠️ Hubo un problema con tu reserva'
      };
      return statusMessages[status] || `📋 Estado actualizado: ${status}`;
    };

    const subject = `🔔 Actualización de Reserva #${reservationId}`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #667eea; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1>Actualización de Reserva</h1>
        </div>
        <div style="background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px;">
          <h2>Hola ${guestName},</h2>
          <p>Te informamos que el estado de tu reserva ha sido actualizado:</p>
          <div style="background: #f8fafc; padding: 20px; border-left: 4px solid #667eea; margin: 20px 0;">
            <h3>${getStatusMessage(newStatus)}</h3>
            <p><strong>N° de Reserva:</strong> #${reservationId}</p>
            <p><strong>Nuevo Estado:</strong> ${newStatus}</p>
          </div>
          <p>Si tienes alguna consulta, no dudes en contactarnos.</p>
          <p><strong>El Equipo del Hotel</strong></p>
        </div>
      </div>
    `;
    
    const rawMessage = createEmailMessage(guestEmail, subject, htmlContent);
    
    const result = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: rawMessage,
      },
    });
    
    return {
      success: true,
      messageId: result.data.id,
      message: 'Email de actualización enviado exitosamente'
    };
    
  } catch (error) {
    console.error('❌ Error enviando email de actualización:', error);
    return {
      success: false,
      message: 'Error al enviar email de actualización',
      error: error.message
    };
  }
};

export default {
  sendReservationConfirmation,
  sendReservationStatusUpdate
};