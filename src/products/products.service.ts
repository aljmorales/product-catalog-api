import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';

// columnas permitidas para ordenar (evita inyección vía "sort")
const SORTABLE_FIELDS = ['name', 'unitPrice', 'stock', 'createdAt'];

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    const product = this.productRepository.create({
      name: dto.name,
      description: dto.description,
      unitPrice: dto.unitPrice,
      stock: dto.stock,
      category: { id: dto.categoryId },
    });

    try {
      return await this.productRepository.save(product);
    } catch (error) {
      throw new BadRequestException('No se pudo crear el producto. Verifica que la categoría exista.');
    }
  }

  async findAll(query: QueryProductDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    if (query.search_by_name) {
      qb.andWhere('product.name LIKE :name', { name: `%${query.search_by_name}%` });
    }

    if (query.sort) {
      const [field, direction] = query.sort.split('-');
      if (!SORTABLE_FIELDS.includes(field)) {
        throw new BadRequestException(
          `Campo de ordenamiento inválido. Usa uno de: ${SORTABLE_FIELDS.join(', ')}`,
        );
      }
      qb.orderBy(`product.${field}`, direction.toUpperCase() as 'ASC' | 'DESC');
    } else {
      qb.orderBy('product.createdAt', 'DESC');
    }

    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Producto con id ${id} no encontrado`);
    }
    return product;
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    Object.assign(product, {
      ...dto,
      category: dto.categoryId ? { id: dto.categoryId } : product.category,
    });

    return this.productRepository.save(product);
  }

  async remove(id: number): Promise<{ message: string }> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
    return { message: `Producto "${product.name}" eliminado correctamente` };
  }
}