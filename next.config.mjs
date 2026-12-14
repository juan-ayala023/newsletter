/** @type {import('next').NextConfig} */
const configuracion = {
  trailingSlash: true,
  async redirects() {
    return [{ source: '/', destination: '/en/', permanent: false }];
  },
};

export default configuracion;
