import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

/**
 * Root HTML for every web page (static + single-page output).
 *
 * This replaces Expo's default document shell, so it must keep the essential
 * defaults (charset, viewport, ScrollViewStyleReset, no-flash background) as
 * well as the PWA wiring: manifest link, theme colour, Apple meta tags, and
 * service-worker registration.
 *
 * Web-only: this file is never used on native.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {/* viewport-fit=cover lets the standalone PWA use the full screen incl. notch */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />

        {/* ---- PWA ---- */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#F7F6F2" />
        <meta name="application-name" content="Mini Games" />

        {/* iOS: installable via "Add to Home Screen" */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Mini Games" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="icon" href="/favicon.ico" sizes="any" />

        {/*
          Disable body scrolling on web so ScrollView components work as expected.
        */}
        <ScrollViewStyleReset />

        {/* Prevent a white flash before the app mounts; match the app background. */}
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />

        {/* Register the service worker once the page has loaded. */}
        <script dangerouslySetInnerHTML={{ __html: registerServiceWorker }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
body { background-color: #F7F6F2; }
@media (prefers-color-scheme: dark) {
  body { background-color: #1C1B18; }
}`;

const registerServiceWorker = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function (err) {
      console.warn('Service worker registration failed:', err);
    });
  });
}`;
