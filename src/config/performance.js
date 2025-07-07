// src/config/performance.js
// Configuraciones de optimización de performance

// Configuración para lazy loading de componentes
export const LAZY_LOAD_CONFIG = {
  // Componentes de pago se cargan solo cuando se necesitan
  paymentComponents: {
    threshold: 0.1, // Cargar cuando esté 10% visible
    rootMargin: '50px' // Margen adicional para pre-carga
  },
  
  // Imágenes de habitaciones
  roomImages: {
    threshold: 0.2,
    rootMargin: '100px'
  }
};

// Configuración de cache para datos frecuentes
export const CACHE_CONFIG = {
  // Cache de habitaciones disponibles
  rooms: {
    ttl: 5 * 60 * 1000, // 5 minutos
    maxSize: 100
  },
  
  // Cache de configuración de MercadoPago
  mercadoPagoConfig: {
    ttl: 30 * 60 * 1000, // 30 minutos
    maxSize: 10
  },
  
  // Cache de datos de usuario
  userSession: {
    ttl: 15 * 60 * 1000, // 15 minutos
    maxSize: 50
  }
};

// Configuración de timeouts para APIs
export const API_TIMEOUTS = {
  mercadoPago: 10000, // 10 segundos
  reservations: 8000,  // 8 segundos
  payments: 12000,     // 12 segundos
  rooms: 5000          // 5 segundos
};

// Configuración de retry para operaciones críticas
export const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000, // 1 segundo
  maxDelay: 5000,  // 5 segundos
  backoffFactor: 2
};

// Utilidad simple de cache en memoria
class SimpleCache {
  constructor(config) {
    this.cache = new Map();
    this.ttl = config.ttl;
    this.maxSize = config.maxSize;
  }

  set(key, value) {
    // Limpiar cache si está lleno
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
  }

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    // Verificar si expiró
    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  clear() {
    this.cache.clear();
  }
}

export { SimpleCache };