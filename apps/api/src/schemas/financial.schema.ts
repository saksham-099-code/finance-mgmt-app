import { z } from 'zod';

// --- Account Schemas ---
export const createAccountSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Account name is required').max(100),
    type: z.enum(['BANK', 'CREDIT_CARD', 'CASH', 'WALLET', 'INVESTMENT', 'LOAN', 'OTHER']),
    balance: z.union([z.string(), z.number()]).refine((val) => !isNaN(Number(val)), {
      message: 'Balance must be a valid number',
    }),
    currency: z.string().length(3).default('INR'),
    includeInNetWorth: z.boolean().default(true),
    includeInJoint: z.boolean().default(true),
  }),
});

// --- Transaction Schemas ---
const baseTransaction = {
  amount: z.union([z.string(), z.number()]).refine((val) => Number(val) > 0, {
    message: 'Amount must be strictly greater than 0',
  }),
  date: z.string().datetime({ message: 'Invalid date format. Must be ISO 8601 string.' }),
  description: z.string().max(255).optional(),
  notes: z.string().max(1000).optional(),
};

// Shape for Income & Expense
const standardTransaction = z.object({
  ...baseTransaction,
  type: z.enum(['INCOME', 'EXPENSE']),
  accountId: z.string().uuid('Invalid Account ID format'),
  categoryId: z.string().uuid('Invalid Category ID format').optional(),
});

// Shape for Transfers
// NOTE: discriminatedUnion requires every member to be a plain ZodObject (not a
// ZodEffects produced by .refine()), so the "different accounts" rule is applied
// AFTER the union is built, not on this member schema directly.
const transferTransaction = z.object({
  ...baseTransaction,
  type: z.literal('TRANSFER'),
  fromAccountId: z.string().uuid('Invalid Source Account ID format'),
  toAccountId: z.string().uuid('Invalid Destination Account ID format'),
});

// Routes validation based on the "type" field
export const createTransactionSchema = z.object({
  body: z.discriminatedUnion('type', [standardTransaction, transferTransaction]).refine(
    (data) => data.type !== 'TRANSFER' || data.fromAccountId !== data.toAccountId,
    {
      message: 'Transfer source and destination accounts must be different',
      path: ['toAccountId'],
    }
  ),
});

// --- Category Schema ---
export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    type: z.enum(['INCOME', 'EXPENSE']),
  }),
});

// --- Goal Schemas ---
export const createGoalSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(150),
    targetAmount: z.union([z.string(), z.number()]).refine((val) => Number(val) > 0, {
      message: 'Target amount must be greater than 0',
    }),
    savedAmount: z.union([z.string(), z.number()]).optional(),
    targetDate: z.string().datetime().optional(),
    priority: z.enum(['ESSENTIAL', 'HIGH', 'MEDIUM', 'LOW']),
    notes: z.string().max(1000).optional(),
    accountId: z.string().uuid().optional(),
  }),
});

// --- Budget Schema ---
export const upsertBudgetSchema = z.object({
  body: z.object({
    month: z.number().min(1).max(12),
    year: z.number().min(2000).max(2100),
    items: z
      .array(
        z.object({
          categoryId: z.string().uuid(),
          expectedAmount: z.union([z.string(), z.number()]),
          isFixed: z.boolean().optional(),
        })
      )
      .default([]),
  }),
});
