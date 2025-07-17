// src/controller/paymentController.js

import axios from 'axios';
import Reservation from '@/models/Reservation.js';

const NIUBIZ_API_USER = process.env.NIUBIZ_API_USER;
const NIUBIZ_API_PASSWORD = process.env.NIUBIZ_API_PASSWORD;
const NIUBIZ_MERCHANT_ID = process.env.NIUBIZ_MERCHANT_ID;
const NIUBIZ_API_URL = 'https://apisandbox.vnforappstest.com'; // URL original que funciona
// const NIUBIZ_API_URL = 'https://apisandbox.vnforapps.com'; // URL alternativa (no existe)
// const NIUBIZ_API_URL = 'https://apiprod.vnforapps.com'; // Producción

import { Buffer } from 'buffer';

// Almacén temporal para datos de sesión (en producción usar Redis o base de datos)
const sessionStore = new Map();

// Función para limpiar sesiones expiradas
const cleanExpiredSessions = () => {
    const now = Date.now();
    for (const [sessionKey, data] of sessionStore.entries()) {
        // Eliminar sesiones que han expirado (más de 1 hora)
        if (now - data.timestamp > 3600000) {
            sessionStore.delete(sessionKey);
            console.log('Cleaned expired session:', sessionKey);
        }
    }
};

