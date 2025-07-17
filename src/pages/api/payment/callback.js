// API endpoint para recibir el callback POST de Niubiz
// Según documentación oficial: https://desarrolladores.niubiz.com.pe/docs/bot%C3%B3n-de-pago-1#

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Método no permitido' });
    }

    try {
        // Callback de Niubiz recibido

        // Niubiz puede enviar los datos en diferentes formatos
        // Intentar obtener los datos del body, query params, o form data
        let transactionToken, amount, purchaseNumber, actionCode, brand, card, merchantId, sessionKey;
        
        // Verificar si los datos vienen en el body (JSON)
        if (req.body && Object.keys(req.body).length > 0) {
            ({ transactionToken, amount, purchaseNumber, actionCode, brand, card, merchantId, sessionKey } = req.body);
        }
        // Si no están en el body, verificar en query params
        else if (req.query && Object.keys(req.query).length > 0) {
            ({ transactionToken, amount, purchaseNumber, actionCode, brand, card, merchantId, sessionKey } = req.query);
        }
        // También verificar si vienen como form data
        else {
            // Para form data, los parámetros estarían en req.body de todas formas
            transactionToken = req.body?.transactionToken || req.query?.transactionToken;
            amount = req.body?.amount || req.query?.amount;
            purchaseNumber = req.body?.purchaseNumber || req.query?.purchaseNumber;
            actionCode = req.body?.actionCode || req.query?.actionCode;
            brand = req.body?.brand || req.query?.brand;
            card = req.body?.card || req.query?.card;
            merchantId = req.body?.merchantId || req.query?.merchantId;
            sessionKey = req.body?.sessionKey || req.query?.sessionKey;
        }

        // Datos de Niubiz parseados correctamente

        // Si tenemos transactionToken pero faltan otros parámetros,
        // intentar extraerlos de la URL o usar valores por defecto
        if (transactionToken && (!amount || !purchaseNumber)) {
            // Token de transacción encontrado, verificando otros parámetros
            
            // Intentar extraer de la URL de referencia si está disponible
            const referer = req.headers.referer || req.headers.referrer;
            // Verificando URL de referencia
            if (referer) {
                try {
                    const url = new URL(referer);
                    amount = amount || url.searchParams.get('amount');
                    purchaseNumber = purchaseNumber || url.searchParams.get('purchaseNumber');
                    // Parámetros extraídos de la URL de referencia
                } catch (error) {
                    console.error('Error parsing referer URL:', error);
                }
            }
        }
        
        // Validar que tengamos todos los parámetros necesarios
        if (!transactionToken || !amount || !purchaseNumber) {
            console.error('Missing required parameters from Niubiz callback');
            return res.status(400).json({ 
                error: 'Missing required parameters from Niubiz callback',
                received: { transactionToken: !!transactionToken, amount: !!amount, purchaseNumber: !!purchaseNumber }
            });
        }

        // Construir URL de redirección con todos los parámetros
        const redirectParams = new URLSearchParams({
            transactionToken,
            amount,
            purchaseNumber
        });
        
        const redirectUrl = `/payment-result?${redirectParams.toString()}`;
        // Redirigiendo a página de resultado
        
        // Para un POST callback, necesitamos devolver HTML que redirija
        const redirectHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Procesando pago...</title>
                <meta http-equiv="refresh" content="0; url=${redirectUrl}">
            </head>
            <body>
                <p>Procesando pago, por favor espera...</p>
                <script>
                    window.location.href = '${redirectUrl}';
                </script>
            </body>
            </html>
        `;
        
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(redirectHtml);
        
    } catch (error) {
        console.error('Error processing Niubiz callback:', error);
        return res.status(500).json({ 
            message: 'Error interno del servidor',
            error: error.message 
        });
    }
}
