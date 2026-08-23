import Decimal from 'decimal.js';
import { addDays, isSameDay, startOfDay } from 'date-fns';
import { prisma } from '../config/db';
import { FluidMoneyEngine } from './FluidMoneyEngine';

export interface ForecastPoint {
  date: Date;
  openingBalance: Decimal;
  expectedIncome: Decimal;
  expectedExpenses: Decimal;
  plannedPurchases: Decimal; // Goal fulfillments
  closingBalance: Decimal;
}

export class ForecastEngine {
  /**
   * Generates a date-aware forecasted balance array over a specified range.
   */
  static async generateForecast(userId: string, daysToForecast: number = 90): Promise<ForecastPoint[]> {
    const today = startOfDay(new Date());
    const forecast: ForecastPoint[] = [];

    // 1. Get current baseline (Net Position = Assets - Liabilities)
    const currentStatus = await FluidMoneyEngine.calculate(userId);
    let runningBalance = currentStatus.totalAssets.minus(currentStatus.totalLiabilities);

    // 2. Fetch future recurring transactions
    const recurringTxns = await prisma.recurringTransaction.findMany({
      where: {
        userId,
        nextOccurrence: { gte: today },
        OR: [{ endDate: null }, { endDate: { gte: today } }],
      },
    });

    // 3. Fetch goals with target dates (planned purchases)
    const plannedGoals = await prisma.goal.findMany({
      where: { userId, status: 'ACTIVE', targetDate: { gte: today } },
    });

    // 4. Simulate day-by-day
    for (let i = 0; i < daysToForecast; i++) {
      const currentDate = addDays(today, i);
      let dailyIncome = new Decimal(0);
      let dailyExpenses = new Decimal(0);
      let dailyPlannedPurchases = new Decimal(0);
      const openingBalance = new Decimal(runningBalance);

      // Simplified check: does this recurring transaction trigger today?
      // (A fully production version would project occurrences by frequency enum.)
      recurringTxns.forEach((txn) => {
        if (isSameDay(txn.nextOccurrence, currentDate)) {
          const amount = new Decimal(txn.amount.toString());
          if (txn.type === 'INCOME') dailyIncome = dailyIncome.plus(amount);
          if (txn.type === 'EXPENSE') dailyExpenses = dailyExpenses.plus(amount);
        }
      });

      plannedGoals.forEach((goal) => {
        if (goal.targetDate && isSameDay(goal.targetDate, currentDate)) {
          dailyPlannedPurchases = dailyPlannedPurchases.plus(new Decimal(goal.targetAmount.toString()));
        }
      });

      const closingBalance = openingBalance.plus(dailyIncome).minus(dailyExpenses).minus(dailyPlannedPurchases);

      forecast.push({
        date: currentDate,
        openingBalance,
        expectedIncome: dailyIncome,
        expectedExpenses: dailyExpenses,
        plannedPurchases: dailyPlannedPurchases,
        closingBalance,
      });

      runningBalance = closingBalance;
    }

    return forecast;
  }
}
