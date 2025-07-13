# 🏨 Sistema de Reservas de Hotel con Integración Niubiz

Un sistema completo de reservas de hotel desarrollado con Next.js que incluye integración con la pasarela de pagos Niubiz de Visa.

## 🚀 Características Principales

- ✅ **Sistema de Reservas Completo**: Gestión de habitaciones, huéspedes y reservas
- 💳 **Integración Niubiz**: Pasarela de pagos segura con Visa
- 🔐 **Autenticación de Huéspedes**: Sistema de login y registro
- 📱 **Diseño Responsivo**: Interfaz optimizada para móviles y desktop
- 🤖 **Chatbot Integrado**: Asistencia automatizada para usuarios
- 🎨 **UI/UX Moderna**: Interfaz limpia y fácil de usar

## 🛠️ Tecnologías Utilizadas

- **Frontend**: Next.js 15, React 19, CSS Modules
- **Backend**: Next.js API Routes, MySQL
- **Pagos**: Niubiz (Visa) API
- **Autenticación**: JWT, bcryptjs
- **Base de Datos**: MySQL2
- **Calidad de Código**: ESLint, Prettier, Husky
- **Testing**: Jest, Testing Library

## 📋 Requisitos Previos

- Node.js 18+ 
- MySQL 8+
- Cuenta de desarrollador Niubiz (sandbox)

## ⚙️ Instalación

1. **Clonar el repositorio**
   ```bash
   git clone <repository-url>
   cd hotel-reservas
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   
   Crear archivo `.env.local`:
   ```env
   # Base de datos
   DB_HOST=localhost
   DB_USER=tu_usuario
   DB_PASSWORD=tu_password
   DB_NAME=hotel_reservas
   
   # Niubiz (Sandbox)
   NIUBIZ_MERCHANT_ID=tu_merchant_id
   NIUBIZ_API_USER=tu_api_user
   NIUBIZ_API_PASSWORD=tu_api_password
   NEXT_PUBLIC_NIUBIZ_MERCHANT_ID=tu_merchant_id
   
   # JWT
   JWT_SECRET=tu_jwt_secret_muy_seguro
   
   # Chatbot (opcional)
   GROQ_API_KEY=tu_groq_api_key
   ```

4. **Configurar base de datos**
   ```bash
   # Ejecutar scripts SQL en tu base de datos MySQL
   # (Los scripts están en /database/)
   ```

5. **Ejecutar en desarrollo**
   ```bash
   npm run dev
   ```

## 💳 Configuración de Niubiz

### Credenciales de Sandbox

Para pruebas, utiliza las credenciales de sandbox proporcionadas por Niubiz:

```env
NIUBIZ_MERCHANT_ID=456879852
NIUBIZ_API_USER=integraciones@niubiz.com.pe
NIUBIZ_API_PASSWORD=_7z3@8fF
```

### Flujo de Pago

1. **Crear Sesión**: Se genera un session token con Niubiz
2. **Mostrar Formulario**: Se carga el formulario de pago de Niubiz
3. **Procesar Pago**: Se autoriza el pago y se actualiza la reserva
4. **Confirmación**: Se muestra el resultado del pago

### Tarjetas de Prueba

```
# Visa (Aprobada)
Número: 4500340090000016
CVV: 377
Fecha: 12/25

# Visa (Rechazada)
Número: 4500340090000024
CVV: 377
Fecha: 12/25
```

## 🏗️ Estructura del Proyecto

```
src/
├── components/          # Componentes reutilizables
├── context/            # Contextos de React
├── controller/         # Lógica de negocio
├── hooks/             # Hooks personalizados
├── models/            # Modelos de datos
├── pages/             # Páginas de Next.js
│   ├── api/           # API Routes
│   └── payment.jsx    # Página de pago
├── services/          # Servicios externos
├── styles/            # Estilos CSS
├── types/             # Tipos TypeScript
└── utils/             # Utilidades
```

## 🧪 Testing

```bash
# Ejecutar todos los tests
npm test

# Tests en modo watch
npm run test:watch

# Coverage
npm run test:coverage

# Tests específicos de Niubiz
npm run test:niubiz
```

## 📝 Scripts Disponibles

```bash
# Desarrollo
npm run dev              # Servidor de desarrollo
npm run build            # Build de producción
npm run start            # Servidor de producción

# Calidad de código
npm run lint             # Linting
npm run lint:fix         # Fix automático de linting
npm run format           # Formatear código
npm run type-check       # Verificar tipos TypeScript
npm run code:quality     # Ejecutar todas las verificaciones

# Testing
npm test                 # Ejecutar tests
npm run test:watch       # Tests en modo watch
npm run test:coverage    # Coverage de tests

# Niubiz
npm run validate:config  # Validar configuración Niubiz
npm run niubiz:health    # Health check de Niubiz
```

## 🔧 Mejoras de Calidad Implementadas

### 1. **Resolución de Errores de Hidratación**
- Migración de estilos inline a CSS Modules
- Eliminación de diferencias servidor/cliente
- Mejor manejo de estados de carga

### 2. **Hook Personalizado para Pagos**
- `useNiubizPayment`: Lógica centralizada de pagos
- Manejo de estados (loading, error, success)
- Reutilización de código

### 3. **Configuración de Desarrollo**
- **ESLint**: Reglas personalizadas para calidad de código
- **Prettier**: Formateo automático consistente
- **Husky**: Git hooks para calidad pre-commit
- **TypeScript**: Tipado para mejor desarrollo

### 4. **Estructura Mejorada**
- Separación clara de responsabilidades
- Componentes reutilizables
- Manejo centralizado de errores
- Logging detallado para debugging

## 🐛 Debugging

### Logs de Niubiz
Todos los procesos de pago incluyen logging detallado:

```javascript
// En la consola del navegador
console.log('Session token created:', sessionKey);
console.log('Payment completed:', params);

// En el servidor
console.log('Authorization data:', authData);
console.log('Niubiz response:', response.data);
```

### Herramientas de Desarrollo
- DevTools de React
- Network tab para requests a Niubiz
- Console logs detallados
- Error boundaries para captura de errores

## 🚀 Despliegue

### Variables de Entorno de Producción
```env
# Cambiar a URLs de producción
NIUBIZ_API_URL=https://api.vnforapps.com
# Usar credenciales reales de producción
```

### Consideraciones de Seguridad
- ✅ Credenciales en variables de entorno
- ✅ Validación de datos de entrada
- ✅ Sanitización de respuestas
- ✅ HTTPS obligatorio en producción
- ✅ Rate limiting en APIs

## 📞 Soporte

Para problemas con la integración de Niubiz:
- 📧 Email: integraciones@niubiz.com.pe
- 📱 Teléfono: +51 1 411-5000
- 📖 Documentación: [Portal de Desarrolladores Niubiz](https://desarrolladores.niubiz.com.pe/)

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -m 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

---

**Desarrollado con ❤️ para la industria hotelera**
