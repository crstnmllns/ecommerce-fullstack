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
  s3Endpoint: string | undefined;
  s3Region: string;
  s3Bucket: string | undefined;
  s3AccessKeyId: string | undefined;
  s3SecretAccessKey: string | undefined;
  s3PublicUrl: string | undefined;
  s3Folder: string;
  googleClientId: string | undefined;
  emailProvider: string;
  emailFrom: string | undefined;
  emailAppUrl: string;
  resendApiKey: string | undefined;
}
