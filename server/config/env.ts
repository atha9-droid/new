import crypto from 'node:crypto';
import type { ScoringWeights } from '../../shared/types.ts';

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

export const ENV = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_URL: process.env.APP_URL || 'http://localhost:3000',
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  SESSION_SECRET: process.env.SESSION_SECRET || process.env.JWT_SECRET || ephemeralSecret,
  ADMIN_PASSCODE: process.env.ADMIN_PASSCODE || '',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',

  // Official Non-Affiliate Retailer Product Feed Credentials (optional)
  AMAZON_CATALOG_API_KEY: process.env.AMAZON_CATALOG_API_KEY || '',
  AMAZON_CATALOG_API_SECRET: process.env.AMAZON_CATALOG_API_SECRET || '',
  FLIPKART_PARTNER_API_ID: process.env.FLIPKART_PARTNER_API_ID || '',
  FLIPKART_PARTNER_API_TOKEN: process.env.FLIPKART_PARTNER_API_TOKEN || '',

  // Bootstrapped Admin Email (Firebase Auth verified email)
  BOOTSTRAPPED_ADMIN_EMAIL: 'eagleath79083@gmail.com',
};

export const ALLOWED_RETAILER_DOMAINS: Record<string, string[]> = {
  amazon: ['www.amazon.in', 'amazon.in'],
  flipkart: ['www.flipkart.com', 'flipkart.com'],
};

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  budget: 25,
  performance: 30,
  specifications: 15,
  availability: 15,
  priceToPerformance: 10,
  userPreferences: 5,
};

export const STALE_THRESHOLD_MS = 6 * 60 * 60 * 1000; // 6 hours
