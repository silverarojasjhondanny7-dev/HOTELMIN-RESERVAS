// src/components/PaymentModal.jsx
import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheckCircle,
  faTimesCircle,
  faCreditCard,
  faHotel,
  faTimes,
  faCalendarAlt,
  faMoneyBillWave,
  faUser,
  faEnvelope
} from '@fortawesome/free-solid-svg-icons';
import styles from '@/styles/payment-modal.module.css';

const PaymentModal = ({ 
  isOpen, 
  onClose, 
  paymentResult, 
  onViewReservations 
}) => {
  if (!isOpen || !paymentResult) return null;

  const getPaymentTypeInfo = () => {
    if (paymentResult.paymentType === 'hotel') {
      return {
        icon: faHotel,
        iconColor: '#f59e0b',
        title: '¡Reserva Confirmada!',
        subtitle: 'Pago en Hotel',
        description: 'Tu reserva ha sido confirmada exitosamente. Podrás realizar el pago directamente en el hotel al momento del check-in.',
        benefits: [
          'Reserva garantizada por 24 horas',
          'Pago flexible en efectivo o tarjeta',
          'Sin comisiones adicionales',
          'Cancelación gratuita hasta 2 horas antes'
        ]
      };
    } else if (paymentResult.paymentType === 'card') {
      return {
        icon: faCreditCard,
        iconColor: '#10b981',
        title: '¡Pago Exitoso!',
        subtitle: 'Pago con Tarjeta Completado',
        description: 'Tu pago con tarjeta ha sido procesado exitosamente. Tu reserva está confirmada y activa. Recibirás un email de confirmación en breve.',
        benefits: [
          'Pago procesado de forma segura',
          'Reserva confirmada inmediatamente',
          'Email de confirmación enviado',
          'Acceso completo a servicios del hotel'
        ]
      };
    } else {
      // Fallback para otros tipos de pago
      return {
        icon: faCreditCard,
        iconColor: '#10b981',
        title: '¡Pago Exitoso!',
        subtitle: 'Reserva Activa',
        description: 'Tu pago ha sido procesado exitosamente. Tu reserva está confirmada y activa. Recibirás un email de confirmación en breve.',
        benefits: [
          'Pago procesado de forma segura',
          'Reserva confirmada inmediatamente',
          'Email de confirmación enviado',
          'Acceso completo a servicios del hotel'
        ]
      };
    }
  };

  const paymentInfo = getPaymentTypeInfo();

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <button className={styles.closeButton} onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.modalContent}>
          {/* Success Icon */}
          <div className={styles.iconContainer}>
            <div className={styles.iconWrapper} style={{ backgroundColor: `${paymentInfo.iconColor}20` }}>
              <FontAwesomeIcon 
                icon={paymentInfo.icon} 
                className={styles.mainIcon}
                style={{ color: paymentInfo.iconColor }}
              />
            </div>
            <div className={styles.checkmarkOverlay}>
              <FontAwesomeIcon icon={faCheckCircle} className={styles.checkmark} />
            </div>
          </div>

          {/* Title and Subtitle */}
          <div className={styles.titleSection}>
            <h2 className={styles.title}>{paymentInfo.title}</h2>
            <p className={styles.subtitle}>{paymentInfo.subtitle}</p>
          </div>

          {/* Description */}
          <p className={styles.description}>{paymentInfo.description}</p>

          {/* Payment Details */}
          {paymentResult.data && (
            <div className={styles.detailsCard}>
              <h3 className={styles.detailsTitle}>Detalles de la Transacción</h3>
              <div className={styles.detailsGrid}>
                <div className={styles.detailItem}>
                  <FontAwesomeIcon icon={faMoneyBillWave} className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Monto</span>
                    <span className={styles.detailValue}>S/ {paymentResult.data.transaction_amount}</span>
                  </div>
                </div>
                <div className={styles.detailItem}>
                  <FontAwesomeIcon icon={faCreditCard} className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>Método</span>
                    <span className={styles.detailValue}>
                      {paymentResult.data.payment_method_id === 'hotel_payment' ? 'Pago en Hotel' : 
                       paymentResult.data.payment_method_id}
                    </span>
                  </div>
                </div>
                <div className={styles.detailItem}>
                  <FontAwesomeIcon icon={faCalendarAlt} className={styles.detailIcon} />
                  <div>
                    <span className={styles.detailLabel}>ID de Transacción</span>
                    <span className={styles.detailValue}>#{paymentResult.data.id}</span>
                  </div>
                </div>
                <div className={styles.detailItem}>
                  <div className={`${styles.statusBadge} ${
                    paymentResult.data.status === 'approved' ? styles.statusApproved : 
                    paymentResult.data.status === 'pending' ? styles.statusPending : 
                    styles.statusRejected
                  }`}>
                    {paymentResult.data.status === 'approved' ? 'Aprobado' :
                     paymentResult.data.status === 'pending' ? 'Pendiente' :
                     paymentResult.data.status}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Benefits */}
          <div className={styles.benefitsCard}>
            <h3 className={styles.benefitsTitle}>Beneficios Incluidos</h3>
            <ul className={styles.benefitsList}>
              {paymentInfo.benefits.map((benefit, index) => (
                <li key={index} className={styles.benefitItem}>
                  <FontAwesomeIcon icon={faCheckCircle} className={styles.benefitIcon} />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className={styles.actionButtons}>
            <button 
              className={styles.primaryButton}
              onClick={onViewReservations}
            >
              Ver Mis Reservas
            </button>
            <button 
              className={styles.secondaryButton}
              onClick={onClose}
            >
              Continuar Navegando
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;