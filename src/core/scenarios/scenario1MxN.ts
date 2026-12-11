import type { ScenarioDefinition, SimulationParams } from '../types/simulation';
import type { TransportType } from '../types/mcp';

export interface MxNNodeItem {
  readonly id: string;
  readonly name: string;
  readonly kind: 'host' | 'source';
  readonly detail: string;
}

export const MXN_HOSTS: readonly MxNNodeItem[] = [
  { id: 'claude-desktop', name: 'Claude Desktop', kind: 'host', detail: 'App de escritorio' },
  { id: 'ide-kilo', name: 'IDE / Kilo Code', kind: 'host', detail: 'Editor de código' },
  { id: 'internal-chat', name: 'Chat Interno', kind: 'host', detail: 'Portal corporativo' },
  { id: 'ci-agent', name: 'Agente CI', kind: 'host', detail: 'Pipeline automatizado' },
] as const;

export const MXN_SOURCES: readonly MxNNodeItem[] = [
  { id: 'postgresql', name: 'PostgreSQL', kind: 'source', detail: 'Base de datos SQL' },
  { id: 'github', name: 'GitHub', kind: 'source', detail: 'Repositorios e issues' },
  { id: 'slack', name: 'Slack', kind: 'source', detail: 'Canales y alertas' },
  { id: 'filesystem', name: 'Filesystem', kind: 'source', detail: 'Archivos locales' },
] as const;

export interface MxNMetrics {
  readonly hostCount: number;
  readonly sourceCount: number;
  readonly withoutMcpConnections: number;
  readonly withMcpConnections: number;
  readonly savedConnections: number;
}

export function calculateMxNMetrics(hostCount: number, sourceCount: number): MxNMetrics {
  const safeM = Math.max(0, hostCount);
  const safeN = Math.max(0, sourceCount);
  const withoutMcpConnections = safeM * safeN;
  const withMcpConnections = safeM + safeN;
  return {
    hostCount: safeM,
    sourceCount: safeN,
    withoutMcpConnections,
    withMcpConnections,
    savedConnections: Math.max(0, withoutMcpConnections - withMcpConnections),
  };
}

