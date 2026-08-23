import { Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { prisma } from '../config/db';

export class AccountController {
  static async getAccounts(req: AuthedRequest, res: Response) {
    try {
      const accounts = await prisma.account.findMany({
        where: { userId: req.user!.id, isActive: true },
        orderBy: { balance: 'desc' },
      });
      res.status(200).json({ data: accounts });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch accounts' });
    }
  }

  static async createAccount(req: AuthedRequest, res: Response) {
    try {
      const { name, type, balance, currency, includeInNetWorth, includeInJoint } = req.body;
      const account = await prisma.account.create({
        data: {
          userId: req.user!.id,
          name,
          type,
          balance, // Prisma handles string/number to Decimal conversion automatically
          currency: currency || 'INR',
          includeInNetWorth,
          includeInJoint,
        },
      });
      res.status(201).json({ data: account });
    } catch (error) {
      res.status(400).json({ error: 'Invalid account data' });
    }
  }

  static async deleteAccount(req: AuthedRequest, res: Response) {
    try {
      const { id } = req.params;
      // Ensure the account belongs to this user before mutating it
      const existing = await prisma.account.findFirst({ where: { id, userId: req.user!.id } });
      if (!existing) {
        return res.status(404).json({ error: 'Account not found' });
      }
      // Soft delete to preserve transaction history
      await prisma.account.update({
        where: { id },
        data: { isActive: false, includeInNetWorth: false },
      });
      res.status(204).send();
    } catch (error) {
      res.status(404).json({ error: 'Account not found' });
    }
  }
}
