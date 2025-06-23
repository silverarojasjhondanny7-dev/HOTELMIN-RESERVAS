// components/GoogleLoginButton.js
import { useGuestAuth } from '@/context/GuestAuthContext';
import { useGoogleLogin } from '@react-oauth/google';
import { FcGoogle } from 'react-icons/fc';

const GoogleLoginButton = () => {
  const { loginWithGoogle } = useGuestAuth();

  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        // Obtener información del usuario de Google
        const userInfo = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        }).then(res => res.json());

        // Llamar al backend
        const result = await loginWithGoogle({
          email: userInfo.email,
          name: userInfo.name,
          image: userInfo.picture
        });

        if (!result.success) {
          alert(result.error || 'Error al autenticar con Google');
        }
      } catch (error) {
        console.error('Error fetching user info:', error);
        alert('Error al obtener información de Google');
      }
    },
    onError: () => {
      alert('Error al iniciar sesión con Google');
    },
  });

  return (
    <button 
      onClick={() => login()}
      className="btn btn-outline-dark d-flex align-items-center justify-content-center gap-2 w-100"
    >
      <FcGoogle size={20} />
      Continuar con Google
    </button>
  );
};

export default GoogleLoginButton;