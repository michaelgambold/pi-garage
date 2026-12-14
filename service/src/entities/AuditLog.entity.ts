import { Entity, PrimaryKey, Property } from '@mikro-orm/decorators/legacy';

@Entity()
export class AuditLog {
  @PrimaryKey()
  id: number;

  @Property()
  timestamp = new Date();

  @Property()
  detail: string;
}
