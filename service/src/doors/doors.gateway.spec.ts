import { MikroORM } from '@mikro-orm/core';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';

import { AuthService } from '../auth/auth.service';
import { ClientVersionService } from '../client-version/client-version.service';
import { AuditLog } from '../entities/AuditLog.entity';
import { Door } from '../entities/Door.entity';
import { SequenceObject } from '../entities/SequenceObject.entity';
import mikroOrmConfig from '../mikro-orm.config';
import { DoorsGateway } from './doors.gateway';
import { DoorsService } from './doors.service';

describe('DoorsGateway', () => {
  let gateway: DoorsGateway;
  let doorsService: DoorsService;
  let orm: MikroORM;
  let clientVersionService: ClientVersionService;
  let authService: AuthService;

  const mockDoorsService = {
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

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DoorsGateway,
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
        AuthService,
        ConfigService,
        ClientVersionService,
      ],
    }).compile();

    gateway = module.get<DoorsGateway>(DoorsGateway);
    doorsService = module.get<DoorsService>(DoorsService);
    orm = module.get<MikroORM>(MikroORM);
    clientVersionService =
      module.get<ClientVersionService>(ClientVersionService);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(async () => {
    await orm.close();
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('handleConnection method', () => {
    it('should connect with valid key and no client version', () => {
      const client = {
        request: {
          headers: {
            'x-api-key': 'abc123',
          },
        },
      };

      const getServerVersionSpy = vi.spyOn(
        clientVersionService,
        'getServerVersion',
      );
      const satisfiesSpy = vi.spyOn(clientVersionService, 'satisfies');

      const hasApiKeySpy = vi.spyOn(authService, 'hasApiKey');
      hasApiKeySpy.mockReturnValue(true);

      const validateApiKeySpy = vi.spyOn(authService, 'validateApiKey');
      validateApiKeySpy.mockReturnValue(true);

      gateway.handleConnection(client as any);

      expect(getServerVersionSpy).not.toHaveBeenCalled();
      expect(satisfiesSpy).not.toHaveBeenCalled();
      expect(hasApiKeySpy).toHaveBeenCalled();
      expect(validateApiKeySpy).toHaveBeenCalledWith('abc123');
    });

    it('should connect with valid key and valid client version', () => {
      const client = {
        request: {
          headers: {
            'x-api-key': 'abc123',
            'x-client-version': '2.0.0',
          },
        },
      };

      const getServerVersionSpy = vi.spyOn(
        clientVersionService,
        'getServerVersion',
      );
      getServerVersionSpy.mockReturnValue('2.0.0');

      const satisfiesSpy = vi.spyOn(clientVersionService, 'satisfies');

      const hasApiKeySpy = vi.spyOn(authService, 'hasApiKey');
      hasApiKeySpy.mockReturnValue(true);

      const validateApiKeySpy = vi.spyOn(authService, 'validateApiKey');
      validateApiKeySpy.mockReturnValue(true);

      gateway.handleConnection(client as any);

      expect(getServerVersionSpy).toHaveBeenCalled();
      expect(satisfiesSpy).toHaveBeenCalledWith('2.0.0', '2.0.0');
      expect(hasApiKeySpy).toHaveBeenCalled();
      expect(validateApiKeySpy).toHaveBeenCalledWith('abc123');
    });

    it('should throw error if key is invalid', () => {
      const client = {
        request: {
          headers: {
            'x-api-key': 'abc123',
          },
        },
        emit: vi.fn(),
        disconnect: vi.fn(),
      };

      const getServerVersionSpy = vi.spyOn(
        clientVersionService,
        'getServerVersion',
      );
      const satisfiesSpy = vi.spyOn(clientVersionService, 'satisfies');
      const clientEmitSpy = vi.spyOn(client, 'emit');
      const clientDisconnectSpy = vi.spyOn(client, 'disconnect');

      const hasApiKeySpy = vi.spyOn(authService, 'hasApiKey');
      hasApiKeySpy.mockReturnValue(true);

      const validateApiKeySpy = vi.spyOn(authService, 'validateApiKey');
      validateApiKeySpy.mockReturnValue(false);

      // have to spy on client.emit
      gateway.handleConnection(client as any);

      expect(getServerVersionSpy).not.toHaveBeenCalled();
      expect(satisfiesSpy).not.toHaveBeenCalled();
      expect(hasApiKeySpy).toHaveBeenCalled();
      expect(validateApiKeySpy).toHaveBeenCalledWith('abc123');

      expect(clientEmitSpy).toHaveBeenCalledWith('error', 'Unauthorized');
      expect(clientDisconnectSpy).toHaveBeenCalled();
    });

    it('should connect if no key has been configured', () => {
      const client = {
        request: {
          headers: {
            'x-api-key': 'abc123',
          },
        },
      };

      const getServerVersionSpy = vi.spyOn(
        clientVersionService,
        'getServerVersion',
      );
      const satisfiesSpy = vi.spyOn(clientVersionService, 'satisfies');
      const validateApiKeySpy = vi.spyOn(authService, 'validateApiKey');

      const hasApiKeySpy = vi.spyOn(authService, 'hasApiKey');
      hasApiKeySpy.mockReturnValue(false);

      gateway.handleConnection(client as any);

      expect(getServerVersionSpy).not.toHaveBeenCalled();
      expect(satisfiesSpy).not.toHaveBeenCalled();
      expect(hasApiKeySpy).toHaveBeenCalled();
      expect(validateApiKeySpy).not.toHaveBeenCalled();
    });

    it('should throw error if client version is invalid', () => {
      const client = {
        request: {
          headers: {
            'x-api-key': 'abc123',
            'x-client-version': '1.0.0',
          },
        },
        emit: vi.fn(),
        disconnect: vi.fn(),
      };

      const satisfiesSpy = vi.spyOn(clientVersionService, 'satisfies');
      const hasApiKeySpy = vi.spyOn(authService, 'hasApiKey');
      const clientEmitSpy = vi.spyOn(client, 'emit');
      const clientDisconnectSpy = vi.spyOn(client, 'disconnect');

      const getServerVersionSpy = vi.spyOn(
        clientVersionService,
        'getServerVersion',
      );
      getServerVersionSpy.mockReturnValue('2.0.0');

      const validateApiKeySpy = vi.spyOn(authService, 'validateApiKey');
      validateApiKeySpy.mockReturnValue(true);

      gateway.handleConnection(client as any);

      expect(getServerVersionSpy).toHaveBeenCalled();
      expect(satisfiesSpy).toHaveBeenCalledWith('1.0.0', '2.0.0');
      expect(hasApiKeySpy).not.toHaveBeenCalled();
      expect(validateApiKeySpy).not.toHaveBeenCalled();

      expect(clientEmitSpy).toHaveBeenCalledWith(
        'error',
        'Invalid client version',
      );
      expect(clientDisconnectSpy).toHaveBeenCalled();
    });
  });

  describe('handleDisconnect method', () => {
    it('should handle disconnect', () => {
      const client = { id: 'abc123' };
      gateway.handleDisconnect(client as Socket);
    });
  });

  describe('handleDoorsList method', () => {
    let client: any;

    beforeEach(() => {
      client = {
        emit: vi.fn(),
      };
    });

    it('should handle doors list message', async () => {
      const findAllDoorsSpy = vi.spyOn(doorsService, 'findAll');

      await gateway.handleDoorsList(client);

      expect(findAllDoorsSpy).toHaveBeenCalled();
      expect(client.emit).toHaveBeenCalledWith('doors:list', [
        { id: 1 },
        { id: 2 },
        { id: 3 },
      ]);
    });
  });
});
