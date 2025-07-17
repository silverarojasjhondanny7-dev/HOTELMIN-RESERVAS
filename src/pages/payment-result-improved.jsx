// src/pages/payment-result-improved.jsx
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';
import PaymentModal from '@/components/PaymentModal';
import styles from '@/styles/payment-result.module.css';

const PaymentResultImprovedPage = () => {
    const router = useRouter();
    const { success, transactionToken, amount, purchaseNumber, status } = router.query;
    const [paymentResult, setPaymentResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        if (transactionToken) {
            setShowModal(true);
            processPaymentAuthorization();
        } else if (status === 'timeout') {
            setPaymentResult({ success: false, timeout: true });
        } else if (status === 'error') {
            setPaymentResult({ success: false, error: true });
        }
    }, [transactionToken, status]);

    const processPaymentAuthorization = async () => {
        setLoading(true);
        setError(null);
        
        try {
            const authPayload = { transactionToken };
            if (amount) authPayload.amount = parseFloat(amount);
            if (purchaseNumber) authPayload.purchaseNumber = parseInt(purchaseNumber);

            const response = await axios.post('/api/payment/authorization', authPayload);
            
            if (response.data && response.data.success) {
                const pendingReservationData = localStorage.getItem('pendingReservation');
                
                if (pendingReservationData) {
                    try {
                        const reservationDetails = JSON.parse(pendingReservationData);
                        const reservationPayload = {
                            ...reservationDetails,
                            paymentStatus: 'approved',
                            transactionId: response.data.transactionId
                        };
                        
                        const reservationResponse = await axios.post('/api/reservations', reservationPayload, {
                            headers: { 'Content-Type': 'application/json' },
                            withCredentials: true
                        });
                        
                        if (reservationResponse.data.success) {
                            try {
                                await axios.put('/api/reservations/update-payment-status', {
                                    reservationId: reservationResponse.data.reservationId,
                                    transactionId: response.data.transactionId,
                                    paymentStatus: 'approved'
                                }, {
                                    headers: { 'Content-Type': 'application/json' },
                                    withCredentials: true
                                });
                            } catch (paymentUpdateError) {
                                console.error('Error updating payment status:', paymentUpdateError);
                            }
                            
                            localStorage.removeItem('pendingReservation');
                            
                            setPaymentResult({
                                success: true,
                                transactionId: response.data.transactionId,
                                confirmed: true,
                                reservationCreated: true,
                                reservationId: reservationResponse.data.reservationId,
                                amount: amount
                            });
                        } else {
                            setPaymentResult({
                                success: true,
                                transactionId: response.data.transactionId,
                                confirmed: true,
                                reservationCreated: false,
                                reservationError: reservationResponse.data.message || 'Error al crear la reserva'
                            });
                        }
                    } catch (reservationError) {
                        setPaymentResult({
                            success: true,
                            transactionId: response.data.transactionId,
                            confirmed: true,
                            reservationCreated: false,
                            reservationError: 'Error al procesar la reserva'
                        });
                    }
                } else {
                    setPaymentResult({
                        success: true,
                        transactionId: response.data.transactionId,
                        confirmed: true,
                        reservationCreated: false,
                        reservationError: 'No se encontraron datos de reserva'
                    });
                }
            } else {
                setPaymentResult({
                    success: false,
                    message: response.data?.message || 'El pago no pudo ser procesado',
                    errorCode: response.data?.errorCode
                });
            }
        } catch (err) {
            console.error('Error processing payment authorization:', err);
            setPaymentResult({
                success: false,
                message: 'Error al procesar el pago. Por favor, contacta con el hotel.',
                technical: err.response?.data?.message
            });
        } finally {
            setLoading(false);
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
    };

    const renderSuccessContent = () => (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.successIcon}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </div>
                
                <h1 className={styles.title}>¡Pago Exitoso!</h1>
                <p className={styles.subtitle}>Tu pago ha sido confirmado exitosamente</p>
                
                <div className={styles.paymentInfo}>
                    <div className={styles.infoRow}>
                        <span className={styles.label}>Monto pagado:</span>
                        <span className={styles.value}>S/ {paymentResult.amount}</span>
                    </div>
                </div>
                
                {paymentResult.reservationCreated ? (
                    <div className={styles.reservationSuccess}>
                        <div className={styles.checkIcon}>
                            <svg viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div>
                            <h3>Reserva confirmada</h3>
                            <p>Tu habitación ha sido reservada exitosamente</p>
                        </div>
                    </div>
                ) : (
                    <div className={styles.reservationWarning}>
                        <div className={styles.warningIcon}>
                            <svg viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div>
                            <h3>Pago procesado</h3>
                            <p>Tu pago fue exitoso, pero hubo un problema al confirmar la reserva. Por favor contacta con el hotel.</p>
                        </div>
                    </div>
                )}
                
                <div className={styles.actions}>
                    <Link href="/mis-reservas" className={`${styles.button} ${styles.primary}`}>
                        Ver mis reservas
                    </Link>
                    <Link href="/" className={`${styles.button} ${styles.secondary}`}>
                        Volver al inicio
                    </Link>
                </div>
            </div>
        </div>
    );

    const renderErrorContent = () => (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.errorIcon}>
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 9V13M12 17H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </div>
                
                <h1 className={styles.title}>Error en el Pago</h1>
                <p className={styles.subtitle}>
                    {paymentResult?.timeout 
                        ? 'El tiempo para completar el pago ha expirado'
                        : paymentResult?.message || 'No se pudo procesar tu pago'
                    }
                </p>
                
                <div className={styles.errorInfo}>
                    <p>No te preocupes, no se ha realizado ningún cargo a tu tarjeta.</p>
                </div>
                
                <div className={styles.actions}>
                    <Link href="/" className={`${styles.button} ${styles.primary}`}>
                        Intentar nuevamente
                    </Link>
                    <Link href="/mis-reservas" className={`${styles.button} ${styles.secondary}`}>
                        Ver mis reservas
                    </Link>
                </div>
            </div>
        </div>
    );

    // Modal de carga durante el procesamiento
    if (loading && showModal) {
        return (
            <PaymentModal
                isOpen={true}
                type="loading"
                title="Procesando Pago"
                message="Estamos verificando tu pago y creando tu reserva..."
                details="Este proceso puede tomar unos segundos"
                showCloseButton={false}
            />
        );
    }

    // Mostrar resultado
    if (paymentResult) {
        return paymentResult.success ? renderSuccessContent() : renderErrorContent();
    }

    // Estado por defecto
    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.loadingIcon}>
                    <div className={styles.spinner}></div>
                </div>
                <h1 className={styles.title}>Cargando...</h1>
                <p className={styles.subtitle}>Preparando el resultado de tu pago</p>
            </div>
        </div>
    );
};

export default PaymentResultImprovedPage;