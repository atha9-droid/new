import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().trim().email('Please enter a valid email address').max(254),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string().min(1, 'Please confirm your password').max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(254),
  password: z.string().min(1, 'Password is required').max(128),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
});

export const adminClaimSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(254),
  passcode: z.string().min(8, 'Admin passcode must be at least 8 characters').max(128),
});

export const recommendationRequestSchema = z.object({
  query: z.string().trim().max(1000).optional().default(''),
  budgetInr: z.number().int().min(1000).max(5000000).nullable().optional(),
  categorySlug: z.string().trim().max(80).nullable().optional(),
  purpose: z.array(z.string().trim().max(60)).max(10).optional().default([]),
  preferredBrands: z.array(z.string().trim().max(60)).max(10).optional().default([]),
  performancePriority: z
    .enum(['balanced', 'gaming', 'productivity', 'portability', 'value'])
    .optional()
    .default('balanced'),
  gamesOrApps: z.array(z.string().trim().max(80)).max(12).optional().default([]),
  minRamGb: z.number().int().min(4).max(256).nullable().optional(),
  minStorageGb: z.number().int().min(64).max(16384).nullable().optional(),
  otherRequirements: z.string().trim().max(500).optional().default(''),
  useAi: z.boolean().optional().default(true),
});

export const pcBuildValidateSchema = z.object({
  components: z.object({
    cpu: z.string().max(100).optional(),
    gpu: z.string().max(100).optional(),
    motherboard: z.string().max(100).optional(),
    ram: z.string().max(100).optional(),
    ssd: z.string().max(100).optional(),
    hdd: z.string().max(100).optional(),
    psu: z.string().max(100).optional(),
    cabinet: z.string().max(100).optional(),
    cooler: z.string().max(100).optional(),
    monitor: z.string().max(100).optional(),
  }),
});

export const pcBuildSaveSchema = z.object({
  name: z.string().trim().min(2, 'Build name must be at least 2 characters').max(120),
  components: pcBuildValidateSchema.shape.components,
});

export const compareRequestSchema = z.object({
  productId: z.string().trim().min(1).max(100).optional(),
  productIds: z.array(z.string().trim().min(1).max(100)).max(4).optional(),
  query: z.string().trim().max(200).optional(),
});

export const savedProductSchema = z.object({
  productId: z.string().trim().min(1).max(100),
});

export const adminProductSchema = z.object({
  title: z.string().trim().min(3).max(200),
  brand: z.string().trim().min(1).max(80),
  categorySlug: z.string().trim().min(2).max(80),
  modelNumber: z.string().trim().min(2).max(100),
  variantLabel: z.string().trim().min(2).max(120),
  shortSummary: z.string().trim().min(5).max(500),
  priceInr: z.number().int().min(100).max(50000000),
  manufacturerUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith('https://'), 'Manufacturer URL must use https://'),
  imageUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith('https://'), 'Product image URL must use https://')
    .optional()
    .or(z.literal('')),
  specifications: z.record(z.string(), z.unknown()).optional().default({}),
  performanceScore: z.number().int().min(1).max(100).optional().default(75),
  gamingScore: z.number().int().min(1).max(100).optional().default(70),
  productivityScore: z.number().int().min(1).max(100).optional().default(75),
});

export const adminSettingsUpdateSchema = z.object({
  scoringWeights: z
    .object({
      budget: z.number().min(0).max(100),
      performance: z.number().min(0).max(100),
      specifications: z.number().min(0).max(100),
      availability: z.number().min(0).max(100),
      priceToPerformance: z.number().min(0).max(100),
      userPreferences: z.number().min(0).max(100),
    })
    .optional(),
  refreshTargets: z
    .object({
      pricesHours: z.number().min(1).max(24),
      availabilityMinutes: z.number().min(15).max(240),
      specificationsHours: z.number().min(1).max(168),
      urlCheckHours: z.number().min(1).max(168),
    })
    .optional(),
});

export const adminRetailerToggleSchema = z.object({
  isEnabled: z.boolean(),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});
