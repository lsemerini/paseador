/**
 * The Delta's greenery for Nordelta's lagunas and Tigre's islands: sauces
 * llorones and cortaderas (pampas grass), both swaying. The carpinchos are
 * alive: render/PortenoLife.ts.
 */
import { CORTADERA_KEY, SAUCE_KEY } from '../../art/sprites/nordelta';
import { registerAmbient } from '../barrioProps';

registerAmbient('sauce', { tex: SAUCE_KEY, shadow: [26, 5, 0.2], frames: 2, fps: 0.8 });
registerAmbient('cortadera', { tex: CORTADERA_KEY, shadow: [16, 4, 0.18], frames: 2, fps: 0.6 });
