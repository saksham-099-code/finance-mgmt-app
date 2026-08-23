import { Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { prisma } from '../config/db';

export class BudgetController {
  static async getBudget(req: AuthedRequest, res: Response) {
    try {
      const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
      const year = parseInt(req.query.year as string) || new Date().getFullYear();

      const budget = await prisma.budget.findUnique({
        where: { userId_month_year: { userId: req.user!.id, month, year } },
        include: { items: { include: { category: true } } },
      });

      res.status(200).json({ data: budget });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch budget' });
    }
  }

  static async upsertBudget(req: AuthedRequest, res: Response) {
    try {
      const { month, year, items } = req.body; // items: [{ categoryId, expectedAmount, isFixed }]
      const userId = req.user!.id;

      const budget = await prisma.budget.upsert({
        where: { userId_month_year: { userId, month, year } },
        create: { userId, month, year },
        update: {},
      });

      // Replace all line items for this budget in one atomic transaction
      await prisma.$transaction([
        prisma.budgetItem.deleteMany({ where: { budgetId: budget.id } }),
        prisma.budgetItem.createMany({
          data: (items || []).map((item: any) => ({
            budgetId: budget.id,
            categoryId: item.categoryId,
            expectedAmount: item.expectedAmount,
            isFixed: !!item.isFixed,
          })),
        }),
      ]);

      const full = await prisma.budget.findUnique({
        where: { id: budget.id },
        include: { items: { include: { category: true } } },
      });

      res.status(200).json({ data: full });
    } catch (error) {
      res.status(400).json({ error: 'Failed to save budget' });
    }
  }
}
