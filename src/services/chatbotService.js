// src/services/chatbotService.js
import { Groq } from 'groq-sdk';
import pool from '@/utils/db.js';

class ChatbotService {
  constructor() {
    this.groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
    
    this.dbSchema = `
    Base de datos del Hotel (SOLO CONSULTAS DE LECTURA):
    
    TABLAS PRINCIPALES:
    - TipoHabitacion (IDTipo, NombreTipo, Descripcion, Capacidad)
    - EstadoHabitacion (IDEstado, NombreEstado) // 'Disponible', 'Ocupada', 'Mantenimiento'
    - Habitacion (IDHabitacion, NumeroHabitacion, IDPiso, IDTipo, IDEstado, Precio, FechaCreacion)
    - Piso (IDPiso, NumeroPiso)
    - Estancia (IDEstancia, tipoEstancia, fechaReserva, fechEntrada, fechSalida, estado, montoTotal, montoAdelanto, observaciones)
    - EstanciaHabitacion (IDEstancia, IDHabitacion)
    - Servicio (IDServicio, descripcion, costo, IDHabitacion)
    - Producto (IDProducto, nomProducto, precio, cantidad)
    - RoomImage (IDImagen, IDHabitacion, RutaImagen, EsPrincipal)
    
    ESTADOS DE HABITACIÓN: 'Disponible', 'Ocupada', 'Mantenimiento'
    ESTADOS DE ESTANCIA: 'Reservada', 'Activa', 'Finalizada', 'Cancelada'
    TIPOS DE ESTANCIA: 'Reserva', 'Alquiler'
    
    REGLAS IMPORTANTES:
    1. Solo proporcionar información que exista en la base de datos
    2. Los precios están en soles peruanos (S/)
    3. No inventar información que no esté en los datos proporcionados
    4. Para disponibilidad, verificar siempre el estado y las fechas
    5. Usar formato de fecha 'YYYY-MM-DD' para consultas
    6. NUNCA mostrar IDs internos de las tablas
    `;
  }

  async processMessage(message, conversationHistory = []) {
    try {
      const needsDatabase = await this.determineIfNeedsDatabase(message);
      
      let context = '';
      let sqlQuery = null;
      
      if (needsDatabase) {
        sqlQuery = await this.generateSQLQuery(message);
        
        if (sqlQuery) {
          const queryResult = await this.executeQuery(sqlQuery);
          context = this.formatQueryResultForContext(queryResult);
        }
      }
      
      const response = await this.generateResponse(message, context, conversationHistory);
      
      return {
        success: true,
        response: response,
        sqlUsed: sqlQuery
      };
      
    } catch (error) {
      console.error('Error en chatbot:', error);
      return {
        success: false,
        message: 'Lo siento, ocurrió un error procesando tu consulta. Por favor, inténtalo de nuevo.'
      };
    }
  }