export const scenario1MxN: ScenarioDefinition = {
  id: 'mxn',
  number: 1,
  shortTitle: 'M×N vs M+N',
  title: 'El problema M×N vs. M+N',
  objective:
    'Demostrar por qué MCP actúa como el "USB-C de la IA", eliminando integraciones punto a punto entre cada cliente y cada fuente de datos.',
  buildSteps(params: SimulationParams, _transport: TransportType) {
    const metrics = calculateMxNMetrics(
      params.activeHostIds.length,
      params.activeSourceIds.length,
    );

    const activeHostNames = MXN_HOSTS.filter((h) =>
      params.activeHostIds.includes(h.id),
    ).map((h) => h.name);

    const activeSourceNames = MXN_SOURCES.filter((s) =>
      params.activeSourceIds.includes(s.id),
    ).map((s) => s.name);

    return [
      {
        id: 'mxn-chaos',
        title: 'Caos M×N: integraciones punto a punto',
        summary: `Sin un estándar común, conectar ${metrics.hostCount} aplicaciones de IA con ${metrics.sourceCount} sistemas externos exige construir y mantener ${metrics.withoutMcpConnections} adaptadores propietarios.`,
        technicalDetail:
          'Cada cambio en la API de un origen o en el SDK de un cliente obliga a reescribir múltiples conectores duplicados con autenticación, schemas y manejo de errores incompatibles.',
        fromNode: 'host',
        toNode: 'external',
        packetLabel: `${metrics.hostCount} × ${metrics.sourceCount} = ${metrics.withoutMcpConnections} adaptadores`,
        packetKind: 'internal',
        controlActor: 'app',
        controlReason:
          'Cada equipo de aplicación debe mantener integraciones a medida directamente contra cada sistema externo.',
        usesMcpTransport: false,
        transportNotes: {
          stdio:
            'Sin MCP, cada integración local inventa su propio CLI, protocolo IPC o plugin ad-hoc.',
          'streamable-http':
            'Sin MCP, cada aplicación implementa clientes REST/GraphQL específicos, cabeceras y esquemas distintos.',
        },
        payload: {
          kind: 'non-protocol',
          badgeLabel: 'Architecture Comparison',
          subtitle: 'Topología acoplada sin capa MCP',
          data: {
            mode: 'without-mcp',
            formula: `${metrics.hostCount} × ${metrics.sourceCount} = ${metrics.withoutMcpConnections}`,
            hosts: activeHostNames,
            externalSystems: activeSourceNames,
            customIntegrationsRequired: metrics.withoutMcpConnections,
            activeWidgetMode: params.mxnMode,
            risk: 'Crecimiento cuadrático del coste de mantenimiento',
          },
        },
      },
      {
        id: 'mxn-standard-layer',
        title: 'Introducción de MCP: la capa estándar M+N',
        summary: `Con MCP en el centro, los ${metrics.hostCount} Hosts implementan un único MCP Client y los ${metrics.sourceCount} sistemas exponen un único MCP Server: solo ${metrics.withMcpConnections} conectores estándar.`,
        technicalDetail:
          'El contrato JSON-RPC 2.0 unifica el descubrimiento de herramientas, la lectura de contexto y las plantillas de prompts independientemente del proveedor del modelo.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: `${metrics.hostCount} + ${metrics.sourceCount} = ${metrics.withMcpConnections} conectores MCP`,
        packetKind: 'request',
        controlActor: 'app',
        controlReason:
          'Los Hosts adoptan el lado Cliente de MCP y los proveedores de datos implementan el lado Servidor una sola vez.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Un mismo MCP Server local en stdio funciona sin cambios en Claude Desktop, tu IDE o un agente CLI.',
          'streamable-http':
            'Un MCP Server remoto expuesto en /mcp sirve simultáneamente a múltiples aplicaciones corporativas.',
        },
        payload: {
          kind: 'non-protocol',
          badgeLabel: 'Architecture Comparison',
          subtitle: 'Topología desacoplada con capa estándar MCP',
          data: {
            mode: 'with-mcp',
            formula: `${metrics.hostCount} + ${metrics.sourceCount} = ${metrics.withMcpConnections}`,
            protocol: 'Model Context Protocol (JSON-RPC 2.0)',
            clientImplementations: metrics.hostCount,
            serverImplementations: metrics.sourceCount,
            totalConnectors: metrics.withMcpConnections,
            savedIntegrations: metrics.savedConnections,
            activeWidgetMode: params.mxnMode,
          },
        },
      },
      {
        id: 'mxn-decoupling',
        title: 'Desacoplamiento total al escalar',
        summary:
          'Añadir una nueva fuente de datos suma solo +1 MCP Server y queda disponible al instante para todos los Hosts compatibles; cambiar de LLM no rompe ninguna integración.',
        technicalDetail:
          'El Host mantiene el control de seguridad y permisos, mientras cada MCP Server encapsula credenciales, validaciones y acceso al sistema externo.',
        fromNode: 'server',
        toNode: 'external',
        packetLabel: '+1 servidor = disponible en todos los Hosts',
        packetKind: 'response',
        controlActor: 'server',
        controlReason:
          'El MCP Server aísla los detalles del sistema externo tras una interfaz estable y reutilizable.',
        usesMcpTransport: false,
        transportNotes: {
          stdio:
            'Publicar un nuevo servidor local requiere solo registrarlo en la configuración del Host (comando + args).',
          'streamable-http':
            'Publicar un nuevo servidor remoto requiere solo exponer su endpoint HTTPS /mcp con OAuth 2.1.',
        },
        payload: {
          kind: 'non-protocol',
          badgeLabel: 'Architecture Comparison',
          subtitle: 'Impacto de añadir +1 fuente de datos nueva',
          data: {
            currentHosts: metrics.hostCount,
            currentSources: metrics.sourceCount,
            costToAddOneSourceWithoutMcp: `+${metrics.hostCount} integraciones nuevas`,
            costToAddOneSourceWithMcp: '+1 MCP Server reutilizable',
            modelPortability: 'Cambiar de LLM en el Host mantiene intactos todos los MCP Servers',
            savedConnectionsNow: metrics.savedConnections,
          },
        },
      },
    ];
  },
};
