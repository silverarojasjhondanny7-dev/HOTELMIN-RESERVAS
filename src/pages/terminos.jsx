import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Menu from './menu';
import styles from '@/styles/terminos.module.css';

const TerminosPage = () => {
    return (
        <>
            <Head>
                <title>Hotel - Términos y Condiciones</title>
                <meta name="description" content="Lea los términos y condiciones de nuestro hotel antes de realizar su reserva." />
            </Head>

            <Menu />

            <header className={styles.pageHeader}>
                <div className={styles.headerOverlay}></div>
                <div className={styles.headerContent}>
                    <h1>Términos y Condiciones</h1>
                    <p>Información importante sobre su estancia con nosotros.</p>
                </div>
            </header>

            <main className={styles.mainContent}>
                <div className={styles.termsContainer}>
                    <p className={styles.lastUpdated}>
                        Última actualización: {new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>

                    <section>
                        <h2>1. Aceptación de los Términos</h2>
                        <p>
                            Al utilizar nuestro sitio web y realizar una reserva en Hotel, 
                            usted acepta estar sujeto a estos términos y condiciones. Si no está de acuerdo con 
                            alguno de estos términos, no debe utilizar nuestros servicios.
                        </p>
                    </section>

                    <section>
                        <h2>2. Reservas y Pagos</h2>
                        <h3>2.1 Proceso de Reserva</h3>
                        <ul>
                            <li>Las reservas pueden realizarse a través de nuestro sitio web las 24 horas del día.</li>
                            <li>Todas las reservas están sujetas a disponibilidad.</li>
                            <li>Se requiere proporcionar información personal válida y completa para procesar su reserva.</li>
                        </ul>
                        
                        <h3>2.2 Opciones de Pago</h3>
                        <ul>
                            <li><strong>Pago en línea:</strong> Aceptamos las principales tarjetas de crédito y débito a través de nuestra pasarela de pago segura.</li>
                            <li><strong>Pago en el hotel:</strong> Puede elegir pagar al momento del check-in con efectivo o tarjeta.</li>
                            <li>Los precios se muestran en Soles Peruanos (PEN) e incluyen todos los impuestos aplicables.</li>
                        </ul>
                        
                        <h3>2.3 Confirmación de Reserva</h3>
                        <p>
                            Una vez completado el proceso, recibirá una confirmación de su reserva por correo electrónico. Es su responsabilidad 
                            verificar que todos los detalles de la confirmación sean correctos y contactarnos inmediatamente si existe alguna discrepancia.
                        </p>
                    </section>

                    <section>
                        <h2>3. Políticas del Hotel</h2>
                        <h3>3.1 Check-in y Check-out</h3>
                        <ul>
                            <li><strong>Horario de Check-in:</strong> A partir de las 2:00 PM.</li>
                            <li><strong>Horario de Check-out:</strong> Hasta las 12:00 PM (mediodía).</li>
                            <li>El check-in temprano o check-out tardío están sujetos a disponibilidad y pueden incurrir en un costo adicional.</li>
                        </ul>
                        
                        <h3>3.2 Política de Cancelaciones</h3>
                        <ul>
                            <li>Ofrecemos cancelación gratuita si se realiza con más de 24 horas de antelación a la fecha de llegada.</li>
                            <li>Las cancelaciones realizadas dentro de las 24 horas previas a la llegada o en caso de no presentarse (no-show) estarán sujetas al cobro de la primera noche de estancia.</li>
                            <li>Para gestionar una cancelación, por favor, contacte directamente con nuestra recepción.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>4. Seguridad y Privacidad de Datos</h2>
                        <p>
                            La protección de su información personal es nuestra prioridad. Cumplimos con todas las leyes de protección de datos aplicables. 
                            Los pagos en línea son procesados de forma segura a través de nuestro proveedor, que cumple con los más altos 
                            estándares de seguridad PCI DSS.
                        </p>
                        <ul>
                            <li>No almacenamos los datos completos de su tarjeta de crédito en nuestros servidores.</li>
                            <li>Toda la información sensible se transmite utilizando encriptación SSL.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>5. Responsabilidades del Huésped</h2>
                        <ul>
                            <li>Proporcionar información de contacto veraz y un documento de identidad válido al momento del check-in.</li>
                            <li>Cuidar las instalaciones del hotel y respetar las normas de convivencia y a los demás huéspedes.</li>
                            <li>Cualquier daño causado a la propiedad del hotel será responsabilidad del huésped y podrá ser cargado a su cuenta.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>6. Modificaciones de los Términos</h2>
                        <p>
                            Nos reservamos el derecho de modificar estos términos y condiciones en cualquier momento. 
                            Cualquier cambio será efectivo inmediatamente después de su publicación en nuestro sitio web.
                        </p>
                    </section>
                </div>

                <div className={styles.ctaSection}>
                    <p>
                        Al realizar una reserva, usted confirma que ha leído, entendido y acepta nuestros términos y condiciones.
                    </p>
                    <div className={styles.ctaActions}>
                        <Link href="/reservas" className={styles.ctaButton}>Hacer una Reserva</Link>
                        <Link href="/contacto" className={styles.ctaButtonSecondary}>Contactar</Link>
                    </div>
                </div>
            </main>
        </>
    );
};

export default TerminosPage;