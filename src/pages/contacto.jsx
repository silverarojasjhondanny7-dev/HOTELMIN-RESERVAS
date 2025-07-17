import React from 'react';
import Menu from './menu';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPhone, faEnvelope, faMapMarkerAlt, faClock } from '@fortawesome/free-solid-svg-icons';

const ContactoPage = () => {
    return (
        <div className="contacto-page">
            <Menu />
            <main style={{ padding: '40px 15px', maxWidth: '900px', margin: '0 auto' }}>
                <h1 style={{
                    textAlign: 'center',
                    marginBottom: '30px',
                    color: '#2c3e50',
                    fontSize: '1.8rem',
                    fontWeight: '600'
                }}>
                    Contáctenos
                </h1>

                <section style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '25px',
                    marginBottom: '40px'
                }}>
                    <div style={cardStyle()}>
                        <h3 style={sectionTitleStyle()}>Información</h3>
                        <p><FontAwesomeIcon icon={faMapMarkerAlt} /> <strong>Dirección:</strong><br />Av. Principal 123, Cusco</p>
                        <p><FontAwesomeIcon icon={faPhone} /> <strong>Teléfono:</strong> +51 84 123-4567</p>
                        <p><strong>Fax:</strong> +51 84 123-4568</p>
                        <p><FontAwesomeIcon icon={faEnvelope} /> <strong>Email:</strong><br />
                            <a href="mailto:reservas@hotelvallecelajes.com">reservas@hotelvallecelajes.com</a>
                        </p>
                    </div>

                    <div style={cardStyle()}>
                        <h3 style={sectionTitleStyle()}>Horarios</h3>
                        <p><FontAwesomeIcon icon={faClock} /> <strong>Recepción:</strong> 24/7</p>
                        <p><strong>Atención:</strong><br />L-V: 8am - 8pm<br />S-D: 9am - 6pm</p>
                        <p><strong>Check-in:</strong> 2pm<br /><strong>Check-out:</strong> 12pm</p>
                    </div>
                </section>

                <section style={cardStyle('#f5fafd')}>
                    <h3 style={sectionTitleStyle()}>Formulario</h3>
                    <form style={{ display: 'grid', gap: '15px' }}>
                        <input type="text" placeholder="Tu nombre" required style={inputStyle()} />
                        <input type="email" placeholder="Tu correo" required style={inputStyle()} />
                        <textarea rows="4" placeholder="Tu mensaje..." required style={inputStyle()} />
                        <button type="submit" style={buttonStyle('#3498db')}>Enviar</button>
                    </form>
                </section>

                <section style={{ marginTop: '35px', textAlign: 'center' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', color: '#2c3e50' }}>¿Prefieres llamarnos o escribirnos?</h3>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <a href="tel:+51841234567" style={buttonStyle('#2ecc71')}>
                            <FontAwesomeIcon icon={faPhone} /> Llamar
                        </a>
                        <a href="mailto:reservas@hotelvallecelajes.com" style={buttonStyle('#e67e22')}>
                            <FontAwesomeIcon icon={faEnvelope} /> Email
                        </a>
                    </div>
                </section>
            </main>

            <footer style={{
                marginTop: '50px',
                padding: '15px',
                backgroundColor: '#2c3e50',
                color: 'white',
                textAlign: 'center',
                fontSize: '0.8rem'
            }}>
                &copy; {new Date().getFullYear()} Hotel Valle de los Celajes
            </footer>
        </div>
    );
};

// Estilos compactos
const cardStyle = (bg = '#ffffff') => ({
    backgroundColor: bg,
    padding: '20px',
    borderRadius: '10px',
    boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
    fontSize: '0.95rem',
    lineHeight: '1.6',
    color: '#333'
});

const sectionTitleStyle = () => ({
    color: '#2c3e50',
    marginBottom: '15px',
    fontSize: '1.1rem',
    fontWeight: '600'
});

const inputStyle = () => ({
    padding: '10px 12px',
    borderRadius: '6px',
    border: '1px solid #ccc',
    fontSize: '0.95rem',
    width: '100%'
});

const buttonStyle = (bgColor) => ({
    backgroundColor: bgColor,
    color: 'white',
    padding: '10px 20px',
    borderRadius: '6px',
    textDecoration: 'none',
    fontWeight: 'bold',
    fontSize: '0.9rem',
    border: 'none',
    cursor: 'pointer'
});

export default ContactoPage;
