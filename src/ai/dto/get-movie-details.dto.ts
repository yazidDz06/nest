
import { IsInt, IsPositive } from 'class-validator';

export class GetMovieDetailsDto {
  @IsInt()
  @IsPositive()
  filmId: number;
}
