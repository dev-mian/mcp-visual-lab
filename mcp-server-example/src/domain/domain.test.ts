import { describe, expect, it } from 'vitest';
import {
  ARCHITECTURE_RESOURCE_MIME_TYPE,
  ARCHITECTURE_RESOURCE_URI,
  InMemoryOrderRepository,
  buildSecurityReviewPrompt,
  getArchitectureDocument,
  isValidOrderId,
  validateOrderId,
} from './index.js';

describe('domain/orders', () => {
  it('valida correctamente el formato ORD-YYYY-NNNN', () => {
    expect(isValidOrderId('ORD-2026-4821')).toBe(true);
    expect(isValidOrderId('ORD-2026-9910')).toBe(true);
    expect(isValidOrderId('4821')).toBe(false);
    expect(isValidOrderId('ORD-26-4821')).toBe(false);
    expect(isValidOrderId('ord-2026-4821')).toBe(false);

    const invalid = validateOrderId('4821');
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.message).toContain("orderId '4821'");
      expect(invalid.message).toContain('ORD-YYYY-NNNN');
    }
  });

  it('devuelve el pedido con o sin items según includeItems', () => {
    const repo = new InMemoryOrderRepository();

    const withItems = repo.getOrderStatus('ORD-2026-4821', true);
    expect(withItems.ok).toBe(true);
    if (withItems.ok) {
      expect(withItems.data).toEqual({
        orderId: 'ORD-2026-4821',
        status: 'SHIPPED',
        eta: '2026-12-14',
        items: ['Teclado Mecánico 75%'],
      });
    }

    const withoutItems = repo.getOrderStatus('ORD-2026-4821', false);
    expect(withoutItems.ok).toBe(true);
    if (withoutItems.ok) {
      expect(withoutItems.data).toEqual({
        orderId: 'ORD-2026-4821',
        status: 'SHIPPED',
        eta: '2026-12-14',
      });
      expect(withoutItems.data.items).toBeUndefined();
    }
  });

  it('distingue entre error de formato (INVALID_FORMAT) y pedido inexistente (NOT_FOUND)', () => {
    const repo = new InMemoryOrderRepository();

    const invalidFormat = repo.getOrderStatus('4821');
    expect(invalidFormat.ok).toBe(false);
    if (!invalidFormat.ok) {
      expect(invalidFormat.code).toBe('INVALID_FORMAT');
      expect(invalidFormat.message).toContain('ValidationError');
    }

    const notFound = repo.getOrderStatus('ORD-2026-0000');
    expect(notFound.ok).toBe(false);
    if (!notFound.ok) {
      expect(notFound.code).toBe('NOT_FOUND');
      expect(notFound.message).toContain('ORD-2026-4821');
    }
  });
});

describe('domain/architectureDoc & securityPrompt', () => {
  it('devuelve el documento Markdown de docs://architecture', () => {
    expect(ARCHITECTURE_RESOURCE_URI).toBe('docs://architecture');
    expect(ARCHITECTURE_RESOURCE_MIME_TYPE).toBe('text/markdown');
    const doc = getArchitectureDocument();
    expect(doc).toContain('MCP Visual Lab');
    expect(doc).toContain('src/core/');
    expect(doc).toContain('get_order_status');
  });

  it('genera el prompt de auditoría de seguridad con idioma por defecto o personalizado', () => {
    const tsPrompt = buildSecurityReviewPrompt('typescript');
    expect(tsPrompt.language).toBe('typescript');
    expect(tsPrompt.promptText).toContain('typescript');
    expect(tsPrompt.promptText).toContain('DNS rebinding');

    const fallback = buildSecurityReviewPrompt('   ');
    expect(fallback.language).toBe('typescript');

    const goPrompt = buildSecurityReviewPrompt('Go');
    expect(goPrompt.language).toBe('Go');
    expect(goPrompt.promptText).toContain('Go');
  });
});