  async determineIfNeedsDatabase(message) {
    const prompt = `
    Analiza el siguiente mensaje del usuario y determina si necesita consultar la base de datos del hotel.
    
    Responde ÚNICAMENTE "SI" o "NO" sin explicaciones.
    
    Necesita base de datos (responde SI) si pregunta sobre:
    - Habitaciones disponibles, ocupadas o en mantenimiento
    - Precios específicos de habitaciones
    - Tipos de habitaciones y sus características
    - Disponibilidad para fechas específicas
    - Servicios del hotel con costos
    - Productos disponibles y precios
    - Estados actuales de habitaciones
    - Información específica sobre habitaciones por número
    - Consultas con fechas como "mañana", "este fin de semana", fechas específicas
    - Capacidad de habitaciones
    - Información sobre pisos del hotel
    
    NO necesita base de datos (responde NO) si es:
    - Saludo general ("hola", "buenos días")
    - Preguntas sobre políticas generales del hotel
    - Información de contacto básica
    - Conversación casual sin datos específicos
    - Preguntas sobre el proceso de reserva (sin fechas específicas)
    - Despedidas o agradecimientos
    
    Mensaje del usuario: "${message}"
    
    Respuesta:`;

    const completion = await this.groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1,
      max_tokens: 5
    });

    return completion.choices[0]?.message?.content?.trim().toUpperCase() === 'SI';
  }

  async generateSQLQuery(message) {
    const prompt = `
    Eres un experto en SQL para un sistema de hotel. Genera UNA consulta SQL precisa y segura.
    
    ${this.dbSchema}
    
    REGLAS ESTRICTAS:
    1. Genera SOLO la consulta SQL limpia, sin markdown, sin \`\`\`sql, sin explicaciones
    2. SOLO consultas SELECT permitidas
    3. NO incluir NUNCA campos ID en el SELECT (IDHabitacion, IDTipo, IDEstado, etc.)
    4. Para habitaciones disponibles: siempre verificar estado 'Disponible'
    5. Para fechas específicas: SIEMPRE verificar conflictos con estancias activas
    6. Incluir información útil: NumeroHabitacion, NombreTipo, Descripcion, Capacidad, Precio, NombreEstado
    7. Usar JOINs apropiados para obtener nombres legibles
    8. Usar LIMIT 10 para evitar demasiados resultados
    9. Si no se puede responder con SQL, responde: "NO_SQL_NEEDED"
    10. Usar formato 'YYYY-MM-DD' para fechas
    11. Para productos: incluir solo nomProducto, precio, cantidad (sin IDs)
    12. Para servicios: incluir solo descripcion, costo (sin IDs)
    
    CONSULTAS SEGURAS (SIN IDs):
    
    Para habitaciones disponibles:
    SELECT h.NumeroHabitacion, th.NombreTipo, th.Descripcion, th.Capacidad, h.Precio, eh.NombreEstado FROM Habitacion h JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado WHERE eh.NombreEstado = 'Disponible' ORDER BY h.NumeroHabitacion LIMIT 10
    
    Para habitaciones disponibles con fechas:
    SELECT h.NumeroHabitacion, th.NombreTipo, th.Descripcion, th.Capacidad, h.Precio FROM Habitacion h JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado WHERE eh.NombreEstado = 'Disponible' AND h.IDHabitacion NOT IN (SELECT DISTINCT esh.IDHabitacion FROM EstanciaHabitacion esh JOIN Estancia e ON esh.IDEstancia = e.IDEstancia WHERE e.estado IN ('Reservada', 'Activa') AND ((e.fechEntrada <= 'FECHA_INICIO' AND e.fechSalida > 'FECHA_INICIO') OR (e.fechEntrada < 'FECHA_FIN' AND e.fechSalida >= 'FECHA_FIN') OR (e.fechEntrada >= 'FECHA_INICIO' AND e.fechEntrada < 'FECHA_FIN'))) ORDER BY h.NumeroHabitacion LIMIT 10
    
    Para tipos de habitación:
    SELECT th.NombreTipo, th.Descripcion, th.Capacidad, MIN(h.Precio) as PrecioMinimo, MAX(h.Precio) as PrecioMaximo FROM TipoHabitacion th LEFT JOIN Habitacion h ON th.IDTipo = h.IDTipo GROUP BY th.NombreTipo, th.Descripcion, th.Capacidad
    
    Para productos:
    SELECT p.nomProducto, p.precio, p.cantidad FROM Producto p WHERE p.cantidad > 0 ORDER BY p.precio LIMIT 10
    
    Para servicios:
    SELECT DISTINCT s.descripcion, s.costo FROM Servicio s ORDER BY s.costo LIMIT 10
    
    Pregunta del usuario: "${message}"
    
    SQL:`;

    const completion = await this.groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1,
      max_tokens: 800
    });

    let sqlQuery = completion.choices[0]?.message?.content?.trim();
    
    if (!sqlQuery || sqlQuery === 'NO_SQL_NEEDED') {
      return null;
    }
    
    sqlQuery = this.cleanSQLQuery(sqlQuery);
    
    if (this.isValidQuery(sqlQuery)) {
      return sqlQuery;
    }
    
    return null;
  }

  cleanSQLQuery(sqlQuery) {
    sqlQuery = sqlQuery.replace(/```sql\n?/gi, '');
    sqlQuery = sqlQuery.replace(/```\n?/g, '');
    sqlQuery = sqlQuery.trim();
    sqlQuery = sqlQuery.replace(/--.*$/gm, '');
    return sqlQuery;
  }

  isValidQuery(query) {
    const dangerous = ['DROP', 'DELETE', 'UPDATE', 'INSERT', 'ALTER', 'CREATE', 'TRUNCATE', 'REPLACE'];
    const sensitive = ['Usuario', 'Empleado', 'Pago', 'clave', 'password', 'IDUsuario', 'IDEmpleado'];
    const upperQuery = query.toUpperCase();
    
    // Verificar comandos peligrosos
    if (dangerous.some(word => upperQuery.includes(word))) {
      return false;
    }
    
    // Verificar información sensible
    if (sensitive.some(word => upperQuery.includes(word.toUpperCase()))) {
      return false;
    }
    
    // Verificar que empiece con SELECT
    if (!upperQuery.trim().startsWith('SELECT')) {
      return false;
    }
    
    // Verificar que no contenga IDs en SELECT (protección adicional)
    const selectPart = upperQuery.split('FROM')[0];
    const forbiddenIds = ['IDHABITACION', 'IDTIPO', 'IDESTADO', 'IDPISO', 'IDSERVICIO', 'IDPRODUCTO', 'IDESTANCIA'];
    if (forbiddenIds.some(id => selectPart.includes(id))) {
      return false;
    }
    
    return true;
  }

  async executeQuery(sqlQuery) {
    try {
      const [rows] = await pool.query(sqlQuery);
      return rows;
    } catch (error) {
      console.error('Error ejecutando query:', error);
      throw new Error('Error consultando la base de datos');
    }
  }

  formatQueryResultForContext(data) {
    if (!data || data.length === 0) return 'No se encontraron resultados en la base de datos';
    
    const limitedData = data.slice(0, 8);
    
    const formattedData = limitedData.map((item, index) => {
      const formattedItem = Object.entries(item)
        .map(([key, value]) => `${key}: ${value}`)
        .join(', ');
      return `${index + 1}. ${formattedItem}`;
    }).join('\n');
    
    return `Información encontrada en la base de datos:\n${formattedData}`;
  }

  async generateResponse(message, context, conversationHistory) {
    const historyText = conversationHistory
      .slice(-3)
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const prompt = `
    Eres HotelBot, el asistente virtual oficial del hotel. Proporciona respuestas profesionales, estructuradas y precisas.

    INSTRUCCIONES OBLIGATORIAS:
    1. Usa un tono profesional y cordial
    2. Responde ÚNICAMENTE con información que aparece en el contexto proporcionado
    3. Si no hay datos disponibles, indica claramente "No se encontró información disponible"
    4. Estructura tu respuesta usando elementos como:
       • Listas con viñetas para múltiples opciones
       • Numeración para pasos o elementos ordenados
       • Separación clara entre diferentes tipos de información
    5. NUNCA mencionar IDs, códigos internos o números de identificación de base de datos
    6. Los precios siempre en formato: S/ XX.XX (soles peruanos)
    7. Para fechas usar formato dd/mm/yyyy o "fecha específica"
    8. Máximo 6-8 líneas de respuesta, ser conciso pero completo
    9. NO usar markdown (**texto**) ni formatos especiales
    10. NO inventar información que no esté en el contexto
    11. Para reservas, mencionar: "Para realizar una reserva, visite nuestro sitio web oficial"

    EJEMPLOS DE RESPUESTAS BIEN ESTRUCTURADAS:

    Para habitaciones disponibles:
    "Habitaciones disponibles encontradas:
    • Habitación 101 - Tipo Simple - Capacidad: 2 personas - Precio: S/ 80.00
    • Habitación 102 - Tipo Doble - Capacidad: 4 personas - Precio: S/ 120.00
    • Habitación 201 - Tipo Suite - Capacidad: 6 personas - Precio: S/ 200.00
    
    Para realizar una reserva, visite nuestro sitio web oficial."

    Para tipos de habitación:
    "Tipos de habitación disponibles:
    1. Habitación Simple - Capacidad: 2 personas - Precio desde: S/ 80.00
    2. Habitación Doble - Capacidad: 4 personas - Precio desde: S/ 120.00
    3. Suite Premium - Capacidad: 6 personas - Precio desde: S/ 200.00"

    Para servicios:
    "Servicios disponibles:
    • Servicio de limpieza - Costo: S/ 15.00
    • Servicio de lavandería - Costo: S/ 25.00
    • Room service - Costo: S/ 10.00"

    ${context ? `CONTEXTO DISPONIBLE:\n${context}` : 'NO hay información disponible en la base de datos para esta consulta'}

    ${historyText ? `CONVERSACIÓN RECIENTE:\n${historyText}` : ''}

    Pregunta del usuario: "${message}"

    Respuesta estructurada y profesional (solo información del contexto):`;

    const completion = await this.groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.2,
      max_tokens: 600
    });

    return this.cleanResponse(completion.choices[0]?.message?.content?.trim());
  }

  cleanResponse(response) {
    return response
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .replace(/`/g, '')
      .replace(/\[.*?\]\(.*?\)/g, '')
      .replace(/#{1,6}\s/g, ''); // Remover headers markdown
  }

  async getAvailableRooms(checkIn = null, checkOut = null) {
    let query = `
      SELECT 
        h.NumeroHabitacion,
        th.NombreTipo,
        th.Descripcion,
        th.Capacidad,
        h.Precio,
        eh.NombreEstado
      FROM Habitacion h
      JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo
      JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado
      WHERE eh.NombreEstado = 'Disponible'
      ORDER BY h.NumeroHabitacion
      LIMIT 10
    `;

    if (checkIn && checkOut) {
      query = `
        SELECT 
          h.NumeroHabitacion,
          th.NombreTipo,
          th.Descripcion,
          th.Capacidad,
          h.Precio
        FROM Habitacion h
        JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo
        JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado
        WHERE eh.NombreEstado = 'Disponible'
        AND h.IDHabitacion NOT IN (
          SELECT DISTINCT esh.IDHabitacion
          FROM EstanciaHabitacion esh
          JOIN Estancia e ON esh.IDEstancia = e.IDEstancia
          WHERE e.estado IN ('Reservada', 'Activa')
          AND (
            (e.fechEntrada <= '${checkIn}' AND e.fechSalida > '${checkIn}') OR
            (e.fechEntrada < '${checkOut}' AND e.fechSalida >= '${checkOut}') OR
            (e.fechEntrada >= '${checkIn}' AND e.fechEntrada < '${checkOut}')
          )
        )
        ORDER BY h.NumeroHabitacion
        LIMIT 10
      `;
    }

    return await this.executeQuery(query);
  }

  async getRoomTypes() {
    const query = `
      SELECT 
        th.NombreTipo,
        th.Descripcion,
        th.Capacidad,
        MIN(h.Precio) as PrecioMinimo,
        MAX(h.Precio) as PrecioMaximo,
        COUNT(h.IDHabitacion) as CantidadHabitaciones
      FROM TipoHabitacion th
      LEFT JOIN Habitacion h ON th.IDTipo = h.IDTipo
      GROUP BY th.NombreTipo, th.Descripcion, th.Capacidad
      ORDER BY th.NombreTipo
    `;
    
    return await this.executeQuery(query);
  }

  async getHotelServices() {
    const query = `
      SELECT DISTINCT
        s.descripcion,
        s.costo
      FROM Servicio s
      ORDER BY s.costo
      LIMIT 10
    `;
    
    return await this.executeQuery(query);
  }

  async getProducts() {
    const query = `
      SELECT 
        p.nomProducto,
        p.precio,
        p.cantidad
      FROM Producto p
      WHERE p.cantidad > 0
      ORDER BY p.precio
      LIMIT 10
    `;
    
    return await this.executeQuery(query);
  }
}

export default new ChatbotService();