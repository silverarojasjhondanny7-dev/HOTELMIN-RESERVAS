// scripts/verify-mercadopago-config.js
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('dotenv').config();

function verifyMercadoPagoConfig() {
  console.log('🔍 Verificando configuración de MercadoPago...');
  
  const requiredEnvVars = [
    'NEXT_PUBLIC_MP_PUBLIC_KEY',
    'MP_ACCESS_TOKEN'
  ];
  
  const missingVars = [];
  const presentVars = [];
  
  requiredEnvVars.forEach(varName => {
    if (process.env[varName]) {
      presentVars.push(varName);
      console.log(`✅ ${varName}: Configurado`);
    } else {
      missingVars.push(varName);
      console.log(`❌ ${varName}: No configurado`);
    }
  });
  
  if (missingVars.length > 0) {
    console.log('\n⚠️  Variables de entorno faltantes:');
    missingVars.forEach(varName => {
      console.log(`   - ${varName}`);
    });
    console.log('\n📝 Asegúrate de configurar estas variables en tu archivo .env.local');
    process.exit(1);
  }
  
  console.log('\n✅ Configuración de MercadoPago verificada correctamente');
  console.log('🚀 Listo para producción');
}

verifyMercadoPagoConfig();