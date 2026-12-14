/** @type {import('next').NextConfig} */
const configuracion = {
  trailingSlash: true,
  // Para subir fotos desde el panel (el tope real por foto es 3 MB).
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  async headers() {
    return [{ source: '/panel/:ruta*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Cache-Control', value: 'no-store' },
    ] }];
  },
  async redirects() {
    return [{ source: '/', destination: '/en/', permanent: false }];
  },
};

export default configuracion;
