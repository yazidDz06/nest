import { IsNotEmpty, IsOptional, IsString, IsInt, Min } from 'class-validator';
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
  @IsInt()
  @Type(() => Number)
  price: number; // centimes

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  stripePriceId?: string;

  @IsOptional()
  isPublished?: boolean;

}
