import { MikroORM } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/sqlite';
import { Test, TestingModule } from '@nestjs/testing';
import { Job } from 'bullmq';

import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditLog } from '../entities/AuditLog.entity';
import { Door } from '../entities/Door.entity';
import { SequenceObject } from '../entities/SequenceObject.entity';
import mikroOrmConfig from '../mikro-orm.config';
import { DoorsGateway } from './doors.gateway';
import { DoorsService } from './doors.service';
import { DoorsStateProcessor } from './doors-state-processor';
import { DoorsStateJobData, DoorStateJobName } from './types';

describe('DoorsSequenceProcessor', () => {
  let provider: DoorsStateProcessor;
  let doorsService: DoorsService;
  let auditLogsService: AuditLogsService;
  let orm: MikroORM;
  let doorsGateway: DoorsGateway;

  beforeEach(async () => {
    const mockEntityManager = {
      get: vi.fn(),
    };

    const mockDoorsService = {
      findOne: vi.fn().mockResolvedValue({
        id: 1,
      }),
      findAll: vi.fn().mockResolvedValue([
        {
          id: 1,
        },
        {
          id: 2,
        },
        {
          id: 3,
        },
      ]),
    };

    const mockAuditLogsService = {
      create: vi.fn(),
    };

    const mockDoorsGateway = {
      server: {
        emit: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DoorsStateProcessor,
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
          provide: EntityManager,
          useValue: mockEntityManager,
        },
        {
          provide: AuditLogsService,
          useValue: mockAuditLogsService,
        },
        {
          provide: DoorsService,
          useValue: mockDoorsService,
        },
        {
          provide: DoorsGateway,
          useValue: mockDoorsGateway,
        },
      ],
    }).compile();

    provider = module.get<DoorsStateProcessor>(DoorsStateProcessor);
    doorsService = module.get<DoorsService>(DoorsService);
    auditLogsService = module.get<AuditLogsService>(AuditLogsService);
    orm = module.get<MikroORM>(MikroORM);
    doorsGateway = module.get<DoorsGateway>(DoorsGateway);
  });

  afterEach(async () => {
    await orm.close();
  });

  it('should be defined', () => {
    expect(provider).toBeDefined();
  });

  it('should process closed job', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const auditLogsServiceSpy = vi.spyOn(auditLogsService, 'create');
    const gatewayEmitSpy = vi.spyOn(doorsGateway.server, 'emit');

    const job = {
      name: DoorStateJobName.CLOSED,
      data: {
        doorId: 1,
      } as DoorsStateJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).toHaveBeenCalledWith(job.data.doorId);
    expect(auditLogsServiceSpy.mock.calls[0][1]).toEqual('Door 1 closed');
    expect(gatewayEmitSpy).toHaveBeenCalledWith('doors:list', [
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
  });

  it('should process closing job', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const auditLogsServiceSpy = vi.spyOn(auditLogsService, 'create');
    const gatewayEmitSpy = vi.spyOn(doorsGateway.server, 'emit');

    const job = {
      name: DoorStateJobName.CLOSING,
      data: {
        doorId: 1,
      } as DoorsStateJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).toHaveBeenCalledWith(job.data.doorId);
    expect(auditLogsServiceSpy.mock.calls[0][1]).toEqual('Door 1 closing');
    expect(gatewayEmitSpy).toHaveBeenCalledWith('doors:list', [
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
  });

  it('should process open job', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const auditLogsServiceSpy = vi.spyOn(auditLogsService, 'create');
    const gatewayEmitSpy = vi.spyOn(doorsGateway.server, 'emit');

    const job = {
      name: DoorStateJobName.OPEN,
      data: {
        doorId: 1,
      } as DoorsStateJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).toHaveBeenCalledWith(job.data.doorId);
    expect(auditLogsServiceSpy.mock.calls[0][1]).toEqual('Door 1 open');
    expect(gatewayEmitSpy).toHaveBeenCalledWith('doors:list', [
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
  });

  it('should process opening job', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const auditLogsServiceSpy = vi.spyOn(auditLogsService, 'create');
    const gatewayEmitSpy = vi.spyOn(doorsGateway.server, 'emit');

    const job = {
      name: DoorStateJobName.OPENING,
      data: {
        doorId: 1,
      } as DoorsStateJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).toHaveBeenCalledWith(job.data.doorId);
    expect(auditLogsServiceSpy.mock.calls[0][1]).toEqual('Door 1 opening');
    expect(gatewayEmitSpy).toHaveBeenCalledWith('doors:list', [
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
  });

  it('should handle invalid job name', async () => {
    const doorsServiceSpy = vi.spyOn(doorsService, 'findOne');
    const auditLogsServiceSpy = vi.spyOn(auditLogsService, 'create');
    const gatewayEmitSpy = vi.spyOn(doorsGateway.server, 'emit');

    const job = {
      name: 'unkown-job',
      data: {
        doorId: 1,
      } as DoorsStateJobData,
    };

    await provider.process(job as Job);

    expect(doorsServiceSpy).toHaveBeenCalledWith(job.data.doorId);
    expect(auditLogsServiceSpy).not.toHaveBeenCalled();
    expect(gatewayEmitSpy).not.toHaveBeenCalled();
  });
});
