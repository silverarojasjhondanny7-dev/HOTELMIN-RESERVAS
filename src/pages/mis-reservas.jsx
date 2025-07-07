// src/pages/mis-reservas.jsx
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useGuestAuth } from '@/context/GuestAuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSpinner,
  faCalendarAlt,
  faBed,
  faMoneyBillWave,
  faInfoCircle,
  faArrowLeft,
  faCheckCircle,
  faTimesCircle,
  faHourglass
} from '@fortawesome/free-solid-svg-icons';
import Link from 'next/link';
import Menu from './menu';
import styles from '@/styles/mis-reservas.module.css';

export default function MisReservasPage() {
  const { guest, loading: authLoading, isAuthenticated } = useGuestAuth();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login?redirect=mis-reservas');
      return;
    }

    if (isAuthenticated && guest) {
      // Para usuarios web, verificar que tengan nombres y apellidos
      if (guest.IDCuenta && guest.nombres && guest.apellidos) {
        fetchReservations(null, guest.IDCuenta);
      } else if (guest.IDHuesped) {
        // Para huéspedes físicos
        fetchReservations(guest.IDHuesped, null);
      } else {
        // Usuario autenticado pero sin perfil completo
        setLoading(false);
        setError('Debes completar tu perfil antes de ver tus reservas.');
      }
    }
  }, [guest, authLoading, isAuthenticated, router]);

  const fetchReservations = async (guestId = null, accountId = null) => {
    try {
      setLoading(true);
      setError(null);
      
      let url = '/api/user/reservations?';
      if (accountId) {
        url += `accountId=${accountId}`;
      } else if (guestId) {
        url += `guestId=${guestId}`;
      }
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.message || 'Error al obtener las reservas');
      }
      
      setReservations(data.reservations);
    } catch (err) {
      console.error('Error fetching reservations:', err);
      setError(err.message || 'Error al obtener las reservas');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('es-ES', options);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Confirmada':
        return <FontAwesomeIcon icon={faCheckCircle} className={styles.statusIconConfirmed} />;
      case 'Cancelada':
        return <FontAwesomeIcon icon={faTimesCircle} className={styles.statusIconCancelled} />;
      case 'Reservada':
        return <FontAwesomeIcon icon={faHourglass} className={styles.statusIconPending} />;
      default:
        return <FontAwesomeIcon icon={faInfoCircle} className={styles.statusIconInfo} />;
    }
  };

  if (authLoading || loading) {
    return (
      <div className={styles.container}>
        <Menu />
        <div className={styles.loadingContainer}>
          <FontAwesomeIcon icon={faSpinner} spin className={styles.spinner} />
          <span>Cargando sus reservas...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <Menu />
        <div className={styles.errorContainer}>
          <p className={styles.errorMessage}>{error}</p>
          {error.includes('completar tu perfil') ? (
            <Link href="/perfil" className={styles.retryButton}>
              Completar Perfil
            </Link>
          ) : (
            <button 
              onClick={() => {
                if (guest?.IDCuenta && guest?.nombres && guest?.apellidos) {
                  fetchReservations(null, guest.IDCuenta);
                } else if (guest?.IDHuesped) {
                  fetchReservations(guest.IDHuesped, null);
                }
              }} 
              className={styles.retryButton}
            >
              Intentar nuevamente
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Menu />
      
      <div className={styles.heroSection}>
        <h1 className={styles.mainTitle}>Mis Reservas</h1>
        <p className={styles.subtitle}>Gestiona tus reservas y consulta tu historial</p>
      </div>

      <main className={styles.mainContent}>
        <div className={styles.backButtonContainer}>
          <Link href="/perfil" className={styles.backButton}>
            <FontAwesomeIcon icon={faArrowLeft} /> Volver al Perfil
          </Link>
        </div>

        {reservations.length === 0 ? (
          <div className={styles.noReservationsContainer}>
            <p className={styles.noReservationsMessage}>No tienes reservas registradas.</p>
            <Link href="/reservas" className={styles.browseRoomsButton}>
              <FontAwesomeIcon icon={faBed} /> Explorar Habitaciones
            </Link>
          </div>
        ) : (
          <div className={styles.reservationsContainer}>
            <h2 className={styles.sectionTitle}>Tus Reservas</h2>
            
            <div className={styles.reservationsList}>
              {reservations.map((reservation) => (
                <div key={reservation.IDEstancia} className={styles.reservationCard}>
                  <div className={styles.reservationHeader}>
                    <div className={styles.reservationInfo}>
                      <h3 className={styles.roomTitle}>
                        <FontAwesomeIcon icon={faBed} className={styles.roomIcon} />
                        {reservation.NombreTipo} - Habitación {reservation.NumeroHabitacion}
                      </h3>
                      <div className={styles.reservationStatus}>
                        {getStatusIcon(reservation.estado)}
                        <span className={styles.statusText}>{reservation.estado}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={styles.reservationDetails}>
                    <div className={styles.dateInfo}>
                      <FontAwesomeIcon icon={faCalendarAlt} className={styles.detailIcon} />
                      <div>
                        <p className={styles.dateRange}>
                          <span className={styles.dateLabel}>Entrada:</span> {formatDate(reservation.fechEntrada)}
                        </p>
                        <p className={styles.dateRange}>
                          <span className={styles.dateLabel}>Salida:</span> {formatDate(reservation.fechSalida)}
                        </p>
                      </div>
                    </div>
                    
                    <div className={styles.priceInfo}>
                      <FontAwesomeIcon icon={faMoneyBillWave} className={styles.detailIcon} />
                      <p className={styles.totalAmount}>S/ {parseFloat(reservation.montoTotal).toFixed(2)}</p>
                    </div>
                  </div>
                  
                  <div className={styles.reservationActions}>
                    <Link 
                      href={`/reservas/habitacion/${reservation.IDHabitacion}`}
                      className={styles.viewRoomButton}
                    >
                      <FontAwesomeIcon icon={faInfoCircle} /> Ver Habitación
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className={styles.footer}>
        <p>&copy; {new Date().getFullYear()} Hotel Valle de los Celajes. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}