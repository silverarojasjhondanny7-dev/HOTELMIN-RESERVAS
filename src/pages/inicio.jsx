import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Menu from './menu';
import styles from '@/styles/inicio.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarAlt, faStar, faWifi, faUtensils, faSwimmingPool, faSpa, faParking, faDumbbell, faChevronRight } from '@fortawesome/free-solid-svg-icons';

export default function HomePage() {
  const services = [
    { icon: faWifi, name: 'WiFi de Alta Velocidad', description: 'Conexión gratuita en todas las áreas.' },
    { icon: faUtensils, name: 'Restaurante Gourmet', description: 'Sabores locales e internacionales.' },
    { icon: faSwimmingPool, name: 'Piscina Climatizada', description: 'Relájate en nuestra piscina con vistas.' },
    { icon: faSpa, name: 'Spa y Bienestar', description: 'Tratamientos para renovar cuerpo y mente.' },
    { icon: faParking, name: 'Parking Privado', description: 'Estacionamiento seguro para nuestros huéspedes.' },
    { icon: faDumbbell, name: 'Gimnasio Moderno', description: 'Equipado para tu rutina de ejercicios.' },
  ];

  return (
    <>
      <Head>
        <title>Hotel - Bienvenido a Nuestro Refugio de Lujo</title>
        <meta name="description" content="Descubre el lujo y la comodidad en nuestro exclusivo hotel. Reserva ahora tu estancia inolvidable." />
      </Head>

      <Menu />

      {/* Hero Section */}
      <header className={styles.heroSection}>
        <div className={styles.heroOverlay}></div>
        <div className={styles.heroContent}>
          <h1 className={styles.mainTitle}>Un Refugio de Elegancia y Confort</h1>
          <p className={styles.subtitle}>Descubre una experiencia inolvidable donde cada detalle está pensado para tu bienestar.</p>
          <Link href="/reservas" className={styles.ctaButton}>
            <span>Reservar Ahora</span>
            <FontAwesomeIcon icon={faChevronRight} />
          </Link>
        </div>
      </header>

      <main className={styles.pageContent}>
        {/* Welcome Section */}
        <section className={styles.welcomeSection}>
          <div className={styles.welcomeImage}>
            <img src="/HotelVC.jpg" alt="Interior del hotel" />
          </div>
          <div className={styles.welcomeText}>
            <h2>Bienvenidos a Hotel</h2>
            <p>
              Situado en un entorno privilegiado, nuestro hotel combina la elegancia clásica con las comodidades modernas para ofrecerte una experiencia excepcional.
            </p>
            <p>
              Nuestro compromiso es hacer que cada momento de tu estancia sea memorable, desde el servicio personalizado de 3 estrellas hasta los espacios diseñados para tu máximo confort.
            </p>
            <div className={styles.starRating}>
              <FontAwesomeIcon icon={faStar} />
              <FontAwesomeIcon icon={faStar} />
              <FontAwesomeIcon icon={faStar} />
              <span>Hotel de 3 Estrellas</span>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section className={styles.servicesSection}>
          <h2 className={styles.sectionTitle}>Servicios Exclusivos</h2>
          <div className={styles.servicesGrid}>
            {services.map((service, index) => (
              <div key={index} className={styles.serviceCard}>
                <div className={styles.serviceIcon}>
                  <FontAwesomeIcon icon={service.icon} />
                </div>
                <h3>{service.name}</h3>
                <p>{service.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Call to Action (CTA) Section */}
        <section className={styles.ctaSection}>
          <div className={styles.ctaContent}>
            <h2>Tu Próxima Aventura Comienza Aquí</h2>
            <p>Explora nuestras habitaciones y encuentra el espacio perfecto para tu estancia.</p>
            <Link href="/reservas" className={styles.ctaButtonSecondary}>
              <span>Ver Habitaciones</span>
              <FontAwesomeIcon icon={faChevronRight} />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}