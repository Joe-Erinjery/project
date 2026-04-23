import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET ?? 'supersecretkey';
const SALT_ROUNDS = 10;

export const hashPassword = async (password: string) => bcrypt.hash(password, SALT_ROUNDS);
export const verifyPassword = async (password: string, hash: string) => bcrypt.compare(password, hash);

export const signToken = (payload: object) => jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
export const verifyToken = (token: string) => jwt.verify(token, JWT_SECRET) as any;
