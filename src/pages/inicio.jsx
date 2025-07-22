import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Menu from './menu';
import styles from '@/styles/menu.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarAlt, faStar, faWifi, faUtensils, faSwimmingPool, faSpa, faParking, faDumbbell } from '@fortawesome/free-solid-svg-icons';

export default function HomePage() {
  return (
    <>
      <Head>
        <title>Hotel - Inicio</title>
        <meta name="description" content="Descubre el lujo y la comodidad en nuestro exclusivo hotel. Reserva ahora tu estancia inolvidable." />
      </Head>

      {/* Incluir el componente Menu */}
      <Menu />

      {/* Hero Section con imagen del hotel */}
      <section className={styles.heroSection}>
        <div className="container">
          <h1 className={styles.mainTitle}>Hotel</h1>
          <p className={styles.subtitle}>Un refugio de elegancia y confort donde cada detalle está pensado para tu bienestar</p>
          
          <div className={styles.heroActions}>
            <Link href="/reservas" className={styles.heroButton}>
              <FontAwesomeIcon icon={faCalendarAlt} />
              <span>Reservar ahora</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Sección de publicidad/promoción */}
      <section className={styles.mainContent}>

        {/* Imagen destacada del hotel */}
        <div className={`${styles.elegantCard} ${styles.elegantShadow} ${styles.zoomOnHover}`} style={{ marginBottom: '2rem', overflow: 'hidden' }}>
          <img 
            src="/hotel-exterior.jpg" 
            alt="Vista exterior del Hotel Valle de los Celajes" 
            style={{ width: '100%', height: 'auto', display: 'block' }}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = '/default-hotel.jpg';
            }}
          />
        </div>

        {/* Descripción del hotel */}
        <div className={`${styles.elegantCard} ${styles.elegantShadow}`} style={{ padding: '2rem', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: 'var(--primary-color)' }}>Bienvenidos a Nuestro Refugio de Lujo</h2>
          <p className={styles.elegantText} style={{ marginBottom: '1rem' }}>
            Situado en un entorno privilegiado, el Hotel combina la elegancia clásica con las comodidades modernas para ofrecerte una experiencia hotelera excepcional.
          </p>
          <p className={styles.elegantText} style={{ marginBottom: '1.5rem' }}>
            Nuestro compromiso es hacer que cada momento de tu estancia sea memorable, desde el servicio personalizado hasta los espacios diseñados para tu máximo confort.
          </p>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
            <div style={{ textAlign: 'center' }}>
              <FontAwesomeIcon icon={faStar} style={{ fontSize: '2rem', color: 'var(--accent-color)', marginBottom: '0.5rem' }} />
              <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Servicio 3 Estrellas</h3>
              <p style={{ fontSize: '0.8rem' }}>Atención personalizada las 24 horas</p>
            </div>
            
            <div style={{ textAlign: 'center' }}>
              <FontAwesomeIcon icon={faWifi} style={{ fontSize: '2rem', color: 'var(--accent-color)', marginBottom: '0.5rem' }} />
              <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>WiFi de Alta Velocidad</h3>
              <p style={{ fontSize: '0.8rem' }}>Conexión gratuita en todas las áreas</p>
            </div>
      
          </div>
        </div>

        {/* Instalaciones destacadas */}
        <div className={`${styles.elegantCard} ${styles.elegantShadow}`} style={{ padding: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--primary-color)', textAlign: 'center' }}>Nuestras Instalaciones</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1.5rem' }}>
            
            <div style={{ textAlign: 'center' }}>
              <FontAwesomeIcon icon={faParking} style={{ fontSize: '1.5rem', color: 'var(--accent-color)', marginBottom: '0.5rem' }} />
              <p style={{ fontSize: '0.9rem' }}>Parking privado gratuito</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}