import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import Guest from '@/models/Guest.js';

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account.provider === 'google') {
        try {
          const guest = await Guest.findOrCreateFromOAuth({
            email: profile.email,
            name: profile.name,
            image: profile.picture
          });
          user.id = guest.IDCuenta;
          return true;
        } catch (error) {
          console.error('Error en signIn con Google:', error);
          return false;
        }
      }
      return true;
    },
    async session({ session, token }) {
      if (token.sub) {
        const guest = await Guest.findByEmail(token.email);
        session.user.id = guest.IDCuenta;
        session.user.IDHuesped = guest.IDHuesped;
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    }
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export default NextAuth(authOptions);