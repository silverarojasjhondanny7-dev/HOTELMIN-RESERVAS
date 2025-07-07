// src/components/PaymentSelector.jsx
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCreditCard,
  faWallet,
  faArrowLeft,
  faHotel,
  faCheckCircle,
  faTimesCircle
} from '@fortawesome/free-solid-svg-icons';
import MercadoPagoCheckout from './MercadoPagoCheckout';
import PaymentModal from './PaymentModal';
import styles from '@/styles/payment.module.css';
import { useRouter } from 'next/router';

const PaymentSelector = ({ 
  amount, 
  reservationData, 
  onPaymentComplete, 
  customerEmail = 'test@test.com' 
}) => {
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reservationId, setReservationId] = useState(null);
  const router = useRouter();

  const handlePaymentSuccess = async (paymentData) => {
    console.log('Pago exitoso:', paymentData);
    
    try {
      // Crear la reserva solo después del pago exitoso con tarjeta
      const newReservationId = await createReservation();
      
      // Crear el registro de pago en la base de datos
      const paymentResponse = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reservationId: newReservationId,
          paymentMethod: `mercadopago_${paymentData.payment_method_id}`,
          status: paymentData.status,
          amount,
          transactionId: paymentData.id.toString(),
          paymentData: paymentData
        })
      });
      
      const paymentResult = await paymentResponse.json();
      
      if (!paymentResult.success) {
        console.warn('Error al registrar el pago en BD:', paymentResult.message);
      }
      
      // Personalizar mensaje según el método de pago
      let successMessage = '¡Tu pago ha sido procesado exitosamente! Tu reserva está confirmada y activa. Recibirás un email de confirmación en breve.';
      let successTitle = '¡Reserva Confirmada!';
      
      setPaymentResult({
        success: true,
        data: { ...paymentData, reservationId: newReservationId },
        message: successMessage,
        title: successTitle,
        paymentType: 'online'
      });
      
      if (onPaymentComplete) {
        onPaymentComplete({ ...paymentData, reservationId: newReservationId });
      }
    } catch (err) {
      console.error('Error al crear reserva después del pago:', err);
      setPaymentResult({
        success: false,
        message: 'El pago fue exitoso pero hubo un error al crear la reserva. Por favor contacte al hotel.'
      });
    }
  };

  const handlePaymentError = (errorMessage) => {
    console.error('Error en el pago:', errorMessage);
    setError(errorMessage);
    setPaymentResult({
      success: false,
      message: errorMessage
    });
  };
  
  const createReservation = async () => {
    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(reservationData)
      });

      const data = await response.json();

      if (data.success) {
        setReservationId(data.reservationId);
        return data.reservationId;
      } else {
        throw new Error(data.message || 'Error al crear la reserva');
      }
    } catch (err) {
      throw new Error('Error de conexión al crear la reserva');
    }
  };

  const handlePayAtHotel = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Primero crear la reserva
      const newReservationId = await createReservation();
      
      // Luego crear el registro de pago
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reservationId: newReservationId,
          paymentMethod: 'hotel_payment',
          status: 'pending',
          amount,
          transactionId: `HOTEL_${Date.now()}`,
          paymentData: { 
            type: 'hotel_payment', 
            message: 'El cliente pagará en el hotel',
            amount: amount,
            reservationId: newReservationId
          }
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setPaymentResult({
          success: true,
          data: {
            id: data.paymentId,
            status: 'pending',
            payment_method_id: 'hotel_payment',
            transaction_amount: amount
          },
          message: '¡Tu reserva ha sido confirmada! Podrás realizar el pago directamente en el hotel al momento del check-in. Te esperamos.',
          title: '¡Reserva Confirmada!',
          paymentType: 'hotel'
        });
        
        if (onPaymentComplete) {
          onPaymentComplete({
            id: data.paymentId,
            status: 'pending',
            payment_method_id: 'hotel_payment'
          });
        }
      } else {
        setError(data.message || 'Error al procesar la reserva');
      }
    } catch (err) {
      console.error('Error al procesar pago en hotel:', err);
      setError(err.message || 'Error de conexión. Por favor, intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setSelectedMethod(null);
    setPaymentResult(null);
    setError(null);
  };

  const handleNewPayment = () => {
    setSelectedMethod(null);
    setPaymentResult(null);
    setError(null);
  };

  // Modal de resultado del pago
  if (paymentResult) {
    return (
      <PaymentModal
        isOpen={!!paymentResult}
        onClose={() => setPaymentResult(null)}
        paymentResult={paymentResult}
        onViewReservations={() => router.push('/mis-reservas')}
      />
    );
  }

  // Pantalla de pago con tarjeta
  if (selectedMethod === 'card') {
    return (
      <div className={styles.paymentMethodContainer}>
        <div className={styles.paymentHeader}>
          <button 
            className={styles.backButton}
            onClick={handleBack}
          >
            <FontAwesomeIcon icon={faArrowLeft} /> Volver
          </button>
          <h2>Pago con Tarjeta</h2>
        </div>
        
        {/* Detalle de la reserva */}
        <div className={styles.reservationDetail}>
          <h3>Detalle de la Reserva</h3>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Habitación:</span>
            <span className={styles.detailValue}>{reservationData?.roomType || 'Habitación Estándar'}</span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Check-in:</span>
            <span className={styles.detailValue}>{reservationData?.checkIn || 'No especificado'}</span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Check-out:</span>
            <span className={styles.detailValue}>{reservationData?.checkOut || 'No especificado'}</span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Huéspedes:</span>
            <span className={styles.detailValue}>{reservationData?.guests || 1} persona(s)</span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Total:</span>
            <span className={styles.detailValue}>S/ {amount.toFixed(2)}</span>
          </div>
        </div>
        
        <MercadoPagoCheckout 
          amount={amount} 
          customerEmail={customerEmail}
          onSuccess={handlePaymentSuccess}
          onError={handlePaymentError}
          onReady={() => console.log('MercadoPago Checkout listo')}
        />
      </div>
    );
  }

  // Pantalla de sub-opciones de tarjeta (crédito/débito)
  if (selectedMethod === 'card-options') {
    return (
      <div className={styles.paymentSelectorContainer}>
        <div className={styles.paymentCard}>
          <div className={styles.cardHeader}>
            <button 
              className={styles.backButton}
              onClick={handleBack}
            >
              <FontAwesomeIcon icon={faArrowLeft} /> Volver
            </button>
            <h2>Pago con Tarjeta</h2>
          </div>
          
          <div className={styles.paymentSummary}>
            <div className={styles.summaryContent}>
              <h3>Pago Seguro</h3>
              <div className={styles.amountDisplay}>
                <span className={styles.currency}>S/</span>
                <span className={styles.amount}>{amount.toFixed(2)}</span>
              </div>
            </div>
          </div>
        
        {error && (
          <div className={styles.errorMessage}>
            <FontAwesomeIcon icon={faTimesCircle} className={styles.errorIcon} />
            <p>{error}</p>
            <button 
              className={styles.dismissError}
              onClick={() => setError(null)}
            >
              Cerrar
            </button>
          </div>
        )}
          
          <div className={styles.paymentMethodsTitle}>
            <h3>Medios de pago</h3>
          </div>
          
          <div className={styles.paymentOptions}>
            <div className={styles.paymentOption} onClick={() => setSelectedMethod('card')}>
              <div className={styles.optionIcon}>
                <FontAwesomeIcon icon={faCreditCard} />
              </div>
              <div className={styles.optionText}>
                <span className={styles.optionTitle}>Tarjeta de crédito</span>
                <span className={styles.optionSubtitle}>Cuotas sin interés</span>
              </div>
            </div>
            
            <div className={styles.paymentOption} onClick={() => setSelectedMethod('card')}>
              <div className={styles.optionIcon}>
                <FontAwesomeIcon icon={faCreditCard} />
              </div>
              <div className={styles.optionText}>
                <span className={styles.optionTitle}>Tarjeta de débito</span>
              </div>
            </div>
          </div>
          
          <button className={styles.payButton} onClick={() => setSelectedMethod('card')} disabled={loading}>
            <FontAwesomeIcon icon={faWallet} /> Pagar
          </button>
        </div>
        
        {loading && (
          <div className={styles.loadingIndicator}>
            <div className={styles.spinner}></div>
            <p>Procesando su solicitud...</p>
          </div>
        )}
        
        <div className={styles.securityInfo}>
          <div className={styles.securityBadge}>
            <FontAwesomeIcon icon={faCheckCircle} className={styles.securityIcon} />
            <div>
              <p><strong>Pago 100% Seguro</strong></p>
              <p>Protegido por MercadoPago</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla principal de selección de método de pago
  return (
    <div className={styles.paymentSelectorContainer}>
      <div className={styles.paymentCard}>
        <div className={styles.cardHeader}>
          <h2>Confirmar Reserva</h2>
        </div>
        
        <div className={styles.paymentSummary}>
          <div className={styles.summaryContent}>
            <h3>Total a Pagar</h3>
            <div className={styles.amountDisplay}>
              <span className={styles.currency}>S/</span>
              <span className={styles.amount}>{amount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      
      {error && (
        <div className={styles.errorMessage}>
          <FontAwesomeIcon icon={faTimesCircle} className={styles.errorIcon} />
          <p>{error}</p>
          <button 
            className={styles.dismissError}
            onClick={() => setError(null)}
          >
            Cerrar
          </button>
        </div>
      )}
        
        <div className={styles.paymentMethodsTitle}>
          <h3>Selecciona tu método de pago</h3>
        </div>
        
        <div className={styles.paymentOptions}>
          <div className={styles.paymentOption} onClick={() => setSelectedMethod('card-options')}>
            <div className={styles.optionIcon}>
              <FontAwesomeIcon icon={faCreditCard} />
            </div>
            <div className={styles.optionText}>
              <span className={styles.optionTitle}>Pago con Tarjeta</span>
              <span className={styles.optionSubtitle}>Crédito o débito</span>
            </div>
          </div>
          
          <div className={styles.paymentOption} onClick={handlePayAtHotel}>
            <div className={styles.optionIcon}>
              <FontAwesomeIcon icon={faHotel} />
            </div>
            <div className={styles.optionText}>
              <span className={styles.optionTitle}>Pagar en el Hotel</span>
              <span className={styles.optionSubtitle}>Efectivo o tarjeta en recepción</span>
            </div>
          </div>
        </div>
      </div>
      
      {loading && (
        <div className={styles.loadingIndicator}>
          <div className={styles.spinner}></div>
          <p>Procesando su solicitud...</p>
        </div>
      )}
      
      <div className={styles.securityInfo}>
        <div className={styles.securityBadge}>
          <FontAwesomeIcon icon={faCheckCircle} className={styles.securityIcon} />
          <div>
            <p><strong>Pago 100% Seguro</strong></p>
            <p>Protegido por MercadoPago</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentSelector;