export interface AppConfig {
  port: number;
  mongoUri: string | undefined;
  jwtSecret: string | undefined;
  stripeSecretKey: string | undefined;
  stripeWebhookSecret: string | undefined;
  corsAllowedOrigins: string | undefined;
  storageProvider: string;
  cloudinaryCloudName: string | undefined;
  cloudinaryApiKey: string | undefined;
  cloudinaryApiSecret: string | undefined;
  cloudinaryFolder: string;
  googleClientId: string | undefined;
}
