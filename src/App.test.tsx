// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

afterEach(() => {
  cleanup();
});

describe('MCP Visual Lab — UI Smoke Tests', () => {
  it('renderiza la interfaz principal y permite navegar por los 5 escenarios', () => {
    render(<App />);

    expect(screen.getByText('MCP Visual Lab')).toBeTruthy();
    expect(screen.getByText(/El problema M×N vs\. M\+N/i)).toBeTruthy();

    // Cambia a Escenario 2 (Handshake)
    fireEvent.click(
      screen.getByRole('button', { name: /Escenario 2: Handshake/i }),
    );
    expect(
      screen.getByText(/1\. Petición initialize \(Client → Server\)/i),
    ).toBeTruthy();

    // Avanza al paso 3 (notifications/initialized)
    const nextBtn = screen.getByRole('button', { name: /Paso siguiente/i });
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    expect(
      screen.getByText(/3\. Notificación notifications\/initialized/i),
    ).toBeTruthy();
  });

  it('actualiza el payload JSON en vivo en el Escenario 3 y muestra tooltips en el inspector', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', { name: /Escenario 3: Ciclo Completo/i }),
    );

    // Ir al paso 4 (tools/call)
    const nextBtn = screen.getByRole('button', { name: /Paso siguiente/i });
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);

    const orderInput = screen.getByLabelText('orderId');
    fireEvent.change(orderInput, { target: { value: 'ORD-2026-9910' } });
    expect(screen.getByText(/"ORD-2026-9910"/)).toBeTruthy();

    // Hacer clic en la clave "jsonrpc" del inspector muestra el tooltip
    const jsonrpcButtons = screen.getAllByRole('button', {
      name: /Ver explicación del campo jsonrpc/i,
    });
    expect(jsonrpcButtons.length).toBeGreaterThan(0);
    if (jsonrpcButtons[0]) {
      fireEvent.click(jsonrpcButtons[0]);
    }
    expect(screen.getByTestId('glossary-tooltip')).toBeTruthy();
    expect(screen.getByText(/Versión del protocolo base/i)).toBeTruthy();
  });

  it('cambia el transporte stdio <-> Streamable HTTP actualizando diagrama y notas', () => {
    render(<App />);

    expect(screen.getByTestId('transport-channel-badge').textContent).toContain(
      'stdio: JSON-ND',
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: /Seleccionar transporte Streamable HTTP remoto/i,
      }),
    );

    expect(screen.getByTestId('transport-channel-badge').textContent).toContain(
      'HTTP: POST /mcp + SSE',
    );
  });
});
