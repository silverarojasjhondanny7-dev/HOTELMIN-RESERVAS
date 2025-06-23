// pages/perfil.js
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useGuestAuth } from '@/context/GuestAuthContext';
import Link from 'next/link';

export default function Perfil() {
  const { guest, loading, isAuthenticated } = useGuestAuth();
  const [userData, setUserData] = useState({});
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
    
    if (guest) {
      setUserData({
        nombres: guest.nombres || guest.name?.split(' ')[0] || '',
        apellidos: guest.apellidos || guest.name?.split(' ').slice(1).join(' ') || '',
        email: guest.email || '',
        IDHuesped: guest.IDHuesped || 'No disponible',
        tipoDocumento: guest.tipoDocumento || 'No especificado',
        procedencia: guest.procedencia || 'No especificada',
      });
    }
  }, [guest, loading, isAuthenticated, router]);

  if (loading) {
    return (
      <div className="container d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <div className="text-center">
          <div className="spinner-border text-gold" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p className="mt-3 text-muted">Cargando su información...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; 
  }

  return (
    <div className="profile-page">
      { }
      <div className="profile-header">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-md-10">
              <h1 className="text-center">Mi Perfil</h1>
              <div className="decorative-line"></div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Contenido principal */}
      <div className="container profile-content">
        <div className="row justify-content-center">
          <div className="col-lg-10">
            <div className="card profile-card shadow">
              <div className="row g-0">
                {/* Columna de avatar */}
                <div className="col-md-4 profile-left-column">
                  <div className="text-center p-4">
                    <div className="avatar-container mx-auto">
                      <img 
                        src={guest?.image || "/default-user.jpg"} 
                        alt="Foto de perfil"
                        className="rounded-circle img-fluid profile-avatar"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/default-user.jpg';
                        }}
                      />
                    </div>
                    <h3 className="mt-4 mb-1">{userData.nombres} {userData.apellidos}</h3>
                    <p className="text-muted">{userData.email}</p>
                  </div>
                </div>
                
                {/* Columna de información */}
                <div className="col-md-8 profile-right-column">
                  <div className="card-body p-4 p-xl-5">
                    <h4 className="section-title">Información Personal</h4>
                    <div className="info-section mb-4">
                      <div className="row mb-3">
                        <div className="col-sm-4">
                          <label className="form-label">Nombre</label>
                        </div>
                        <div className="col-sm-8">
                          <p className="info-value">{userData.nombres}</p>
                        </div>
                      </div>
                      
                      <div className="row mb-3">
                        <div className="col-sm-4">
                          <label className="form-label">Apellidos</label>
                        </div>
                        <div className="col-sm-8">
                          <p className="info-value">{userData.apellidos}</p>
                        </div>
                      </div>
                      
                      <div className="row">
                        <div className="col-sm-4">
                          <label className="form-label">Email</label>
                        </div>
                        <div className="col-sm-8">
                          <p className="info-value">{userData.email}</p>
                        </div>
                      </div>
                    </div>
                    
                    <h4 className="section-title">Información de Documento</h4>
                    <div className="info-section">
                      <div className="row mb-3">
                        <div className="col-sm-4">
                          <label className="form-label">Número</label>
                        </div>
                        <div className="col-sm-8">
                          <p className="info-value">{userData.IDHuesped}</p>
                        </div>
                      </div>
                      
                      <div className="row mb-3">
                        <div className="col-sm-4">
                          <label className="form-label">Tipo</label>
                        </div>
                        <div className="col-sm-8">
                          <p className="info-value">{userData.tipoDocumento}</p>
                        </div>
                      </div>
                      
                      <div className="row">
                        <div className="col-sm-4">
                          <label className="form-label">Procedencia</label>
                        </div>
                        <div className="col-sm-8">
                          <p className="info-value">{userData.procedencia}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="d-flex justify-content-center mt-4">
              <Link href="/reservas">
                <button className="btn btn-elegant">Volver al Menú</button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}