import { Controller, Get, UseGuards } from '@nestjs/common';

import { AccessTokenGuard } from 'src/auth/guards/accessToken.guard';
import { PurchasesService } from './purschases.service';
import { GetCurrentUser } from 'src/auth/decorators/getCurrentUser.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from '@prisma/client';


@Controller('achats')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  
  @Get('mes-achats')
  @UseGuards(AccessTokenGuard)
  async getMyPurchases(@GetCurrentUser('sub') userId: number) {
    return this.purchasesService.findByUser(userId);
  }

  @Get('admin')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async getAllPurchases() {
    return this.purchasesService.findAll();
  }
}