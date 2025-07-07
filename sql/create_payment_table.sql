-- SQL para crear la tabla de pagos

CREATE TABLE IF NOT EXISTS pago (
  IDPago INT AUTO_INCREMENT PRIMARY KEY,
  IDEstancia INT NOT NULL,
  montoPago DECIMAL(10,2) NOT NULL,
  fechaPago TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (IDEstancia) REFERENCES Estancia(IDEstancia) ON DELETE CASCADE
);

-- Índices para mejorar el rendimiento
CREATE INDEX idx_pago_estancia ON pago(IDEstancia);