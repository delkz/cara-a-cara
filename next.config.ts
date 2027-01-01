import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // As fotos quase nunca mudam: cada celular baixa uma vez por semana.
  headers: async () => [
    { source: '/fotos/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
  ],
};
export default config;
