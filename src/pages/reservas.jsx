import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useGuestAuth } from '@/context/GuestAuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSpinner,
  faFilter,
  faBed,
  faMoneyBillWave,
  faUsers,
  faCalendarAlt,
  faSearch,
  faSortAmountDown,
  faInfoCircle,
  faChevronLeft,
  faChevronRight,
  faHistory
} from '@fortawesome/free-solid-svg-icons';
import Menu from './menu';
import ChatBot from './chatbot'; 
import styles from '@/styles/reservas.module.css';

export default function ReservasPage() {
  const { isAuthenticated } = useGuestAuth();
  const [rooms, setRooms] = useState([]);
  const [filteredRooms, setFilteredRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    roomType: '',
    capacity: ''
  });
  const [roomTypes, setRoomTypes] = useState([]);
  const [sortBy, setSortBy] = useState('price_asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [rangePrices, setRangePrices] = useState({ min: 0, max: 0 });
  // Estado para controlar la imagen actual de cada habitación
  const [currentImageIndexes, setCurrentImageIndexes] = useState({});
  const router = useRouter();

  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/Rooms');
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `Error HTTP: ${response.status}`
        );
      }
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.message || 'Respuesta no exitosa del servidor');
      }
      
      setRooms(data.rooms);
      
      const initialIndexes = {};
      data.rooms.forEach(room => {
        initialIndexes[room.IDHabitacion] = 0;
      });
      setCurrentImageIndexes(initialIndexes);
      
      const types = [...new Set(data.rooms.map(room => room.NombreTipo))];
      setRoomTypes(types);
      
      const prices = data.rooms.map(room => parseFloat(room.Precio));
      setRangePrices({
        min: Math.min(...prices),
        max: Math.max(...prices)
      });
      
      applyFiltersAndSort(data.rooms);
    } catch (err) {
      console.error('Error fetching rooms:', err);
      setError(err.message || 'Error al obtener las habitaciones');
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndSort = (roomsToFilter = rooms) => {
    let result = [...roomsToFilter];
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(room => 
        room.NumeroHabitacion.toLowerCase().includes(query) ||
        room.NombreTipo.toLowerCase().includes(query) ||
        (room.Descripcion && room.Descripcion.toLowerCase().includes(query))
      );
    }
    
    if (filters.roomType) {
      result = result.filter(room => room.NombreTipo === filters.roomType);
    }
    
    if (filters.capacity) {
      result = result.filter(room => room.Capacidad >= parseInt(filters.capacity));
    }
    
    if (filters.minPrice) {
      result = result.filter(room => parseFloat(room.Precio) >= parseFloat(filters.minPrice));
    }
    
    if (filters.maxPrice) {
      result = result.filter(room => parseFloat(room.Precio) <= parseFloat(filters.maxPrice));
    }
    
    result = result.sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return parseFloat(a.Precio) - parseFloat(b.Precio);
        case 'price_desc':
          return parseFloat(b.Precio) - parseFloat(a.Precio);
        case 'capacity_asc':
          return a.Capacidad - b.Capacidad;
        case 'capacity_desc':
          return b.Capacidad - a.Capacidad;
        default:
          return parseFloat(a.Precio) - parseFloat(b.Precio);
      }
    });
    
    setFilteredRooms(result);
  };

  useEffect(() => {
    if (rooms.length > 0) {
      applyFiltersAndSort();
    }
  }, [filters, sortBy, searchQuery, rooms]);

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    applyFiltersAndSort();
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const resetFilters = () => {
    setFilters({
      minPrice: '',
      maxPrice: '',
      roomType: '',
      capacity: ''
    });
    setSearchQuery('');
    setSortBy('price_asc');
  };

  const viewRoomDetails = (roomId) => {
    router.push(`/reservas/habitacion/${roomId}`);
  };

  const nextImage = (roomId) => {
    setCurrentImageIndexes(prev => {
      const room = rooms.find(r => r.IDHabitacion === roomId);
      if (!room || !room.images || room.images.length === 0) return prev;
      
      const currentIndex = prev[roomId] || 0;
      const nextIndex = (currentIndex + 1) % room.images.length;
      
      return {
        ...prev,
        [roomId]: nextIndex
      };
    });
  };

  const prevImage = (roomId) => {
    setCurrentImageIndexes(prev => {
      const room = rooms.find(r => r.IDHabitacion === roomId);
      if (!room || !room.images || room.images.length === 0) return prev;
      
      const currentIndex = prev[roomId] || 0;
      const prevIndex = (currentIndex - 1 + room.images.length) % room.images.length;
      
      return {
        ...prev,
        [roomId]: prevIndex
      };
    });
  };

  return (
    <div className={styles.container}>
      <Menu />

      <div 
        className={`${styles.heroSection} ${styles.withBackground}`}
        style={{
          backgroundImage: `linear-gradient(
            135deg, 
            rgba(44, 62, 80, 0.85) 0%, 
            rgba(26, 37, 47, 0.9) 50%,
            rgba(44, 62, 80, 0.85) 100%
          ), url('/HotelVC.jpg')`
        }}
      >
        <div className={styles.particles}></div>
        <h1 className={styles.mainTitle}>Reserva tu habitación</h1>
        <p className={styles.subtitle}>Encuentra el mejor alojamiento para tu estancia</p>
        
        {isAuthenticated && (
          <div className={styles.heroActions}>
            <Link href="/mis-reservas" className={styles.heroButton}>
              <FontAwesomeIcon icon={faHistory} /> Ver Mis Reservas
            </Link>
          </div>
        )}
      </div>

      <main className={styles.mainContent}>
        <div className={styles.searchAndFilters}>
          <div className={styles.searchContainer}>
            <div className={styles.searchBox}>
              <FontAwesomeIcon icon={faSearch} className={styles.searchIcon} />
              <input 
                type="text" 
                placeholder="Buscar habitaciones..." 
                className={styles.searchInput} 
                value={searchQuery}
                onChange={handleSearchChange}
              />
            </div>
            
            <div className={styles.sortBox}>
              <select 
                value={sortBy} 
                onChange={handleSortChange}
                className={styles.sortSelect}
              >
                <option value="price_asc">Precio: Menor a Mayor</option>
                <option value="price_desc">Precio: Mayor a Menor</option>
                <option value="capacity_asc">Capacidad: Menor a Mayor</option>
                <option value="capacity_desc">Capacidad: Mayor a Menor</option>
              </select>
              <FontAwesomeIcon icon={faSortAmountDown} className={styles.sortIcon} />
            </div>
            
            <button 
              className={styles.filterToggle} 
              onClick={() => setShowFilters(!showFilters)}
            >
              <FontAwesomeIcon icon={faFilter} />
              Filtros
            </button>
          </div>
          
          {showFilters && (
            <div className={styles.filtersPanel}>
              <form onSubmit={handleFilterSubmit} className={styles.filterForm}>
                <div className={styles.filterGroup}>
                  <label htmlFor="roomType">Tipo de Habitación</label>
                  <select 
                    id="roomType" 
                    name="roomType" 
                    value={filters.roomType}
                    onChange={handleFilterChange}
                  >
                    <option value="">Todos los tipos</option>
                    {roomTypes.map((type, index) => (
                      <option key={index} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                
                <div className={styles.filterGroup}>
                  <label htmlFor="capacity">Capacidad mínima</label>
                  <select 
                    id="capacity" 
                    name="capacity" 
                    value={filters.capacity}
                    onChange={handleFilterChange}
                  >
                    <option value="">Cualquiera</option>
                    <option value="1">1 persona</option>
                    <option value="2">2 personas</option>
                    <option value="3">3 personas</option>
                    <option value="4">4 personas</option>
                    <option value="5">5+ personas</option>
                  </select>
                </div>
                
                <div className={styles.priceRangeContainer}>
                  <label>Rango de Precio</label>
                  <div className={styles.priceInputs}>
                    <div className={styles.priceInput}>
                      <span>$</span>
                      <input 
                        type="number" 
                        name="minPrice" 
                        placeholder="Min" 
                        value={filters.minPrice}
                        onChange={handleFilterChange}
                        min={rangePrices.min}
                        max={rangePrices.max}
                      />
                    </div>
                    <div className={styles.priceSeparator}>-</div>
                    <div className={styles.priceInput}>
                      <span>$</span>
                      <input 
                        type="number" 
                        name="maxPrice" 
                        placeholder="Max" 
                        value={filters.maxPrice}
                        onChange={handleFilterChange}
                        min={rangePrices.min}
                        max={rangePrices.max}
                      />
                    </div>
                  </div>
                </div>
                
                <div className={styles.filterActions}>
                  <button type="button" onClick={resetFilters} className={styles.resetButton}>
                    Restablecer
                  </button>
                  <button type="submit" className={styles.applyButton}>
                    Aplicar Filtros
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {loading ? (
          <div className={styles.loadingContainer}>
            <FontAwesomeIcon icon={faSpinner} spin className={styles.spinner} />
            <span>Cargando habitaciones disponibles...</span>
          </div>
        ) : error ? (
          <div className={styles.errorMessage}>
            <p>{error}</p>
            <button onClick={fetchRooms} className={styles.retryButton}>
              Intentar nuevamente
            </button>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className={styles.noResultsMessage}>
            <p>No se encontraron habitaciones que coincidan con los criterios de búsqueda.</p>
            <button onClick={resetFilters} className={styles.resetButton}>
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className={styles.roomsGrid}>
            {filteredRooms.map((room) => (
              <div key={room.IDHabitacion} className={styles.roomCard}>
                <div className={styles.roomImageContainer}>
                  {/* Pasarela de imágenes */}
                  <div className={styles.imageCarousel}>
                    {room.images && room.images.length > 0 ? (
                      <>
                        <img 
                          src={room.images[currentImageIndexes[room.IDHabitacion] || 0].RutaImagen} 
                          alt={`Habitación ${room.NumeroHabitacion}`} 
                          className={styles.roomImage}
                        />
                        {room.images.length > 1 && (
                          <>
                            <button 
                              className={`${styles.carouselButton} ${styles.prevButton}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                prevImage(room.IDHabitacion);
                              }}
                            >
                              <FontAwesomeIcon icon={faChevronLeft} />
                            </button>
                            <button 
                              className={`${styles.carouselButton} ${styles.nextButton}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                nextImage(room.IDHabitacion);
                              }}
                            >
                              <FontAwesomeIcon icon={faChevronRight} />
                            </button>
                            <div className={styles.imageDots}>
                              {room.images.map((_, index) => (
                                <span 
                                  key={index} 
                                  className={`${styles.dot} ${index === (currentImageIndexes[room.IDHabitacion] || 0) ? styles.activeDot : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCurrentImageIndexes(prev => ({
                                      ...prev,
                                      [room.IDHabitacion]: index
                                    }));
                                  }}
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
                  <div className={styles.roomType}>
                    {room.NombreTipo}
                  </div>
                </div>
                
                <div className={styles.roomInfo}>
                  <h3 className={styles.roomTitle}>Habitación {room.NumeroHabitacion}</h3>
                  
                  <div className={styles.roomFeatures}>
                    <div className={styles.feature}>
                      <FontAwesomeIcon icon={faUsers} className={styles.featureIcon} />
                      <span>{room.Capacidad} {room.Capacidad === 1 ? 'persona' : 'personas'}</span>
                    </div>
                    
                    <div className={styles.feature}>
                      <FontAwesomeIcon icon={faMoneyBillWave} className={styles.featureIcon} />
                      <span>S/ {room.Precio} / noche</span>
                    </div>
                  </div>
                  
                  {room.Descripcion && (
                    <p className={styles.roomDescription}>
                      {room.Descripcion.length > 100 
                        ? `${room.Descripcion.substring(0, 100)}...` 
                        : room.Descripcion}
                    </p>
                  )}
                  
                  <div className={styles.roomActions}>
                    <button 
                      className={styles.viewDetailsBtn}
                      onClick={() => viewRoomDetails(room.IDHabitacion)}
                    >
                      <FontAwesomeIcon icon={faInfoCircle} /> Detalles
                    </button>
                    <button 
                      className={styles.bookNowBtn}
                      onClick={() => router.push(`/reservas/habitacion/${room.IDHabitacion}/reservar`)}
                    >
                      <FontAwesomeIcon icon={faCalendarAlt} /> Reservar Ahora
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className={styles.footer}>
        <p>&copy; {new Date().getFullYear()} Hotel Valle de los Celajes. Todos los derechos reservados.</p>
      </footer>

      {/* Componente ChatBot integrado */}
      <ChatBot />
    </div>
  );
}