// middleware.js
import { NextResponse } from 'next/server'

export function middleware(request) {
  const { pathname, search } = request.nextUrl
  
  console.log('🔥 MIDDLEWARE EJECUTÁNDOSE:', pathname)
  
  // Rutas protegidas que queremos encriptar
  const protectedRoutes = ['/reservas', '/perfil', '/contacto', '/login', '/dashboard', '/admin']
  
  // Si es una URL encriptada (comienza con /s/)
  if (pathname.startsWith('/s/')) {
    const encryptedPath = pathname.replace('/s/', '')
    console.log('🔓 Desencriptando:', encryptedPath)
    
    // Por ahora, simplemente redirigir a la página original para probar
    // Puedes agregar la lógica de desencriptación después
    const originalPath = '/reservas' // Hardcodeado para prueba
    
    const url = request.nextUrl.clone()
    url.pathname = originalPath
    
    console.log('✅ Reescribiendo a:', originalPath)
    return NextResponse.rewrite(url)
  }
  
  // Si accede directamente a una ruta protegida
  if (protectedRoutes.includes(pathname)) {
    console.log('🔒 Ruta protegida detectada:', pathname)
    
    // Generar URL encriptada simple para prueba
    const encryptedPath = Buffer.from(pathname).toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
    
    const url = request.nextUrl.clone()
    url.pathname = `/s/${encryptedPath}`
    
    if (search) {
      url.search = search
    }
    
    console.log('🔀 Redirigiendo a:', url.pathname)
    return NextResponse.redirect(url)
  }
  
  console.log('➡️ Permitiendo acceso normal a:', pathname)
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/reservas',
    '/perfil', 
    '/contacto',
    '/login', 
    '/dashboard',
    '/admin',
    '/s/:path*'
  ]
}