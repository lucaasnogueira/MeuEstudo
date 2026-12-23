import type { NextConfig } from 'next';

const seguranca = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
];
const config: NextConfig = {
  transpilePackages: ['@meuestudo/core'],
  poweredByHeader: false,
  headers: async () => [
    { source: '/(.*)', headers: seguranca },
    { source: '/conteudo/(.*)', headers: [{ key: 'Cache-Control', value: 'private, no-cache' }] },
  ],
};
export default config;
