// pages/reservas/habitacion/[id]/index.jsx
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSpinner,
  faCalendarAlt,
  faUsers,
  faMoneyBillWave,
  faArrowLeft,
  faChevronLeft,
  faChevronRight,
  faBed
} from '@fortawesome/free-solid-svg-icons';
import Menu from '../../../menu';
import styles from '@/styles/room-details.module.css';

export default function RoomDetails() {
  const router = useRouter();
  const { id } = router.query;
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    if (!id) return;

    const fetchRoomDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch(`/api/rooms/${id}`);
        
        if (!response.ok) {
          throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.success) {
          throw new Error(data.message || 'Error al obtener los detalles de la habitación');
        }
        
        setRoom(data.room);
      } catch (err) {
        console.error('Error fetching room details:', err);
        setError(err.message || 'Error al obtener los detalles de la habitación');
      } finally {
        setLoading(false);
      }
    };

    fetchRoomDetails();
  }, [id]);

  const nextImage = () => {
    if (!room || !room.images || room.images.length === 0) return;
    setCurrentImageIndex((prevIndex) => (prevIndex + 1) % room.images.length);
  };

  const prevImage = () => {
    if (!room || !room.images || room.images.length === 0) return;
    setCurrentImageIndex((prevIndex) => 
      prevIndex === 0 ? room.images.length - 1 : prevIndex - 1
    );
  };

  return (
    <div className={styles.container}>
      <Menu />

      <main className={styles.mainContent}>
        <div className={styles.backButtonContainer}>
          <button 
            onClick={() => router.push('/reservas')} 
            className={styles.backButton}
          >
            <FontAwesomeIcon icon={faArrowLeft} /> Volver a habitaciones
          </button>
        </div>

        {loading ? (
          <div className={styles.loadingContainer}>
            <FontAwesomeIcon icon={faSpinner} spin className={styles.spinner} />
            <span>Cargando detalles de la habitación...</span>
          </div>
        ) : error ? (
          <div className={styles.errorMessage}>
            <p>{error}</p>
            <button 
              onClick={() => router.push('/reservas')} 
              className={styles.backButton}
            >
              Volver a habitaciones
            </button>
          </div>
        ) : room ? (
          <div className={styles.roomDetails}>
            <div className={styles.roomImagesSection}>
              <div className={styles.imageCarousel}>
                {room.images && room.images.length > 0 ? (
                  <>
                    <img 
                      src={room.images[currentImageIndex].RutaImagen} 
                      alt={`Habitación ${room.NumeroHabitacion}`} 
                      className={styles.roomImage}
                    />
                    {room.images.length > 1 && (
                      <>
                        <button 
                          className={`${styles.carouselButton} ${styles.prevButton}`}
                          onClick={prevImage}
                        >
                          <FontAwesomeIcon icon={faChevronLeft} />
                        </button>
                        <button 
                          className={`${styles.carouselButton} ${styles.nextButton}`}
                          onClick={nextImage}
                        >
                          <FontAwesomeIcon icon={faChevronRight} />
                        </button>
                        <div className={styles.imageDots}>
                          {room.images.map((_, index) => (
                            <span 
                              key={index} 
                              className={`${styles.dot} ${index === currentImageIndex ? styles.activeDot : ''}`}
                              onClick={() => setCurrentImageIndex(index)}
                            ></span>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className={styles.placeholderImage}>
                    <FontAwesomeIcon icon={faBed} />
                  </div>
                )}
              </div>
            </div>

            <div className={styles.roomInfoSection}>
              <div className={styles.roomHeader}>
                <h1 className={styles.roomTitle}>Habitación {room.NumeroHabitacion}</h1>
                <div className={styles.roomType}>{room.NombreTipo}</div>
              </div>

              <div className={styles.roomFeatures}>
                <div className={styles.feature}>
                  <FontAwesomeIcon icon={faUsers} className={styles.featureIcon} />
                  <span>Capacidad: {room.Capacidad} {room.Capacidad === 1 ? 'persona' : 'personas'}</span>
                </div>
                
                <div className={styles.feature}>
                  <FontAwesomeIcon icon={faMoneyBillWave} className={styles.featureIcon} />
                  <span>Precio: S/ {room.Precio} / noche</span>
                </div>
              </div>

              <div className={styles.roomDescription}>
                <h2>Descripción</h2>
                <p>{room.Descripcion}</p>
              </div>

              <div className={styles.roomActions}>
                <button 
                  className={styles.bookNowBtn}
                  onClick={() => router.push(`/reservas/habitacion/${room.IDHabitacion}/reservar`)}
                >
                  <FontAwesomeIcon icon={faCalendarAlt} /> Reservar Ahora
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.errorMessage}>
            <p>No se encontró la habitación</p>
            <button 
              onClick={() => router.push('/reservas')} 
              className={styles.backButton}
            >
              Volver a habitaciones
            </button>
          </div>
        )}
      </main>

      <footer className={styles.footer}>
        <p>&copy; {new Date().getFullYear()} Hotel Valle de los Celajes. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}