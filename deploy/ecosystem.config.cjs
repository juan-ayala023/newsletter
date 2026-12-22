// pm2: el sitio y el panel del newsletter, un solo proceso.
// Se suma al pm2 que ya corre en el servidor; no reemplaza nada.
//   pm2 start deploy/ecosystem.config.cjs
//   pm2 save
// Puerto 4100, solo en 127.0.0.1 (nginx es la única entrada).
const RAIZ = __dirname + '/..';

module.exports = {
  apps: [
    {
      name: 'newsletter',
      cwd: RAIZ,
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 4100 -H 127.0.0.1',
      // El .env de la carpeta lo lee Next solo.
      env: { NODE_ENV: 'production' },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      instances: 1,
      exec_mode: 'fork',
      out_file: RAIZ + '/logs/web.log',
      error_file: RAIZ + '/logs/web.error.log',
      time: true,
    },
  ],
};
