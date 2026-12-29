import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { ChatDto } from './dto/chat.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
async chat(@Body() body: ChatDto) {
  try {
    const response = await this.aiService.generateResponse(body.message);
    return { response };
  } catch (error) {
    console.error('AI CONTROLLER ERROR:', error);

    throw error;
  }
}
}