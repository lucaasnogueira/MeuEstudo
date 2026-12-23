import type { MetadataRoute } from 'next';
export default (): MetadataRoute.Manifest => ({ name: 'MeuEstudo ATRFB 2027', short_name: 'MeuEstudo', lang: 'pt-BR', start_url: '/', display: 'standalone', background_color: '#f6f6f8', theme_color: '#4338ca', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] });
