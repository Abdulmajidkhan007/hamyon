import { Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import {
  type CategoryDto,
  type CreateCategoryData,
  createCategorySchema,
  type UpdateCategoryInput,
  updateCategorySchema,
} from '@hamyon/shared';
import { type AuthUser, CurrentUser } from '../../common/auth.decorators.js';
import { ZodBody } from '../../common/zod-validation.pipe.js';
import { CategoriesService } from './categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<CategoryDto[]> {
    return this.categories.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @ZodBody(createCategorySchema) body: CreateCategoryData,
  ): Promise<CategoryDto> {
    return this.categories.create(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @ZodBody(updateCategorySchema) body: UpdateCategoryInput,
  ): Promise<CategoryDto> {
    return this.categories.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.categories.remove(user.id, id);
  }
}
