// components/GoogleLoginButton.js
import { signIn } from 'next-auth/react';
import { FcGoogle } from 'react-icons/fc';

const GoogleLoginButton = () => {
  return (
    <button 
      onClick={() => signIn('google')}
      className="btn btn-outline-dark d-flex align-items-center justify-content-center gap-2 w-100"
    >
      <FcGoogle size={20} />
      Continuar con Google
    </button>
  );
};

export default GoogleLoginButton;
