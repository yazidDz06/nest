
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GoogleGenAI,
  Type,
  Content,
  FunctionDeclaration,
} from '@google/genai';

import { AiAuthenticatedUser } from './authorization/ai-authorization.service';
import { AiToolsService } from './tools/ai-tools.service';

@Injectable()
export class AiService {
  private readonly genAI: GoogleGenAI;

  private readonly MAX_TOOL_CALL_CYCLES = 5;

  private readonly tools: FunctionDeclaration[] = [
    {
      name: 'get_available_movies',
      description:
        'Retrieve all published movies available for purchase on the platform. Use this when the user asks which movies are available or requests the movie catalog.',
      parametersJsonSchema: {
        type: Type.OBJECT,
        properties: {},
      },
    },
    {
      name: 'get_movie_details',
      description:
        'Retrieve the details of a specific movie using its ID.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          filmId: {
            type: Type.NUMBER,
            description: 'The ID of the movie to retrieve.',
          },
        },
        required: ['filmId'],
      },
    },
  ];

  constructor(
    private readonly configService: ConfigService,
    private readonly aiToolsService: AiToolsService,
  ) {
    this.genAI = new GoogleGenAI({
      apiKey: this.configService.getOrThrow<string>(
        'GEMINI_API_KEY',
      ),
    });
  }

  async generateResponse(
    prompt: string,
    user: AiAuthenticatedUser,
  ): Promise<string> {
    const contents: Content[] = [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ];

    let cycle = 0;

    while (true) {
      const response = await this.genAI.models.generateContent({
        model: this.configService.getOrThrow<string>(
          'GEMINI_MODEL',
        ),
        contents,
        config: {
          systemInstruction: `
            You are an AI assistant for a movie sales platform.

            Your responsibilities are limited to this platform.

            You can assist users with:
            - Available movies
            - Movie information
            - Purchases
            - Payments
            - User accounts

            If a user asks about something unrelated to this platform,
            politely explain that you can only help with platform-related questions.

            When a tool returns success: false, explain the error
            to the user clearly. Do not invent or guess any data.

            Never invent information about movies, purchases, or payments.
            Never claim to have accessed database information unless it was provided to you.
          `,
          tools: [
            {
              functionDeclarations: this.tools,
            },
          ],
        },
      });

      const functionCalls = response.functionCalls ?? [];

      if (functionCalls.length === 0) {
        return response.text ?? '';
      }

      if (cycle >= this.MAX_TOOL_CALL_CYCLES) {
        throw new Error('Maximum tool call cycles reached');
      }

      const modelContent = response.candidates?.[0]?.content;

      if (!modelContent) {
        throw new Error('Gemini did not return model content');
      }

      contents.push(modelContent);

      const functionResponses: {
        id: string | undefined;
        name: string;
        response: Record<string, unknown>;
      }[] = [];

      for (const call of functionCalls) {
        const result = await this.aiToolsService.executeTool(
          {
            name: call.name,
            args: call.args,
          },
          user,
        );

        functionResponses.push({
          id: call.id,
          name: call.name!,
          response: {
            result,
          },
        });
      }

      contents.push({
        role: 'user',
        parts: functionResponses.map((result) => ({
          functionResponse: result,
        })),
      });

      cycle++;
    }
  }
}
