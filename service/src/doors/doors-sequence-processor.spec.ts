import { Test, TestingModule } from '@nestjs/testing';
import { DoorsSequenceProcessor } from './doors-sequence-processor';
import { DoorsService } from './doors.service';
import { Collection, MikroORM } from '@mikro-orm/core';
import { AuditLog } from '../entities/AuditLog.entity';
import { Door } from '../entities/Door.entity';
import { SequenceObject } from '../entities/SequenceObject.entity';
import mikroOrmConfig from '../mikro-orm.config';
import { AutomationHatService } from '../automation-hat/automation-hat.service';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { DoorSequenceJobName, DoorsSequenceJobData } from './types';
import { SequenceObject } from '../entities/SequenceObject.entity';
import { Door } from '../entities/Door.entity';
import { DoorsLockOutService } from './doors-lock-out.service';

describe('DoorsSequenceProcessor', () => {
  let provider: DoorsSequenceProcessor;
  let doorsService: DoorsService;
  let automationHatService: AutomationHatService;
  let orm: MikroORM;

  beforeEach(async () => {
    const mockDoorsService = {
      findOne: vi.fn().mockImplementation(async (id: number) => {
        const partialSequence: Partial<Collection<SequenceObject>> = {
          init: vi.fn().mockResolvedValue(null),
          getItems: vi.fn().mockImplementation(() => {
            const partialSequence: Partial<SequenceObject>[] = [
              {
                id: 1,
                action: 'on',
                duration: 1000,
                index: 1,
                target: 'relay1',
              },
            ];
            return partialSequence;
          }),
        };

        const partialDoor: Partial<Door> = {
          id,
          isEnabled: true,
          label: `door${id}`,
          state: 'open',
          sequence: partialSequence as Collection<SequenceObject>,
        };

        return partialDoor;
      }),
    };

    const mockAutomationHatService = {
      runSequenceObject: vi.fn().mockResolvedValue(undefined),
    };

    const mockDoorsLockOutService = {
      lockOutDoor: vi.fn(),
      unlockDoor: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DoorsSequenceProcessor,
        ConfigService,
        {
          provide: MikroORM,
          useValue: await MikroORM.init({
            ...mikroOrmConfig,
            dbName: ':memory:',
            entities: [AuditLog, Door, SequenceObject],
            entitiesTs: [],
          }),
        },
        {
          provide: DoorsService,
          useValue: mockDoorsService,
        },
        {
          provide: AutomationHatService,
          useValue: mockAutomationHatService,
        },
        {
          provide: DoorsLockOutService,
          useValue: mockDoorsLockOutService,
        },
      ],
    }).compile();

    provider = module.get<DoorsSequenceProcessor>(DoorsSequenceProcessor);
    doorsService = module.get<DoorsService>(DoorsService);
    automationHatService =
      module.get<AutomationHatService>(AutomationHatService);
    orm = module.get<MikroORM>(MikroORM);
  });

  afterEach(async () => {
    await orm.close();
  });

  it('should be defined', () => {
    expect(provider).toBeDefined();
  });

  it('should process door open job', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const automationHatServiceSpy = vi.spyOn(
      automationHatService,
      'runSequenceObject',
    );
    const expectedSequenceObj = {
      action: 'on',
      duration: 1000,
      id: 1,
      index: 1,
      target: 'relay1',
    };

    const job = {
      name: DoorSequenceJobName.OPEN,
      data: {
        doorId: 1,
      } as DoorsSequenceJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).toHaveBeenCalledWith(1);
    expect(automationHatServiceSpy).toHaveBeenCalledWith(expectedSequenceObj);
  });

  it('should process door close job', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const automationHatServiceSpy = vi.spyOn(
      automationHatService,
      'runSequenceObject',
    );
    const expectedSequenceObj = {
      action: 'on',
      duration: 1000,
      id: 1,
      index: 1,
      target: 'relay1',
    };

    const job = {
      name: DoorSequenceJobName.CLOSE,
      data: {
        doorId: 1,
      } as DoorsSequenceJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).toHaveBeenCalledWith(1);
    expect(automationHatServiceSpy).toHaveBeenCalledWith(expectedSequenceObj);
  });

  it('should ignore jobs it does not know about', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const automationHatServiceSpy = vi.spyOn(
      automationHatService,
      'runSequenceObject',
    );

    const job = {
      name: 'some-unknown-job',
      data: {
        doorId: 1,
      } as DoorsSequenceJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).not.toHaveBeenCalled();
    expect(automationHatServiceSpy).not.toHaveBeenCalled();
  });
});
