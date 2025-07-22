// pages/reservas/habitacion/[id]/reservar.js
import React, { useState, useEffect } from 'react';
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
  faCheckCircle,
  faSearch,
  faExclamationCircle
} from '@fortawesome/free-solid-svg-icons';
import Menu from '../../../menu';
import Modal from '@/components/Modal';

import 'react-calendar/dist/Calendar.css';
import styles from '@/styles/reservar.module.css';

export default function ReservarHabitacion() {
  const router = useRouter();
  const { id } = router.query;
  
  const [room, setRoom] = useState(null);
  const [bookedDates, setBookedDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState({ online: false, hotel: false });
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [debugInfo, setDebugInfo] = useState(null);

  
  const [selectedDates, setSelectedDates] = useState([null, null]);
  const [guestData, setGuestData] = useState({
    documentType: 'DNI',
    document: '',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    origin: '',
    observations: '',
    _editable: true // Controla si los campos son editables
  });
  const [observations, setObservations] = useState('');
  const [totalAmount, setTotalAmount] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Verificar autenticación al cargar
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/guest-auth', {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.ok) {
          // En lugar de lanzar un error, redirigimos directamente
          router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
          return;
        }
        
        const data = await response.json();
        
        if (data.guest) {
          setIsAuthenticated(true);
          // Prellenar datos del huésped si está autenticado
          setGuestData(prev => ({
            ...prev,
            documentType: data.guest.tipoDocumento || 'DNI',
            document: data.guest.IDHuesped || '',
            firstName: '',
            lastName: '',
            email: data.guest.email || '',
            phone: data.guest.telefono || '',
            origin: data.guest.procedencia || ''
          }));
          
          if (id) {
            await fetchRoomData();
            await fetchBookedDates();
          }
        } else {
          // Si no hay datos de invitado, redirigimos al login
          router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
        }
      } catch (err) {
        console.error('Error verificando autenticación:', err);
        router.push(`/login?redirect=${encodeURIComponent(router.asPath)}`);
      }
    };
    
    if (id) {
      checkAuth();
    }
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

  // Función para validar solo letras, espacios, tildes y ñ
  const validateOnlyLetters = (value) => {
    const regex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
    return regex.test(value);
  };

  // Función para validar solo números
  const validateOnlyNumbers = (value) => {
    const regex = /^\d+$/;
    return regex.test(value);
  };

  // Función para validar documento
  const validateDocument = (value, documentType) => {
    if (documentType === 'DNI') {
      return /^\d{8}$/.test(value);
    } else {
      // Para otros documentos (Pasaporte, etc.) máximo 13 caracteres alfanuméricos
      return /^[A-Za-z0-9]{1,13}$/.test(value);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let validatedValue = value;
    let isValid = true;

    // Aplicar validaciones según el campo
    switch (name) {
      case 'document':
        if (value.length > 0) {
          if (guestData.documentType === 'DNI') {
            // Solo números, máximo 8 dígitos
            if (!/^\d*$/.test(value) || value.length > 8) {
              isValid = false;
            }
          } else {
            // Otros documentos: alfanumérico, máximo 13 caracteres
            if (!/^[A-Za-z0-9]*$/.test(value) || value.length > 13) {
              isValid = false;
            }
          }
        }
        break;
      
      case 'firstName':
      case 'lastName':
      case 'origin':
        // Solo letras, espacios, tildes y ñ
        if (value.length > 0 && !validateOnlyLetters(value)) {
          isValid = false;
        }
        break;
      
      case 'phone':
        // Solo números, máximo 15 dígitos
        if (value.length > 0) {
          if (!/^\d*$/.test(value) || value.length > 15) {
            isValid = false;
          }
        }
        break;
      
      case 'email':
        // Para email no restringimos caracteres, solo validaremos formato al final
        break;
      
      default:
        break;
    }

    // Solo actualizar el estado si la entrada es válida
    if (isValid) {
      setGuestData(prev => ({
        ...prev,
        [name]: validatedValue
      }));

      // Limpiar errores de búsqueda cuando se modifique el documento
      if (name === 'document') {
        setSearchError(null);
      }
    }
  };

  // Función para buscar por DNI (copiada del RegisterModal)
  const searchByDNI = async () => {
    if (!guestData.document) {
      setSearchError('Ingrese un número de DNI');
      return;
    }
    
    if (guestData.documentType !== 'DNI') {
      setSearchError('Esta función solo está disponible para DNI');
      return;
    }
    
    if (guestData.document.length !== 8 || !/^\d+$/.test(guestData.document)) {
      setSearchError('El DNI debe tener 8 dígitos numéricos');
      return;
    }
    
    try {
      setSearching(true);
      setSearchError(null);
      
      const response = await fetch('/api/searchDNI', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ dni: guestData.document })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al buscar datos del DNI');
      }
      
      const data = await response.json();
      
      if (data.success && data.data) {
        setGuestData(prev => ({
          ...prev,
          firstName: data.data.nombres || '',
          lastName: `${data.data.apellido_paterno || ''} ${data.data.apellido_materno || ''}`.trim()
        }));
      } else {
        setSearchError(data.message || 'No se encontraron datos para este DNI');
      }
    } catch (err) {
      console.error('Error searching DNI:', err);
      setSearchError(err.message || 'Error al buscar datos del DNI');
    } finally {
      setSearching(false);
    }
  };

  const validateForm = () => {
    if (!selectedDates[0] || !selectedDates[1]) {
      setError('Debe seleccionar fechas de entrada y salida');
      return false;
    }

    // Validar documento
    if (!guestData.document.trim()) {
      setError('El número de documento es requerido');
      return false;
    }

    if (!validateDocument(guestData.document, guestData.documentType)) {
      if (guestData.documentType === 'DNI') {
        setError('El DNI debe tener exactamente 8 dígitos numéricos');
      } else {
        setError('El documento debe tener entre 1 y 13 caracteres alfanuméricos');
      }
      return false;
    }

    // Validar nombres
    if (!guestData.firstName.trim()) {
      setError('El nombre es requerido');
      return false;
    }

    if (!validateOnlyLetters(guestData.firstName)) {
      setError('El nombre solo puede contener letras');
      return false;
    }

    // Validar apellidos
    if (!guestData.lastName.trim()) {
      setError('Los apellidos son requeridos');
      return false;
    }

    if (!validateOnlyLetters(guestData.lastName)) {
      setError('Los apellidos solo pueden contener letras');
      return false;
    }

    // Validar teléfono
    if (!guestData.phone.trim()) {
      setError('El teléfono es requerido');
      return false;
    }

    if (!validateOnlyNumbers(guestData.phone)) {
      setError('El teléfono solo puede contener números');
      return false;
    }

    if (guestData.phone.length < 7 || guestData.phone.length > 15) {
      setError('El teléfono debe tener entre 7 y 15 dígitos');
      return false;
    }

    // Validar email
    if (!guestData.email.trim()) {
      setError('El email es requerido');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestData.email)) {
      setError('Email inválido');
      return false;
    }

    // Validar procedencia
    if (!guestData.origin.trim()) {
      setError('La procedencia es requerida');
      return false;
    }

    if (!validateOnlyLetters(guestData.origin)) {
      setError('La procedencia solo puede contener letras');
      return false;
    }

    return true;
  };

  const handleOpenModal = (e) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (paymentMethod) => {
    setIsModalOpen(false);
    if (!validateForm()) {
      return;
    }

    setSubmitting({ online: false, hotel: false, [paymentMethod]: true });
    setError(null);

    try {
        if (paymentMethod === 'online') {
            const sessionPayload = {
                roomId: id,
                checkIn: selectedDates[0].toISOString().split('T')[0],
                checkOut: selectedDates[1].toISOString().split('T')[0],
            };

            const response = await fetch('/api/reservations/create-payment-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(sessionPayload)
            });

            const result = await response.json();

            if (response.ok && result.success) {
                // Guardar los detalles de la reserva en localStorage para usarlos después del pago
                const reservationDetails = {
                    roomId: id,
                    guestData,
                    checkIn: selectedDates[0].toISOString().split('T')[0],
                    checkOut: selectedDates[1].toISOString().split('T')[0],
                    totalAmount: result.totalAmount,
                    observations,
                    paymentMethod
                };
                localStorage.setItem('pendingReservation', JSON.stringify(reservationDetails));

                router.push(`/payment?amount=${result.totalAmount}&sessionKey=${result.sessionKey}&purchaseNumber=${result.purchaseNumber}`);
            } else {
                setError(result.message || 'Error al crear la sesión de pago');
            }

        } else { // Pago en hotel
            const reservationPayload = {
                roomId: id,
                guestData,
                checkIn: selectedDates[0].toISOString().split('T')[0],
                checkOut: selectedDates[1].toISOString().split('T')[0],
                totalAmount,
                observations,
                paymentMethod
            };

            const response = await fetch('/api/reservations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(reservationPayload)
            });

            const result = await response.json();

            if (response.ok) {
                setSuccess(true);
            } else {
                setError(result.message || result.error || 'Error al crear la reserva');
            }
        }
    } catch (err) {
        console.error('Error submitting reservation:', err);
        setError('Error de conexión al procesar la solicitud');
    } finally {
        setSubmitting({ online: false, hotel: false });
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
          <h2>¡Reserva Exitosa</h2>
          <p>Su reserva ha sido confirmada. Será redirigido en breve...</p>
        </div>
      </div>
    );
  }
  
    // Estructura HTML actualizada para el componente de reserva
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
        <div className={styles.reservationCard}>
          <div className={styles.roomHeader}>
            <h2>{room?.NombreTipo}</h2>
            <div className={styles.roomDetails}>
              <div className={styles.roomDetail}>
                <span className={styles.label}>Capacidad</span>
                <span className={styles.value}>{room?.Capacidad} personas</span>
              </div>
              <div className={styles.roomDetail}>
                <span className={styles.label}>Precio por noche</span>
                <span className={styles.value}>S/ {room?.Precio}</span>
              </div>
            </div>
          </div>

          <form onSubmit={(e) => e.preventDefault()} className={styles.reservationForm}>
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <FontAwesomeIcon icon={faCalendarAlt} /> Fechas de Reserva
              </h3>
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
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>
                  <FontAwesomeIcon icon={faUser} /> Datos del Huésped
                </h3>
                <button 
                  type="button" 
                  className={styles.editButton}
                  onClick={() => {
                    // Habilitar la edición de todos los campos
                    setGuestData(prev => ({
                      ...prev,
                      _editable: true
                    }));
                  }}
                >
                  Editar datos
                </button>
              </div>
              
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Tipo de Documento</label>
                  <select 
                    name="documentType" 
                    value={guestData.documentType}
                    onChange={handleInputChange}
                    disabled={!guestData._editable && guestData.document && guestData.document.length > 0}
                    required
                  >
                    <option value="DNI">DNI</option>
                    <option value="Pasaporte">Pasaporte</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>
                
                <div className={styles.formGroup}>
                  <label>
                    <FontAwesomeIcon icon={faIdCard} /> Número de Documento
                  </label>
                  <div className={styles.documentInputWrapper}>
                    <input 
                      type="text" 
                      name="document"
                      value={guestData.document}
                      onChange={handleInputChange}
                      placeholder={guestData.documentType === 'DNI' ? '8 dígitos' : 'Máx. 13 caracteres'}
                      disabled={searching || (!guestData._editable && guestData.document && guestData.document.length > 0)}
                      required
                    />
                    <button 
                      type="button" 
                      className={styles.searchButton}
                      onClick={searchByDNI}
                      disabled={searching || guestData.documentType !== 'DNI' || (!guestData._editable && guestData.document && guestData.document.length > 0)}
                      title="Buscar datos por DNI"
                    >
                      {searching ? (
                        <FontAwesomeIcon icon={faSpinner} spin />
                      ) : (
                        <FontAwesomeIcon icon={faSearch} />
                      )}
                    </button>
                  </div>
                  {searchError && (
                    <div className={styles.errorText}>
                      <FontAwesomeIcon icon={faExclamationCircle} /> {searchError}
                    </div>
                  )}
                </div>

                <div className={styles.formGroup}>
                  <label>Nombres</label>
                  <input 
                    type="text" 
                    name="firstName"
                    value={guestData.firstName}
                    onChange={handleInputChange}
                    placeholder="Nombres"
                    disabled={!guestData._editable && guestData.firstName && guestData.firstName.length > 0}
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
                    placeholder="Apellidos"
                    disabled={!guestData._editable && guestData.lastName && guestData.lastName.length > 0}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>
                    <FontAwesomeIcon icon={faPhone} /> Teléfono
                  </label>
                  <input 
                    type="tel" 
                    name="phone"
                    value={guestData.phone}
                    onChange={handleInputChange}
                    placeholder="Telefono (9 digitos)"
                    disabled={!guestData._editable && guestData.phone && guestData.phone.length > 0}
                    required
                  />
                </div>
                
                <div className={styles.formGroup}>
                  <label>
                    <FontAwesomeIcon icon={faEnvelope} /> Email
                  </label>
                  <input 
                    type="email" 
                    name="email"
                    value={guestData.email}
                    onChange={handleInputChange}
                    placeholder="ejemplo@correo.com"
                    disabled={!guestData._editable && guestData.email && guestData.email.length > 0}
                    required
                  />
                </div>

                <div className={styles.formGroup + ' ' + styles.fullWidth}>
                  <label>
                    <FontAwesomeIcon icon={faMapMarkerAlt} /> Procedencia
                  </label>
                  <input 
                    type="text" 
                    name="origin"
                    value={guestData.origin}
                    onChange={handleInputChange}
                    placeholder="Ciudad o país de origen"
                    disabled={!guestData._editable && guestData.origin && guestData.origin.length > 0}
                    required
                  />
                </div>
              </div>
            </div>

            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>
                <FontAwesomeIcon icon={faStickyNote} /> Observaciones
              </h3>
              <div className={styles.formGroup}>
                <textarea
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="Comentarios adicionales (opcional)"
                  rows={4}
                />
              </div>
            </div>

            <div className={styles.summary}>
              <h3>
                <FontAwesomeIcon icon={faMoneyBillWave} /> Resumen de Reserva
              </h3>
              {selectedDates[0] && selectedDates[1] && (
                <div className={styles.summaryDetails}>
                  <p>
                    <span>Fecha de entrada:</span>
                    <span>{selectedDates[0].toLocaleDateString()}</span>
                  </p>
                  <p>
                    <span>Fecha de salida:</span>
                    <span>{selectedDates[1].toLocaleDateString()}</span>
                  </p>
                  <p>
                    <span>Número de noches:</span>
                    <span>{Math.ceil((selectedDates[1] - selectedDates[0]) / (1000 * 60 * 60 * 24))}</span>
                  </p>
                  <p className={styles.total}>
                    <span>Total a pagar:</span>
                    <span>S/ {totalAmount.toFixed(2)}</span>
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div className={styles.errorMessage}>
                <FontAwesomeIcon icon={faExclamationCircle} /> {error}
              </div>
            )}

            <div className={styles.termsSection}>
              <label className={styles.termsCheckbox}>
                <input 
                  type="checkbox" 
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  required
                />
                <span className={styles.checkmark}></span>
                He leído y acepto los{' '}
                <a href="/terminos" target="_blank" rel="noopener noreferrer" className={styles.termsLink}>
                  términos y condiciones
                </a>
              </label>
            </div>

            <button 
              type="submit" 
              onClick={handleOpenModal} 
              className={styles.reserveButton} 
              disabled={submitting.online || submitting.hotel || !selectedDates[0] || !selectedDates[1] || !termsAccepted}
            >
              Confirmar Reserva
            </button>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Confirmar Reserva">
              <p>Por favor, elija una opción de pago para finalizar su reserva.</p>
              <div className={styles.paymentOptionsModal}>
                <button onClick={() => handleSubmit('online')} className={styles.modalButton} disabled={submitting.online || submitting.hotel}>
                  {submitting.online ? <><FontAwesomeIcon icon={faSpinner} spin /> Pagando...</> : 'Pagar ahora'}
                </button>
                <button onClick={() => handleSubmit('hotel')} className={`${styles.modalButton} ${styles.hotelPaymentButton}`} disabled={submitting.online || submitting.hotel}>
                  {submitting.hotel ? <><FontAwesomeIcon icon={faSpinner} spin /> Reservando...</> : 'Pagar en el hotel'}
                </button>
              </div>
            </Modal>
          </form>
          
        </div>
      </div>
    </div>
  );
}