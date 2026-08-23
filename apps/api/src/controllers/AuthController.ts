import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db';

function signToken(user: { id: string; email: string }) {
  const secret = process.env.JWT_SECRET as string;
  return jwt.sign({ id: user.id, email: user.email }, secret, { expiresIn: '7d' });
}

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const { name, email, password, currency } = req.body;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: { name, email, passwordHash, currency: currency || 'INR' },
      });

      const token = signToken(user);
      return res.status(201).json({
        data: { token, user: { id: user.id, email: user.email, name: user.name, currency: user.currency } },
      });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to register user' });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = signToken(user);
      return res.status(200).json({
        data: { token, user: { id: user.id, email: user.email, name: user.name, currency: user.currency } },
      });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to log in' });
    }
  }

  static async me(req: Request & { user?: { id: string } }, res: Response) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { id: true, email: true, name: true, currency: true, createdAt: true },
      });
      return res.status(200).json({ data: user });
    } catch (error) {
      return res.status(500).json({ error: 'Failed to fetch profile' });
    }
  }
}
