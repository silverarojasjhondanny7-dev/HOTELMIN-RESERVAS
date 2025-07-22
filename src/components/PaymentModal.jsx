// src/components/PaymentModal.jsx
import React from 'react';
import styles from './PaymentModal.module.css';

const PaymentModal = ({ 
  isOpen, 
  onClose, 
  type = 'loading', // 'loading', 'success', 'error', 'warning'
  title,
  message,
  details,
  actions,
  primaryAction,
  secondaryAction,
  showCloseButton = true
}) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return (
          <div className={styles.iconSuccess}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        );
      case 'error':
        return (
          <div className={styles.iconError}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 9V13M12 17H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        );
      case 'warning':
        return (
          <div className={styles.iconWarning}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 9V13M12 17H12.01M10.29 3.86L1.82 18A2 2 0 0 0 3.24 21H20.76A2 2 0 0 0 22.18 18L13.71 3.86A2 2 0 0 0 10.29 3.86Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        );
      case 'loading':
      default:
        return (
          <div className={styles.iconLoading}>
            <div className={styles.spinner}></div>
          </div>
        );
    }
  };

  return (
    <div className={styles.overlay} onClick={showCloseButton ? onClose : undefined}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {showCloseButton && (
          <button className={styles.closeButton} onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        )}
        
        <div className={styles.content}>
          <div className={styles.iconContainer}>
            {getIcon()}
          </div>
          
          {title && <h2 className={styles.title}>{title}</h2>}
          {message && <p className={styles.message}>{message}</p>}
          {details && <div className={styles.details}>{details}</div>}
          
          {(actions || primaryAction || secondaryAction) && (
            <div className={styles.actions}>
              {actions}
              {primaryAction && (
                <button 
                  className={`${styles.button} ${styles.primaryButton}`}
                  onClick={primaryAction.onClick}
                >
                  {primaryAction.label}
                </button>
              )}
              {secondaryAction && (
                <button 
                  className={`${styles.button} ${styles.secondaryButton}`}
                  onClick={secondaryAction.onClick}
                >
                  {secondaryAction.label}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;