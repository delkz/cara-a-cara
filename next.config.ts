import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // O link da sala traz o código: não pode ir parar em outro site.
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
      ],
    },
    // As fotos quase nunca mudam: cada celular baixa uma vez por semana.
    { source: '/fotos/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
  ],
};
export default config;
