import { Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { prisma } from '../config/db';

export class GoalController {
  static async getGoals(req: AuthedRequest, res: Response) {
    try {
      const goals = await prisma.goal.findMany({
        where: { userId: req.user!.id },
        orderBy: { targetDate: 'asc' },
      });
      res.status(200).json({ data: goals });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch goals' });
    }
  }

  static async createGoal(req: AuthedRequest, res: Response) {
    try {
      const { name, targetAmount, savedAmount, targetDate, priority, notes, accountId } = req.body;
      const goal = await prisma.goal.create({
        data: {
          userId: req.user!.id,
          name,
          targetAmount,
          savedAmount: savedAmount || 0,
          targetDate: targetDate ? new Date(targetDate) : null,
          status: 'ACTIVE',
          priority,
          notes,
          accountId,
        },
      });
      res.status(201).json({ data: goal });
    } catch (error) {
      res.status(400).json({ error: 'Invalid goal data' });
    }
  }

  static async updateGoal(req: AuthedRequest, res: Response) {
    try {
      const { id } = req.params;
      const existing = await prisma.goal.findFirst({ where: { id, userId: req.user!.id } });
      if (!existing) return res.status(404).json({ error: 'Goal not found' });

      const goal = await prisma.goal.update({
        where: { id },
        data: req.body,
      });
      res.status(200).json({ data: goal });
    } catch (error) {
      res.status(400).json({ error: 'Failed to update goal' });
    }
  }
}
