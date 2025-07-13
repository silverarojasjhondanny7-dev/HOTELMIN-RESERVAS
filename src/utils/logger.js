// src/utils/logger.js
// Utilidad de logging para monitoreo de pagos y reservas

const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG'
};

class Logger {
  static log(level, message, data = null) {
    const timestamp = new Date().toISOString();

    // En desarrollo, mostrar solo errores y warnings críticos
    if (process.env.NODE_ENV === 'development' && (level === 'ERROR' || level === 'WARN')) {
      console.log(`[${timestamp}] ${level}: ${message}`, data || '');
    }

    // En producción, aquí se podría enviar a un servicio de logging
    // como LogRocket, Sentry, etc.
    // const logEntry = { timestamp, level, message, data };
    // sendToLoggingService(logEntry);
  }

  static error(message, error = null) {
    this.log(LOG_LEVELS.ERROR, message, error);
  }

  static warn(message, data = null) {
    this.log(LOG_LEVELS.WARN, message, data);
  }

  static info(message, data = null) {
    this.log(LOG_LEVELS.INFO, message, data);
  }

  static debug(message, data = null) {
    this.log(LOG_LEVELS.DEBUG, message, data);
  }

  // Métodos específicos para el sistema de pagos
  static paymentStarted(paymentType, amount) {
    this.info('Payment process started', { paymentType, amount });
  }

  static paymentSuccess(paymentType, transactionId, amount) {
    this.info('Payment completed successfully', { paymentType, transactionId, amount });
  }

  static paymentError(paymentType, error, amount) {
    this.error('Payment failed', { paymentType, error: error.message, amount });
  }

  static reservationCreated(reservationId, guestId) {
    this.info('Reservation created', { reservationId, guestId });
  }

  static reservationError(error, reservationData) {
    this.error('Reservation creation failed', { error: error.message, reservationData });
  }
}

export default Logger;
export { Logger as logger };