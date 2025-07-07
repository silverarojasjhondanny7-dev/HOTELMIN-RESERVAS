# 📋 Flujo de Pagos - Sistema de Reservas

## 🔄 Flujo Principal

### 1. Selección de Método de Pago
- **Pantalla Principal**: Usuario elige entre "Pago con Tarjeta" o "Pagar en el Hotel"
- **Sub-opciones**: Si elige tarjeta, se muestran opciones de crédito/débito
- **Formulario**: Finalmente se muestra el formulario de MercadoPago

### 2. Procesamiento

#### Pago con Tarjeta:
1. Usuario completa formulario MercadoPago
2. Se procesa el pago en tiempo real
3. Se crea la reserva en BD
4. Se registra el pago
5. Modal de éxito con `paymentType: 'card'`

#### Pago en Hotel:
1. Se crea la reserva inmediatamente
2. Se registra pago pendiente
3. Modal de éxito con `paymentType: 'hotel'`

### 3. Estados de Pago
- `approved`: Pago completado (tarjeta)
- `pending`: Pago pendiente (hotel)
- `rejected`: Pago rechazado

## 📁 Archivos Principales

- `PaymentSelector.jsx`: Componente principal del flujo
- `MercadoPagoCheckout.jsx`: Integración con MercadoPago
- `PaymentModal.jsx`: Modal de resultados
- `paymentController.jsx`: Lógica de backend

## 🔧 Configuración

- `paymentTypes.js`: Constantes de tipos de pago
- `paymentMessages.js`: Configuración de mensajes
- Variables de entorno: `MP_ACCESS_TOKEN`, `NEXT_PUBLIC_MP_PUBLIC_KEY`

## ⚠️ Consideraciones

- Siempre crear reserva DESPUÉS del pago exitoso con tarjeta
- Para pago en hotel, crear reserva ANTES del registro de pago
- Manejar errores de conexión y timeouts
- Validar datos antes de enviar a MercadoPago