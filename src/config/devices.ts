/**
 * The device ladder (docs/core/07-proposal.md §4.4): one object that grows,
 * from a phone to mission control. Each step is a progression node
 * `dev:<id>` (config/progression.ts) and needs the one before it.
 * Business.device counts the steps owned: 0 none, 1 celu, 2 guía...
 *
 * M1 shipped El celu (hire onto a standard circuit in any inaugurated place,
 * travel without the stop, GuauSap's estado). M4 adds La Guía (the map as the
 * tree, the plano of a place, rutas de autor), La compu (the planilla, bulk
 * hires, pedidos, el ahorro) and La oficina (oportunidades).
 */
export const DEVICES = ['celu', 'guia', 'compu', 'oficina', 'sala', 'manual', 'mision'] as const;
export type DeviceId = (typeof DEVICES)[number];

/** The steps that exist in the game so far (a progression node each). */
export const DEVICES_BUILT: readonly DeviceId[] = ['celu', 'guia', 'compu', 'oficina'];

/** Business.device level of a step (celu 1, guía 2...). */
export const deviceLevel = (id: DeviceId): number => DEVICES.indexOf(id) + 1;
