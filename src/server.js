import { loadSecrets } from './secrets.js';

// load secrets from Google Secret Manager or .env file
await loadSecrets();

// import the app.js module after secrets are loaded 
await import('./app.js');