export interface SendMessageRequest {
  chatId: number | string;
  chatIdStr?: string;
  text: string;
  replyToMessageId?: number;
  messageThreadId?: string;
  photo?: string;
}

export interface SendMessageResponse {
  ok: boolean;
  messageId: number;
  peerId?: {
    userId?: string;
    channelId?: string;
    chatId?: string;
    className?: string;
  };
  date?: number;
}

export interface TelegramApiError {
  ok: false;
  error: string;
  code?: number;
}

