// src/pages/payment-result.jsx
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';

const PaymentResultPage = () => {
    const router = useRouter();
    const { success, transactionToken, amount, purchaseNumber, status } = router.query;
    const [paymentResult, setPaymentResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        // Si hay un transactionToken, procesar la autorización del pago
        // Incluso si faltan amount o purchaseNumber, intentar procesar
        if (transactionToken) {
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
                            
                            setPaymentResult({
                                success: true,
                                transactionId: response.data.transactionId,
                                confirmed: true,
                                reservationCreated: true,
                                reservationId: reservationResponse.data.reservationId,
                                ...response.data
                            });
                        } else {
                            console.error('Failed to create reservation:', reservationResponse.data);
                            setPaymentResult({
                                success: true,
                                transactionId: response.data.transactionId,
                                confirmed: true,
                                reservationCreated: false,
                                reservationError: reservationResponse.data.message || 'Error al crear la reserva',
                                ...response.data
                            });
                        }
                    } catch (reservationError) {
                        console.error('Error creating reservation:', reservationError);
                        setPaymentResult({
                            success: true,
                            transactionId: response.data.transactionId,
                            confirmed: true,
                            reservationCreated: false,
                            reservationError: reservationError.response?.data?.message || 'Error al crear la reserva',
                            ...response.data
                        });
                    }
                } else {
                    console.error('No pending reservation data found in localStorage');
                    setPaymentResult({
                        success: true,
                        transactionId: response.data.transactionId,
                        confirmed: true,
                        reservationCreated: false,
                        reservationError: 'No se encontraron datos de reserva pendiente',
                        ...response.data
                    });
                }
            } else {
                setPaymentResult(response.data);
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
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <h1>Procesando Pago...</h1>
                <p>⏳ Verificando la autorización del pago, por favor espera...</p>
            </div>
        );
    }

    // Si hay un resultado de la autorización
    if (paymentResult) {
        if (paymentResult.success) {
            return (
                <div style={{ padding: '20px', textAlign: 'center' }}>
                    <h1>¡Pago Exitoso!</h1>
                    <p>✅ Tu pago ha sido {paymentResult.confirmed ? 'confirmado' : 'autorizado'}.</p>
                    <p><strong>ID de Transacción:</strong> {paymentResult.transactionId}</p>
                    <p><strong>Monto:</strong> S/ {amount}</p>
                    
                    {/* Estado del pago */}
                    {paymentResult.confirmed ? (
                        <p style={{ color: 'green' }}>✅ Pago confirmado exitosamente</p>
                    ) : (
                        <div>
                            <p style={{ color: 'orange' }}>⚠️ Pago autorizado pero pendiente de confirmación</p>
                            {paymentResult.confirmationError && (
                                <p style={{ color: 'red', fontSize: '0.9em' }}>
                                    Error de confirmación: {paymentResult.confirmationError}
                                </p>
                            )}
                        </div>
                    )}
                    
                    {/* Estado de la reserva */}
                    {paymentResult.reservationCreated ? (
                        <div>
                            <p style={{ color: 'green' }}>🏨 Reserva creada exitosamente</p>
                            {paymentResult.reservationId && (
                                <p><strong>ID de Reserva:</strong> {paymentResult.reservationId}</p>
                            )}
                        </div>
                    ) : (
                        <div>
                            <p style={{ color: 'red' }}>❌ Error al crear la reserva</p>
                            {paymentResult.reservationError && (
                                <p style={{ color: 'red', fontSize: '0.9em' }}>
                                    {paymentResult.reservationError}
                                </p>
                            )}
                            <p style={{ fontSize: '0.9em', color: '#666' }}>
                                Por favor contacta con el hotel para resolver este problema.
                            </p>
                        </div>
                    )}
                    
                    <div style={{ marginTop: '20px' }}>
                        <Link href="/mis-reservas" style={{ marginRight: '10px' }}>
                            Ver mis reservas
                        </Link>
                        <Link href="/">
                            Volver al inicio
                        </Link>
                    </div>
                </div>
            );
        } else {
            return (
                <div style={{ padding: '20px', textAlign: 'center' }}>
                    <h1>Error en el Pago</h1>
                    <p>❌ {paymentResult.message || 'El pago no pudo ser procesado.'}</p>
                    <p><strong>Código de Error:</strong> {paymentResult.errorCode}</p>
                    <div style={{ marginTop: '20px' }}>
                        <Link href="/" style={{ marginRight: '10px' }}>
                            Intentar de nuevo
                        </Link>
                        <Link href="/mis-reservas">
                            Ver mis reservas
                        </Link>
                    </div>
                </div>
            );
        }
    }

    // Si hay un error en la autorización
    if (error) {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <h1>Error en el Pago</h1>
                <p>❌ {error}</p>
                <Link href="/">
                    Volver al inicio
                </Link>
            </div>
        );
    }

    // Manejo de otros estados (success, timeout, etc.)
    if (success === 'true') {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <h1>¡Pago Exitoso!</h1>
                <p>Tu reserva ha sido confirmada.</p>
                <Link href="/mis-reservas">
                    Ver mis reservas
                </Link>
            </div>
        );
    }

    if (status === 'timeout') {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                <h1>Tiempo Agotado</h1>
                <p>⏰ El tiempo para completar el pago ha expirado.</p>
                <Link href="/">
                    Intentar de nuevo
                </Link>
            </div>
        );
    }

    // Estado por defecto (error)
    return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h1>Error en el Pago</h1>
            <p>Hubo un problema al procesar tu pago. Por favor, inténtalo de nuevo.</p>
            <Link href="/">
                Volver al inicio
            </Link>
        </div>
    );
};

export default PaymentResultPage;