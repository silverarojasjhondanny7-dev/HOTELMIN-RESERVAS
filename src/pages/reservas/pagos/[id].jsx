// src/pages/reservas/pagos/[id].jsx
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSpinner,
  faArrowLeft,
  faCreditCard,
  faMobileAlt,
  faCalendarAlt,
  faMoneyBillWave,
  faCheckCircle,
  faTimesCircle,
  faExclamationCircle,
  faClock
} from '@fortawesome/free-solid-svg-icons';
import Menu from '../../menu';
import styles from '@/styles/payment.module.css';

export default function PaymentHistory() {
  const router = useRouter();
  const { id } = router.query; // ID de la reserva
  
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reservationDetails, setReservationDetails] = useState(null);

  useEffect(() => {
    // Verificar autenticación y cargar datos cuando el ID esté disponible
    if (id) {
      checkAuth();
    }
  }, [id]);

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/guest-auth', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('No autenticado');
      }
      
      await fetchPayments();
      await fetchReservationDetails();
    } catch (err) {
      console.error('Error verificando autenticación:', err);
      router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
    }
  };

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/payments?reservationId=${id}`);
      const data = await response.json();
      
      if (data.success) {
        setPayments(data.payments);
      } else {
        setError('No se pudieron cargar los pagos');
      }
    } catch (err) {
      console.error('Error al cargar pagos:', err);
      setError('Error al cargar los pagos');
    } finally {
      setLoading(false);
    }
  };

  const fetchReservationDetails = async () => {
    try {
      const response = await fetch(`/api/reservations/${id}`);
      const data = await response.json();
      
      if (data.success) {
        setReservationDetails(data.reservation);
      }
    } catch (err) {
      console.error('Error al cargar detalles de la reserva:', err);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('es-PE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPaymentMethodIcon = (method) => {
    switch (method) {
      case 'culqi_card':
        return <FontAwesomeIcon icon={faCreditCard} />;
      case 'culqi_yape':
        return <FontAwesomeIcon icon={faMobileAlt} />;
      default:
        return <FontAwesomeIcon icon={faMoneyBillWave} />;
    }
  };

  const getPaymentMethodName = (method) => {
    switch (method) {
      case 'culqi_card':
        return 'Tarjeta de Crédito/Débito';
      case 'culqi_yape':
        return 'Yape';
      default:
        return 'Otro método';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <FontAwesomeIcon icon={faCheckCircle} className={styles.statusIconSuccess} />;
      case 'pending':
        return <FontAwesomeIcon icon={faClock} className={styles.statusIconPending} />;
      case 'failed':
        return <FontAwesomeIcon icon={faTimesCircle} className={styles.statusIconFailed} />;
      default:
        return <FontAwesomeIcon icon={faExclamationCircle} className={styles.statusIconUnknown} />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Completado';
      case 'pending':
        return 'Pendiente';
      case 'failed':
        return 'Fallido';
      default:
        return 'Desconocido';
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <Menu />
        <div className={styles.loadingContainer}>
          <FontAwesomeIcon icon={faSpinner} spin className={styles.spinner} />
          <span>Cargando historial de pagos...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Menu />
      
      <div className={styles.header}>
        <button onClick={() => router.back()} className={styles.backButton}>
          <FontAwesomeIcon icon={faArrowLeft} /> Volver
        </button>
        <h1>Historial de Pagos</h1>
      </div>

      {reservationDetails && (
        <div className={styles.reservationSummary}>
          <h2>Detalles de la Reserva</h2>
          <div className={styles.reservationDetails}>
            <div className={styles.reservationDetail}>
              <span className={styles.label}>Habitación:</span>
              <span className={styles.value}>{reservationDetails.NumeroHabitacion || 'N/A'}</span>
            </div>
            <div className={styles.reservationDetail}>
              <span className={styles.label}>Fechas:</span>
              <span className={styles.value}>
                <FontAwesomeIcon icon={faCalendarAlt} /> {' '}
                {new Date(reservationDetails.fechEntrada).toLocaleDateString()} - {' '}
                {new Date(reservationDetails.fechSalida).toLocaleDateString()}
              </span>
            </div>
            <div className={styles.reservationDetail}>
              <span className={styles.label}>Monto Total:</span>
              <span className={styles.value}>S/ {reservationDetails.montoTotal?.toFixed(2) || '0.00'}</span>
            </div>
            <div className={styles.reservationDetail}>
              <span className={styles.label}>Estado:</span>
              <span className={styles.value}>{reservationDetails.estado || 'Pendiente'}</span>
            </div>
          </div>
        </div>
      )}

      <div className={styles.paymentsContainer}>
        <h2>Pagos Realizados</h2>
        
        {error && (
          <div className={styles.errorMessage}>
            <FontAwesomeIcon icon={faExclamationCircle} /> {error}
          </div>
        )}

        {payments.length === 0 ? (
          <div className={styles.noPayments}>
            <p>No hay pagos registrados para esta reserva.</p>
          </div>
        ) : (
          <div className={styles.paymentsList}>
            {payments.map((payment) => (
              <div key={payment.IDPago} className={styles.paymentCard}>
                <div className={styles.paymentHeader}>
                  <div className={styles.paymentMethod}>
                    {getPaymentMethodIcon(payment.metodoPago)}
                    <span>{getPaymentMethodName(payment.metodoPago)}</span>
                  </div>
                  <div className={styles.paymentStatus}>
                    {getStatusIcon(payment.estadoPago)}
                    <span>{getStatusText(payment.estadoPago)}</span>
                  </div>
                </div>
                
                <div className={styles.paymentBody}>
                  <div className={styles.paymentDetail}>
                    <span className={styles.label}>Monto:</span>
                    <span className={styles.value}>S/ {payment.montoPago.toFixed(2)}</span>
                  </div>
                  <div className={styles.paymentDetail}>
                    <span className={styles.label}>Fecha:</span>
                    <span className={styles.value}>{formatDate(payment.fechaPago)}</span>
                  </div>
                  {payment.referenciaPago && (
                    <div className={styles.paymentDetail}>
                      <span className={styles.label}>Referencia:</span>
                      <span className={styles.value}>{payment.referenciaPago}</span>
                    </div>
                  )}
                </div>
                
                {payment.detallesPago && (
                  <div className={styles.paymentDetails}>
                    <details>
                      <summary>Ver detalles adicionales</summary>
                      <pre>
                        {(() => {
                          try {
                            // Intentar parsear como JSON
                            const parsed = JSON.parse(payment.detallesPago);
                            return JSON.stringify(parsed, null, 2);
                          } catch {
                            // Si no es JSON válido, mostrar como texto plano
                            return payment.detallesPago;
                          }
                        })()}
                      </pre>
                    </details>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}