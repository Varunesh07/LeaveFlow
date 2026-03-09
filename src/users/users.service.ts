import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  private exclude(user: any) {
    const { password_hash, ...rest } = user;
    return rest;
  }

  async findAll(currentUser: any) {
    if (currentUser.role === Role.HR) {
      const users = await this.prisma.user.findMany({
        orderBy: { created_at: 'asc' },
      });
      return users.map(this.exclude);
    }

    const users = await this.prisma.user.findMany({
      where: { manager_id: currentUser.id },
      orderBy: { created_at: 'asc' },
    });
    return users.map(this.exclude);
  }

  async findOne(id: string, currentUser: any) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        leave_balances: {
          where: {},
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    if (currentUser.role === Role.EMPLOYEE) {
      if (user.id !== currentUser.id)
        throw new NotFoundException('User not found');
    }

    if (currentUser.role === Role.MANAGER) {
      const isOwnProfile = user.id === currentUser.id;
      const isSubordinate = user.manager_id === currentUser.id;
      if (!isOwnProfile && !isSubordinate)
        throw new NotFoundException('User not found');
    }

    return this.exclude(user);
  }
}
