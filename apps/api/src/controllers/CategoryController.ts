import { Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { prisma } from '../config/db';

export class CategoryController {
  static async getCategories(req: AuthedRequest, res: Response) {
    try {
      const categories = await prisma.category.findMany({
        where: { userId: req.user!.id, isArchived: false },
        orderBy: { name: 'asc' },
      });
      res.status(200).json({ data: categories });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch categories' });
    }
  }

  static async createCategory(req: AuthedRequest, res: Response) {
    try {
      const { name, type } = req.body;
      const category = await prisma.category.create({
        data: { userId: req.user!.id, name, type },
      });
      res.status(201).json({ data: category });
    } catch (error) {
      res.status(400).json({ error: 'Invalid category data' });
    }
  }
}
