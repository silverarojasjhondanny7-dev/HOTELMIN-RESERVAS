// pages/api/check-session.js
import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/[...nextauth]";
import Guest from '@/models/Guest.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: 'Método no permitido' });
  }

  try {
    const session = await getServerSession(req, res, authOptions);
    
    const guestCookie = req.cookies.guestSession;
    let guestData = null;
    
    if (guestCookie) {
      try {
        guestData = JSON.parse(guestCookie);
      } catch (error) {
        console.error('Error parsing guest cookie:', error);
      }
    }
    
    if (session?.user?.email) {
      try {
        const guest = await Guest.findByEmail(session.user.email);
        
        if (guest) {
          const { password, ...guestWithoutPassword } = guest;
          guestData = guestWithoutPassword;

          res.setHeader('Set-Cookie', `guestSession=${JSON.stringify(guestWithoutPassword)}; Path=/; HttpOnly`);
        } else if (session.user.email && session.user.name) {
          guestData = {
            email: session.user.email,
            name: session.user.name,
            image: session.user.image,
            provider: 'google'
          };
          
          res.setHeader('Set-Cookie', `guestSession=${JSON.stringify(guestData)}; Path=/; HttpOnly`);
        }
      } catch (error) {
        console.error('Error finding guest by email:', error);
      }
    }
    
    if (session || guestData) {
      return res.status(200).json({ 
        isLoggedIn: true, 
        guest: guestData || {
          email: session.user.email,
          name: session.user.name,
          image: session.user.image
        }
      });
    } else {
      return res.status(200).json({ isLoggedIn: false });
    }
    
  } catch (error) {
    console.error('Error checking session:', error);
    return res.status(500).json({ message: 'Error en el servidor' });
  }
}