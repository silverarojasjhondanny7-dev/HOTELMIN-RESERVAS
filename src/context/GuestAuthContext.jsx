import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { signIn, signOut } from 'next-auth/react';

const GuestAuthContext = createContext();

export const GuestAuthProvider = ({ children }) => {
  const [guest, setGuest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const router = useRouter();
  const sessionCheckRef = useRef(null);
  const lastCheckTimeRef = useRef(0);

  // Cargar datos del usuario al iniciar - SOLO UNA VEZ
  useEffect(() => {
    const loadGuest = async () => {
      if (typeof window !== 'undefined' && !initialized) {
        setLoading(true);
        
        // Primero intentamos cargar desde localStorage
        const storedGuest = localStorage.getItem('guest');
        if (storedGuest) {
          try {
            const parsedGuest = JSON.parse(storedGuest);
            setGuest(parsedGuest);
            // Establecemos loading a false temporalmente para mostrar los datos
            setLoading(false);
          } catch (error) {
            console.error('Error parsing guest data:', error);
            localStorage.removeItem('guest');
          }
        }
        
        // Luego verificamos la sesión del servidor
        await checkSession();
        setInitialized(true);
      }
    };
    
    loadGuest();
  }, []); // Sin dependencias para que solo se ejecute una vez

  // Efecto optimizado para cambios de ruta
  useEffect(() => {
    if (!initialized) return;
    
    const now = Date.now();
    // Solo verificar sesión si han pasado más de 30 segundos desde la última verificación
    if (now - lastCheckTimeRef.current > 30000) {
      checkSessionSilently();
    }
  }, [router.pathname, initialized]);

  // Función para verificar el estado de la sesión sin mostrar loading
  const checkSessionSilently = async () => {
    try {
      const now = Date.now();
      lastCheckTimeRef.current = now;
      
      const response = await fetch('/api/check-session');
      const data = await response.json();
      
      if (data.isLoggedIn && data.guest) {
        // Solo actualizar si los datos son diferentes
        const currentGuestStr = JSON.stringify(guest);
        const newGuestStr = JSON.stringify(data.guest);
        
        if (currentGuestStr !== newGuestStr) {
          setGuest(data.guest);
          localStorage.setItem('guest', JSON.stringify(data.guest));
        }
      } else if (!data.isLoggedIn && guest) {
        // Si no hay sesión pero tenemos datos de guest, limpiamos
        setGuest(null);
        localStorage.removeItem('guest');
      }
    } catch (error) {
      console.error('Error checking session silently:', error);
    }
  };

  // Función para verificar el estado de la sesión con loading
  const checkSession = async () => {
    // Cancelar verificación anterior si está en progreso
    if (sessionCheckRef.current) {
      return sessionCheckRef.current;
    }

    sessionCheckRef.current = (async () => {
      try {
        const response = await fetch('/api/check-session');
        const data = await response.json();
        
        if (data.isLoggedIn && data.guest) {
          setGuest(data.guest);
          localStorage.setItem('guest', JSON.stringify(data.guest));
        } else if (!data.isLoggedIn && guest) {
          setGuest(null);
          localStorage.removeItem('guest');
        }
        
        lastCheckTimeRef.current = Date.now();
      } catch (error) {
        console.error('Error checking session:', error);
      } finally {
        setLoading(false);
        sessionCheckRef.current = null;
      }
    })();

    return sessionCheckRef.current;
  };

  const login = async (credentials) => {
    setLoading(true);
    try {
      const result = await signIn('credentials', {
        redirect: false,
        email: credentials.email,
        password: credentials.password
      });

      if (result?.error) {
        throw new Error(result.error);
      }

      const response = await fetch('/api/guest-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          email: credentials.email,
          password: credentials.password
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setGuest(data.guest);
        localStorage.setItem('guest', JSON.stringify(data.guest));
        
        const redirectUrl = router.query.redirect || '/reservas';
        router.push(redirectUrl);
        
        return { success: true };
      } else {
        throw new Error(data.message || 'Error al iniciar sesión');
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const redirectUrl = router.query.redirect || '/reservas';
      
      await signIn('google', { 
        redirect: true,
        callbackUrl: redirectUrl 
      });
      
      return { success: true };
    } catch (error) {
      console.error('Google login error:', error);
      setLoading(false);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      
      await signOut({ redirect: false });
      
      await fetch('/api/guest-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      
      setGuest(null);
      localStorage.removeItem('guest');
      lastCheckTimeRef.current = 0;
      
      router.push('/reservas');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Función para forzar actualización de datos
  const refreshUserData = async () => {
    await checkSession();
  };

  return (
    <GuestAuthContext.Provider value={{
      guest,
      login,
      loginWithGoogle,
      logout,
      loading: loading && !guest, // Si tenemos guest, no mostramos loading
      isAuthenticated: !!guest,
      checkSession,
      refreshUserData,
      initialized
    }}>
      {children}
    </GuestAuthContext.Provider>
  );
};

export const useGuestAuth = () => {
  const context = useContext(GuestAuthContext);
  if (!context) {
    throw new Error('useGuestAuth must be used within a GuestAuthProvider');
  }
  return context;
};