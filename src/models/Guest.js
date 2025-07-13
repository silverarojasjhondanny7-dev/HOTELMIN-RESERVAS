import pool from '@/utils/db.js';
import bcrypt from 'bcryptjs';

const Guest = {
  async findByEmail(email) {
    try {
      const [rows] = await pool.query(
        `SELECT c.*, h.IDHuesped, 
         COALESCE(h.nombres, 
           CASE 
             WHEN c.name IS NOT NULL AND c.name != '' THEN SUBSTRING_INDEX(c.name, ' ', 1)
             ELSE NULL 
           END
         ) as nombres,
         COALESCE(h.apellidos, 
           CASE 
             WHEN c.name IS NOT NULL AND c.name != '' THEN TRIM(SUBSTRING(c.name, LOCATE(' ', c.name) + 1))
             ELSE NULL 
           END
         ) as apellidos
        FROM CuentaHuesped c
        LEFT JOIN Huesped h ON c.IDCuenta = h.IDCuenta
        WHERE c.email = ?`,
        [email]
      );
      return rows[0];
    } catch (error) {
      console.error('Error al buscar huésped por email:', error);
      throw error;
    }
  },

  async findOrCreateFromOAuth({ email, name, image }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      let guest = await this.findByEmail(email);

      if (!guest) {
        // Generar una contraseña aleatoria para cumplir con la restricción de la base de datos
        const randomPassword = Math.random().toString(36).slice(-10);
        const hashedPassword = await bcrypt.hash(randomPassword, 10);
        
        const [accountResult] = await connection.query(
          `INSERT INTO CuentaHuesped 
          (email, name, password, estado, provider, image, fechaRegistro) 
          VALUES (?, ?, ?, TRUE, 'google', ?, NOW())`,
          [email, name, hashedPassword, image]
        );

        guest = {
          IDCuenta: accountResult.insertId,
          email,
          name,
          image,
          provider: 'google'
        };
      }

      await connection.commit();
      return guest;
    } catch (error) {
      await connection.rollback();
      console.error('Error en findOrCreateFromOAuth:', error);
      throw error;
    } finally {
      connection.release();
    }
  },

  async emailExists(email) {
    try {
      const [rows] = await pool.query(
        'SELECT 1 FROM CuentaHuesped WHERE email = ? LIMIT 1',
        [email]
      );
      return rows.length > 0;
    } catch (error) {
      console.error('Error al verificar email:', error);
      throw error;
    }
  },

  async documentExists(IDHuesped) {
    try {
      const [rows] = await pool.query(
        'SELECT 1 FROM Huesped WHERE IDHuesped = ? LIMIT 1',
        [IDHuesped]
      );
      return rows.length > 0;
    } catch (error) {
      console.error('Error al verificar documento:', error);
      throw error;
    }
  },

  async create({ email, password, nombres, apellidos, tipoDocumento, IDHuesped, procedencia }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const emailExists = await this.emailExists(email);
      if (emailExists) {
        throw { code: 'ER_DUP_ENTRY', message: 'El email ya está registrado' };
      }

      const docExists = await this.documentExists(IDHuesped);
      if (docExists) {
        throw { code: 'ER_DUP_DOCUMENT', message: 'El número de documento ya está registrado' };
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const [accountResult] = await connection.query(
        'INSERT INTO CuentaHuesped (email, password, estado) VALUES (?, ?, TRUE)',
        [email, hashedPassword]
      );

      await connection.query(
        `INSERT INTO Huesped 
        (IDHuesped, tipoDocumento, nombres, apellidos, procedencia, IDCuenta) 
        VALUES (?, ?, ?, ?, ?, ?)`,
        [IDHuesped, tipoDocumento, nombres, apellidos, procedencia || 'No especificado', accountResult.insertId]
      );

      await connection.commit();
      
      return { 
        IDCuenta: accountResult.insertId,
        IDHuesped,
        email,
        nombres,
        apellidos
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error al crear cuenta de huésped:', error);
      throw error;
    } finally {
      connection.release();
    }
  },

  // Método para actualizar solo la información de CuentaHuesped (usuarios web)
  async updateWebUserProfile({ IDCuenta, nombres, apellidos, telefono, procedencia }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Actualizar solo la tabla CuentaHuesped con información básica
      await connection.query(
        `UPDATE CuentaHuesped SET 
         name = ?
         WHERE IDCuenta = ?`,
        [`${nombres} ${apellidos}`, IDCuenta]
      );

      // Agregar campos adicionales a CuentaHuesped si no existen
      // Primero verificamos si las columnas existen
      try {
        await connection.query(
          `UPDATE CuentaHuesped SET 
           telefono = ?, procedencia = ?, nombres = ?, apellidos = ?
           WHERE IDCuenta = ?`,
          [telefono, procedencia, nombres, apellidos, IDCuenta]
        );
      } catch (columnError) {
        // Si las columnas no existen, las agregamos
        if (columnError.code === 'ER_BAD_FIELD_ERROR') {
          await connection.query(
            'ALTER TABLE CuentaHuesped ADD COLUMN telefono VARCHAR(15) AFTER name'
          );
          await connection.query(
            'ALTER TABLE CuentaHuesped ADD COLUMN procedencia VARCHAR(100) AFTER telefono'
          );
          await connection.query(
            'ALTER TABLE CuentaHuesped ADD COLUMN nombres VARCHAR(50) AFTER procedencia'
          );
          await connection.query(
            'ALTER TABLE CuentaHuesped ADD COLUMN apellidos VARCHAR(50) AFTER nombres'
          );
          
          // Intentar la actualización nuevamente
          await connection.query(
            `UPDATE CuentaHuesped SET 
             telefono = ?, procedencia = ?, nombres = ?, apellidos = ?
             WHERE IDCuenta = ?`,
            [telefono, procedencia, nombres, apellidos, IDCuenta]
          );
        } else {
          throw columnError;
        }
      }

      await connection.commit();
      
      // Retornar los datos actualizados
      const [result] = await connection.query(
        'SELECT * FROM CuentaHuesped WHERE IDCuenta = ?',
        [IDCuenta]
      );
      
      return {
        IDCuenta: result[0].IDCuenta,
        email: result[0].email,
        name: result[0].name,
        nombres: nombres,
        apellidos: apellidos,
        telefono: result[0].telefono,
        procedencia: result[0].procedencia,
        provider: result[0].provider,
        image: result[0].image
      };
    } catch (error) {
      await connection.rollback();
      console.error('Error al actualizar perfil web:', error);
      throw error;
    } finally {
      connection.release();
    }
  },

  // Método para crear registro en Huesped solo cuando sea necesario (check-in físico)
  async createPhysicalGuestRecord({ IDCuenta, nombres, apellidos, tipoDocumento, IDHuesped, procedencia }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Verificar si el documento ya existe
      const [existingDoc] = await connection.query(
        'SELECT IDCuenta FROM Huesped WHERE IDHuesped = ?',
        [IDHuesped]
      );
      
      if (existingDoc.length > 0) {
        throw { code: 'ER_DUP_DOCUMENT', message: 'El número de documento ya está registrado' };
      }

      // Crear registro en Huesped
      await connection.query(
        `INSERT INTO Huesped 
        (IDHuesped, tipoDocumento, nombres, apellidos, procedencia, IDCuenta) 
        VALUES (?, ?, ?, ?, ?, ?)`,
        [IDHuesped, tipoDocumento, nombres, apellidos, procedencia || 'No especificado', IDCuenta]
      );

      await connection.commit();
      
      // Retornar los datos actualizados
      const [emailResult] = await connection.query('SELECT email FROM CuentaHuesped WHERE IDCuenta = ?', [IDCuenta]);
      return await this.findByEmail(emailResult[0].email);
    } catch (error) {
      await connection.rollback();
      console.error('Error al crear registro físico de huésped:', error);
      throw error;
    } finally {
      connection.release();
    }
  }
};

export default Guest;