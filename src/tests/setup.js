/**
 * Configuración global para las pruebas de Jest
 * 
 * Este archivo se ejecuta antes de cada archivo de prueba
 * y configura el entorno de testing para la integración de Niubiz
 */

// Configurar variables de entorno para pruebas
process.env.NODE_ENV = 'test';
process.env.NIUBIZ_ENVIRONMENT = 'sandbox';

// Variables de entorno por defecto para pruebas
if (!process.env.NIUBIZ_MERCHANT_ID) {
  process.env.NIUBIZ_MERCHANT_ID = '123456789';
}
if (!process.env.NIUBIZ_USER_ID) {
  process.env.NIUBIZ_USER_ID = 'test_user';
}
if (!process.env.NIUBIZ_PASSWORD) {
  process.env.NIUBIZ_PASSWORD = 'test_password';
}

// Mock de console para pruebas más limpias
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
  // Silenciar warnings esperados durante las pruebas
  console.error = (...args) => {
    if (
      args[0] && 
      typeof args[0] === 'string' && 
      (args[0].includes('Warning:') || args[0].includes('validateDOMNesting'))
    ) {
      return;
    }
    originalConsoleError.call(console, ...args);
  };

  console.warn = (...args) => {
    if (
      args[0] && 
      typeof args[0] === 'string' && 
      args[0].includes('componentWillReceiveProps')
    ) {
      return;
    }
    originalConsoleWarn.call(console, ...args);
  };
});

afterAll(() => {
  // Restaurar console original
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
});

// Configurar timeouts más largos para pruebas de integración
jest.setTimeout(30000);

// Mock global de fetch si no está disponible
if (!global.fetch) {
  global.fetch = jest.fn();
}

// Utilidades de testing para Niubiz
global.niubizTestUtils = {
  // Datos de prueba válidos
  validCustomerData: {
    email: 'test@example.com',
    name: 'Juan Pérez',
    phone: '+51987654321'
  },

  validSessionData: {
    amount: 100.00,
    reservationId: 'TEST-12345',
    customerData: {
      email: 'test@example.com',
      name: 'Juan Pérez',
      phone: '+51987654321'
    }
  },

  validPaymentData: {
    transactionToken: 'test_transaction_token',
    amount: 100.00,
    reservationId: 'TEST-12345',
    customerData: {
      email: 'test@example.com',
      name: 'Juan Pérez',
      phone: '+51987654321'
    }
  },

  // Mocks de respuestas de Niubiz
  mockAccessTokenResponse: {
    ok: true,
    status: 201,
    text: () => Promise.resolve('test_access_token_12345')
  },

  mockSessionTokenResponse: {
    ok: true,
    status: 200,
    text: () => Promise.resolve('test_session_token_12345')
  },

  mockSuccessfulAuthResponse: {
    ok: true,
    status: 200,
    json: () => Promise.resolve({
      transactionUuid: 'uuid-12345',
      dataMap: {
        ACTION_CODE: '00',
        AUTHORIZATION_CODE: 'AUTH123456',
        AMOUNT: '10000',
        CARD_TYPE: 'VISA',
        BRAND: 'VISA',
        TRANSACTION_DATE: new Date().toISOString(),
        TRACE_NUMBER: '123456'
      }
    })
  },

  mockDeniedAuthResponse: {
    ok: true,
    status: 200,
    json: () => Promise.resolve({
      header: {
        ecoreTransactionUUID: 'uuid-12345'
      },
      order: {
        status: 'Denied',
        errorCode: '05',
        errorMessage: 'Transacción denegada por el banco emisor'
      }
    })
  },

  mockNetworkError: new Error('Network request failed'),

  mockAuthError: {
    ok: false,
    status: 401,
    json: () => Promise.resolve({
      errorCode: 'UNAUTHORIZED',
      errorMessage: 'Credenciales inválidas'
    })
  },

  // Helpers para configurar mocks
  setupSuccessfulFlow: () => {
    fetch
      .mockResolvedValueOnce(global.niubizTestUtils.mockAccessTokenResponse)
      .mockResolvedValueOnce(global.niubizTestUtils.mockSessionTokenResponse)
      .mockResolvedValueOnce(global.niubizTestUtils.mockSuccessfulAuthResponse);
  },

  setupFailedAuth: () => {
    fetch.mockResolvedValueOnce(global.niubizTestUtils.mockAuthError);
  },

  setupNetworkError: () => {
    fetch.mockRejectedValueOnce(global.niubizTestUtils.mockNetworkError);
  },

  // Validadores de llamadas a fetch
  expectAccessTokenCall: () => {
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api.security/v1/security'),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          'Authorization': expect.stringContaining('Basic'),
          'Content-Type': 'application/json'
        })
      })
    );
  },

  expectSessionTokenCall: () => {
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api.ecommerce/v2/ecommerce/token/session'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Authorization': expect.stringContaining('Bearer'),
          'Content-Type': 'application/json'
        })
      })
    );
  },

  expectAuthorizationCall: () => {
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api.authorization/v3/authorization/ecommerce'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Authorization': expect.stringContaining('Bearer'),
          'Content-Type': 'application/json'
        })
      })
    );
  }
};

// Configurar mocks por defecto
beforeEach(() => {
  if (global.fetch && global.fetch.mockClear) {
    global.fetch.mockClear();
  }
});

// Configuración de pruebas de Niubiz cargada