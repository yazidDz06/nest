import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class AiService {
  private readonly genAI: GoogleGenAI;
  //googleGenAi it's the client that allows us to interact with gemini api via http requests,
  //we can use it to generate text, images, and other content based on prompts.

  constructor(private readonly configService: ConfigService) {
    this.genAI = new GoogleGenAI({
      apiKey: this.configService.getOrThrow<string>('GEMINI_API_KEY'),
    });
  }
}