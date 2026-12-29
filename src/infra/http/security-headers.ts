import helmet from 'helmet';

// The api may share a domain with sites it knows nothing about, so HSTS does
// not reach the subdomains.
export const securityHeaders = () =>
  helmet({ strictTransportSecurity: { includeSubDomains: false } });
