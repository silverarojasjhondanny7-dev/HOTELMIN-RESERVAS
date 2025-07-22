import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  faHistory,
  faFileContract
} from '@fortawesome/free-solid-svg-icons';
import styles from '@/styles/menu.module.css';

export default function Menu() {
  const { guest, logout, loading: authLoading, isAuthenticated } = useGuestAuth();
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const router = useRouter();

  // Memoizar los datos del usuario para evitar re-renders innecesarios
  const userData = useMemo(() => {
    if (!guest) return null;
    
    const displayName = guest.nombres && guest.apellidos 
      ? `${guest.nombres} ${guest.apellidos}` 
      : guest.name || guest.email?.split('@')[0] || 'Usuario';
    
    const profileImage = guest.image || '/default-user.jpg';
    
    return {
      displayName,
      profileImage,
      email: guest.email
    };
  }, [guest]);

  // Callbacks memoizados para evitar re-renders
  const toggleUserDropdown = useCallback(() => {
    setShowUserDropdown(prev => !prev);
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setShowMobileMenu(prev => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setShowMobileMenu(false);
  }, []);

  const isActiveRoute = useCallback((pathname) => {
    return router.pathname === pathname;
  }, [router.pathname]);

  const handleLogout = useCallback(() => {
    logout();
    closeMobileMenu();
  }, [logout, closeMobileMenu]);

  // Effect para cerrar dropdowns al hacer click fuera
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
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUserDropdown, showMobileMenu]);

  // Effect para controlar el scroll del body
  useEffect(() => {
    document.body.style.overflow = showMobileMenu ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showMobileMenu]);

  return (
    <>
      <header className={styles.header}>
        <div className={styles.logo}>
          <Link href="/inicio">
            <span>HOTEL</span>
          </Link>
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
            <li className={isActiveRoute('/inicio') ? styles.active : ''}>
              <Link href="/inicio">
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
            
            {/* Sección de usuario - solo se renderiza cuando authLoading es false */}
            {!authLoading && (
              <li className={styles.userSection}>
                {isAuthenticated && userData ? (
                  <div className={styles.userDropdown} data-dropdown="user">
                    <div 
                      className={styles.userInfo}
                      onClick={toggleUserDropdown}
                      role="button"
                      tabIndex={0}
                      aria-expanded={showUserDropdown}
                    >
                      <img 
                        src={userData.profileImage}
                        alt={userData.displayName}
                        className={styles.userAvatar}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/default-user.jpg';
                        }}
                      />
                      <span className={styles.userName}>{userData.displayName}</span>
                      <div className={styles.dropdownArrow}>
                        <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
                          <path 
                            d="M1 1.5L6 6.5L11 1.5" 
                            stroke="currentColor" 
                            strokeWidth="2" 
                            strokeLinecap="round" 
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    </div>
                    
                    {showUserDropdown && (
                      <div className={styles.dropdownContent}>
                        <div className={styles.dropdownHeader}>
                          <img 
                            src={userData.profileImage}
                            alt={userData.displayName}
                            className={styles.dropdownAvatar}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/default-user.jpg';
                            }}
                          />
                          <div className={styles.dropdownUserInfo}>
                            <span className={styles.dropdownName}>{userData.displayName}</span>
                            <span className={styles.dropdownEmail}>{userData.email}</span>
                          </div>
                        </div>
                        
                        <div className={styles.dropdownDivider}></div>
                        
                        <Link href="/perfil" className={styles.dropdownItem}>
                          <FontAwesomeIcon icon={faUserCircle} />
                          <span>Mi Perfil</span>
                        </Link>
                        
                        <Link href="/mis-reservas" className={styles.dropdownItem}>
                          <FontAwesomeIcon icon={faHistory} />
                          <span>Mis Reservas</span>
                        </Link>
                        
                        <button onClick={logout} className={styles.dropdownItem}>
                          <FontAwesomeIcon icon={faSignOutAlt} />
                          <span>Cerrar sesión</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link href="/login" className={styles.loginButton}>
                    <FontAwesomeIcon icon={faUserCircle} className={styles.loginIcon} />
                    <span className={styles.loginText}>Iniciar sesión</span>
                  </Link>
                )}
              </li>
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
              <li className={isActiveRoute('/inicio') ? styles.active : ''}>
                <Link href="/inicio" onClick={closeMobileMenu}>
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
                    <FontAwesomeIcon icon={faFileContract} />
                    <span>Términos</span>
                  </span>
                </Link>
              </li>
            </ul>
          </nav>

          {/* Usuario en móvil */}
          {!authLoading && (
            <div className={styles.mobileUserSection}>
              {isAuthenticated && userData ? (
                <>
                  <div className={styles.mobileUserInfo}>
                    <img 
                      src={userData.profileImage}
                      alt={userData.displayName}
                      className={styles.mobileUserAvatar}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/default-user.jpg';
                      }}
                    />
                    <div className={styles.mobileUserDetails}>
                      <span className={styles.mobileUserName}>{userData.displayName}</span>
                      <span className={styles.mobileUserEmail}>{userData.email}</span>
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
                    <button onClick={handleLogout} className={styles.mobileUserAction}>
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