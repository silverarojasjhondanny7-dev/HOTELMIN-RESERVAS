// src/pages/payment-improved.jsx
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Script from 'next/script';
import { useNiubizPayment } from '@/hooks/useNiubizPayment';
import PaymentModal from '@/components/PaymentModal';
import styles from '@/styles/payment.module.css';

const PaymentImprovedPage = () => {
    const router = useRouter();
    const { amount, purchaseNumber } = router.query;
    const [showLoadingModal, setShowLoadingModal] = useState(true);
    const [modalState, setModalState] = useState({
        type: 'loading',
        title: 'Preparando Pago',
        message: 'Estamos configurando tu formulario de pago...',
        details: 'Este proceso es completamente seguro'
    });

    const {
        sessionKey,
        loading,
        error,
        paymentStatus,
        scriptLoaded,
        retryCount,
        createSessionToken,
        configureNiubizCheckout,
        markScriptLoaded,
        isReady
    } = useNiubizPayment(amount, purchaseNumber);

    // Actualizar estado del modal basado en el progreso
    useEffect(() => {
        if (loading) {
            setModalState({
                type: 'loading',
                title: 'Creando Sesión',
                message: 'Estableciendo conexión segura con Niubiz...',
                details: 'Por favor espera un momento'
            });
        } else if (scriptLoaded && sessionKey && !isReady) {
            setModalState({
                type: 'loading',
                title: 'Configurando Pago',
                message: 'Preparando el formulario de pago seguro...',
                details: 'Casi listo para procesar tu pago'
            });
        } else if (isReady) {
            setModalState({
                type: 'loading',
                title: 'Abriendo Formulario',
                message: 'Iniciando el proceso de pago...',
                details: 'El formulario de Niubiz se abrirá automáticamente'
            });
        }
    }, [loading, scriptLoaded, sessionKey, isReady]);

    // Manejar errores
    useEffect(() => {
        if (error) {
            setModalState({
                type: 'error',
                title: 'Error en el Pago',
                message: error,
                details: 'Puedes intentar nuevamente o contactar con soporte'
            });
        }
    }, [error]);

    // Configurar y abrir Niubiz automáticamente cuando esté listo
    useEffect(() => {
        if (isReady && !error) {
            // Actualizar modal para mostrar que se está abriendo
            setModalState({
                type: 'loading',
                title: 'Abriendo Pago',
                message: 'Iniciando formulario de Niubiz...',
                details: 'El formulario se abrirá en unos segundos'
            });

            configureNiubizCheckout((params) => {
                // Callback cuando se completa el pago
                setShowLoadingModal(false);
                if (params && params.transactionToken) {
                    router.push(`/payment-result-improved?success=true&transactionToken=${params.transactionToken}&amount=${amount}&purchaseNumber=${purchaseNumber}`);
                } else {
                    router.push('/payment-result-improved?success=false');
                }
            });
            
            // Abrir automáticamente el modal de Niubiz después de configurar
            const timer = setTimeout(() => {
                if (window.VisanetCheckout) {
                    try {
                        window.VisanetCheckout.open();
                        // Ocultar nuestro modal cuando se abre Niubiz
                        setShowLoadingModal(false);
                    } catch (error) {
                        console.error('Error opening Niubiz modal automatically:', error);
                        setModalState({
                            type: 'error',
                            title: 'Error al Abrir Pago',
                            message: 'No se pudo abrir el formulario de pago automáticamente',
                            details: 'Intenta hacer clic en "Abrir Pago" manualmente'
                        });
                    }
                }
            }, 1000); // Demora de 1 segundo para mejor UX
            
            return () => clearTimeout(timer);
        }
    }, [isReady, error, configureNiubizCheckout, router, amount, purchaseNumber]);

    // Función para reintentar el pago
    const handleRetry = () => {
        setShowLoadingModal(true);
        setModalState({
            type: 'loading',
            title: 'Reintentando',
            message: 'Configurando nuevamente el pago...',
            details: 'Por favor espera un momento'
        });
        
        // Recargar la página para reiniciar el proceso
        window.location.reload();
    };

    // Función para abrir manualmente el pago (fallback)
    const handleOpenPayment = () => {
        if (window.VisanetCheckout) {
            try {
                window.VisanetCheckout.open();
                setShowLoadingModal(false);
            } catch (error) {
                console.error('Error opening payment manually:', error);
                setModalState({
                    type: 'error',
                    title: 'Error al Abrir Pago',
                    message: 'No se pudo abrir el formulario de pago',
                    details: error.message || 'Error desconocido'
                });
            }
        }
    };

    // Función para volver al inicio
    const handleGoHome = () => {
        router.push('/');
    };

    return (
        <>
            <Head>
                <title>Procesando Pago - Hotel Reservas</title>
                <meta name="description" content="Procesando tu pago de forma segura" />
            </Head>

            {/* Script de Niubiz */}
            <Script
                src={process.env.NODE_ENV === 'production' 
                    ? "https://static-content.vnforapps.com/v2/js/checkout.js"
                    : "https://static-content-qas.vnforapps.com/v2/js/checkout.js"
                }
                onLoad={() => {
                    markScriptLoaded();
                }}
                onError={() => {
                    setModalState({
                        type: 'error',
                        title: 'Error de Conexión',
                        message: 'No se pudo cargar el sistema de pagos de Niubiz',
                        details: 'Verifica tu conexión a internet e intenta nuevamente'
                    });
                }}
            />

            {/* Modal de estado del pago */}
            <PaymentModal
                isOpen={showLoadingModal}
                type={modalState.type}
                title={modalState.title}
                message={modalState.message}
                details={modalState.details}
                showCloseButton={false}
                primaryAction={modalState.type === 'error' ? {
                    label: 'Reintentar',
                    onClick: handleRetry
                } : (isReady && modalState.type === 'loading' ? {
                    label: 'Abrir Pago',
                    onClick: handleOpenPayment
                } : null)}
                secondaryAction={modalState.type === 'error' ? {
                    label: 'Volver al Inicio',
                    onClick: handleGoHome
                } : null}
            />

            {/* Contenedor oculto para Niubiz (requerido por su API) */}
            <div id="niubiz-payment-button" style={{ display: 'none' }}></div>

            {/* Página de respaldo (solo visible si el modal se cierra) */}
            <div className={styles.container}>
                <div className={styles.paymentCard}>
                    <div className={styles.header}>
                        <h1>Procesando Pago</h1>
                        <p>Monto: S/ {amount}</p>
                        <p>Número de compra: {purchaseNumber}</p>
                    </div>
                    
                    {error && (
                        <div className={styles.errorBox}>
                            <h3>Error en el pago</h3>
                            <p>{error}</p>
                            <button 
                                onClick={handleRetry}
                                className={styles.retryButton}
                            >
                                Reintentar
                            </button>
                        </div>
                    )}
                    
                    {isReady && !error && (
                        <div className={styles.readyBox}>
                            <h3>Listo para pagar</h3>
                            <p>El formulario de pago debería abrirse automáticamente</p>
                            <button 
                                onClick={handleOpenPayment}
                                className={styles.payButton}
                            >
                                Abrir Formulario de Pago
                            </button>
                        </div>
                    )}
                    
                    {loading && (
                        <div className={styles.loadingBox}>
                            <div className={styles.spinner}></div>
                            <p>Configurando pago seguro...</p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default PaymentImprovedPage;