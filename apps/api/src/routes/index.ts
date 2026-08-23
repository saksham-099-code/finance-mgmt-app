import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createAccountSchema,
  createTransactionSchema,
  createCategorySchema,
  createGoalSchema,
  upsertBudgetSchema,
} from '../schemas/financial.schema';
import { dashboardSummarySchema } from '../schemas/analytics.schema';
import { registerSchema, loginSchema } from '../schemas/auth.schema';

import { AuthController } from '../controllers/AuthController';
import { DashboardController } from '../controllers/DashboardController';
import { AccountController } from '../controllers/AccountController';
import { TransactionController } from '../controllers/TransactionController';
import { AnalyticsController } from '../controllers/AnalyticsController';
import { CategoryController } from '../controllers/CategoryController';
import { GoalController } from '../controllers/GoalController';
import { BudgetController } from '../controllers/BudgetController';

const router = Router();

// --- Public auth routes ---
router.post('/auth/register', validate(registerSchema), AuthController.register);
router.post('/auth/login', validate(loginSchema), AuthController.login);

// --- Everything below requires a valid Bearer JWT ---
router.use(requireAuth);

router.get('/auth/me', AuthController.me);

// Dashboard & Engines
router.get('/dashboard/fluid-money', DashboardController.getFluidMoney);
router.get('/dashboard/forecast', DashboardController.getForecast);

// Accounts
router.get('/accounts', AccountController.getAccounts);
router.post('/accounts', validate(createAccountSchema), AccountController.createAccount);
router.delete('/accounts/:id', AccountController.deleteAccount);

// Categories
router.get('/categories', CategoryController.getCategories);
router.post('/categories', validate(createCategorySchema), CategoryController.createCategory);

// Transactions
router.get('/transactions', TransactionController.getTransactions);
router.post('/transactions', validate(createTransactionSchema), TransactionController.createTransaction);

// Goals
router.get('/goals', GoalController.getGoals);
router.post('/goals', validate(createGoalSchema), GoalController.createGoal);
router.patch('/goals/:id', GoalController.updateGoal);

// Budget
router.get('/budget', BudgetController.getBudget);
router.post('/budget', validate(upsertBudgetSchema), BudgetController.upsertBudget);

// Analytics
router.get('/analytics/summary', validate(dashboardSummarySchema), AnalyticsController.getDashboardSummary);

export default router;
