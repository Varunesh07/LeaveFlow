import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';
import { UserEntity } from './entities/user.entity';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @Roles(Role.HR, Role.MANAGER)
  @ApiOperation({
    summary: 'Get all users — HR sees all, Manager sees direct subordinates',
  })
  @ApiResponse({ status: 200, type: [UserEntity] })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  findAll(@CurrentUser() currentUser) {
    return this.usersService.findAll(currentUser);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get user by id with leave balance — scoped by role',
  })
  @ApiResponse({ status: 200, type: UserEntity })
  @ApiResponse({ status: 404, description: 'User not found' })
  findOne(@Param('id') id: string, @CurrentUser() currentUser) {
    return this.usersService.findOne(id, currentUser);
  }
}
