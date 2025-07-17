import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

export const useNiubizPayment = (amount, purchaseNumber, externalSessionKey = null) => {
    const [sessionKey, setSessionKey] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [paymentStatus, setPaymentStatus] = useState('idle'); // idle, loading, ready, success, error
    const [retryCount, setRetryCount] = useState(0);
    const [scriptLoaded, setScriptLoaded] = useState(false);
    
    // Referencias para evitar memory leaks y problemas de comunicación
    const timeoutRef = useRef(null);
    const isComponentMounted = useRef(true);
    
    // Cleanup al desmontar el componente
    useEffect(() => {
        return () => {
            isComponentMounted.current = false;
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    // Función para verificar el estado de la API de Niubiz
    const checkNiubizApiHealth = useCallback(async () => {
        try {
            const merchantId = process.env.NEXT_PUBLIC_NIUBIZ_MERCHANT_ID || '456879852';
            const apiUrl = `https://apisandbox.vnforappstest.com/api.ecommerce/v2/configuration/merchant/${merchantId}`;
            

            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.status === 401) {
                console.error('Niubiz API Health Check: 401 Unauthorized - Invalid merchant credentials');
                setError('Error de autenticación: El merchant ID configurado no es válido o no tiene permisos. Verifica las credenciales de Niubiz.');
                setPaymentStatus('error');
                return false;
            } else if (response.status === 404) {
                console.error('Niubiz API Health Check: 404 Not Found - Merchant not found');
                setError('Merchant no encontrado: El ID del comercio no existe en Niubiz.');
                setPaymentStatus('error');
                return false;
            } else if (!response.ok) {
                console.error('Niubiz API Health Check failed:', response.status, response.statusText);
                setError(`Error de conectividad con Niubiz (${response.status}): ${response.statusText}`);
                setPaymentStatus('error');
                return false;
            }
            

            return true;
        } catch (error) {
            console.error('Niubiz API Health Check error:', error);
            setError('Error de conectividad: No se puede conectar con los servidores de Niubiz. Verifica tu conexión a internet.');
            setPaymentStatus('error');
            return false;
        }
    }, []);

    // Función para crear el session token con manejo robusto de errores
    const createSessionToken = useCallback(async () => {
        if (!amount || !purchaseNumber) {
            return;
        }

        if (!isComponentMounted.current) {
            return;
        }

        // Evitar múltiples llamadas simultáneas
        if (loading) {
            return;
        }

        setLoading(true);
        setError(null);
        
        try {

            
            // Crear AbortController para cancelar la petición si es necesario
            const abortController = new AbortController();
            
            const response = await axios.post('/api/payment/session', {
                amount: parseFloat(amount),
                purchaseNumber: purchaseNumber,
                antifraud: {
                    clientIp: '127.0.0.1', // En producción, obtener la IP real
                    merchantDefineData: {
                        MDD4: 'integraciones@niubiz.com.pe',
                        MDD32: purchaseNumber.toString(),
                        MDD75: 'Registrado',
                        MDD77: 458
                    }
                },
                dataMap: {
                    cardholderCity: 'Lima',
                    cardholderCountry: 'PE',
                    cardholderAddress: 'Av Jose Pardo 831',
                    cardholderPostalCode: '12345',
                    cardholderState: 'LIM',
                    cardholderPhoneNumber: '987654321'
                }
            }, {
                signal: abortController.signal,
                timeout: 30000 // 30 segundos timeout
            });

            if (!isComponentMounted.current) {
                return;
            }

            if (response.data && response.data.sessionKey) {
                setSessionKey(response.data.sessionKey);
            } else {
                throw new Error('No session key received');
            }
        } catch (err) {
            if (!isComponentMounted.current) {
                return;
            }
            
            if (process.env.NODE_ENV === 'development') {
                console.error('Error creating session token:', err);
            }
            
            // Manejo específico para errores de extensiones del navegador
            if (err.message && err.message.includes('message channel closed')) {
                setError('Error de comunicación del navegador. Por favor, desactiva las extensiones del navegador e inténtalo de nuevo.');
            } else {
                setError(err.response?.data?.details || err.message || 'Error creating session token');
            }
        } finally {
            if (isComponentMounted.current) {
                setLoading(false);
            }
        }
    }, [amount, purchaseNumber]);

    // Función para autorizar el pago
    const authorizePayment = useCallback(async (transactionToken, reservationId) => {
        setPaymentStatus('loading');
        
        try {

            
            const response = await axios.post('/api/payment/authorization', {
                transactionToken,
                purchaseNumber,
                amount: parseFloat(amount),
                reservationId
            });

            if (response.data && response.data.success) {
                setPaymentStatus('success');
                return response.data;
            } else {
                throw new Error(response.data?.message || 'Payment authorization failed');
            }
        } catch (err) {
            console.error('Error authorizing payment:', err);
            setPaymentStatus('error');
            setError(err.response?.data?.details || err.message || 'Error authorizing payment');
            throw err;
        }
    }, [amount, purchaseNumber]);

    // Marcar script como cargado
    const markScriptLoaded = useCallback(() => {
        setScriptLoaded(true);

    }, []);

    // Función para validar datos antes de enviar a Niubiz
    const validateNiubizData = useCallback((data) => {
        try {
            // Asegurar que todos los valores sean serializables
            JSON.stringify(data);
            
            // Validaciones específicas
            if (!data.sessiontoken || typeof data.sessiontoken !== 'string') {
                throw new Error('Session token inválido');
            }
            if (!data.merchantid || typeof data.merchantid !== 'string') {
                throw new Error('Merchant ID inválido');
            }
            if (!data.amount || isNaN(parseFloat(data.amount))) {
                throw new Error('Monto inválido');
            }
            if (!data.purchasenumber) {
                throw new Error('Número de compra inválido');
            }
            
            return true;
        } catch (error) {
            console.error('Data validation failed:', error);
            setError(`Error en la validación de datos: ${error.message}`);
            return false;
        }
    }, []);

    // Función para detectar interferencia de extensiones del navegador
    const detectBrowserExtensionInterference = useCallback(() => {
        const extensionErrors = [
            'chrome-extension://',
            'moz-extension://',
            'safari-extension://'
        ];
        
        const handleExtensionError = (event) => {
            const errorMessage = event.error?.message || event.message || '';
            if (extensionErrors.some(ext => errorMessage.includes(ext))) {
                console.warn('Browser extension interference detected:', errorMessage);
                setError('Las extensiones del navegador pueden estar interfiriendo. Intenta en modo incógnito o desactiva las extensiones temporalmente.');
                setPaymentStatus('error');
            }
        };
        
        window.addEventListener('error', handleExtensionError);
        return () => window.removeEventListener('error', handleExtensionError);
    }, []);

    // Configurar Niubiz checkout con manejo robusto de errores
    const configureNiubizCheckout = useCallback((onComplete, currentRetryCount = 0) => {
        const activeSessionKey = externalSessionKey || sessionKey;
        if (!activeSessionKey) {
            console.warn('Session key not available');
            return;
        }

        // Detectar interferencia de extensiones
        const cleanupExtensionDetection = detectBrowserExtensionInterference();

        // Agregar listener global para errores de JavaScript
        const handleGlobalError = (event) => {
            if (event.error && event.error.message && event.error.message.includes('JSON')) {
                console.warn('Global JSON parsing error detected, likely from Niubiz script:', event.error);
                // No establecer error aquí para evitar interrumpir el flujo, solo logear
            }
        };
        
        window.addEventListener('error', handleGlobalError);
        
        // Cleanup function para remover el listener
        const cleanup = () => {
            window.removeEventListener('error', handleGlobalError);
            cleanupExtensionDetection();
        };

        // En desarrollo, ser más permisivo con el estado del componente para evitar problemas con Fast Refresh
        if (!isComponentMounted.current && process.env.NODE_ENV === 'production') {
            console.warn('Component unmounted, aborting Niubiz configuration');
            return;
        }
        
        // En desarrollo, continuar aunque el componente parezca desmontado
        if (!isComponentMounted.current && process.env.NODE_ENV !== 'production') {
            console.warn('Component appears unmounted but continuing in development mode');
        }

        // Verificar si VisanetCheckout está disponible (nombre correcto según documentación)
        if (!window.VisanetCheckout) {
            if (currentRetryCount < 10) { // Máximo 10 reintentos (5 segundos)
                console.warn(`VisanetCheckout not loaded yet, retrying in 500ms... (attempt ${currentRetryCount + 1}/10)`);
                setRetryCount(currentRetryCount + 1);
                
                // Limpiar timeout anterior si existe
                if (timeoutRef.current) {
                    clearTimeout(timeoutRef.current);
                }
                
                timeoutRef.current = setTimeout(() => {
                    // En desarrollo, ser más permisivo para evitar problemas con Fast Refresh
                    if (isComponentMounted.current || process.env.NODE_ENV !== 'production') {
                        configureNiubizCheckout(onComplete, currentRetryCount + 1);
                    }
                }, 500);
                return;
            } else {
                console.error('VisanetCheckout failed to load after 10 attempts');
                setError('Error: No se pudo cargar el formulario de pago. Por favor, recarga la página.');
                setPaymentStatus('error');
                setRetryCount(0); // Reset counter after failure
                return;
            }
        }

        try {
            // Wrapper para el callback que maneja errores de extensiones
            const safeOnComplete = (params) => {
                try {
                    // En desarrollo, ejecutar callback aunque el componente parezca desmontado
                    if ((isComponentMounted.current || process.env.NODE_ENV !== 'production') && onComplete) {
                        onComplete(params);
                    }
                } catch (err) {
                    console.error('Error in payment completion callback:', err);
                    if (err.message && err.message.includes('message channel closed')) {
                        console.warn('Browser extension interference detected during payment completion');
                    }
                }
            };

            // Preparar datos de configuración según documentación oficial de Niubiz
            const configData = {
                sessiontoken: activeSessionKey,
                channel: 'web',
                merchantid: process.env.NEXT_PUBLIC_NIUBIZ_MERCHANT_ID || '456879852',
                purchasenumber: purchaseNumber,
                amount: parseFloat(amount),
                expirationminutes: 20,
                timeouturl: `${window.location.origin}/payment-result?status=timeout`,
                merchantlogo: `${window.location.origin}/hotel.svg`,
                formbuttoncolor: '#0066cc',
                // Según documentación oficial, 'action' es la URL donde Niubiz hace POST con los datos
                action: `${window.location.origin}/api/payment/callback`,
                complete: safeOnComplete
            };

            // Validar datos antes de configurar
            if (!validateNiubizData(configData)) {
                cleanup();
                return;
            }

            // Configurando checkout de Niubiz con datos validados

            // Interceptar errores de red antes de configurar
            const originalFetch = window.fetch;
            window.fetch = function(...args) {
                return originalFetch.apply(this, args).catch(err => {
                    if (err.message && err.message.includes('401')) {
                        console.error('Niubiz API authentication failed - check merchant credentials');
                        setError('Error de autenticación con Niubiz. Verifica las credenciales del merchant.');
                        setPaymentStatus('error');
                    }
                    throw err;
                });
            };

            window.VisanetCheckout.configure(configData);
            
            // Crear el botón de pago en el contenedor especificado
            try {
                window.VisanetCheckout.open('niubiz-payment-button');
                // Checkout de Niubiz configurado exitosamente
                
                // En desarrollo, actualizar estado aunque el componente parezca desmontado
                if (isComponentMounted.current || process.env.NODE_ENV !== 'production') {
                    setPaymentStatus('ready');
                    setRetryCount(0); // Reset retry count on success
                    
                    // Limpiar cualquier timeout pendiente
                    if (timeoutRef.current) {
                        clearTimeout(timeoutRef.current);
                        timeoutRef.current = null;
                    }
                }
            } catch (openError) {
                console.error('Error opening Niubiz checkout:', openError);
                
                // Manejo específico para errores comunes
                if (openError.message && openError.message.includes('JSON')) {
                    setError('Error de comunicación con Niubiz. Intenta desactivar las extensiones del navegador.');
                } else if (openError.message && openError.message.includes('401')) {
                    setError('Error de autenticación con Niubiz. Verifica las credenciales del merchant.');
                } else {
                    setError('Error al abrir el formulario de pago: ' + openError.message);
                }
                setPaymentStatus('error');
                
                // Restaurar fetch original
                 if (originalFetch) {
                     window.fetch = originalFetch;
                 }
                 
                 // Limpiar listener de errores
                 cleanup();
             }
        } catch (err) {
            console.error('Error configuring Niubiz checkout:', err);
            
            // Restaurar fetch original en caso de error
            if (typeof originalFetch !== 'undefined') {
                window.fetch = originalFetch;
            }
            
            if (!isComponentMounted.current) {
                console.warn('Component unmounted, ignoring configuration error');
                return;
            }
            
            // Manejo específico para diferentes tipos de errores con mejor logging
            let errorMessage = 'Error desconocido al configurar el pago';
            
            if (err.message && err.message.includes('message channel closed')) {
                errorMessage = 'Error de comunicación del navegador. Las extensiones del navegador pueden estar interfiriendo. Por favor, desactívalas temporalmente e inténtalo de nuevo.';
            } else if (err.message && err.message.includes('JSON')) {
                errorMessage = 'Error de formato de datos con Niubiz. Intenta recargar la página o desactivar extensiones del navegador.';
            } else if (err.message && err.message.includes('401') || err.message && err.message.includes('Unauthorized') || err.status === 401) {
                errorMessage = 'Error de autenticación (401): Las credenciales de Niubiz son inválidas o han expirado. Verifica el merchant ID y las configuraciones del entorno.';
                console.error('401 Error Details:', {
                    merchantId: process.env.NEXT_PUBLIC_NIUBIZ_MERCHANT_ID,
                    sessionKey: activeSessionKey,
                    environment: process.env.NODE_ENV,
                    timestamp: new Date().toISOString(),
                    errorMessage: err.message
                });
            } else if (err.message && err.message.includes('Console is disabled')) {
                errorMessage = 'El navegador tiene la consola deshabilitada. Esto puede interferir con Niubiz. Intenta en otro navegador o modo incógnito.';
            } else if (err.message) {
                errorMessage = 'Error configuring payment form: ' + err.message;
            }
            
            setError(errorMessage);
            setPaymentStatus('error');
            setRetryCount(0); // Reset counter on error
            
            // Limpiar listener de errores
            cleanup();
        }
    }, [sessionKey, externalSessionKey, amount, purchaseNumber]);

    // Crear session token automáticamente cuando se tienen los parámetros
    // Solo si no hay un sessionKey externo
    useEffect(() => {
        if (amount && purchaseNumber && !externalSessionKey && !sessionKey && !loading && isComponentMounted.current) {
            // Pequeña demora para evitar conflictos con HMR
            const timer = setTimeout(() => {
                if (isComponentMounted.current && !sessionKey && !loading) {
                    // Creando token de sesión automáticamente después del delay
                    createSessionToken();
                }
            }, 100);
            
            return () => clearTimeout(timer);
        }
    }, [amount, purchaseNumber, externalSessionKey, sessionKey, loading]);

    // Función para abrir el formulario de pago
    const openPaymentForm = useCallback(async () => {
        if (!window.VisanetCheckout) {
            setError('VisanetCheckout no está disponible');
            return;
        }

        try {
            // Abriendo formulario de pago
            setPaymentStatus('processing');
            
            // Verificar salud de la API antes de abrir el formulario
            const isApiHealthy = await checkNiubizApiHealth();
            if (!isApiHealthy) {
                console.error('API health check failed, aborting payment form opening');
                return;
            }
            
            window.VisanetCheckout.open();
        } catch (error) {
            console.error('Error opening payment form:', error);
            
            // Manejo específico de errores al abrir el formulario
            let errorMessage = 'Error al abrir el formulario de pago';
            
            if (error.message && error.message.includes('401')) {
                errorMessage = 'Error de autenticación: Verifica las credenciales de Niubiz.';
            } else if (error.message && error.message.includes('extension')) {
                errorMessage = 'Las extensiones del navegador están interfiriendo. Intenta en modo incógnito.';
            } else if (error.message) {
                errorMessage = `Error al abrir el formulario de pago: ${error.message}`;
            }
            
            setError(errorMessage);
            setPaymentStatus('error');
        }
    }, [checkNiubizApiHealth]);

    return {
        sessionKey,
        loading,
        error,
        paymentStatus,
        scriptLoaded,
        retryCount,
        createSessionToken,
        authorizePayment,
        configureNiubizCheckout,
        markScriptLoaded,
        openPaymentForm,
        // Estados derivados
        isReady: !!(externalSessionKey || sessionKey) && !loading && scriptLoaded && isComponentMounted.current,
        hasError: !!error,
        // Estado del componente para debugging
        isComponentMounted: isComponentMounted.current
    };
}
