import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FilmService } from './film.service';
import { CreateFilmDto } from './dto/create-film.dto';
import { UpdateFilmDto } from './dto/update-film.dto';
import { CloudinaryService } from 'src/cloudinary/cloudinary.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { CACHE_MANAGER, CacheInterceptor } from '@nestjs/cache-manager';
import { GetCurrentUser } from 'src/auth/decorators/getCurrentUser.decorator';
import { AccessTokenGuard } from 'src/auth/guards/accessToken.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { memoryStorage } from 'multer';


@UseInterceptors(CacheInterceptor)
@Controller('films')
export class FilmController {
  constructor(private readonly filmService: FilmService,
    private readonly cloudinaryService: CloudinaryService
  ) {}

  
  @Post()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @UseInterceptors(
    FileInterceptor('thumbnail', {
      storage: memoryStorage(),
    }),
  )
  async create(@Body() dto: CreateFilmDto,@UploadedFile() file: Express.Multer.File, @GetCurrentUser('sub') userId: number,
  ) {
    let thumbnailUrl: string | undefined

    if (file) {
      const uploaded = await this.cloudinaryService.uploadBuffer(file.buffer);
      thumbnailUrl = uploaded.secure_url;
    }
    return this.filmService.create(dto, userId, thumbnailUrl);
  }

  //@CachKey //c'est optionnel pour que key de redis ne prend pas route comme nom de clé
  @Get()
  findAll() {
    console.log("inside controller")
    return this.filmService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.filmService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() updateFilmDto: UpdateFilmDto) {
    return this.filmService.update(+id, updateFilmDto);
  }

  @Delete(':id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.filmService.remove(+id);
  }
}
