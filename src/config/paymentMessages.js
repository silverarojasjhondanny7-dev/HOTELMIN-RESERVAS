// src/config/paymentMessages.js
// Configuración centralizada de mensajes de pago

import { 
  faCreditCard, 
  faHotel 
} from '@fortawesome/free-solid-svg-icons';
import { PAYMENT_TYPES } from '../constants/paymentTypes';

export const PAYMENT_MESSAGES = {
  [PAYMENT_TYPES.HOTEL]: {
    icon: faHotel,
    iconColor: '#f59e0b',
    title: '¡Reserva Confirmada!',
    subtitle: 'Pago en Hotel',
    description: 'Tu reserva ha sido confirmada exitosamente. Podrás realizar el pago directamente en el hotel al momento del check-in.',
    benefits: [
      'Reserva garantizada por 24 horas',
      'Pago flexible en efectivo o tarjeta',
      'Sin comisiones adicionales',
      'Cancelación gratuita hasta 2 horas antes'
    ]
  },
  [PAYMENT_TYPES.CARD]: {
    icon: faCreditCard,
    iconColor: '#10b981',
    title: '¡Pago Exitoso!',
    subtitle: 'Pago con Tarjeta Completado',
    description: 'Tu pago con tarjeta ha sido procesado exitosamente. Tu reserva está confirmada y activa. Recibirás un email de confirmación en breve.',
    benefits: [
      'Pago procesado de forma segura',
      'Reserva confirmada inmediatamente',
      'Email de confirmación enviado',
      'Acceso completo a servicios del hotel'
    ]
  },
  // Fallback para otros tipos
  default: {
    icon: faCreditCard,
    iconColor: '#10b981',
    title: '¡Pago Exitoso!',
    subtitle: 'Reserva Activa',
    description: 'Tu pago ha sido procesado exitosamente. Tu reserva está confirmada y activa. Recibirás un email de confirmación en breve.',
    benefits: [
      'Pago procesado de forma segura',
      'Reserva confirmada inmediatamente',
      'Email de confirmación enviado',
      'Acceso completo a servicios del hotel'
    ]
  }
};

// Función helper para obtener configuración de mensaje
export const getPaymentMessageConfig = (paymentType) => {
  return PAYMENT_MESSAGES[paymentType] || PAYMENT_MESSAGES.default;
};