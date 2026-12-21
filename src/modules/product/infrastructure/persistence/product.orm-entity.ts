import { Entity, Index, PrimaryKey, Property } from '@mikro-orm/decorators/legacy';

@Entity({ tableName: 'products' })
@Index({ name: 'products_seller_idx', properties: ['sellerId'] })
export class ProductOrmEntity {
  @PrimaryKey({ type: 'uuid' })
  id!: string;

  @Property({ type: 'uuid' })
  sellerId!: string;

  @Property({ type: 'text' })
  name!: string;

  @Property({ type: 'bigint' })
  priceCents!: string | number | bigint;

  @Property({ type: 'text' })
  currency!: string;

  @Property({ type: 'timestamptz' })
  createdAt!: Date;

  @Property({ type: 'timestamptz' })
  updatedAt!: Date;
}
