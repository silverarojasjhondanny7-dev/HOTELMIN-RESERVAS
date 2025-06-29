// middleware.js
import { NextResponse } from 'next/server';

// Función de encriptación simple pero efectiva
function encryptPath(path) {
  try {
    const key = process.env.URL_ENCRYPTION_KEY || 'jajajajjaquesapoeres@@@@@';
    const timestamp = Date.now().toString();
    const combined = `${path}|${timestamp}`;
    
    // Encriptación XOR simple pero efectiva
    let encrypted = '';
    for (let i = 0; i < combined.length; i++) {
      encrypted += String.fromCharCode(combined.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    
    // Convertir a base64 URL-safe
    return Buffer.from(encrypted).toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  } catch (error) {
    console.error('Encryption error:', error);
    // Fallback a base64 simple
    return Buffer.from(path).toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }
}

// Función de desencriptación
function decryptPath(encryptedPath) {
  try {
    const key = process.env.URL_ENCRYPTION_KEY || 'jajajajjaquesapoeres@@@@@';
    
    // Restaurar base64
    let base64 = encryptedPath
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    
    while (base64.length % 4) {
      base64 += '=';
    }
    
    const encrypted = Buffer.from(base64, 'base64').toString();
    
    // Desencriptación XOR
    let decrypted = '';
    for (let i = 0; i < encrypted.length; i++) {
      decrypted += String.fromCharCode(encrypted.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    
    // Extraer path original (sin timestamp)
    const parts = decrypted.split('|');
    if (parts.length >= 2) {
      return parts[0];
    }
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    // Fallback: intentar base64 simple
    try {
      let base64 = encryptedPath
        .replace(/-/g, '+')
        .replace(/_/g, '/');
      
      while (base64.length % 4) {
        base64 += '=';
      }
      
      return Buffer.from(base64, 'base64').toString('utf8');
    } catch {
      return null;
    }
  }
}

export function middleware(request) {
  const { pathname, search } = request.nextUrl;
  
  // Rutas que quieres proteger/encriptar
  const protectedRoutes = [
    '/reservas',
    '/perfil', 
    '/contacto',
    '/login',
    '/dashboard',
    '/admin'
  ];
  
  // Rutas que NO deben ser encriptadas (públicas)
  const publicRoutes = [
    '/',
    '/api',
    '/_next',
    '/favicon.ico',
    '/images',
    '/styles',
    '/public'
  ];
  
  // Si es una ruta pública, permitir acceso normal
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next();
  }
  
  // Si es una URL encriptada (comienza con /s/)
  if (pathname.startsWith('/s/')) {
    const encryptedPath = pathname.replace('/s/', '');
    const decryptedPath = decryptPath(encryptedPath);
    
    if (decryptedPath && protectedRoutes.includes(decryptedPath)) {
      // Reescribir internamente a la ruta real
      const url = request.nextUrl.clone();
      url.pathname = decryptedPath;
      
      console.log(`🔓 Accessing encrypted route: /s/${encryptedPath} -> ${decryptedPath}`);
      return NextResponse.rewrite(url);
    }
    
    // Si no se puede desencriptar, redirigir al inicio
    console.log(`❌ Invalid encrypted route: /s/${encryptedPath}`);
    return NextResponse.redirect(new URL('/', request.url));
  }
  
  // Si accede directamente a una ruta protegida
  if (protectedRoutes.includes(pathname)) {
    const encryptedPath = encryptPath(pathname);
    const url = request.nextUrl.clone();
    url.pathname = `/s/${encryptedPath}`;
    
    // Conservar query parameters si existen
    if (search) {
      url.search = search;
    }
    
    console.log(`🔒 Redirecting to encrypted route: ${pathname} -> /s/${encryptedPath}`);
    return NextResponse.redirect(url);
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};