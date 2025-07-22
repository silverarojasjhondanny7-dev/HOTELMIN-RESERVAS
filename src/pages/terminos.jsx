// src/pages/terminos.jsx
import React from 'react';
import Menu from './menu';
import Link from 'next/link';

const TerminosPage = () => {
    return (
        <div>
            <Menu />
            <div style={{ padding: '40px 20px', maxWidth: '900px', margin: '0 auto', lineHeight: '1.6' }}>
                <h1 style={{ textAlign: 'center', marginBottom: '30px', color: '#2c3e50' }}>Términos y Condiciones</h1>
                
                <div style={{ backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '8px', marginBottom: '30px' }}>
                    <p style={{ margin: '0', fontStyle: 'italic', color: '#666' }}>
                        Última actualización: {new Date().toLocaleDateString('es-ES')}
                    </p>
                </div>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>1. Aceptación de los Términos</h2>
                    <p>
                        Al utilizar nuestro sitio web y realizar una reserva en Hotel Valle de los Celajes, 
                        usted acepta estar sujeto a estos términos y condiciones. Si no está de acuerdo con 
                        alguno de estos términos, no debe utilizar nuestros servicios.
                    </p>
                </section>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>2. Reservas y Pagos</h2>
                    <h3 style={{ color: '#34495e' }}>2.1 Proceso de Reserva</h3>
                    <ul>
                        <li>Las reservas pueden realizarse a través de nuestro sitio web las 24 horas del día.</li>
                        <li>Todas las reservas están sujetas a disponibilidad.</li>
                        <li>Se requiere proporcionar información personal válida y completa.</li>
                    </ul>
                    
                    <h3 style={{ color: '#34495e' }}>2.2 Opciones de Pago</h3>
                    <ul>
                        <li><strong>Pago en línea:</strong> Aceptamos tarjetas Visa, Mastercard, American Express, Diners Club y UnionPay a través de Niubiz.</li>
                        <li><strong>Pago en el hotel:</strong> Puede pagar al momento del check-in con efectivo o tarjeta.</li>
                        <li>Los precios están expresados en Soles Peruanos (PEN) e incluyen IGV.</li>
                    </ul>
                    
                    <h3 style={{ color: '#34495e' }}>2.3 Confirmación</h3>
                    <p>
                        Recibirá una confirmación de reserva por correo electrónico. Es su responsabilidad 
                        verificar que todos los detalles sean correctos.
                    </p>
                </section>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>3. Políticas del Hotel</h2>
                    <h3 style={{ color: '#34495e' }}>3.1 Check-in y Check-out</h3>
                    <ul>
                        <li><strong>Check-in:</strong> 2:00 PM</li>
                        <li><strong>Check-out:</strong> 12:00 PM</li>
                        <li>Check-in temprano o check-out tardío están sujetos a disponibilidad y pueden tener costo adicional.</li>
                    </ul>
                    
                    <h3 style={{ color: '#34495e' }}>3.2 Cancelaciones</h3>
                    <ul>
                        <li>Cancelaciones gratuitas hasta 24 horas antes de la fecha de llegada.</li>
                        <li>Cancelaciones tardías o no-shows pueden resultar en el cobro de la primera noche.</li>
                        <li>Para cancelar, contacte directamente al hotel.</li>
                    </ul>
                </section>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>4. Seguridad y Privacidad</h2>
                    <p>
                        Protegemos su información personal de acuerdo con las leyes de protección de datos aplicables. 
                        Los pagos en línea son procesados de forma segura a través de Niubiz, cumpliendo con los 
                        estándares PCI DSS.
                    </p>
                    <ul>
                        <li>No almacenamos información completa de tarjetas de crédito.</li>
                        <li>Utilizamos encriptación SSL para proteger sus datos.</li>
                        <li>Su información personal no será compartida con terceros sin su consentimiento.</li>
                    </ul>
                </section>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>5. Responsabilidades del Huésped</h2>
                    <ul>
                        <li>Proporcionar información de contacto válida y actualizada.</li>
                        <li>Presentar documento de identidad válido al momento del check-in.</li>
                        <li>Respetar las instalaciones y otros huéspedes.</li>
                        <li>Cumplir con las políticas del hotel durante su estadía.</li>
                    </ul>
                </section>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>6. Limitación de Responsabilidad</h2>
                    <p>
                        El hotel no será responsable por pérdidas indirectas, incidentales o consecuentes. 
                        Nuestra responsabilidad se limita al valor de los servicios contratados.
                    </p>
                </section>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>7. Modificaciones</h2>
                    <p>
                        Nos reservamos el derecho de modificar estos términos y condiciones en cualquier momento. 
                        Los cambios serán efectivos inmediatamente después de su publicación en el sitio web.
                    </p>
                </section>

                <section style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#2c3e50', borderBottom: '2px solid #3498db', paddingBottom: '10px' }}>8. Contacto</h2>
                    <p>
                        Para cualquier consulta sobre estos términos y condiciones, puede contactarnos:
                    </p>
                    <ul>
                        <li><strong>Email:</strong> info@hotelvallecelajes.com</li>
                        <li><strong>Teléfono:</strong> +51 900507780</li>
                        <li><strong>Dirección:</strong> Av. Principal 123, Valle de los Celajes, Talavera, Perú</li>
                    </ul>
                </section>

                <div style={{ 
                    backgroundColor: '#e8f4f8', 
                    padding: '20px', 
                    borderRadius: '8px',
                    textAlign: 'center',
                    marginTop: '40px'
                }}>
                    <p style={{ margin: '0', fontWeight: 'bold', color: '#2c3e50' }}>
                        Al realizar una reserva, usted confirma que ha leído, entendido y acepta estos términos y condiciones.
                    </p>
                    <div style={{ marginTop: '20px' }}>
                        <Link href="/reservas" style={{
                            backgroundColor: '#3498db',
                            color: 'white',
                            padding: '12px 24px',
                            borderRadius: '5px',
                            textDecoration: 'none',
                            fontWeight: 'bold',
                            marginRight: '15px'
                        }}>Hacer una Reserva</Link>
                        <Link href="/contacto" style={{
                            backgroundColor: '#95a5a6',
                            color: 'white',
                            padding: '12px 24px',
                            borderRadius: '5px',
                            textDecoration: 'none',
                            fontWeight: 'bold'
                        }}>Contactar</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TerminosPage;