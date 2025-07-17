// src/pages/contacto.jsx
import React from 'react';
import Menu from './menu';
import styles from '@/styles/globals.css';

const ContactoPage = () => {
    return (
        <div>
            <Menu />
            <div style={{ padding: '40px 20px', maxWidth: '800px', margin: '0 auto' }}>
                <h1 style={{ textAlign: 'center', marginBottom: '30px', color: '#2c3e50' }}>Contáctenos</h1>
                
                <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
                    gap: '30px',
                    marginBottom: '40px'
                }}>
                    <div style={{ 
                        backgroundColor: '#f8f9fa', 
                        padding: '25px', 
                        borderRadius: '8px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>Información de Contacto</h3>
                        <div style={{ lineHeight: '1.8' }}>
                            <p><strong>Dirección:</strong><br />
                            Av. Principal 123, Valle de los Celajes<br />
                            Cusco, Perú</p>
                            
                            <p><strong>Teléfono:</strong><br />
                            +51 84 123-4567</p>
                            
                            <p><strong>Fax:</strong><br />
                            +51 84 123-4568</p>
                            
                            <p><strong>Correo Electrónico:</strong><br />
                            reservas@hotelvallecelajes.com<br />
                            info@hotelvallecelajes.com</p>
                        </div>
                    </div>
                    
                    <div style={{ 
                        backgroundColor: '#f8f9fa', 
                        padding: '25px', 
                        borderRadius: '8px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>Horarios de Atención</h3>
                        <div style={{ lineHeight: '1.8' }}>
                            <p><strong>Recepción:</strong><br />
                            24 horas, todos los días</p>
                            
                            <p><strong>Atención al Cliente:</strong><br />
                            Lunes a Viernes: 8:00 AM - 8:00 PM<br />
                            Sábados y Domingos: 9:00 AM - 6:00 PM</p>
                            
                            <p><strong>Check-in:</strong> 2:00 PM<br />
                            <strong>Check-out:</strong> 12:00 PM</p>
                        </div>
                    </div>
                </div>
                
                <div style={{ 
                    backgroundColor: '#e8f4f8', 
                    padding: '25px', 
                    borderRadius: '8px',
                    textAlign: 'center'
                }}>
                    <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>¿Necesitas Ayuda?</h3>
                    <p style={{ marginBottom: '20px', color: '#555' }}>
                        Nuestro equipo está disponible para ayudarte con cualquier consulta sobre reservas, 
                        servicios del hotel o información turística de la zona.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', flexWrap: 'wrap' }}>
                        <a href="tel:+51841234567" style={{
                            backgroundColor: '#3498db',
                            color: 'white',
                            padding: '10px 20px',
                            borderRadius: '5px',
                            textDecoration: 'none',
                            fontWeight: 'bold'
                        }}>Llamar Ahora</a>
                        <a href="mailto:reservas@hotelvallecelajes.com" style={{
                            backgroundColor: '#27ae60',
                            color: 'white',
                            padding: '10px 20px',
                            borderRadius: '5px',
                            textDecoration: 'none',
                            fontWeight: 'bold'
                        }}>Enviar Email</a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactoPage;