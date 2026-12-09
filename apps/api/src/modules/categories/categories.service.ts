import { Injectable } from '@nestjs/common';
import { type CategoryDto, type CreateCategoryData, type UpdateCategoryInput } from '@hamyon/shared';
import { badRequest, conflict, notFound } from '../../common/app-error.js';
import { type Category, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const toDto = ({ id, name, kind, color, icon }: Category): CategoryDto => ({ id, name, kind, color, icon });

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<CategoryDto[]> {
    const rows = await this.prisma.category.findMany({ where: { userId }, orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }] });
    return rows.map(toDto);
  }

  /** Tranzaksiya turiga mos kategoriyani tekshiradi (xarajatga daromad kategoriyasi qo'yilmasin). */
  async assertUsable(userId: string, id: string, kind: 'income' | 'expense'): Promise<void> {
    const category = await this.prisma.category.findFirst({ where: { id, userId }, select: { kind: true } });
    if (!category) throw notFound('category_not_found', 'Category not found');
    if (category.kind !== kind) throw badRequest('category_kind_mismatch', `Category is not for ${kind}`);
  }

  async create(userId: string, input: CreateCategoryData): Promise<CategoryDto> {
    return toDto(await this.unique(() => this.prisma.category.create({ data: { ...input, userId } })));
  }

  async update(userId: string, id: string, input: UpdateCategoryInput): Promise<CategoryDto> {
    await this.find(userId, id);
    return toDto(await this.unique(() => this.prisma.category.update({ where: { id }, data: input })));
  }

  /** Tranzaksiyalar o'chmaydi — kategoriyasiz qoladi (onDelete: SetNull). */
  async remove(userId: string, id: string): Promise<void> {
    await this.find(userId, id);
    await this.prisma.category.delete({ where: { id } });
  }

  private async find(userId: string, id: string): Promise<Category> {
    const category = await this.prisma.category.findFirst({ where: { id, userId } });
    if (!category) throw notFound('category_not_found', 'Category not found');
    return category;
  }

  private async unique<T>(op: () => Promise<T>): Promise<T> {
    try {
      return await op();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw conflict('category_name_taken', 'A category with this name already exists');
      }
      throw e;
    }
  }
}
