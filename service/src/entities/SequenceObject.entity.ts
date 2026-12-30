import type { Rel } from '@mikro-orm/core';
import {
  Entity,
  ManyToOne,
  PrimaryKey,
  Property,
} from '@mikro-orm/decorators/legacy';

import { Door } from './Door.entity';

export type SequenceObjectAction = 'on' | 'off' | 'low' | 'high';

export type SequenceObjectTarget =
  | 'relay1'
  | 'relay2'
  | 'relay3'
  | 'digitalOutput1'
  | 'digitalOutput2'
  | 'digitalOutput3';
@Entity()
export class SequenceObject {
  @PrimaryKey()
  id!: number;

  @Property()
  index: number;

  @Property({ type: 'text' })
  action: SequenceObjectAction;

  @Property({ type: 'text' })
  target: SequenceObjectTarget;

  @Property()
  duration: number;

  @ManyToOne(() => Door, { updateRule: 'cascade' })
  door!: Rel<Door>;
}
