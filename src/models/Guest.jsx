import pool from '@/utils/db';
import bcrypt from 'bcryptjs';

const Guest = {
  async findByEmail(email) {
    try {
      const [rows] = await pool.query(
        `SELECT c.*, h.IDHuesped, h.nombres, h.apellidos 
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
        const [accountResult] = await connection.query(
          `INSERT INTO CuentaHuesped 
          (email, name, estado, provider, image, fechaRegistro) 
          VALUES (?, ?, TRUE, 'google', ?, NOW())`,
          [email, name, image]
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
  }
};

export default Guest;