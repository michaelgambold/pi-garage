import { MikroOrmModule } from '@mikro-orm/nestjs';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AuthModule } from '../auth/auth.module';
import { AutomationHatModule } from '../automation-hat/automation-hat.module';
import { ClientVersionModule } from '../client-version/client-version.module';
import { AuditLog } from '../entities/AuditLog.entity';
import { Door } from '../entities/Door.entity';
import { DoorsController } from './doors.controller';
import { DoorsGateway } from './doors.gateway';
import { DoorsService } from './doors.service';
import { DoorsLockOutService } from './doors-lock-out.service';
import { DoorsSequenceProcessor } from './doors-sequence-processor';
import { DoorsStateProcessor } from './doors-state-processor';
import { DoorQueue } from './types';

@Module({
  imports: [
    MikroOrmModule.forFeature([Door, AuditLog]),
    BullModule.registerQueue({
      name: DoorQueue.DOORS_SEQUENCE_RUN,
    }),
    BullModule.registerQueue({
      name: DoorQueue.DOORS_STATE_UPDATE,
    }),
    AutomationHatModule,
    AuthModule,
    ClientVersionModule,
    AuditLogsModule,
  ],
  controllers: [DoorsController],
  providers: [
    DoorsService,
    DoorsGateway,
    DoorsSequenceProcessor,
    DoorsStateProcessor,
    DoorsLockOutService,
  ],
})
export class DoorsModule {}
