// pages/perfil.js
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useGuestAuth } from '@/context/GuestAuthContext';
import Link from 'next/link';

export default function Perfil() {
  const { guest, loading, isAuthenticated, checkSession } = useGuestAuth();
  const [userData, setUserData] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');
  const router = useRouter();

  // Para usuarios web, solo necesitan completar nombre y apellidos
  const needsProfileCompletion = !guest?.nombres || !guest?.apellidos || 
                                guest?.nombres === '' || guest?.apellidos === '';

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
    
    if (guest) {
      const data = {
        nombres: guest.nombres || guest.name?.split(' ')[0] || '',
        apellidos: guest.apellidos || guest.name?.split(' ').slice(1).join(' ') || '',
        email: guest.email || '',
        telefono: guest.telefono || '',
        procedencia: guest.procedencia || '',
      };
      setUserData(data);
      setEditData(data);
      
      // Activar modo edición automáticamente si necesita completar perfil
      if (needsProfileCompletion) {
        setIsEditing(true);
      }
    }
  }, [guest, loading, isAuthenticated, router, needsProfileCompletion]);

  const handleInputChange = (field, value) => {
    setEditData(prev => ({ ...prev, [field]: value }));
    setUpdateError('');
    setUpdateSuccess('');
  };

  const handleSave = async () => {
    setUpdateLoading(true);
    setUpdateError('');
    setUpdateSuccess('');

    try {
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nombres: editData.nombres,
          apellidos: editData.apellidos,
          telefono: editData.telefono,
          procedencia: editData.procedencia
        })
      });

      const data = await response.json();

      if (response.ok) {
        setUserData(editData);
        setIsEditing(false);
        setUpdateSuccess('Perfil actualizado exitosamente');
        
        // Actualizar el contexto sin recargar la página
        setTimeout(async () => {
          await checkSession();
        }, 1000);
      } else {
        setUpdateError(data.message || 'Error al actualizar el perfil');
      }
    } catch (error) {
      setUpdateError('Error de conexión. Intente nuevamente.');
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleCancel = () => {
    setEditData(userData);
    setIsEditing(false);
    setUpdateError('');
    setUpdateSuccess('');
  };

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
      
      <div className="container profile-content">
        <div className="row justify-content-center">
          <div className="col-lg-10">
            {needsProfileCompletion && (
              <div className="alert alert-warning mb-4">
                <strong>¡Completa tu perfil!</strong> Necesitas agregar tu nombre y apellidos para poder hacer reservas.
              </div>
            )}
            
            {updateError && (
              <div className="alert alert-danger mb-4">
                {updateError}
              </div>
            )}
            
            {updateSuccess && (
              <div className="alert alert-success mb-4">
                {updateSuccess}
              </div>
            )}
            
            <div className="card profile-card shadow">
              <div className="row g-0">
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
                
                <div className="col-md-8 profile-right-column">
                  <div className="card-body p-4 p-xl-5">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                      <h4 className="section-title mb-0">Información Personal</h4>
                      {!needsProfileCompletion && (
                        <button 
                          className={`btn ${isEditing ? 'btn-secondary' : 'btn-outline-primary'} btn-sm`}
                          onClick={() => isEditing ? handleCancel() : setIsEditing(true)}
                          disabled={updateLoading}
                        >
                          {isEditing ? 'Cancelar' : 'Editar'}
                        </button>
                      )}
                    </div>
                    
                    <div className="info-section mb-4">
                      <div className="row mb-3">
                        <div className="col-sm-4">
                          <label className="form-label">Nombre</label>
                        </div>
                        <div className="col-sm-8">
                          {isEditing ? (
                            <input 
                              type="text" 
                              className="form-control"
                              value={editData.nombres}
                              onChange={(e) => handleInputChange('nombres', e.target.value)}
                              required
                            />
                          ) : (
                            <p className="info-value">{userData.nombres || 'No especificado'}</p>
                          )}
                        </div>
                      </div>
                      
                      <div className="row mb-3">
                        <div className="col-sm-4">
                          <label className="form-label">Apellidos</label>
                        </div>
                        <div className="col-sm-8">
                          {isEditing ? (
                            <input 
                              type="text" 
                              className="form-control"
                              value={editData.apellidos}
                              onChange={(e) => handleInputChange('apellidos', e.target.value)}
                              required
                            />
                          ) : (
                            <p className="info-value">{userData.apellidos || 'No especificado'}</p>
                          )}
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
                    
                    <h4 className="section-title">Información de Contacto</h4>
                    <div className="info-section">
                      <div className="row mb-3">
                        <div className="col-sm-4">
                          <label className="form-label">Teléfono</label>
                        </div>
                        <div className="col-sm-8">
                          {isEditing ? (
                            <input 
                              type="tel" 
                              className="form-control"
                              value={editData.telefono}
                              onChange={(e) => handleInputChange('telefono', e.target.value)}
                              placeholder="Número de teléfono"
                            />
                          ) : (
                            <p className="info-value">{userData.telefono || 'No especificado'}</p>
                          )}
                        </div>
                      </div>
                      
                      <div className="row">
                        <div className="col-sm-4">
                          <label className="form-label">Procedencia</label>
                        </div>
                        <div className="col-sm-8">
                          {isEditing ? (
                            <input 
                              type="text" 
                              className="form-control"
                              value={editData.procedencia}
                              onChange={(e) => handleInputChange('procedencia', e.target.value)}
                              placeholder="País o ciudad de procedencia"
                            />
                          ) : (
                            <p className="info-value">{userData.procedencia || 'No especificada'}</p>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {isEditing && (
                      <div className="d-flex justify-content-end mt-4 gap-2">
                        <button 
                          className="btn btn-secondary"
                          onClick={handleCancel}
                          disabled={updateLoading}
                        >
                          Cancelar
                        </button>
                        <button 
                          className="btn btn-primary"
                          onClick={handleSave}
                          disabled={updateLoading || !editData.nombres || !editData.apellidos}
                        >
                          {updateLoading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                              Guardando...
                            </>
                          ) : (
                            'Guardar Cambios'
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="d-flex justify-content-center mt-4 gap-3">
              <Link href="/reservas">
                <button className="btn btn-elegant">Volver al Menú</button>
              </Link>
              {!needsProfileCompletion && (
                <Link href="/mis-reservas">
                  <button className="btn btn-primary">Ver Mis Reservas</button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}