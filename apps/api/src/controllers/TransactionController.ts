import { Response } from 'express';
import Decimal from 'decimal.js';
import { AuthedRequest } from '../middleware/auth';
import { prisma } from '../config/db';

export class TransactionController {
  static async createTransaction(req: AuthedRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const { type, amount, date, description, accountId, fromAccountId, toAccountId, categoryId } = req.body;
      const transactionAmount = new Decimal(amount);

      // Execute everything inside a Prisma interactive transaction to guarantee atomicity
      const result = await prisma.$transaction(async (tx) => {
        // 1. Ownership checks (accounts referenced must belong to this user)
        const accountIdsToCheck = type === 'TRANSFER' ? [fromAccountId, toAccountId] : [accountId];
        const owned = await tx.account.findMany({
          where: { id: { in: accountIdsToCheck }, userId },
        });
        if (owned.length !== new Set(accountIdsToCheck).size) {
          throw new Error('One or more accounts are invalid or do not belong to this user');
        }

        // 2. Create the Transaction Record
        const transaction = await tx.transaction.create({
          data: {
            userId,
            type,
            amount: transactionAmount,
            date: new Date(date),
            description,
            accountId: type !== 'TRANSFER' ? accountId : null,
            fromAccountId: type === 'TRANSFER' ? fromAccountId : null,
            toAccountId: type === 'TRANSFER' ? toAccountId : null,
            categoryId: type !== 'TRANSFER' ? categoryId : null,
          },
        });

        // 3. Safely Update Account Balances
        if (type === 'INCOME') {
          await tx.account.update({
            where: { id: accountId },
            data: { balance: { increment: transactionAmount.toNumber() } },
          });
        } else if (type === 'EXPENSE') {
          await tx.account.update({
            where: { id: accountId },
            data: { balance: { decrement: transactionAmount.toNumber() } },
          });
        } else if (type === 'TRANSFER') {
          if (fromAccountId === toAccountId) {
            throw new Error('Cannot transfer to the same account');
          }
          // Deduct from sender
          await tx.account.update({
            where: { id: fromAccountId },
            data: { balance: { decrement: transactionAmount.toNumber() } },
          });
          // Add to receiver
          await tx.account.update({
            where: { id: toAccountId },
            data: { balance: { increment: transactionAmount.toNumber() } },
          });
        }

        return transaction;
      });

      res.status(201).json({ data: result });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Transaction failed' });
    }
  }

  static async getTransactions(req: AuthedRequest, res: Response) {
    try {
      const transactions = await prisma.transaction.findMany({
        where: { userId: req.user!.id },
        orderBy: { date: 'desc' },
        take: 50, // Pagination would be implemented here
        include: {
          account: { select: { name: true } },
          category: { select: { name: true } },
          fromAccount: { select: { name: true } },
          toAccount: { select: { name: true } },
        },
      });
      res.status(200).json({ data: transactions });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch transactions' });
    }
  }
}
