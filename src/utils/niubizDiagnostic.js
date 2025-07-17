/**
 * Utilidad de diagnóstico para Niubiz Payment Gateway
 * Ayuda a identificar problemas comunes de configuración y conectividad
 */

export class NiubizDiagnostic {
    constructor() {
        this.results = [];
        this.errors = [];
        this.warnings = [];
    }

    // Verificar variables de entorno
    async checkEnvironmentVariables() {
        console.log('🔍 Verificando variables de entorno...');
        
        const requiredVars = {
            'NEXT_PUBLIC_NIUBIZ_MERCHANT_ID': process.env.NEXT_PUBLIC_NIUBIZ_MERCHANT_ID,
            'NEXT_PUBLIC_NIUBIZ_API_BASE_URL': process.env.NEXT_PUBLIC_NIUBIZ_API_BASE_URL,
            'NEXT_PUBLIC_NIUBIZ_ENVIRONMENT': process.env.NEXT_PUBLIC_NIUBIZ_ENVIRONMENT
        };

        for (const [key, value] of Object.entries(requiredVars)) {
            if (!value) {
                this.errors.push(`❌ Variable de entorno faltante: ${key}`);
            } else {
                this.results.push(`✅ ${key}: ${value}`);
            }
        }

        // Verificar merchant ID específico
        const merchantId = process.env.NEXT_PUBLIC_NIUBIZ_MERCHANT_ID;
        if (merchantId) {
            if (merchantId === '341198210' || merchantId === '456879852') {
                this.results.push(`✅ Merchant ID válido para testing: ${merchantId}`);
            } else {
                this.warnings.push(`⚠️ Merchant ID no reconocido: ${merchantId}. Asegúrate de que sea válido.`);
            }
        }
    }

