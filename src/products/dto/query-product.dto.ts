import { IsOptional, IsString, IsInt, Min, IsIn, Matches } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryProductDto {
  @IsOptional()
  @IsString()
  search_by_name?: string;

  @IsOptional()
  @Matches(/^[a-zA-Z]+-(ASC|DESC)$/, {
    message: 'sort debe tener el formato campo-ASC o campo-DESC (ej: name-ASC)',
  })
  sort?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}