// Función auxiliar para formatear fecha en formato yyMMddHHmmss
const formatTransactionDate = (date = new Date()) => {
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${year}${month}${day}${hours}${minutes}${seconds}`;
};

// 1. Get Security Token
const getSecurityToken = async (username, password) => {
    try {
        const credentials = Buffer.from(`${username}:${password}`).toString('base64');
        const response = await axios.get(`${NIUBIZ_API_URL}/api.security/v1/security`, {
            headers: {
                'Authorization': `Basic ${credentials}`,
            },
        });
        // The response is the token itself
        return response.data;
    } catch (error) {
        console.error('Error getting security token:', error.response ? error.response.data : error.message);
        throw new Error('Failed to get security token');
    }
};

// 2. Create Session Token
export const createSessionToken = async (req, res) => {
    try {
        // Procesando solicitud de token de sesión
        const { amount, purchaseNumber, antifraud, dataMap } = req.body;

        const securityToken = await getSecurityToken(NIUBIZ_API_USER, NIUBIZ_API_PASSWORD);
        // Token de seguridad obtenido

        const sessionData = {
            channel: 'web',
            amount: Number(amount),
            antifraud: antifraud || {
                clientIp: req.ip || '127.0.0.1',
                merchantDefineData: {
                    MDD4: 'integraciones@niubiz.com.pe',
                    MDD32: Date.now().toString(),
                    MDD75: 'Registrado',
                    MDD77: '458'
                }
            }
        };

        // Agregar dataMap si se proporciona (opcional según documentación)
        if (dataMap) {
            sessionData.dataMap = dataMap;
        }

        // Enviando datos de sesión a Niubiz

        const response = await axios.post(
            `${NIUBIZ_API_URL}/api.ecommerce/v2/ecommerce/token/session/${NIUBIZ_MERCHANT_ID}`,
            sessionData,
            {
                headers: {
                    'Authorization': securityToken,
                    'Content-Type': 'application/json',
                },
            }
        );

        // Respuesta de token de sesión recibida
        
        // Almacenar datos de la sesión para uso posterior en autorización
        const sessionKey = response.data.sessionKey;
        sessionStore.set(sessionKey, {
            amount: amount,
            purchaseNumber: purchaseNumber,
            timestamp: Date.now()
        });
        // Datos de sesión almacenados correctamente
        
        res.status(200).json({ 
            success: true, 
            sessionKey: sessionKey,
            expirationTime: response.data.expirationTime
        });
    } catch (error) {
        console.error('Error creating session token:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status,
            headers: error.response?.headers
        });
        res.status(500).json({ 
            error: 'Failed to create session token',
            details: error.response?.data || error.message
        });
    }
};

// 3. Authorize Payment
export const authorizePayment = async (req, res) => {
    try {
        // Procesando solicitud de autorización de pago
        let { transactionToken, purchaseNumber, amount, reservationId } = req.body;
        
        // Validar parámetros requeridos
        if (!transactionToken) {
            return res.status(400).json({
                error: 'Missing required parameter: transactionToken'
            });
        }
        
        // Si faltan purchaseNumber o amount, intentar recuperarlos del sessionStore
        if (!purchaseNumber || !amount) {
            // Buscando datos faltantes en el almacén de sesión
            
            // Buscar en todas las sesiones almacenadas (en producción usar una búsqueda más eficiente)
            let sessionData = null;
            for (const [sessionKey, data] of sessionStore.entries()) {
                // Verificar si la sesión no ha expirado (1 hora)
                if (Date.now() - data.timestamp < 3600000) {
                    // Verificando datos de sesión almacenados
                    // En este caso, usamos los datos de la sesión más reciente
                    // En una implementación más robusta, se podría asociar el transactionToken con el sessionKey
                    if (!sessionData || data.timestamp > sessionData.timestamp) {
                        sessionData = data;
                    }
                }
            }
            
            if (sessionData) {
                purchaseNumber = purchaseNumber || sessionData.purchaseNumber;
                amount = amount || sessionData.amount;
                // Datos recuperados del almacén de sesión
            }
        }
        
        if (!purchaseNumber || !amount) {
            return res.status(400).json({
                error: 'Missing required parameters: purchaseNumber and amount are required for authorization',
                details: 'These parameters should be provided in the request or available in session store'
            });
        }
        
        const securityToken = await getSecurityToken(NIUBIZ_API_USER, NIUBIZ_API_PASSWORD);
        // Token de seguridad obtenido para autorización

        const authData = {
            channel: 'web',
            captureType: 'manual',
            countable: true,
            order: {
                tokenId: transactionToken,
                purchaseNumber: parseInt(purchaseNumber),
                amount: parseFloat(amount).toFixed(2),
                currency: 'PEN'
            }
        };
        
        // Validando datos de autorización antes del envío

        const response = await axios.post(
            `${NIUBIZ_API_URL}/api.authorization/v3/authorization/ecommerce/${NIUBIZ_MERCHANT_ID}`,
            authData,
            {
                headers: {
                    'Authorization': securityToken,
                    'Content-Type': 'application/json',
                },
            }
        );

        // Respuesta de autorización recibida

        // Manejar respuesta de Niubiz - pueden venir diferentes formatos
        let isSuccess = false;
        let transactionId = null;
        let actionCode = null;
        let actionDescription = null;
        
        // Verificar si la respuesta tiene el formato estándar de Niubiz
        if (response.data && response.data.dataMap) {
            actionCode = response.data.dataMap.ACTION_CODE;
            actionDescription = response.data.dataMap.ACTION_DESCRIPTION;
            transactionId = response.data.dataMap.TRANSACTION_ID;
            
            // Código 000 indica éxito
            isSuccess = actionCode === '000';
        } else if (response.data && response.data.data) {
            // Formato alternativo de respuesta de Niubiz
            const status = response.data.data.STATUS;
            transactionId = response.data.data.SIGNATURE;
            
            // STATUS 'Accept' indica éxito, aunque venga con errorCode 400
            isSuccess = status === 'Accept';
            actionCode = status;
            actionDescription = `Transaction ${status}`;
        }
        
        if (isSuccess && transactionId) {
            // Pago autorizado exitosamente
            
            if (reservationId) {
                await Reservation.updateReservationPaymentStatus(reservationId, transactionId, 'approved');
            }
            
            res.status(200).json({ 
                success: true, 
                transactionId,
                actionCode,
                actionDescription,
                details: response.data
            });
        } else {
            const errorCode = actionCode || 'unknown';
            const errorMessage = actionDescription || 'Payment authorization failed';
            
            // Autorización de pago falló
            
            if (reservationId) {
                await Reservation.updateReservationPaymentStatus(reservationId, null, 'rejected');
            }
            
            res.status(400).json({ 
                success: false, 
                errorCode, 
                message: errorMessage,
                details: response.data
            });
        }
    } catch (error) {
        console.error('Error authorizing payment:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status,
            headers: error.response?.headers
        });
        
        // Cuando hay un error, también se debe actualizar el estado del pago a 'rejected'
        if (req.body.reservationId) {
            try {
                await Reservation.updateReservationPaymentStatus(req.body.reservationId, null, 'rejected');
            } catch (dbError) {
                console.error('Error updating reservation status:', dbError);
            }
        }
        
        res.status(500).json({ 
            error: 'Failed to authorize payment',
            details: error.response?.data || error.message
        });
    } finally {
        // Limpiar sesiones expiradas
        cleanExpiredSessions();
    }
};

// 4. Confirm Payment (API de Confirmación)
export const confirmPayment = async (req, res) => {
    try {
        // Procesando solicitud de confirmación de pago
        const { transactionId, purchaseNumber, amount, authorizedAmount } = req.body;
        
        // Validando parámetros requeridos
        
        // Validar parámetros requeridos
        if (!transactionId || !purchaseNumber || !amount) {
            // Validación falló - parámetros faltantes
            return res.status(400).json({
                error: 'Missing required parameters',
                details: 'transactionId, purchaseNumber, and amount are required',
                received: { transactionId, purchaseNumber, amount }
            });
        }
        
        const securityToken = await getSecurityToken(NIUBIZ_API_USER, NIUBIZ_API_PASSWORD);
        // Token de seguridad obtenido para confirmación

        // Estructura corregida según especificación oficial de Niubiz
        const confirmData = {
            channel: 'web',
            captureType: 'automatic',
            countable: true,
            order: {
                purchaseNumber: parseInt(purchaseNumber),
                amount: parseFloat(amount).toFixed(2),
                authorizedAmount: authorizedAmount ? parseFloat(authorizedAmount).toFixed(2) : parseFloat(amount).toFixed(2),
                currency: 'PEN'
            }
        };

        // Enviando datos de confirmación a Niubiz

        const response = await axios.post(
            `${NIUBIZ_API_URL}/api.confirmation/v1/confirmation/ecommerce/${NIUBIZ_MERCHANT_ID}/${transactionId}`,
            confirmData,
            {
                headers: {
                    'Authorization': securityToken,
                    'Content-Type': 'application/json',
                },
                timeout: 30000 // 30 segundos timeout
            }
        );

        // Respuesta de confirmación recibida
        
        res.status(200).json({ 
            success: true,
            confirmed: true,
            transactionId: transactionId,
            ...response.data 
        });
    } catch (error) {
        console.error('Error confirming payment:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status,
            config: {
                url: error.config?.url,
                method: error.config?.method,
                headers: error.config?.headers
            }
        });
        
        // Manejo específico de errores de Niubiz
        if (error.response?.status === 401) {
            res.status(401).json({ 
                error: 'Authentication failed',
                details: 'Invalid credentials or expired token',
                niubizError: error.response?.data
            });
        } else if (error.response?.status === 400) {
            res.status(400).json({ 
                error: 'Bad request',
                details: 'Invalid parameters or transaction already confirmed',
                niubizError: error.response?.data
            });
        } else if (error.response?.status === 404) {
            res.status(404).json({ 
                error: 'Transaction not found',
                details: 'The transaction ID does not exist or is invalid',
                niubizError: error.response?.data
            });
        } else {
            res.status(500).json({ 
                error: 'Failed to confirm payment',
                details: error.response?.data || error.message,
                transactionId: req.body.transactionId
            });
        }
    }
};

// 5. Reversal Payment (API de Reversa)
export const reversalPayment = async (req, res) => {
    try {
        // Procesando solicitud de reversa de pago
        const { purchaseNumber, transactionDate } = req.body;
        
        const securityToken = await getSecurityToken(NIUBIZ_API_USER, NIUBIZ_API_PASSWORD);
        // Token de seguridad obtenido para reversa

        const reversalData = {
            channel: 'pasarela',
            order: {
                purchaseNumber: parseInt(purchaseNumber),
                transactionDate: transactionDate || formatTransactionDate()
            }
        };

        // Enviando datos de reversa a Niubiz

        const response = await axios.post(
            `${NIUBIZ_API_URL}/api.authorization/v3/reverse/ecommerce/${NIUBIZ_MERCHANT_ID}`,
            reversalData,
            {
                headers: {
                    'Authorization': securityToken,
                    'Content-Type': 'application/json',
                },
            }
        );

        // Respuesta de reversa recibida
        res.status(200).json({ 
            success: true,
            ...response.data 
        });
    } catch (error) {
        console.error('Error processing reversal:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
        });
        
        res.status(500).json({ 
            error: 'Failed to process reversal',
            details: error.response?.data || error.message
        });
    }
};

// 6. Refund Payment (API de Devoluciones)
export const refundPayment = async (req, res) => {
    try {
        // Procesando solicitud de devolución
        const { transactionId, ruc, comment, externalReferenceId, amount } = req.body;
        
        const securityToken = await getSecurityToken(NIUBIZ_API_USER, NIUBIZ_API_PASSWORD);
        // Token de seguridad obtenido para devolución

        const refundData = {
            ruc: ruc,
            comment: comment,
            externalReferenceId: externalReferenceId,
            amount: Number(amount)
        };

        // Enviando datos de devolución a Niubiz

        const response = await axios.post(
            `${NIUBIZ_API_URL}/api.refund/v1/refund/${NIUBIZ_MERCHANT_ID}/${transactionId}`,
            refundData,
            {
                headers: {
                    'Authorization': securityToken,
                    'Content-Type': 'application/json',
                },
            }
        );

        // Respuesta de devolución recibida
        res.status(200).json({ 
            success: true,
            ...response.data 
        });
    } catch (error) {
        console.error('Error processing refund:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
        });
        
        res.status(500).json({ 
            error: 'Failed to process refund',
            details: error.response?.data || error.message
        });
    }
};

// 7. Query Refund (API de Consulta de Devoluciones)
export const queryRefund = async (req, res) => {
    try {
        // Procesando consulta de devolución
        const { searchType = '01', codeSearch } = req.body;
        
        const securityToken = await getSecurityToken(NIUBIZ_API_USER, NIUBIZ_API_PASSWORD);
        // Token de seguridad obtenido para consulta de devolución

        const queryData = {
            searchtype: searchType,
            codeSearch: codeSearch
        };

        // Enviando consulta de devolución a Niubiz

        const response = await axios.post(
            `${NIUBIZ_API_URL}/api.refund/v1/queryRefund/${NIUBIZ_MERCHANT_ID}`,
            queryData,
            {
                headers: {
                    'Authorization': securityToken,
                    'Content-Type': 'application/json',
                },
            }
        );

        // Respuesta de consulta de devolución recibida
        res.status(200).json({ 
            success: true,
            ...response.data 
        });
    } catch (error) {
        console.error('Error querying refund:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
        });
        
        res.status(500).json({ 
            error: 'Failed to query refund',
            details: error.response?.data || error.message
        });
    }
};