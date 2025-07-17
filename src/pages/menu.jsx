import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useGuestAuth } from '@/context/GuestAuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUserCircle,
  faSignOutAlt,
  faBars,
  faTimes,
  faHome,
  faCalendarAlt,
  faEnvelope,
  faHistory
} from '@fortawesome/free-solid-svg-icons';
import styles from '@/styles/menu.module.css';

export default function Menu() {
  const { guest, logout, loading: authLoading, isAuthenticated } = useGuestAuth();
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showUserDropdown && !event.target.closest('[data-dropdown="user"]')) {
        setShowUserDropdown(false);
      }
      if (showMobileMenu && 
          !event.target.closest('[data-mobile-menu="content"]') && 
          !event.target.closest('[data-mobile-menu="toggle"]')) {
        setShowMobileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserDropdown, showMobileMenu]);

  useEffect(() => {
    if (showMobileMenu) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showMobileMenu]);

  const getDisplayName = () => {
    if (!guest) return '';
    
    if (guest.nombres && guest.apellidos) {
      return `${guest.nombres} ${guest.apellidos}`;
    } else if (guest.name) {
      return guest.name;
    } else {
      return guest.email?.split('@')[0] || 'Usuario';
    }
  };

  const getProfileImage = () => {
    if (!guest) return '/default-user.jpg';
    return guest.image || '/default-user.jpg';
  };

  const toggleUserDropdown = () => {
    setShowUserDropdown(!showUserDropdown);
  };

  const toggleMobileMenu = () => {
    setShowMobileMenu(!showMobileMenu);
  };

  const closeMobileMenu = () => {
    setShowMobileMenu(false);
  };

  // Función para verificar si la ruta está activa
  const isActiveRoute = (pathname) => {
    return router.pathname === pathname;
  };

  useEffect(() => {
    // Estado de autenticación verificado
  }, [isAuthenticated, guest, authLoading]);

  return (
    <>
      <header className={styles.header}>
        <div className={styles.logo}>
          <span>HOTEL</span>
        </div>

        {/* Botón hamburguesa para móvil */}
        <button 
          className={styles.mobileMenuToggle}
          onClick={toggleMobileMenu}
          aria-label="Toggle mobile menu"
          data-mobile-menu="toggle"
        >
          <FontAwesomeIcon icon={showMobileMenu ? faTimes : faBars} />
        </button>
        
        {/* Navegación desktop */}
        <nav className={styles.nav}>
          <ul>
            <li className={isActiveRoute('/') ? styles.active : ''}>
              <Link href="/">
                <span>Inicio</span>
              </Link>
            </li>
            <li className={isActiveRoute('/reservas') ? styles.active : ''}>
              <Link href="/reservas">
                <span>Reservas</span>
              </Link>
            </li>
            <li className={isActiveRoute('/contacto') ? styles.active : ''}>
              <Link href="/contacto">
                <span>Contacto</span>
              </Link>
            </li>
            <li className={isActiveRoute('/terminos') ? styles.active : ''}>
              <Link href="/terminos">
                <span>Términos</span>
              </Link>
            </li>
            {!authLoading && (
              <>
                {isAuthenticated ? (
                  <li className={styles.userDropdown} data-dropdown="user">
                    <div 
                      className={styles.userInfo}
                      onClick={toggleUserDropdown}
                    >
                      <img 
                        src={getProfileImage()} 
                        alt={getDisplayName()} 
                        className={styles.userAvatar}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/default-user.jpg';
                        }}
                      />
                      <span className={styles.userName}>{getDisplayName()}</span>
                    </div>
                    {showUserDropdown && (
                      <div className={styles.dropdownContent}>
                        <div className={styles.dropdownHeader}>
                          <img 
                            src={getProfileImage()} 
                            alt={getDisplayName()}
                            className={styles.dropdownAvatar}
                          />
                          <div className={styles.dropdownUserInfo}>
                            <span className={styles.dropdownName}>{getDisplayName()}</span>
                            <span className={styles.dropdownEmail}>{guest?.email}</span>
                          </div>
                        </div>
                        <div className={styles.dropdownDivider}></div>
                        <Link href="/perfil">
                          <span className={styles.dropdownItem}>
                            <FontAwesomeIcon icon={faUserCircle} /> Mi Perfil
                          </span>
                        </Link>
                        <Link href="/mis-reservas">
                          <span className={styles.dropdownItem}>
                            <FontAwesomeIcon icon={faHistory} /> Mis Reservas
                          </span>
                        </Link>
                        <button onClick={logout} className={styles.dropdownItem}>
                          <FontAwesomeIcon icon={faSignOutAlt} /> Cerrar sesión
                        </button>
                      </div>
                    )}
                  </li>
                ) : (
                  <li>
                    <Link href="/login">
                      <span className={styles.loginButton}>
                        <FontAwesomeIcon icon={faUserCircle} className={styles.loginIcon} />
                        <span className={styles.loginText}>Iniciar sesión</span>
                      </span>
                    </Link>
                  </li>
                )}                
              </>
            )}
          </ul>
        </nav>
      </header>

      {/* Menú móvil */}
      <div 
        className={`${styles.mobileMenu} ${showMobileMenu ? styles.mobileMenuOpen : ''}`}
        data-mobile-menu="content"
      >
        <div className={styles.mobileMenuContent}>
          {/* Header del menú móvil */}
          <div className={styles.mobileMenuHeader}>
            <div className={styles.logo}>
              <span>HOTEL VALLE DE LOS CELAJES</span>
            </div>
          </div>

          {/* Navegación móvil */}
          <nav className={styles.mobileNav}>
            <ul>
              <li className={isActiveRoute('/') ? styles.active : ''}>
                <Link href="/" onClick={closeMobileMenu}>
                  <span className={styles.mobileNavItem}>
                    <FontAwesomeIcon icon={faHome} />
                    <span>Inicio</span>
                  </span>
                </Link>
              </li>
              <li className={isActiveRoute('/reservas') ? styles.active : ''}>
                <Link href="/reservas" onClick={closeMobileMenu}>
                  <span className={styles.mobileNavItem}>
                    <FontAwesomeIcon icon={faCalendarAlt} />
                    <span>Reservas</span>
                  </span>
                </Link>
              </li>
              <li className={isActiveRoute('/contacto') ? styles.active : ''}>
                <Link href="/contacto" onClick={closeMobileMenu}>
                  <span className={styles.mobileNavItem}>
                    <FontAwesomeIcon icon={faEnvelope} />
                    <span>Contacto</span>
                  </span>
                </Link>
              </li>
              <li className={isActiveRoute('/terminos') ? styles.active : ''}>
                <Link href="/terminos" onClick={closeMobileMenu}>
                  <span className={styles.mobileNavItem}>
                    <FontAwesomeIcon icon={faEnvelope} />
                    <span>Términos</span>
                  </span>
                </Link>
              </li>
            </ul>
          </nav>

          {/* Usuario en móvil */}
          {!authLoading && (
            <div className={styles.mobileUserSection}>
              {isAuthenticated ? (
                <>
                  <div className={styles.mobileUserInfo}>
                    <img 
                      src={getProfileImage()} 
                      alt={getDisplayName()}
                      className={styles.mobileUserAvatar}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/default-user.jpg';
                      }}
                    />
                    <div className={styles.mobileUserDetails}>
                      <span className={styles.mobileUserName}>{getDisplayName()}</span>
                      <span className={styles.mobileUserEmail}>{guest?.email}</span>
                    </div>
                  </div>
                  <div className={styles.mobileUserActions}>
                    <Link href="/perfil" onClick={closeMobileMenu}>
                      <span className={styles.mobileUserAction}>
                        <FontAwesomeIcon icon={faUserCircle} />
                        <span>Mi Perfil</span>
                      </span>
                    </Link>
                    <Link href="/mis-reservas" onClick={closeMobileMenu}>
                      <span className={styles.mobileUserAction}>
                        <FontAwesomeIcon icon={faHistory} />
                        <span>Mis Reservas</span>
                      </span>
                    </Link>
                    <button 
                      onClick={() => {
                        logout();
                        closeMobileMenu();
                      }} 
                      className={styles.mobileUserAction}
                    >
                      <FontAwesomeIcon icon={faSignOutAlt} />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                </>
              ) : (
                <Link href="/login" onClick={closeMobileMenu}>
                  <span className={styles.mobileLoginButton}>
                    <FontAwesomeIcon icon={faUserCircle} />
                    <span>Iniciar sesión</span>
                  </span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Overlay para cerrar el menú móvil */}
      {showMobileMenu && (
        <div 
          className={styles.mobileMenuOverlay} 
          onClick={closeMobileMenu}
        ></div>
      )}
    </>
  );
}