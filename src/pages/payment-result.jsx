// src/pages/payment-result.jsx
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';
import Modal from '@/components/Modal';
import styles from '@/styles/payment-result.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
    faSpinner, 
    faInfoCircle, 
    faCheckCircle, 
    faExclamationTriangle, 
    faTimesCircle,
    faHotel,
    faClock
} from '@fortawesome/free-solid-svg-icons';

const PaymentResultPage = () => {
    const router = useRouter();
    const { success, transactionToken, amount, purchaseNumber, status } = router.query;
    const [paymentResult, setPaymentResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [alreadyProcessed, setAlreadyProcessed] = useState(false);

    // Función para limpiar datos de pagos procesados antiguos (más de 24 horas)
    const cleanOldProcessedPayments = () => {
        const keys = Object.keys(localStorage);
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000; // 24 horas en milisegundos
        
        keys.forEach(key => {
            if (key.startsWith('payment_processed_')) {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    if (data.timestamp && (now - data.timestamp) > oneDayMs) {
                        localStorage.removeItem(key);
                    }
                } catch (e) {
                    // Si hay error al parsear, eliminar la entrada
                    localStorage.removeItem(key);
                }
            }
        });
    };

    useEffect(() => {
        // Limpiar datos antiguos al cargar la página
        cleanOldProcessedPayments();
        // Verificar si este pago ya fue procesado
        const processedKey = `payment_processed_${transactionToken}`;
        const wasProcessed = localStorage.getItem(processedKey);
        
        if (wasProcessed) {
            // Si ya fue procesado, mostrar el resultado guardado
            try {
                const savedResult = JSON.parse(wasProcessed);
                setPaymentResult(savedResult);
                setAlreadyProcessed(true);
                return;
            } catch (e) {
                // Si hay error al parsear, continuar con el procesamiento normal
                localStorage.removeItem(processedKey);
            }
        }
        
        // Si hay un transactionToken y no fue procesado, procesar la autorización del pago
        if (transactionToken && !wasProcessed) {
            processPaymentAuthorization();
        }
    }, [transactionToken]);

    const processPaymentAuthorization = async () => {
        setLoading(true);
        setError(null);
        
        try {
            // Procesando autorización de pago

            // Preparar el payload para la autorización
            const authPayload = { transactionToken };
            if (amount) {
                authPayload.amount = parseFloat(amount);
            }
            if (purchaseNumber) {
                authPayload.purchaseNumber = parseInt(purchaseNumber);
            }

            const response = await axios.post('/api/payment/authorization', authPayload);

            // Respuesta de autorización recibida
            
            // Si el pago fue autorizado exitosamente, crear la reserva
            if (response.data && response.data.success) {
                // Pago autorizado exitosamente, creando reserva
                
                // Obtener los datos de la reserva pendiente del localStorage
                const pendingReservationData = localStorage.getItem('pendingReservation');
                
                if (pendingReservationData) {
                    try {
                        const reservationDetails = JSON.parse(pendingReservationData);
                        
                        // Crear la reserva con el transactionId del pago
                        const reservationPayload = {
                            ...reservationDetails,
                            paymentStatus: 'approved',
                            transactionId: response.data.transactionId
                        };
                        
                        // Creando reserva con datos validados
                        
                        const reservationResponse = await axios.post('/api/reservations', reservationPayload, {
                            headers: { 'Content-Type': 'application/json' },
                            withCredentials: true
                        });
                        
                        // Reserva creada exitosamente
                        
                        if (reservationResponse.data.success) {
                            // Actualizar el estado de pago para registrar en la tabla pago
                            try {
                                const updatePaymentResponse = await axios.put('/api/reservations/update-payment-status', {
                                    reservationId: reservationResponse.data.reservationId,
                                    transactionId: response.data.transactionId,
                                    paymentStatus: 'approved'
                                }, {
                                    headers: { 'Content-Type': 'application/json' },
                                    withCredentials: true
                                });
                                
                                // Estado de pago actualizado
                            } catch (paymentUpdateError) {
                                console.error('Error updating payment status:', paymentUpdateError);
                                // No fallar el flujo completo por este error
                            }
                            
                            // Limpiar los datos pendientes del localStorage
                            localStorage.removeItem('pendingReservation');
                            
                            const successResult = {
                                success: true,
                                transactionId: response.data.transactionId,
                                confirmed: true,
                                reservationCreated: true,
                                reservationId: reservationResponse.data.reservationId,
                                timestamp: Date.now(),
                                ...response.data
                            };
                            
                            // Guardar el resultado para evitar reprocesamiento
                            const processedKey = `payment_processed_${transactionToken}`;
                            localStorage.setItem(processedKey, JSON.stringify(successResult));
                            
                            setPaymentResult(successResult);
                        } else {
                            console.error('Failed to create reservation:', reservationResponse.data);
                            const failedReservationResult = {
                                success: true,
                                transactionId: response.data.transactionId,
                                confirmed: true,
                                reservationCreated: false,
                                reservationError: reservationResponse.data.message || 'Error al crear la reserva',
                                timestamp: Date.now(),
                                ...response.data
                            };
                            
                            // Guardar el resultado para evitar reprocesamiento
                            const processedKey = `payment_processed_${transactionToken}`;
                            localStorage.setItem(processedKey, JSON.stringify(failedReservationResult));
                            
                            setPaymentResult(failedReservationResult);
                        }
                    } catch (reservationError) {
                        console.error('Error creating reservation:', reservationError);
                        const errorResult = {
                            success: true,
                            transactionId: response.data.transactionId,
                            confirmed: true,
                            reservationCreated: false,
                            reservationError: reservationError.response?.data?.message || 'Error al crear la reserva',
                            timestamp: Date.now(),
                            ...response.data
                        };
                        
                        // Guardar el resultado para evitar reprocesamiento
                        const processedKey = `payment_processed_${transactionToken}`;
                        localStorage.setItem(processedKey, JSON.stringify(errorResult));
                        
                        setPaymentResult(errorResult);
                    }
                } else {
                    console.error('No pending reservation data found in localStorage');
                    const noPendingDataResult = {
                        success: true,
                        transactionId: response.data.transactionId,
                        confirmed: true,
                        reservationCreated: false,
                        reservationError: 'No se encontraron datos de reserva pendiente',
                        timestamp: Date.now(),
                        ...response.data
                    };
                    
                    // Guardar el resultado para evitar reprocesamiento
                    const processedKey = `payment_processed_${transactionToken}`;
                    localStorage.setItem(processedKey, JSON.stringify(noPendingDataResult));
                    
                    setPaymentResult(noPendingDataResult);
                }
            } else {
                // Pago no exitoso, guardar el resultado para evitar reprocesamiento
                const failedPaymentResult = {
                    ...response.data,
                    timestamp: Date.now()
                };
                const processedKey = `payment_processed_${transactionToken}`;
                localStorage.setItem(processedKey, JSON.stringify(failedPaymentResult));
                
                setPaymentResult(failedPaymentResult);
            }
        } catch (err) {
            console.error('Error processing payment authorization:', err);
            setError(err.response?.data?.message || 'Error al procesar el pago');
        } finally {
            setLoading(false);
        }
    };

    // Si está cargando la autorización
    if (loading) {
        return (
            <Modal isOpen={true} onClose={() => {}}>
                <div className={styles.modalContent}>
                    <div className={styles.loadingContainer}>
                        <div className={styles.spinner}></div>
                        <h2 className={styles.title}>Procesando Pago...</h2>
                        <p className={styles.message}><FontAwesomeIcon icon={faSpinner} spin /> Verificando la autorización del pago, por favor espera...</p>
                    </div>
                </div>
            </Modal>
        );
    }

    // Si hay un resultado de la autorización
    if (paymentResult) {
        if (paymentResult.success) {
            return (
                <Modal isOpen={true} onClose={() => router.push('/')}>
                    <div className={styles.modalContent}>
                        <div className={styles.successContainer}>
                            <div className={styles.iconContainer}>
                                <svg className={styles.successIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h2 className={styles.title}>¡Pago Exitoso!</h2>
                            {alreadyProcessed && (
                                <div className={styles.infoAlert}>
                                    <FontAwesomeIcon icon={faInfoCircle} /> Esta página fue recargada. Los datos mostrados corresponden al resultado del pago ya procesado.
                                </div>
                            )}
                            <p className={styles.message}><FontAwesomeIcon icon={faCheckCircle} /> Tu pago ha sido {paymentResult.confirmed ? 'confirmado' : 'autorizado'}.</p>
                            
                            <div className={styles.paymentDetails}>
                                <div className={styles.detailRow}>
                                    <span className={styles.label}>ID de Transacción:</span>
                                    <span className={styles.value}>{paymentResult.transactionId}</span>
                                </div>
                                <div className={styles.detailRow}>
                                    <span className={styles.label}>Monto:</span>
                                    <span className={styles.value}>S/ {amount}</span>
                                </div>
                            </div>
                            
                            {/* Estado del pago */}
                            {paymentResult.confirmed ? (
                                <div className={styles.statusSuccess}>
                                    <FontAwesomeIcon icon={faCheckCircle} /> Pago confirmado exitosamente
                                </div>
                            ) : (
                                <div className={styles.statusWarning}>
                                    <FontAwesomeIcon icon={faExclamationTriangle} /> Pago autorizado pero pendiente de confirmación
                                    {paymentResult.confirmationError && (
                                        <div className={styles.errorText}>
                                            Error de confirmación: {paymentResult.confirmationError}
                                        </div>
                                    )}
                                </div>
                            )}
                            
                            {/* Estado de la reserva */}
                            {paymentResult.reservationCreated ? (
                                <div className={styles.reservationSuccess}>
                                    <FontAwesomeIcon icon={faHotel} /> Reserva creada exitosamente
                                    {paymentResult.reservationId && (
                                        <div className={styles.detailRow}>
                                            <span className={styles.label}>ID de Reserva:</span>
                                            <span className={styles.value}>{paymentResult.reservationId}</span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className={styles.reservationError}>
                                    <FontAwesomeIcon icon={faTimesCircle} /> Error al crear la reserva
                                    {paymentResult.reservationError && (
                                        <div className={styles.errorText}>
                                            {paymentResult.reservationError}
                                        </div>
                                    )}
                                    <div className={styles.helpText}>
                                        Por favor contacta con el hotel para resolver este problema.
                                    </div>
                                </div>
                            )}
                            
                            <div className={styles.actions}>
                                <Link href="/mis-reservas" className={styles.primaryButton}>
                                    Ver mis reservas
                                </Link>
                                <Link href="/" className={styles.secondaryButton}>
                                    Volver al inicio
                                </Link>
                            </div>
                        </div>
                    </div>
                </Modal>
            );
        } else {
            return (
                <Modal isOpen={true} onClose={() => router.push('/')}>
                    <div className={styles.modalContent}>
                        <div className={styles.errorContainer}>
                            <div className={styles.iconContainer}>
                                <svg className={styles.errorIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </div>
                            <h2 className={styles.title}>Error en el Pago</h2>
                            <p className={styles.message}><FontAwesomeIcon icon={faTimesCircle} /> {paymentResult.message || 'El pago no pudo ser procesado.'}</p>
                            <div className={styles.paymentDetails}>
                                <div className={styles.detailRow}>
                                    <span className={styles.label}>Código de Error:</span>
                                    <span className={styles.value}>{paymentResult.errorCode}</span>
                                </div>
                            </div>
                            <div className={styles.actions}>
                                <Link href="/" className={styles.primaryButton}>
                                    Intentar de nuevo
                                </Link>
                                <Link href="/mis-reservas" className={styles.secondaryButton}>
                                    Ver mis reservas
                                </Link>
                            </div>
                        </div>
                    </div>
                </Modal>
            );
        }
    }

    // Si hay un error en la autorización
    if (error) {
        return (
            <Modal isOpen={true} onClose={() => router.push('/')}>
                <div className={styles.modalContent}>
                    <div className={styles.errorContainer}>
                        <div className={styles.iconContainer}>
                            <svg className={styles.errorIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </div>
                        <h2 className={styles.title}>Error en el Pago</h2>
                        <p className={styles.message}><FontAwesomeIcon icon={faTimesCircle} /> {error}</p>
                        <div className={styles.actions}>
                            <Link href="/" className={styles.primaryButton}>
                                Volver al inicio
                            </Link>
                        </div>
                    </div>
                </div>
            </Modal>
        );
    }

    // Manejo de otros estados (success, timeout, etc.)
    if (success === 'true') {
        return (
            <Modal isOpen={true} onClose={() => router.push('/')}>
                <div className={styles.modalContent}>
                    <div className={styles.successContainer}>
                        <div className={styles.iconContainer}>
                            <svg className={styles.successIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h2 className={styles.title}>¡Pago Exitoso!</h2>
                        <p className={styles.message}>Tu reserva ha sido confirmada.</p>
                        <div className={styles.actions}>
                            <Link href="/mis-reservas" className={styles.primaryButton}>
                                Ver mis reservas
                            </Link>
                        </div>
                    </div>
                </div>
            </Modal>
        );
    }

    if (status === 'timeout') {
        return (
            <Modal isOpen={true} onClose={() => router.push('/')}>
                <div className={styles.modalContent}>
                    <div className={styles.warningContainer}>
                        <div className={styles.iconContainer}>
                            <svg className={styles.warningIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <h2 className={styles.title}>Tiempo Agotado</h2>
                        <p className={styles.message}><FontAwesomeIcon icon={faClock} /> El tiempo para completar el pago ha expirado.</p>
                        <div className={styles.actions}>
                            <Link href="/" className={styles.primaryButton}>
                                Intentar de nuevo
                            </Link>
                        </div>
                    </div>
                </div>
            </Modal>
        );
    }

    // Estado por defecto (error)
    return (
        <Modal isOpen={true} onClose={() => router.push('/')}>
            <div className={styles.modalContent}>
                <div className={styles.errorContainer}>
                    <div className={styles.iconContainer}>
                        <svg className={styles.errorIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>
                    <h2 className={styles.title}>Error en el Pago</h2>
                    <p className={styles.message}><FontAwesomeIcon icon={faTimesCircle} /> Hubo un problema al procesar tu pago. Por favor, inténtalo de nuevo.</p>
                    <div className={styles.actions}>
                        <Link href="/" className={styles.primaryButton}>
                            Volver al inicio
                        </Link>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default PaymentResultPage;