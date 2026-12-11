export interface SecurityReviewPromptOutput {
  readonly language: string;
  readonly description: string;
  readonly promptText: string;
}

export function buildSecurityReviewPrompt(
  rawLanguage?: string,
): SecurityReviewPromptOutput {
  const language =
    rawLanguage && rawLanguage.trim().length > 0
      ? rawLanguage.trim()
      : 'typescript';

  return {
    language,
    description: `Auditoría de seguridad estructurada para código en ${language}`,
    promptText: [
      `Actúa como revisor senior de AppSec especializado en ${language}.`,
      `Analiza el código proporcionado y entrega un informe priorizado (Crítico, Alto, Medio, Bajo) cubriendo:`,
      `1. Validación y saneamiento de entradas (inyección SQL, comandos, XSS, path traversal).`,
      `2. Autenticación, autorización y gestión segura de secretos/tokens (sin credenciales hardcodeadas).`,
      `3. Manejo de errores y fugas de información interna en logs o respuestas.`,
      `4. Seguridad específica de integraciones MCP (validación de Origin contra DNS rebinding, límites de herramientas y principio de mínimo privilegio).`,
      `Para cada hallazgo incluye: archivo/línea estimada, impacto real y propuesta concreta de corrección en ${language}.`,
    ].join('\n'),
  };
}
