// src/pages/payment.jsx
import React from 'react';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import Script from 'next/script';
import { useGuestAuth } from '@/context/GuestAuthContext';
import { useNiubizPayment } from '@/hooks/useNiubizPayment';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimesCircle, faSpinner, faCheckCircle } from '@fortawesome/free-solid-svg-icons';

import styles from '@/styles/payment.module.css';

const PaymentPage = () => {
    const router = useRouter();
    const { amount, sessionKey: urlSessionKey, purchaseNumber } = router.query;
    const { guestData } = useGuestAuth();
    
    // Usar el hook personalizado para manejar la lógica de pagos
    const {
        sessionKey,
        loading,
        error,
        paymentStatus,
        scriptLoaded,
        retryCount,
        configureNiubizCheckout,
        markScriptLoaded,
        createSessionToken,
        openPaymentForm,
        isReady,
        hasError,
        isComponentMounted
    } = useNiubizPayment(amount, purchaseNumber, urlSessionKey);

    // Usar sessionKey de la URL si está disponible, sino usar el del hook
    const activeSessionKey = urlSessionKey || sessionKey;



    // Función para reintentar la creación del session token manualmente
    const handleRetrySessionToken = () => {
        createSessionToken();
    };

    const handleScriptReady = () => {
        markScriptLoaded(); // Marcar el script como cargado
    };

    useEffect(() => {
        document.body.classList.add('payment-page-background');
        return () => {
            document.body.classList.remove('payment-page-background');
        };
    }, []);

    // Efecto separado para configurar Niubiz cuando todo esté listo
    useEffect(() => {
        if (activeSessionKey && amount && purchaseNumber && scriptLoaded && paymentStatus === 'idle') {
            // Pequeña demora para asegurar que el script esté completamente inicializado
            const timer = setTimeout(() => {
                configureNiubizCheckout((params) => {
                    if (params.transactionToken) {
                        // Redirigir a la página de resultado con el token
                        router.push({
                            pathname: '/payment-result',
                            query: {
                                transactionToken: params.transactionToken,
                                amount: amount,
                                purchaseNumber: purchaseNumber
                            }
                        });
                    } else {
                        router.push('/payment-result?status=error');
                    }
                });
                

            }, 200);
            
            return () => clearTimeout(timer);
        }
    }, [activeSessionKey, amount, purchaseNumber, scriptLoaded, paymentStatus, configureNiubizCheckout, router]);

    if (!amount || !purchaseNumber) {
        return (
            <div className={styles.container}>
                <div className={styles.paymentCard}>
                    <div className={styles.header}>
                        <h1>Error</h1>
                    </div>
                    <div className={styles.errorBox}>
                        <h3>Parámetros Faltantes</h3>
                        <p>Faltan parámetros de pago requeridos para procesar la transacción.</p>
                    </div>
                    <button className={styles.retryButton} onClick={() => router.back()}>Volver</button>
                </div>
            </div>
        );
    }

    if (hasError) {
        return (
            <div className={styles.container}>
                <div className={styles.paymentCard}>
                    <div className={styles.header}>
                        <h1>Error en el Pago</h1>
                    </div>
                    <div className={styles.errorBox}>
                        <h3>Error de Procesamiento</h3>
                        <p><FontAwesomeIcon icon={faTimesCircle} /> {error}</p>
                    </div>
                    <button className={styles.retryButton} onClick={() => router.back()}>Volver</button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.paymentCard}>
                <div className={styles.header}>
                    <h1>Procesando Pago</h1>
                </div>
                <div className={styles.contentWrapper}>
                    <div className={styles.infoBox}>
                        <h2>Información del Pago</h2>
                        <p><strong>Monto:</strong> S/ {amount}</p>
                        <p><strong>Número de Compra:</strong> {purchaseNumber}</p>
                    </div>

                    {loading && (
                        <div className={styles.waitingBox}>
                            <p><FontAwesomeIcon icon={faSpinner} spin /> Creando sesión de pago...</p>
                        </div>
                    )}

                    {!activeSessionKey && !loading && (
                        <div className={styles.waitingBox}>
                            <p><FontAwesomeIcon icon={faSpinner} spin /> Preparando sesión de pago...</p>
                            {error && (
                                <div className={styles.errorBox}>
                                    <h3>Error de Sesión</h3>
                                    <p>Ha ocurrido un error al procesar el pago. Por favor, intenta nuevamente.</p>
                                    <button onClick={handleRetrySessionToken} className={styles.retryButton}>
                                        Reintentar
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {activeSessionKey && paymentStatus === 'idle' && !scriptLoaded && (
                        <div className={styles.waitingBox}>
                            <p><FontAwesomeIcon icon={faSpinner} spin /> Cargando sistema de pagos seguro...</p>
                        </div>
                    )}

                    {activeSessionKey && paymentStatus === 'idle' && scriptLoaded && (
                        <div className={styles.waitingBox}>
                            <p><FontAwesomeIcon icon={faSpinner} spin /> Configurando formulario de pago...</p>
                        </div>
                    )}

                    {paymentStatus === 'ready' && (
                        <div className={styles.waitingBox}>
                            <p><FontAwesomeIcon icon={faCheckCircle} /> Formulario de pago listo. Haz clic en el botón para continuar.</p>
                        </div>
                    )}

                    {paymentStatus === 'error' && (
                        <div className={styles.errorBox}>
                            <h3>Error de Configuración</h3>
                            <p><FontAwesomeIcon icon={faTimesCircle} /> Error en la configuración del pago</p>
                            <button className={styles.retryButton} onClick={() => window.location.reload()}>Recargar página</button>
                        </div>
                    )}

                    <div id="niubiz-payment-button" className={styles.paymentButton}>
                        {paymentStatus !== 'ready' && (
                            <div className={styles.buttonPlaceholder}>
                                <div className={styles.placeholderContent}>
                                    <FontAwesomeIcon icon={faSpinner} spin />
                                    <span>Preparando botón de pago...</span>
                                </div>
                            </div>
                        )}
                        {/* El botón será insertado automáticamente por Niubiz */}
                    </div>
                </div>
            </div>

            <Script
                src={process.env.NEXT_PUBLIC_NIUBIZ_SCRIPT_URL || "https://static-content-qas.vnforapps.com/env/sandbox/js/checkout.js"}
                strategy="afterInteractive"
                onReady={handleScriptReady}
                onError={(e) => {
                    // Intentar cargar el script manualmente como fallback
                    const script = document.createElement('script');
                    script.src = process.env.NEXT_PUBLIC_NIUBIZ_SCRIPT_URL || "https://static-content-qas.vnforapps.com/env/sandbox/js/checkout.js";
                    script.onload = () => {
                        handleScriptReady();
                    };
                    document.head.appendChild(script);
                }}
            />


        </div>
    );
};

export default PaymentPage;