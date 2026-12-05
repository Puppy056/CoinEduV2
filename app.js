/**
 * CoinEdu (coinedu.in) — Production Startup Entry Point for cPanel / Phusion Passenger
 *
 * Run `npm run build` first so both `dist/` (React SPA) and `dist-server/server.js`
 * (compiled Express + PostgreSQL server) are generated.
 */
process.env.NODE_ENV = process.env.NODE_ENV || 'production';

import('./dist-server/server.js').catch((err) => {
  console.error(
    'Failed to start CoinEdu production server. Ensure `npm run build` has been executed first.',
    err
  );
  process.exit(1);
});
