import helmet from 'helmet';

export const securityHeaders = () =>
  helmet({ strictTransportSecurity: { includeSubDomains: false } });
