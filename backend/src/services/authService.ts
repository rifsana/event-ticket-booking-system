import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError, ValidationError } from '../errors/AppError.js';
import { toPublicUser, UserRepository } from '../repositories/userRepository.js';
import type { JwtPayload, PublicUser, UserRole } from '../types/index.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export class AuthService {
  private readonly jwtSecret: string;

  constructor(
    private readonly userRepository: UserRepository,
    jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-in-production'
  ) {
    this.jwtSecret = jwtSecret;
  }

  async register(input: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    adminSecret?: unknown;
  }): Promise<AuthResponse> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new ValidationError('Name is required');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new ValidationError('A valid email address is required');
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
    }

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const configuredAdminSecret = process.env.ADMIN_SECRET;
    const role: UserRole =
      configuredAdminSecret && input.adminSecret === configuredAdminSecret ? 'admin' : 'user';

    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({ name, email, passwordHash, role });
    const token = this.signToken({ userId: user.id, email: user.email, role: user.role });

    return { token, user: toPublicUser(user) };
  }

  async login(input: { email?: unknown; password?: unknown }): Promise<AuthResponse> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = this.signToken({ userId: user.id, email: user.email, role: user.role });
    return { token, user: toPublicUser(user) };
  }

  getCurrentUser(userId: number): PublicUser {
    const user = this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User account no longer exists');
    }
    return toPublicUser(user);
  }

  verifyToken(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as JwtPayload;
      if (!decoded || typeof decoded.userId !== 'number') {
        throw new UnauthorizedError('Invalid token payload');
      }
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  private signToken(payload: JwtPayload): string {
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '7d' });
  }
}
