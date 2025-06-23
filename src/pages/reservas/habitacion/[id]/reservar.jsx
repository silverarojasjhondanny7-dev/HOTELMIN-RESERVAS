// pages/reservas/habitacion/[id]/reservar.js
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Calendar from 'react-calendar';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSpinner,
  faCalendarAlt,
  faUser,
  faEnvelope,
  faPhone,
  faMapMarkerAlt,
  faIdCard,
  faMoneyBillWave,
  faStickyNote,
  faArrowLeft,
  faCheckCircle
} from '@fortawesome/free-solid-svg-icons';
import Menu from '../../../menu';
import 'react-calendar/dist/Calendar.css';
import styles from '@/styles/reservar.module.css';

export default function ReservarHabitacion() {
  const router = useRouter();
  const { id } = router.query;
  
  const [room, setRoom] = useState(null);
  const [bookedDates, setBookedDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  const [selectedDates, setSelectedDates] = useState([null, null]);
  const [guestData, setGuestData] = useState({
    documentType: 'DNI',
    document: '',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    origin: ''
  });
  const [observations, setObservations] = useState('');
  const [totalAmount, setTotalAmount] = useState(0);

  // Verificar autenticación al cargar
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/guest-auth', {
          method: 'GET',
          credentials: 'include'
        });
        
        const data = await response.json();
        
        if (data.guest) {
          setIsAuthenticated(true);
          // Prellenar datos del huésped si está autenticado
          setGuestData(prev => ({
            ...prev,
            documentType: data.guest.tipoDocumento || 'DNI',
            document: data.guest.IDHuesped || '',
            firstName: data.guest.nombres || '',
            lastName: data.guest.apellidos || '',
            email: data.guest.email || '',
            phone: data.guest.telefono || '',
            origin: data.guest.procedencia || ''
          }));
          
          if (id) {
            await fetchRoomData();
            await fetchBookedDates();
          }
        } else {
          router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
        }
      } catch (err) {
        console.error('Error verificando autenticación:', err);
        router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
      }
    };
    
    checkAuth();
  }, [id, router]);

  useEffect(() => {
    if (selectedDates[0] && selectedDates[1] && room) {
      const days = Math.ceil((selectedDates[1] - selectedDates[0]) / (1000 * 60 * 60 * 24));
      setTotalAmount(days * parseFloat(room.Precio));
    }
  }, [selectedDates, room]);

  const fetchRoomData = async () => {
    try {
      const response = await fetch(`/api/rooms/${id}`);
      const data = await response.json();
      
      if (data.success) {
        setRoom(data.room);
      } else {
        setError('Habitación no encontrada');
      }
    } catch (err) {
      setError('Error al cargar la habitación');
    }
  };

  const fetchBookedDates = async () => {
    try {
      const response = await fetch(`/api/reservations/${id}/booked-dates`);
      const data = await response.json();
      
      if (data.success) {
        setBookedDates(data.bookedDates);
      }
    } catch (err) {
      console.error('Error al cargar fechas reservadas:', err);
    } finally {
      setLoading(false);
    }
  };

  const isDateBooked = (date) => {
    return bookedDates.some(booking => {
      const checkIn = new Date(booking.fechEntrada);
      const checkOut = new Date(booking.fechSalida);
      return date >= checkIn && date < checkOut;
    });
  };

  const tileDisabled = ({ date }) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today || isDateBooked(date);
  };

  const tileClassName = ({ date }) => {
    if (isDateBooked(date)) {
      return styles.bookedDate;
    }
    return null;
  };

  const handleDateChange = (dates) => {
    setSelectedDates(dates);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setGuestData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    if (!selectedDates[0] || !selectedDates[1]) {
      setError('Debe seleccionar fechas de entrada y salida');
      return false;
    }

    const requiredFields = ['document', 'firstName', 'lastName', 'phone', 'email', 'origin'];
    for (const field of requiredFields) {
      if (!guestData[field].trim()) {
        setError(`El campo ${field} es requerido`);
        return false;
      }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestData.email)) {
      setError('Email inválido');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setSubmitting(true);
    setError(null);

    try {
      const reservationData = {
        roomId: id,
        guestData,
        checkIn: selectedDates[0].toISOString().split('T')[0],
        checkOut: selectedDates[1].toISOString().split('T')[0],
        totalAmount,
        observations
      };

      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(reservationData)
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/reservas');
        }, 3000);
      } else {
        setError(data.message || 'Error al crear la reserva');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.container}>
        <Menu />
        <div className={styles.loadingContainer}>
          <FontAwesomeIcon icon={faSpinner} spin className={styles.spinner} />
          <span>Redirigiendo al login...</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <Menu />
        <div className={styles.loadingContainer}>
          <FontAwesomeIcon icon={faSpinner} spin className={styles.spinner} />
          <span>Cargando...</span>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className={styles.container}>
        <Menu />
        <div className={styles.successContainer}>
          <FontAwesomeIcon icon={faCheckCircle} className={styles.successIcon} />
          <h2>¡Reserva Exitosa!</h2>
          <p>Su reserva ha sido confirmada. Será redirigido en breve...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Menu />
      
      <div className={styles.header}>
        <button onClick={() => router.back()} className={styles.backButton}>
          <FontAwesomeIcon icon={faArrowLeft} /> Volver
        </button>
        <h1>Reservar Habitación {room?.NumeroHabitacion}</h1>
      </div>

      <div className={styles.content}>
        <div className={styles.roomInfo}>
          <h3>{room?.NombreTipo}</h3>
          <p>Capacidad: {room?.Capacidad} personas</p>
          <p>Precio: S/ {room?.Precio} por noche</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.reservationForm}>
          <div className={styles.formSection}>
            <h3><FontAwesomeIcon icon={faCalendarAlt} /> Fechas de Reserva</h3>
            <div className={styles.calendarContainer}>
              <Calendar
                onChange={handleDateChange}
                value={selectedDates}
                selectRange={true}
                tileDisabled={tileDisabled}
                tileClassName={tileClassName}
                minDate={new Date()}
              />
              <div className={styles.calendarLegend}>
                <div className={styles.legendItem}>
                  <div className={styles.availableColor}></div>
                  <span>Disponible</span>
                </div>
                <div className={styles.legendItem}>
                  <div className={styles.bookedColor}></div>
                  <span>Reservado</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.formSection}>
            <h3><FontAwesomeIcon icon={faUser} /> Datos del Huésped</h3>
            
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Tipo de Documento</label>
                <select 
                  name="documentType" 
                  value={guestData.documentType}
                  onChange={handleInputChange}
                  required
                >
                  <option value="DNI">DNI</option>
                  <option value="Pasaporte">Pasaporte</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label><FontAwesomeIcon icon={faIdCard} /> Número de Documento</label>
                <input 
                  type="text" 
                  name="document"
                  value={guestData.document}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Nombres</label>
                <input 
                  type="text" 
                  name="firstName"
                  value={guestData.firstName}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className={styles.formGroup}>
                <label>Apellidos</label>
                <input 
                  type="text" 
                  name="lastName"
                  value={guestData.lastName}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label><FontAwesomeIcon icon={faPhone} /> Teléfono</label>
                <input 
                  type="tel" 
                  name="phone"
                  value={guestData.phone}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className={styles.formGroup}>
                <label><FontAwesomeIcon icon={faEnvelope} /> Email</label>
                <input 
                  type="email" 
                  name="email"
                  value={guestData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label><FontAwesomeIcon icon={faMapMarkerAlt} /> Procedencia</label>
              <input 
                type="text" 
                name="origin"
                value={guestData.origin}
                onChange={handleInputChange}
                placeholder="Ciudad o país de origen"
                required
              />
            </div>
          </div>

          <div className={styles.formSection}>
            <h3><FontAwesomeIcon icon={faStickyNote} /> Observaciones</h3>
            <textarea
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Comentarios adicionales (opcional)"
              rows={3}
            />
          </div>

          <div className={styles.summary}>
            <h3><FontAwesomeIcon icon={faMoneyBillWave} /> Resumen</h3>
            {selectedDates[0] && selectedDates[1] && (
              <div className={styles.summaryDetails}>
                <p>Entrada: {selectedDates[0].toLocaleDateString()}</p>
                <p>Salida: {selectedDates[1].toLocaleDateString()}</p>
                <p>Noches: {Math.ceil((selectedDates[1] - selectedDates[0]) / (1000 * 60 * 60 * 24))}</p>
                <p className={styles.total}>Total: S/ {totalAmount.toFixed(2)}</p>
              </div>
            )}
          </div>

          {error && (
            <div className={styles.errorMessage}>
              {error}
            </div>
          )}

          <button 
            type="submit" 
            className={styles.reserveButton}
            disabled={submitting || !selectedDates[0] || !selectedDates[1]}
          >
            {submitting ? (
              <>
                <FontAwesomeIcon icon={faSpinner} spin /> Procesando...
              </>
            ) : (
              <>
                <FontAwesomeIcon icon={faCalendarAlt} /> Confirmar Reserva
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}