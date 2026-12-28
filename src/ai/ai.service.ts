import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import type { FunctionDeclaration } from '@google/genai';
import { AiToolsService } from './tools/ai-tools.service';

@Injectable()
export class AiService {
    private readonly genAI: GoogleGenAI;
    //googleGenAi it's the client that allows us to interact with gemini api via http requests,
    //we can use it to generate text, images, and other content based on prompts.

    //this is a list of tools that the AI can use to enhance its responses.
    private readonly tools: FunctionDeclaration[] = [
        {
            name: 'get_available_movies',
            description:
                'Retrieve all published movies available for purchase on the platform. Use this when the user asks which movies are available or requests the movie catalog.',
            parametersJsonSchema: {
                type: 'object',
                properties: {},
            },
        },
    ];

    constructor(private readonly configService: ConfigService,
        private readonly aiToolsService: AiToolsService,
    ) {
        this.genAI = new GoogleGenAI({
            apiKey: this.configService.getOrThrow<string>('GEMINI_API_KEY'),
        });
    }

    async generateResponse(prompt: string): Promise<string> {
        const response = await this.genAI.models.generateContent({
            model: this.configService.getOrThrow<string>('GEMINI_MODEL'),
            contents: prompt,
            config: {
                systemInstruction: `You are an AI assistant for a movie sales platform.

        Your responsibilities are limited to this platform.

        You can assist users with:
        - Available movies
        - Movie information
        - Purchases
        - Payments
        - User accounts

        If a user asks about something unrelated to this platform,
        politely explain that you can only help with platform-related questions.

        Never invent information about movies, purchases, or payments.
        Never claim to have accessed database information unless it was provided to you.`,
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

        const functionResponses: {
            id: string | undefined;
            name: string;
            response: {
                movies: Awaited<ReturnType<AiToolsService['getAvailableMovies']>>;
            };
        }[] = [];

        for (const call of functionCalls) {
            if (call.name === 'get_available_movies') {
                const movies = await this.aiToolsService.getAvailableMovies();

                functionResponses.push({
                    id: call.id,
                    name: call.name,
                    response: {
                        movies,
                    },
                });
            }
        }
        // response.candidates it's a part of the response from genAI.models.generateContent
        const modelContent = response.candidates?.[0]?.content;

        if (!modelContent) {
            throw new Error('Gemini did not return model content');
        }

        const finalResponse = await this.genAI.models.generateContent({
            model: this.configService.getOrThrow<string>('GEMINI_MODEL'),
            contents: [
                {
                    //original user prompt
                    role: 'user',
                    parts: [{ text: prompt }],
                },
                
                // we keep original gemini response content, which includes the thought signature, so that the model can reason about its previous reasoning and function calls. This is important for the model to understand the context of its previous response and to generate a coherent final response.
                // y compris le thought_signature.
                modelContent,
                {
                    //function responses from the tools we called, which includes the data we retrieved from our database. This allows the model to reason about the data and generate a final response that is informed by the actual data from our platform.
                    role: 'user',
                    parts: functionResponses.map((result) => ({
                        functionResponse: result,
                    })),
                },
            ],

            config: {
                systemInstruction: `You are an AI assistant for a movie sales platform.

        Your responsibilities are limited to this platform.

        You can assist users with:
        - Available movies
        - Movie information
        - Purchases
        - Payments
        - User accounts

        If a user asks about something unrelated to this platform,
        politely explain that you can only help with platform-related questions.

        Never invent information about movies, purchases, or payments.
        Never claim to have accessed database information unless it was provided to you.`,
            },
        });

        return finalResponse.text ?? '';
    }
}