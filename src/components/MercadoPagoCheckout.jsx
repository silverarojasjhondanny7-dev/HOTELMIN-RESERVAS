import React, { useEffect, useState } from 'react';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';

const MercadoPagoCheckout = ({ 
  amount, 
  reservationId = null, 
  onSuccess, 
  onError, 
  onReady,
  customerEmail = 'test@test.com'
}) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const initializeMP = async () => {
      const publicKey = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY;
      
      if (!publicKey) {
        console.error('NEXT_PUBLIC_MP_PUBLIC_KEY no está configurado');
        onError?.('Error de configuración: Clave pública no encontrada');
        return;
      }

      try {
        // Inicializar MercadoPago con configuración para Perú
        initMercadoPago(publicKey, {
          locale: 'es-PE'
        });
        setIsInitialized(true);
        console.log('MercadoPago inicializado correctamente para Checkout Bricks');
        
        onReady?.();
      } catch (error) {
        console.error('Error al inicializar MercadoPago:', error);
        onError?.('Error al inicializar el sistema de pagos');
      }
    };

    initializeMP();
  }, [onError, onReady]);

  const handleSubmit = async (formData) => {
    if (loading) return;
    
    setLoading(true);
    
    try {
      console.log('=== DATOS COMPLETOS DEL FORMULARIO ===');
      console.log('formData completo:', JSON.stringify(formData, null, 2));
      console.log('Claves disponibles:', Object.keys(formData));
      console.log('=== FIN DATOS FORMULARIO ===');
      
      console.log('Procesando pago con Checkout Bricks:', {
        amount,
        reservationId,
        paymentMethodId: formData.payment_method_id,
        token: formData.token ? 'Presente' : 'Ausente',
        formDataCompleto: formData
      });

      // Validar que tenemos los datos necesarios según la documentación de MP
      // Los campos mínimos requeridos son: token, payment_method_id, installments, y payer.email
      if (!formData.payment_method_id) {
        throw new Error('payment_method_id es requerido pero no se recibió del formulario');
      }
      
      // Para métodos de pago con tarjeta, el token es obligatorio
      if (formData.payment_method_id && formData.payment_method_id.includes('card') && !formData.token) {
        console.warn('Token no recibido para método de pago con tarjeta:', formData.payment_method_id);
      }

      const response = await fetch('/api/payments/mercadopago/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: formData.token,
          payment_method_id: formData.payment_method_id,
          issuer_id: formData.issuer_id,
          installments: formData.installments,
          amount: amount,
          reservationId: reservationId || null,
          payer: {
            email: customerEmail,
            identification: formData.payer?.identification || {
              type: 'DNI',
              number: '123456789'
            }
          }
        })
      });

      const result = await response.json();
      
      if (result.success) {
        onSuccess?.(result.data);
      } else {
        onError?.(result.message || 'Error al procesar el pago');
      }
    } catch (error) {
      console.error('Error al procesar el pago:', error);
      onError?.(error.message || 'Error de conexión al procesar el pago');
    } finally {
      setLoading(false);
    }
  };

  const handleError = (error) => {
    console.error('Error en Payment Brick:', error);
    onError?.(error.message || 'Error en el formulario de pago');
  };

  if (!isInitialized) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Inicializando sistema de pagos...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{margin: 0, padding: 0}}>
      {/* Eliminamos la sección de Pago Seguro duplicada ya que está en el detalle de reserva */}

      {/* Payment Brick configurado correctamente para Guest Flow */}
      <Payment
        initialization={{
          amount: amount,
          payer: {
            email: customerEmail
          }
        }}
        customization={{
          paymentMethods: {
            creditCard: 'all',
            debitCard: 'all',
            mercadoPago: 'all'
          },
          visual: {
            style: {
              theme: 'default'
            }
          }
        }}
        onSubmit={async ({ selectedPaymentMethod, formData }) => {
          console.log('onSubmit llamado con:');
          console.log('selectedPaymentMethod:', selectedPaymentMethod);
          console.log('formData:', formData);
          
          try {
            await handleSubmit(formData);
            return { success: true };
          } catch (error) {
            console.error('Error en onSubmit:', error);
            throw error;
          }
        }}
        onReady={() => console.log('Payment Brick está listo')}
        onError={handleError}
      />
      
      {loading && (
        <div className="mt-4 text-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">Procesando pago...</p>
        </div>
      )}
    </div>
  );
};

export default MercadoPagoCheckout;