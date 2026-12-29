import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsInt,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFilmDto {
  @IsNotEmpty()
  @IsString()
  titre: string;

  @IsOptional()
  @IsString()
  description: string;

  @IsNotEmpty()
  @IsInt()
  @Min(1800)
  @Type(() => Number)
  year: number;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Type(() => Number)
  price: number; // Euros entered by the frontend

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  stripePriceId?: string;

  @IsOptional()
  isPublished?: boolean;

}
