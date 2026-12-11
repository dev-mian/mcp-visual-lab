export const ORDER_ID_PATTERN = /^ORD-\d{4}-\d{4}$/;

export type OrderStatus = 'SHIPPED' | 'PROCESSING' | 'DELIVERED';

export interface OrderRecord {
  readonly orderId: string;
  readonly status: OrderStatus;
  readonly eta: string;
  readonly items: readonly string[];
}

export interface OrderStatusPayload {
  readonly orderId: string;
  readonly status: OrderStatus;
  readonly eta: string;
  readonly items?: readonly string[];
}

export type OrderIdValidationResult =
  | { readonly ok: true; readonly orderId: string }
  | { readonly ok: false; readonly message: string };

export type OrderLookupResult =
  | { readonly ok: true; readonly data: OrderStatusPayload }
  | {
      readonly ok: false;
      readonly code: 'INVALID_FORMAT' | 'NOT_FOUND';
      readonly message: string;
    };

export const DEFAULT_SEED_ORDERS: readonly OrderRecord[] = [
  {
    orderId: 'ORD-2026-4821',
    status: 'SHIPPED',
    eta: '2026-12-14',
    items: ['Teclado Mecánico 75%'],
  },
  {
    orderId: 'ORD-2026-9910',
    status: 'PROCESSING',
    eta: '2026-12-18',
    items: ['Monitor 4K 27"', 'Brazo Articulado VESA'],
  },
  {
    orderId: 'ORD-2026-7304',
    status: 'DELIVERED',
    eta: '2026-12-09',
    items: ['Hub USB-C 10Gbps', 'Cable Trenzado 2m'],
  },
] as const;

export function isValidOrderId(orderId: string): boolean {
  return ORDER_ID_PATTERN.test(orderId.trim());
}

export function validateOrderId(orderId: string): OrderIdValidationResult {
  const normalized = orderId.trim();
  if (!ORDER_ID_PATTERN.test(normalized)) {
    return {
      ok: false,
      message: `ValidationError: orderId '${orderId}' does not match required format 'ORD-YYYY-NNNN'.`,
    };
  }
  return { ok: true, orderId: normalized };
}

export class InMemoryOrderRepository {
  private readonly orders: ReadonlyMap<string, OrderRecord>;

  constructor(seedOrders: readonly OrderRecord[] = DEFAULT_SEED_ORDERS) {
    const map = new Map<string, OrderRecord>();
    for (const order of seedOrders) {
      map.set(order.orderId, {
        ...order,
        items: [...order.items],
      });
    }
    this.orders = map;
  }

  listOrderIds(): readonly string[] {
    return Array.from(this.orders.keys());
  }

  getOrderStatus(orderId: string, includeItems = true): OrderLookupResult {
    const validation = validateOrderId(orderId);
    if (!validation.ok) {
      return {
        ok: false,
        code: 'INVALID_FORMAT',
        message: validation.message,
      };
    }

    const record = this.orders.get(validation.orderId);
    if (!record) {
      const available = this.listOrderIds().join(', ');
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: `NotFoundError: order '${validation.orderId}' was not found. Available sample orderIds: ${available}.`,
      };
    }

    const data: OrderStatusPayload = includeItems
      ? {
          orderId: record.orderId,
          status: record.status,
          eta: record.eta,
          items: [...record.items],
        }
      : {
          orderId: record.orderId,
          status: record.status,
          eta: record.eta,
        };

    return { ok: true, data };
  }
}
