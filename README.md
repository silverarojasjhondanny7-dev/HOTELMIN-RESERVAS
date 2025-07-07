# 🏨 Sistema de Reservas de Hotel

Sistema completo de reservas hoteleras desarrollado con Next.js, que incluye gestión de habitaciones, reservas, pagos con MercadoPago y chatbot inteligente.

## 🚀 Características

- **Gestión de Reservas**: Sistema completo de reservas con calendario interactivo
- **Pagos Seguros**: Integración con MercadoPago para pagos con tarjeta
- **Autenticación**: Sistema de login con NextAuth.js y Google OAuth
- **Chatbot IA**: Asistente virtual powered by Groq AI
- **Panel de Usuario**: Gestión de perfil y historial de reservas
- **Responsive Design**: Interfaz optimizada para móviles y desktop
- **Base de Datos**: MySQL con modelos optimizados

## 🛠️ Tecnologías

- **Frontend**: Next.js 15, React 19, Tailwind CSS
- **Backend**: Next.js API Routes, MySQL2
- **Pagos**: MercadoPago SDK
- **Autenticación**: NextAuth.js
- **IA**: Groq SDK para chatbot
- **Estilos**: CSS Modules + Tailwind CSS
- **Icons**: FontAwesome + React Icons

## 📋 Requisitos Previos

- Node.js 18+ 
- MySQL 8.0+
- Cuenta de MercadoPago (para pagos)
- Cuenta de Google (para OAuth, opcional)

## 🔧 Instalación

1. **Clonar el repositorio**
```bash
git clone <url-del-repositorio>
cd hotel-reservas
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
cp .env.example .env.local
```

Edita `.env.local` con tus configuraciones:

```env
# Base de datos
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=hotel_reservas

# MercadoPago
NEXT_PUBLIC_MP_PUBLIC_KEY=TEST-tu-public-key
MP_ACCESS_TOKEN=TEST-tu-access-token

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=tu-secret-muy-seguro
```

4. **Configurar base de datos**

Ejecuta el script SQL en `sql/create_payment_table.sql` para crear las tablas necesarias.

5. **Verificar configuración de MercadoPago**
```bash
npm run verify-mp
```

6. **Ejecutar en desarrollo**
```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## 🏗️ Estructura del Proyecto

```
src/
├── components/          # Componentes reutilizables
│   ├── MercadoPagoCheckout.jsx
│   └── PaymentSelector.jsx
├── context/            # Contextos de React
│   └── GuestAuthContext.jsx
├── controller/         # Lógica de negocio
│   ├── paymentController.jsx
│   ├── reservationController.jsx
│   └── ...
├── models/            # Modelos de datos
│   ├── Guest.jsx
│   ├── Payment.jsx
│   └── ...
├── pages/             # Páginas y API routes
│   ├── api/           # Endpoints de la API
│   ├── reservas/      # Páginas de reservas
│   └── ...
├── services/          # Servicios externos
│   └── chatbotService.jsx
├── styles/            # Estilos CSS
└── utils/             # Utilidades
    └── db.jsx
```

## 💳 Configuración de MercadoPago

1. Crea una cuenta en [MercadoPago Developers](https://www.mercadopago.com.pe/developers/)
2. Obtén tus credenciales de prueba
3. Configura las variables de entorno:
   - `NEXT_PUBLIC_MP_PUBLIC_KEY`: Clave pública
   - `MP_ACCESS_TOKEN`: Token de acceso

## 🧪 Testing

Para probar pagos en modo desarrollo, usa las [tarjetas de prueba de MercadoPago](https://www.mercadopago.com.pe/developers/es/docs/checkout-bricks/additional-content/test-cards).

## 🚀 Despliegue en Producción

1. **Configurar variables de producción**
   - Cambiar credenciales de MercadoPago a producción
   - Configurar base de datos de producción
   - Establecer `NEXTAUTH_URL` con tu dominio

2. **Build del proyecto**
```bash
npm run build
npm start
```

3. **Verificar configuración**
```bash
npm run verify-mp
```

## 📝 Scripts Disponibles

- `npm run dev` - Servidor de desarrollo
- `npm run build` - Build de producción
- `npm run start` - Servidor de producción
- `npm run lint` - Linter de código
- `npm run verify-mp` - Verificar configuración de MercadoPago

## 🤝 Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🆘 Soporte

Si tienes problemas o preguntas:

1. Revisa la documentación
2. Verifica la configuración de variables de entorno
3. Ejecuta `npm run verify-mp` para verificar MercadoPago
4. Abre un issue en GitHub

---

**Desarrollado con ❤️ para la industria hotelera**