    // Verificar conectividad con APIs de Niubiz
    async checkNiubizConnectivity() {
        console.log('🌐 Verificando conectividad con Niubiz...');
        
        const baseUrl = process.env.NEXT_PUBLIC_NIUBIZ_API_BASE_URL || 'https://apisandbox.vnforappstest.com';
        const merchantId = process.env.NEXT_PUBLIC_NIUBIZ_MERCHANT_ID || '341198210';

        // Test endpoints
        const endpoints = [
            {
                name: 'Security API',
                url: `${baseUrl}/api.security/v1/security`,
                method: 'POST'
            },
            {
                name: 'Session API',
                url: `${baseUrl}/api.ecommerce/v2/ecommerce/token/session/${merchantId}`,
                method: 'POST'
            },
            {
                name: 'Authorization API',
                url: `${baseUrl}/api.authorization/v3/authorization/ecommerce/${merchantId}`,
                method: 'POST'
            },
            {
                name: 'Confirmation API',
                url: `${baseUrl}/api.confirmation/v1/confirmation/ecommerce/${merchantId}`,
                method: 'POST'
            }
        ];

        for (const endpoint of endpoints) {
            try {
                const response = await fetch(endpoint.url, {
                    method: 'HEAD', // Solo verificar que el endpoint responda
                    mode: 'no-cors' // Evitar problemas de CORS en el diagnóstico
                });
                
                this.results.push(`✅ ${endpoint.name} - Endpoint accesible`);
            } catch (error) {
                if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                    this.errors.push(`❌ ${endpoint.name} - No se puede conectar (${endpoint.url})`);
                } else {
                    this.warnings.push(`⚠️ ${endpoint.name} - ${error.message}`);
                }
            }
        }
    }

    // Verificar script de Niubiz
    checkNiubizScript() {
        console.log('📜 Verificando script de Niubiz...');
        
        if (typeof window !== 'undefined') {
            if (window.VisanetCheckout) {
                this.results.push('✅ VisanetCheckout está disponible');
                
                // Verificar métodos disponibles
                const methods = ['configure', 'open'];
                methods.forEach(method => {
                    if (typeof window.VisanetCheckout[method] === 'function') {
                        this.results.push(`✅ Método ${method} disponible`);
                    } else {
                        this.errors.push(`❌ Método ${method} no disponible`);
                    }
                });
            } else {
                this.errors.push('❌ VisanetCheckout no está disponible');
                this.errors.push('   Verifica que el script de Niubiz se haya cargado correctamente');
            }
        } else {
            this.warnings.push('⚠️ Diagnóstico ejecutándose en servidor (window no disponible)');
        }
    }

    // Verificar extensiones del navegador
    checkBrowserExtensions() {
        console.log('🔌 Verificando interferencia de extensiones...');
        
        if (typeof window !== 'undefined') {
            // Detectar extensiones comunes que pueden interferir
            const extensionIndicators = [
                'chrome.runtime',
                'browser.runtime',
                '__REACT_DEVTOOLS_GLOBAL_HOOK__',
                '__REDUX_DEVTOOLS_EXTENSION__'
            ];

            let extensionsDetected = 0;
            extensionIndicators.forEach(indicator => {
                if (window[indicator]) {
                    extensionsDetected++;
                }
            });

            if (extensionsDetected > 0) {
                this.warnings.push(`⚠️ ${extensionsDetected} extensiones detectadas que podrían interferir`);
                this.warnings.push('   Considera probar en modo incógnito si hay problemas');
            } else {
                this.results.push('✅ No se detectaron extensiones problemáticas');
            }
        }
    }

    // Verificar configuración de red
    async checkNetworkConfiguration() {
        console.log('🌍 Verificando configuración de red...');
        
        try {
            // Test de conectividad básica
            const testUrl = 'https://www.google.com';
            const response = await fetch(testUrl, { 
                method: 'HEAD',
                mode: 'no-cors',
                cache: 'no-cache'
            });
            
            this.results.push('✅ Conectividad a internet disponible');
        } catch (error) {
            this.errors.push('❌ Problemas de conectividad a internet');
        }

        // Verificar si estamos en HTTPS (requerido para producción)
        if (typeof window !== 'undefined') {
            if (window.location.protocol === 'https:' || window.location.hostname === 'localhost') {
                this.results.push('✅ Protocolo seguro (HTTPS o localhost)');
            } else {
                this.warnings.push('⚠️ No se está usando HTTPS - requerido para producción');
            }
        }
    }

    // Verificar APIs locales
    async checkLocalAPIs() {
        console.log('🏠 Verificando APIs locales...');
        
        const localEndpoints = [
            '/api/payment/session',
            '/api/payment/authorization',
            '/api/payment/confirmation',
            '/api/payment/reversal',
            '/api/payment/refund',
            '/api/payment/refund-query'
        ];

        for (const endpoint of localEndpoints) {
            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ test: true })
                });

                if (response.status === 405) {
                    this.results.push(`✅ ${endpoint} - Endpoint disponible (método no permitido es esperado)`);
                } else if (response.status < 500) {
                    this.results.push(`✅ ${endpoint} - Endpoint disponible`);
                } else {
                    this.warnings.push(`⚠️ ${endpoint} - Error del servidor (${response.status})`);
                }
            } catch (error) {
                this.errors.push(`❌ ${endpoint} - No disponible: ${error.message}`);
            }
        }
    }

    // Ejecutar diagnóstico completo
    async runFullDiagnostic() {
        console.log('🚀 Iniciando diagnóstico completo de Niubiz...');
        
        this.results = [];
        this.errors = [];
        this.warnings = [];

        await this.checkEnvironmentVariables();
        await this.checkNiubizConnectivity();
        this.checkNiubizScript();
        this.checkBrowserExtensions();
        await this.checkNetworkConfiguration();
        await this.checkLocalAPIs();

        return this.generateReport();
    }

    // Generar reporte
    generateReport() {
        const report = {
            timestamp: new Date().toISOString(),
            summary: {
                total: this.results.length + this.errors.length + this.warnings.length,
                success: this.results.length,
                errors: this.errors.length,
                warnings: this.warnings.length
            },
            results: this.results,
            errors: this.errors,
            warnings: this.warnings,
            recommendations: this.generateRecommendations()
        };

        console.log('📊 Reporte de diagnóstico:', report);
        return report;
    }

    // Generar recomendaciones
    generateRecommendations() {
        const recommendations = [];

        if (this.errors.length > 0) {
            recommendations.push('🔧 Corrige los errores críticos antes de continuar');
        }

        if (this.warnings.some(w => w.includes('extensiones'))) {
            recommendations.push('🔌 Prueba en modo incógnito para descartar interferencia de extensiones');
        }

        if (this.errors.some(e => e.includes('Variable de entorno'))) {
            recommendations.push('⚙️ Configura todas las variables de entorno requeridas en .env.local');
        }

        if (this.errors.some(e => e.includes('VisanetCheckout'))) {
            recommendations.push('📜 Verifica que el script de Niubiz se esté cargando correctamente');
        }

        if (this.errors.some(e => e.includes('conectar'))) {
            recommendations.push('🌐 Verifica tu conexión a internet y configuración de firewall');
        }

        if (recommendations.length === 0) {
            recommendations.push('✅ La configuración parece correcta. Si persisten los problemas, revisa los logs del navegador.');
        }

        return recommendations;
    }
}

// Función de conveniencia para ejecutar diagnóstico
export const runNiubizDiagnostic = async () => {
    const diagnostic = new NiubizDiagnostic();
    return await diagnostic.runFullDiagnostic();
};

// Función para mostrar diagnóstico en consola
export const logNiubizDiagnostic = async () => {
    const report = await runNiubizDiagnostic();
    
    console.group('🔍 DIAGNÓSTICO NIUBIZ');
    console.log('📊 Resumen:', report.summary);
    
    if (report.results.length > 0) {
        console.group('✅ Resultados exitosos:');
        report.results.forEach(result => console.log(result));
        console.groupEnd();
    }
    
    if (report.warnings.length > 0) {
        console.group('⚠️ Advertencias:');
        report.warnings.forEach(warning => console.log(warning));
        console.groupEnd();
    }
    
    if (report.errors.length > 0) {
        console.group('❌ Errores:');
        report.errors.forEach(error => console.log(error));
        console.groupEnd();
    }
    
    if (report.recommendations.length > 0) {
        console.group('💡 Recomendaciones:');
        report.recommendations.forEach(rec => console.log(rec));
        console.groupEnd();
    }
    
    console.groupEnd();
    
    return report;
};