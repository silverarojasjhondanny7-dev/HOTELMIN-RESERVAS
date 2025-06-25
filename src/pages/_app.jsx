// src/pages/_app.js
import Head from 'next/head';
import '@/styles/globals.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import { GuestAuthProvider } from '@/context/GuestAuthContext';
import { useEffect } from 'react';

function MyApp({ Component, pageProps }) {
  useEffect(() => {
    import('bootstrap/dist/js/bootstrap');
  }, []);

  return (
    <>
      <Head>
          <link rel="icon" href="/hotel.svg" />
          <title>Hotel Valle de los Celajes</title>
      </Head>
      <GuestAuthProvider>
        <Component {...pageProps} />
      </GuestAuthProvider>
    </>
  );
}

export default MyApp;