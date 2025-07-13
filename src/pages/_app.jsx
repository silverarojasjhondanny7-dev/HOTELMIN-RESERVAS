// src/pages/_app.js
import React from 'react';
import Head from 'next/head';
import Script from 'next/script';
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
          <title>Hotel</title>
      </Head>
      <Script src="https://static-content-qas.vnforapps.com/env/sandbox/js/checkout.js" strategy="beforeInteractive" />
      <GuestAuthProvider>
        <Component {...pageProps} />
      </GuestAuthProvider>
    </>
  );
}

export default MyApp;