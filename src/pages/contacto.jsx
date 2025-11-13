import React from 'react';
import Head from 'next/head';
import Menu from './menu';
import styles from '@/styles/contacto.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPhone, faEnvelope, faMapMarkerAlt, faClock } from '@fortawesome/free-solid-svg-icons';

const ContactoPage = () => {
    return (
        <>
            <Head>
                <title>Hotel - Contacto</title>
                <meta name="description" content="Póngase en contacto con nosotros. Estamos aquí para ayudarle con sus reservas y consultas." />
            </Head>
            
            <Menu />

            <header className={styles.pageHeader}>
                <div className={styles.headerOverlay}></div>
                <div className={styles.headerContent}>
                    <h1>Contáctenos</h1>
                    <p>Estamos aquí para ayudarle. Envíenos un mensaje o llámenos.</p>
                </div>
            </header>

            <main className={styles.mainContent}>
                <div className={styles.contactGrid}>
                    {/* Contact Info Section */}
                    <section className={styles.infoSection}>
                        <h2>Información de Contacto</h2>
                        <p>
                            No dude en ponerse en contacto con nosotros para cualquier consulta o para realizar su reserva. Nuestro equipo está disponible para atenderle.
                        </p>
                        <ul className={styles.infoList}>
                            <li>
                                <FontAwesomeIcon icon={faMapMarkerAlt} className={styles.infoIcon} />
                                <div>
                                    <strong>Dirección:</strong>
                                    <span>Av. Principal 123, Cusco, Perú</span>
                                </div>
                            </li>
                            <li>
                                <FontAwesomeIcon icon={faPhone} className={styles.infoIcon} />
                                <div>
                                    <strong>Teléfono:</strong>
                                    <a href="tel:+51841234567">+51 84 123-4567</a>
                                </div>
                            </li>
                            <li>
                                <FontAwesomeIcon icon={faEnvelope} className={styles.infoIcon} />
                                <div>
                                    <strong>Email:</strong>
                                    <a href="mailto:reservas@hotelvallecelajes.com">reservas@hotelvallecelajes.com</a>
                                </div>
                            </li>
                            <li>
                                <FontAwesomeIcon icon={faClock} className={styles.infoIcon} />
                                <div>
                                    <strong>Recepción:</strong>
                                    <span>Disponible 24/7</span>
                                </div>
                            </li>
                        </ul>
                    </section>

                    {/* Contact Form Section */}
                    <section className={styles.formSection}>
                        <h2>Envíenos un Mensaje</h2>
                        <form className={styles.contactForm}>
                            <div className={styles.formGroup}>
                                <label htmlFor="name">Nombre</label>
                                <input type="text" id="name" name="name" placeholder="Su nombre completo" required />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="email">Correo Electrónico</label>
                                <input type="email" id="email" name="email" placeholder="su.correo@ejemplo.com" required />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="subject">Asunto</label>
                                <input type="text" id="subject" name="subject" placeholder="Motivo de su consulta" required />
                            </div>
                            <div className={styles.formGroup}>
                                <label htmlFor="message">Mensaje</label>
                                <textarea id="message" name="message" rows="5" placeholder="Escriba su mensaje aquí..." required></textarea>
                            </div>
                            <button type="submit" className={styles.submitButton}>
                                Enviar Mensaje
                            </button>
                        </form>
                    </section>
                </div>
            </main>

            <footer className={styles.footer}>
                &copy; {new Date().getFullYear()} Hotel
            </footer>
        </>
    );
};

export default ContactoPage;
