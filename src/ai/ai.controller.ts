import { Body,Controller, Post, UseGuards, Req} from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { AiService } from './ai.service';
import { ChatDto } from './dto/chat.dto';
import { Role, statusUser } from '@prisma/client';

interface AuthenticatedRequest extends Request {
  user: {
    sub: number;
    email: string;
    role: Role;
    statusUser: statusUser;
  };
}

@Controller('ai')
@UseGuards(AuthGuard('jwt-access'))
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  async chat(
    @Body() body: ChatDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const user = req.user;

    const response = await this.aiService.generateResponse(
      body.message,
      user,
    );

    return { response };
  }
}
