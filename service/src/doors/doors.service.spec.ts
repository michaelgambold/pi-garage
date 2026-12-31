import { getRepositoryToken } from '@mikro-orm/nestjs';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from '@mikro-orm/core';

import { AutomationHatService } from '../automation-hat/automation-hat.service';
import { AuditLog } from '../entities/AuditLog.entity';
import { Door } from '../entities/Door.entity';
import { DoorsGateway } from './doors.gateway';
import { DoorsService } from './doors.service';

describe('DoorsService', () => {
  let service: DoorsService;

  const mockEntityManager = {
    persist: vi.fn().mockReturnThis(),
    flush: vi.fn(),
  };

  const mockDoorRepository = {
    findAll: vi
      .fn()
      .mockResolvedValue([
        { id: 1, label: 'door1', isEnabled: true, state: 'closed' },
      ]),
    findOne: vi.fn().mockResolvedValue({
      id: 1,
      label: 'door1',
      isEnabled: true,
      state: 'closed',
      sequence: [
        {
          id: 1,
          index: 1,
          action: 'on',
          target: 'relay1',
          duration: 50,
        },
      ],
    }),
  };

  const mockAuditLogRepository = {
    create: vi.fn().mockImplementation(() => undefined),
  };

  const mockDoorsGateway = {
    server: {
      emit: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DoorsService,
        AutomationHatService,
        ConfigService,
        {
          provide: getRepositoryToken(Door),
          useValue: mockDoorRepository,
        },
        {
          provide: getRepositoryToken(AuditLog),
          useValue: mockAuditLogRepository,
        },
        {
          provide: DoorsGateway,
          useValue: mockDoorsGateway,
        },
        {
          provide: EntityManager,
          useValue: mockEntityManager,
        },
      ],
    }).compile();

    service = module.get<DoorsService>(DoorsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should find all doors', async () => {
    const doors = await service.findAll();
    expect(doors.length).toBeGreaterThan(0);
  });

  it('should find one door', async () => {
    const door = await service.findOne(1);
    expect(door).not.toBeNull();
    if (!door) {
      throw new Error('Expected door to be found');
    }
    expect(door.id).toEqual(1);
    expect(door.isEnabled).toEqual(true);
    expect(door.label).toEqual('door1');
    expect(door.state).toEqual('closed');
  });

  it('should update a door', async () => {
    const door = await service.findOne(1);
    expect(door).not.toBeNull();
    if (!door) {
      throw new Error('Expected door to be found');
    }
    await service.update(door);
    expect(mockEntityManager.persist).toHaveBeenCalledWith(door);
    expect(mockEntityManager.flush).toHaveBeenCalled();
  });
});
