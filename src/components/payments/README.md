# 💳 Módulo de Pagos - Sistema de Reservas

## 📋 Descripción
Módulo completo para el procesamiento de pagos con MercadoPago y gestión de reservas en hotel.

## 🏗️ Arquitectura

### Componentes Principales
- **PaymentSelector**: Componente principal que maneja el flujo de selección
- **MercadoPagoCheckout**: Integración con SDK de MercadoPago
- **PaymentModal**: Modal de resultados y confirmación

### Flujo de Estados
```
Inicio → Selección Método → Sub-opciones → Procesamiento → Resultado
```

## 🔧 Configuración

### Variables de Entorno Requeridas
```env
MP_ACCESS_TOKEN=tu_access_token_de_mercadopago
NEXT_PUBLIC_MP_PUBLIC_KEY=tu_public_key_de_mercadopago
```

### Archivos de Configuración
- `src/constants/paymentTypes.js`: Constantes de tipos de pago
- `src/config/paymentMessages.js`: Mensajes y configuración de UI
- `src/config/performance.js`: Optimizaciones de rendimiento

## 🚀 Uso

```jsx
import PaymentSelector from './PaymentSelector';

<PaymentSelector
  amount={150.00}
  reservationData={{
    roomId: 1,
    checkIn: '2024-01-15',
    checkOut: '2024-01-17',
    guests: 2
  }}
  onPaymentComplete={(result) => {
    console.log('Pago completado:', result);
  }}
  customerEmail="cliente@email.com"
/>
```

## 📊 Tipos de Pago Soportados

### 1. Pago con Tarjeta
- Procesamiento en tiempo real
- Integración con MercadoPago
- Soporte para crédito y débito
- Confirmación inmediata

### 2. Pago en Hotel
- Reserva inmediata
- Pago diferido en recepción
- Flexibilidad de métodos

## 🔍 Monitoreo y Logging

Utiliza el sistema de logging incluido:
```javascript
import Logger from '../utils/logger';

Logger.paymentStarted('card', 150.00);
Logger.paymentSuccess('card', 'txn_123', 150.00);
```

## ⚡ Optimizaciones Incluidas

- **Lazy Loading**: Componentes se cargan bajo demanda
- **Cache**: Configuraciones y datos frecuentes
- **Timeouts**: Configurados para cada tipo de operación
- **Retry Logic**: Para operaciones críticas

## 🛡️ Seguridad

- Validación de datos en frontend y backend
- Tokens seguros para MercadoPago
- Manejo seguro de información sensible
- Logs sin exposición de datos críticos

## 🧪 Testing (Recomendado)

```javascript
// Ejemplo de test unitario
import { render, screen } from '@testing-library/react';
import PaymentSelector from './PaymentSelector';

test('muestra opciones de pago', () => {
  render(<PaymentSelector amount={100} />);
  expect(screen.getByText('Pago con Tarjeta')).toBeInTheDocument();
  expect(screen.getByText('Pagar en el Hotel')).toBeInTheDocument();
});
```

## 📈 Métricas Sugeridas

- Tasa de éxito de pagos
- Tiempo promedio de procesamiento
- Métodos de pago más utilizados
- Errores más frecuentes

## 🔄 Versionado

- **v1.0**: Implementación básica
- **v1.1**: Mejoras de UX y mensajes diferenciados
- **v1.2**: Optimizaciones de performance y logging