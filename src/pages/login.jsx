import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useGuestAuth } from '@/context/GuestAuthContext';
import { FcGoogle } from 'react-icons/fc';
import { BsEnvelope, BsLock, BsArrowRightCircle, BsX } from 'react-icons/bs';
import { FaRegUserCircle } from 'react-icons/fa';

export default function GuestLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loginWithGoogle, loading } = useGuestAuth();
  const router = useRouter();
  const currentYear = new Date().getFullYear();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await login({ email, password });
    if (!result.success) setError(result.error);
    // La redirección se maneja en el contexto de autenticación
  };

  const handleGoogleLogin = async () => {
    const result = await loginWithGoogle();
    if (!result.success) setError(result.error);
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-md-7 col-lg-5 col-xl-4">
            <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
              {/* Header Banner with Gradient */}
              <div 
                className="text-white text-center p-3 position-relative"
                style={{
                  background: 'linear-gradient(135deg, #4a6cf7 0%, #24009c 100%)',
                  borderBottom: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <div className="position-absolute top-0 end-0 p-3">
                  <FaRegUserCircle size={18} className="text-white opacity-75" />
                </div>
                <h2 className="fw-bold mb-1 fs-4">Bienvenido</h2>
                <p className="mb-0 opacity-75 small">Acceso Exclusivo para Huéspedes</p>
              </div>
              
              <div className="card-body p-4">
                {error && (
                  <div className="alert alert-danger d-flex align-items-center mb-4 rounded-3 py-2" role="alert">
                    <div className="d-flex align-items-center flex-grow-1">
                      <i className="bi bi-exclamation-triangle-fill me-2"></i>
                      <span className="small">{error}</span>
                    </div>
                    <button 
                      type="button" 
                      className="btn-close btn-sm ms-auto" 
                      onClick={() => setError('')} 
                      aria-label="Close"
                    ></button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="needs-validation">
                  <div className="mb-4">
                    <label htmlFor="email" className="form-label text-muted small fw-bold mb-1" style={{ fontSize: '0.7rem' }}>
                      CORREO ELECTRÓNICO
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-primary">
                        <BsEnvelope size={16} />
                      </span>
                      <input
                        type="email"
                        className="form-control bg-light border-start-0 fs-6"
                        id="email"
                        placeholder="nombre@ejemplo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label htmlFor="password" className="form-label text-muted small fw-bold" style={{ fontSize: '0.7rem' }}>
                        CONTRASEÑA
                      </label>
                      <Link href="/guest/forgot-password" className="text-decoration-none small text-primary" style={{ fontSize: '0.75rem' }}>
                        ¿Olvidó su contraseña?
                      </Link>
                    </div>
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-primary">
                        <BsLock size={16} />
                      </span>
                      <input
                        type="password"
                        className="form-control bg-light border-start-0 fs-6"
                        id="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="d-grid mb-4">
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill shadow-sm py-2"
                      disabled={loading}
                      style={{ 
                        background: 'linear-gradient(to right, #4a6cf7, #24009c)',
                        transition: 'all 0.3s ease',
                        fontSize: '0.9rem'
                      }}
                    >
                      {loading ? (
                        <div className="d-flex align-items-center justify-content-center">
                          <div className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></div>
                          <span>Procesando...</span>
                        </div>
                      ) : (
                        <div className="d-flex align-items-center justify-content-center">
                          <span className="me-2">Ingresar</span>
                          <BsArrowRightCircle size={14} />
                        </div>
                      )}
                    </button>
                  </div>

                  <div className="position-relative my-4">
                    <hr className="text-muted" />
                    <div className="position-absolute top-50 start-50 translate-middle px-3 bg-white text-muted" style={{ fontSize: '0.75rem' }}>
                      
                    </div>
                  </div>

                  <div className="mb-3">
                    <button
                      type="button"
                      className="btn btn-outline-secondary w-100 rounded-pill d-flex align-items-center justify-content-center gap-2 py-2"
                      onClick={handleGoogleLogin}
                      disabled={loading}
                      style={{ transition: 'all 0.3s ease', fontSize: '0.9rem' }}
                    >
                      <FcGoogle size={16} />
                      <span>Continuar con Google</span>
                    </button>
                  </div>

                </form>
              </div>
            </div>

            <div className="text-center mt-4">
              <p className="text-muted small" style={{ fontSize: '0.75rem' }}>
                © {currentYear} Hotel. Todos los derechos reservados.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}