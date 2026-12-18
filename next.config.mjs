/** @type {import('next').NextConfig} */
const configuracion = {
  trailingSlash: true,
  serverExternalPackages: ['mssql'],
  // Las ediciones de ejemplo se leen con fs en tiempo de ejecución; sin esto Vercel no las empaqueta.
  outputFileTracingIncludes: { '/**': ['./datos-semilla/**'] },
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
