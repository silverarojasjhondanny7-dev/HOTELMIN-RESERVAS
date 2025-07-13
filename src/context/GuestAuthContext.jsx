import React, { createContext, useState, useContext, useEffect } from 'react';
import { useRouter } from 'next/router';
import { signIn, signOut } from 'next-auth/react';

const GuestAuthContext = createContext();

export const GuestAuthProvider = ({ children }) => {
  const [guest, setGuest] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Cargar datos del usuario al iniciar
  useEffect(() => {
    const loadGuest = () => {
      if (typeof window !== 'undefined') {
        const storedGuest = localStorage.getItem('guest');
        if (storedGuest) {
          try {
            setGuest(JSON.parse(storedGuest));
          } catch (error) {
            console.error('Error parsing guest data:', error);
            localStorage.removeItem('guest');
          }
        }
        checkSession();  // Verificar sesión inmediatamente
      }
    };
    loadGuest();
  }, []);

  // Efecto para sincronizar cuando cambia la sesión de NextAuth
  useEffect(() => {
    // En lugar de depender de useSession, verificamos la sesión en rutas protegidas
    if (router.pathname === '/reservas' || router.pathname === '/perfil') {
      checkSession();
    }
  }, [router.pathname]);

  // Efecto para verificar la sesión en cada cambio de ruta
  useEffect(() => {
    if (!loading && router.pathname !== '/login') {
      checkSession();
    }
  }, [router.pathname]);

  // Función para verificar el estado de la sesión
  const checkSession = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/check-session');
      const data = await response.json();
      
      if (data.isLoggedIn && data.guest) {
        setGuest(data.guest);
        localStorage.setItem('guest', JSON.stringify(data.guest));
      } else if (!data.isLoggedIn && guest) {
        // Si no hay sesión pero tenemos datos de guest, limpiamos
        setGuest(null);
        localStorage.removeItem('guest');
      }
    } catch (error) {
      console.error('Error checking session:', error);
    } finally {
      setLoading(false);
    }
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
        
        // Verificar si hay un parámetro de redirección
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
      // Verificar si hay un parámetro de redirección
      const redirectUrl = router.query.redirect || '/reservas';
      
      await signIn('google', { 
        redirect: true,
        callbackUrl: redirectUrl 
      });
      
      // Esta parte no se ejecutará de inmediato debido al redirect
      return { success: true };
    } catch (error) {
      console.error('Google login error:', error);
      setLoading(false);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await signOut({ redirect: false });
      
      // También eliminamos la sesión en el servidor
      await fetch('/api/guest-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      
      setGuest(null);
      localStorage.removeItem('guest');
      router.push('/reservas');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <GuestAuthContext.Provider value={{
      guest,
      login,
      loginWithGoogle,
      logout,
      loading,
      isAuthenticated: !!guest,
      checkSession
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