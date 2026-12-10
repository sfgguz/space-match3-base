// Платежи — ЗАГЛУШКА (Step 2). Реальных платежей нет, денег не списываем.
// Интерфейс готов, чтобы на later-шаге подключить Telegram Stars / TON,
// не меняя роуты и фронт: фронт уже сейчас может вызывать эти методы и
// получать понятный ответ NOT_IMPLEMENTED.
import { ApiError } from '../middleware/errorHandler.js';

export type PaymentProvider = 'STARS' | 'TON';

export interface CreatePaymentInput {
  userId: string;
  provider: PaymentProvider;
  amount: number; // Stars: целое число звёзд; TON: нанотоны — уточнится при подключении
  productId: string; // например "crystals_100"
}

export interface CreatePaymentResult {
  provider: PaymentProvider;
  status: 'NOT_IMPLEMENTED';
  invoiceUrl: null;
}

export class PaymentService {
  createStarsInvoice(_input: CreatePaymentInput): CreatePaymentResult {
    throw new ApiError(501, 'NOT_IMPLEMENTED', 'Telegram Stars payments are not implemented yet');
  }

  createTonPayment(_input: CreatePaymentInput): CreatePaymentResult {
    throw new ApiError(501, 'NOT_IMPLEMENTED', 'TON payments are not implemented yet');
  }
}

export const paymentService = new PaymentService();
