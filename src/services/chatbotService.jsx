// src/services/chatbotService.js
import { Groq } from 'groq-sdk';
import pool from '@/utils/db';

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
    `;
  }

  async processMessage(message, conversationHistory = []) {
    try {
      const needsDatabase = await this.determineIfNeedsDatabase(message);
      
      let context = '';
      let sqlQuery = null;
      
      if (needsDatabase) {
        sqlQuery = await this.generateSQLQuery(message);
        console.log('SQL Query generada:', sqlQuery);
        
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
    
    Responde solo "SÍ" o "NO".
    
    Necesita base de datos si pregunta sobre:
    - Habitaciones disponibles, precios, tipos
    - Disponibilidad de fechas (fechas específicas, rangos de fechas)
    - Servicios del hotel, productos
    - Estados de habitaciones
    - Información específica sobre habitaciones
    - Consultas con fechas como "para mañana", "este fin de semana", "del 15 al 20"
    
    NO necesita base de datos si es:
    - Saludo general
    - Pregunta sobre políticas generales del hotel
    - Información de contacto básica
    - Conversación casual
    - Preguntas sobre cómo hacer reservas (proceso general)
    
    Mensaje del usuario: "${message}"
    
    Respuesta:`;

    const completion = await this.groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1,
      max_tokens: 10
    });

    return completion.choices[0]?.message?.content?.trim().toUpperCase() === 'SÍ';
  }

  async generateSQLQuery(message) {
    const prompt = `
    Eres un experto en SQL para un sistema de hotel. Genera UNA consulta SQL precisa basada en la pregunta del usuario.
    
    ${this.dbSchema}
    
    REGLAS IMPORTANTES:
    1. Genera SOLO la consulta SQL limpia, sin markdown, sin \`\`\`sql, sin explicaciones
    2. SOLO consultas SELECT permitidas
    3. Usa JOINs apropiados para obtener información completa
    4. Para habitaciones disponibles: JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado WHERE eh.NombreEstado = 'Disponible'
    5. Para verificar disponibilidad por fechas, SIEMPRE excluir habitaciones con estancias activas en el rango solicitado
    6. Siempre incluir información relevante como nombres, precios, descripciones
    7. Usar LIMIT 15 para evitar demasiados resultados
    8. Si la pregunta no puede responderse con SQL, responde: "NO_SQL_NEEDED"
    9. Para fechas, usar formato 'YYYY-MM-DD' o 'YYYY-MM-DD HH:MM:SS'
    10. NO incluir información sensible (usuarios, empleados, pagos específicos)
    11. Si el usuario menciona fechas específicas, SIEMPRE incluir la lógica de exclusión de habitaciones ocupadas
    
    EJEMPLOS DE CONSULTAS CORRECTAS:
    
    Para habitaciones disponibles sin fechas:
    SELECT h.IDHabitacion, h.NumeroHabitacion, th.NombreTipo, th.Descripcion, th.Capacidad, h.Precio FROM Habitacion h JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado WHERE eh.NombreEstado = 'Disponible' LIMIT 15
    
    Para habitaciones disponibles con fechas específicas:
    SELECT h.IDHabitacion, h.NumeroHabitacion, th.NombreTipo, th.Descripcion, th.Capacidad, h.Precio FROM Habitacion h JOIN TipoHabitacion th ON h.IDTipo = th.IDTipo JOIN EstadoHabitacion eh ON h.IDEstado = eh.IDEstado WHERE eh.NombreEstado = 'Disponible' AND h.IDHabitacion NOT IN (SELECT DISTINCT esh.IDHabitacion FROM EstanciaHabitacion esh JOIN Estancia e ON esh.IDEstancia = e.IDEstancia WHERE e.estado IN ('Reservada', 'Activa') AND ((e.fechEntrada <= 'FECHA_INICIO' AND e.fechSalida > 'FECHA_INICIO') OR (e.fechEntrada < 'FECHA_FIN' AND e.fechSalida >= 'FECHA_FIN') OR (e.fechEntrada >= 'FECHA_INICIO' AND e.fechEntrada < 'FECHA_FIN'))) LIMIT 15
    
    Para tipos de habitación:
    SELECT th.NombreTipo, th.Descripcion, th.Capacidad, MIN(h.Precio) as PrecioMinimo, MAX(h.Precio) as PrecioMaximo FROM TipoHabitacion th LEFT JOIN Habitacion h ON th.IDTipo = h.IDTipo GROUP BY th.IDTipo, th.NombreTipo, th.Descripcion, th.Capacidad
    
    Pregunta del usuario: "${message}"
    
    SQL:`;

    const completion = await this.groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1,
      max_tokens: 600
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
    const sensitive = ['Usuario', 'Empleado', 'Pago', 'clave', 'password'];
    const upperQuery = query.toUpperCase();
    
    if (dangerous.some(word => upperQuery.includes(word))) {
      return false;
    }
    
    if (sensitive.some(word => upperQuery.includes(word.toUpperCase()))) {
      return false;
    }
    
    if (!upperQuery.trim().startsWith('SELECT')) {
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
    
    const limitedData = data.slice(0, 10);
    
    const formattedData = limitedData.map(item => {
      return Object.entries(item)
        .map(([key, value]) => `${key}: ${value}`)
        .join(', ');
    }).join('\n');
    
    return `Datos relevantes de la base de datos:\n${formattedData}`;
  }

  async generateResponse(message, context, conversationHistory) {
    const historyText = conversationHistory
      .slice(-4)
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const prompt = `
    Eres HotelBot, el asistente virtual oficial del hotel. Responde de manera profesional, precisa y estructurada.

    INSTRUCCIONES:
    1. Usa un tono formal pero amable
    2. Solo proporciona información que exista en los datos de contexto
    3. Si no hay datos, indica claramente que no se encontró información
    4. Organiza la información en listas o puntos cuando sea apropiado
    5. Los precios siempre en soles (S/)
    6. No uses markdown (**texto**) ni formatos especiales
    7. Sé conciso pero completo (4-6 oraciones máximo)
    8. Para reservas, guía al usuario al sitio web oficial

    ${context ? `CONTEXTO ACTUAL:\n${context}` : 'NO hay datos disponibles en la base de datos para esta consulta'}

    ${historyText ? `HISTORIAL RECIENTE:\n${historyText}` : ''}

    Mensaje del usuario: "${message}"

    Respuesta estructurada y profesional:`;

    const completion = await this.groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 500
    });

    return this.cleanResponse(completion.choices[0]?.message?.content?.trim());
  }

  cleanResponse(response) {
    return response
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .replace(/`/g, '')
      .replace(/\[.*?\]\(.*?\)/g, '');
  }

  async getAvailableRooms(checkIn = null, checkOut = null) {
    let query = `
      SELECT 
        h.IDHabitacion,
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
      LIMIT 10
    `;

    if (checkIn && checkOut) {
      query = `
        SELECT 
          h.IDHabitacion,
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
        LIMIT 10
      `;
    }

    return await this.executeQuery(query);
  }

  async getRoomTypes() {
    const query = `
      SELECT 
        th.IDTipo,
        th.NombreTipo,
        th.Descripcion,
        th.Capacidad,
        MIN(h.Precio) as PrecioMinimo,
        MAX(h.Precio) as PrecioMaximo,
        COUNT(h.IDHabitacion) as CantidadHabitaciones
      FROM TipoHabitacion th
      LEFT JOIN Habitacion h ON th.IDTipo = h.IDTipo
      GROUP BY th.IDTipo, th.NombreTipo, th.Descripcion, th.Capacidad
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
      LIMIT 15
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
      LIMIT 15
    `;
    
    return await this.executeQuery(query);
  }
}

export default new ChatbotService();