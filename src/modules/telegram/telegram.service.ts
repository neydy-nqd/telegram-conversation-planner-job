import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import {
  SendMessageRequest,
  SendMessageResponse,
  TelegramApiError,
} from './interfaces/telegram.interface';
import { delay } from '../../utils/delay.util';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly retryAttempts: number;
  private readonly retryDelay: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.retryAttempts = this.configService.get<number>(
      'TELEGRAM_RETRY_ATTEMPTS',
      3,
    );
    this.retryDelay = this.configService.get<number>(
      'TELEGRAM_RETRY_DELAY',
      5000,
    );
  }

  /**
   * Send message via member's scapper API
   * @param scapperUrl - Member's API endpoint
   * @param request - Message request payload
   * @returns SendMessageResponse or null on failure
   */
  async sendMessage(
    scapperUrl: string,
    request: SendMessageRequest,
  ): Promise<SendMessageResponse | null> {
    const endpoint = `${scapperUrl}/api/telegram/send-message`;

    this.logger.log(
      `📤 Sending message to ${request.chatId}${request.replyToMessageId ? ` (reply to ${request.replyToMessageId})` : ''}`,
    );

    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        // Prepare request body
        const body: any = {
          chatId: request.chatId,
          text: request.text,
        };

        // Add optional fields
        if (request.chatIdStr) body.chatIdStr = request.chatIdStr;
        if (request.replyToMessageId)
          body.replyToMessageId = request.replyToMessageId;
        if (request.messageThreadId)
          body.messageThreadId = request.messageThreadId;
        if (request.photo) body.photo = request.photo;

        this.logger.debug(`Attempt ${attempt}/${this.retryAttempts}: ${endpoint}`);
        this.logger.debug(`Body: ${JSON.stringify(body, null, 2)}`);

        const response = await firstValueFrom(
          this.httpService.post<SendMessageResponse>(endpoint, body, {
            timeout: 30000, // 30 seconds timeout
            headers: {
              'Content-Type': 'application/json',
            },
          }),
        );

        // Log full response for debugging
        this.logger.debug(`📥 Full Response: ${JSON.stringify(response.data)}`);

        if (response.data.ok) {
          this.logger.log(
            `✅ Message sent successfully! Message ID: ${response.data.messageId}`,
          );
          return response.data;
        } else {
          this.logger.warn(
            `⚠️  API returned ok: false - ${JSON.stringify(response.data)}`,
          );
        }
      } catch (error) {
        const axiosError = error as AxiosError<TelegramApiError>;

        this.logger.error(
          `❌ Attempt ${attempt}/${this.retryAttempts} failed:`,
          axiosError.response?.data || axiosError.message,
        );

        // If not last attempt, wait before retry
        if (attempt < this.retryAttempts) {
          this.logger.log(`⏳ Retrying in ${this.retryDelay / 1000}s...`);
          await delay(this.retryDelay);
        }
      }
    }

    this.logger.error(
      `💥 Failed to send message after ${this.retryAttempts} attempts`,
    );
    return null;
  }

  /**
   * Send photo with caption
   * @param scapperUrl - Member's API endpoint
   * @param request - Message request with photo
   */
  async sendPhoto(
    scapperUrl: string,
    request: SendMessageRequest,
  ): Promise<SendMessageResponse | null> {
    // For now, use same endpoint but with photo field
    // If scapper API has separate /sendPhoto endpoint, modify this
    return this.sendMessage(scapperUrl, request);
  }
}

