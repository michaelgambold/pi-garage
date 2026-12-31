import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(private readonly configService: ConfigService) {}

  private getApiKey(): string | undefined {
    return this.configService.get<string>('API_KEY');
  }

  hasApiKey(): boolean {
    return Boolean(this.getApiKey());
  }

  validateApiKey(apiKey: string): boolean {
    return this.getApiKey() === apiKey;
  }
}
