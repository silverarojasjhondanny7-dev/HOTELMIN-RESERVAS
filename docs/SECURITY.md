# Guía de Seguridad y Configuración

## 🔒 Archivos Sensibles Protegidos

Este proyecto está configurado para proteger información sensible mediante `.gitignore`. Los siguientes tipos de archivos están excluidos del repositorio:

### Variables de Entorno
- `.env*` - Todas las variantes de archivos de entorno
- `config.local.js` - Configuraciones locales
- `config.local.json` - Configuraciones JSON locales

### Uploads y Contenido de Usuario
- `/public/uploads/*` - Archivos subidos por usuarios
- Se mantiene `.gitkeep` para preservar la estructura

### Archivos de Desarrollo
- `.vscode/`, `.idea/` - Configuraciones de IDE
- `*.log` - Archivos de log
- `*.tmp`, `*.temp` - Archivos temporales
- `.cache/` - Archivos de caché

### Certificados y Claves
- `*.pem`, `*.key`, `*.crt` - Certificados SSL
- `*.p12`, `*.pfx` - Archivos de certificado

### Bases de Datos Locales
- `*.sqlite`, `*.sqlite3`, `*.db` - Archivos de base de datos

## 🚀 Configuración para Nuevos Desarrolladores

1. **Copia el archivo de ejemplo:**
   ```bash
   cp .env.example .env.local
   ```

2. **Configura las variables necesarias:**
   - Base de datos MySQL
   - Claves de MercadoPago
   - Configuración de NextAuth
   - APIs externas (opcional)

3. **Verifica que tu `.env.local` no esté en git:**
   ```bash
   git status
   ```

## ⚠️ Antes de Hacer Commit

**Siempre verifica que no estés subiendo información sensible:**

```bash
# Verificar archivos a commitear
git status

# Verificar contenido específico
git diff --cached

# Verificar que no hay archivos .env
git ls-files | grep -E '\.env'
```

## 🔍 Variables de Entorno Requeridas

Consulta `.env.example` para la lista completa de variables necesarias:

- **DB_*** - Configuración de base de datos
- **MP_*** - MercadoPago para pagos
- **NEXTAUTH_*** - Autenticación
- **GOOGLE_*** - OAuth con Google
- **GROQ_API_KEY** - Chatbot (opcional)
- **APIPERU_API_TOKEN** - Búsqueda DNI (opcional)

## 🛡️ Buenas Prácticas

1. **Nunca hardcodees credenciales** en el código
2. **Usa variables de entorno** para toda configuración sensible
3. **Rota claves regularmente** en producción
4. **Usa diferentes claves** para desarrollo y producción
5. **Revisa commits** antes de push para evitar leaks

## 📞 Soporte

Si tienes dudas sobre la configuración de seguridad, consulta:
- Este documento
- El archivo `.env.example`
- La documentación en `/docs/PAYMENT_FLOW.md`