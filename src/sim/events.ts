import type { DeviceId } from '../config/devices';
import type { CapId } from '../config/capabilities';
import type { CraterId } from '../config/craters';
import type { CityId } from '../config/cities';
import type { UnitId } from '../config/empire';
import type { BreedId } from '../art/sprites/dogs';
import type { AreaId } from '../config/stages';
import type { RuleArea } from '../config/local';
import type { UpgradeId } from '../config/upgrades';
import type { EmoteKind } from './dogs';
import type { RouteProblem } from './route';

/** Everything the simulation reports to the presentation layer (fx, audio, HUD). */
export type GameEvent =
  // pack life
  | { type: 'rescue' | 'yank' | 'hop'; dog: number; x: number; y: number }
  | { type: 'emote'; dog: number; kind: EmoteKind; x: number; y: number }
  | { type: 'flockFlee'; flock: number; x: number; y: number }
  | { type: 'call'; x: number; y: number; distracted: number }
  | { type: 'butcherStare'; dog: number; x: number; y: number }
  // business
  | { type: 'walkDone'; dog: number; x: number; y: number }
  // `employee` is null when the player did it.
  | {
      type: 'pickup';
      dog: number;
      client: number;
      breed: BreedId;
      discovered: boolean;
      employee: number | null;
      x: number;
      y: number;
    }
  | {
      type: 'deliver';
      didLocal?: boolean;
      dog: number;
      client: number;
      amount: number;
      tip: number;
      employee: number | null;
      x: number;
      y: number;
      door: { x: number; y: number };
      /** Paid as a pioneer walk (a place whose infrastructure isn't bought yet). */
      pioneer?: boolean;
    }
  | { type: 'clientUnlocked' | 'clientReady' | 'clientWaiting'; client: number }
  | { type: 'packFull' }
  // progression and automation
  | { type: 'purchase'; item: UpgradeId; level: number; cost: number }
  | { type: 'stage'; stage: number; cost: number }
  /** A walker became a robot. */
  | { type: 'robotize'; employee: number; cost: number }
  /** Bought a franchise abroad. */
  /** A place opened by buying it (a country's franchise, a barrio's first local). */
  | { type: 'city'; city: AreaId; cost: number }
  /** Bought a place's infrastructure: automation works there, the place is inaugurated (everything x mul). */
  | { type: 'infra'; area: RuleArea; cost: number }
  /** A crater base on the Moon: founded (its fence comes down) or inaugurated (its infrastructure). */
  | { type: 'crater'; crater: CraterId; step: 'open' | 'infra'; cost: number; mul?: number }
  /** Something a local rule did (sim/local.ts), for the scene to show. */
  | { type: 'local'; area: RuleArea; kind: LocalEventKind; x: number; y: number; to?: { x: number; y: number }; n?: number; amount?: number; label?: LocalLabel }
  /** Bought n empire units. */
  | { type: 'unit'; unit: UnitId; n: number; cost: number }
  /** A unit kind reached a milestone count (its output doubles). */
  | { type: 'milestone'; unit: UnitId; count: number }
  /** lostDogs / lostPay: client dogs dropped (unpaid) by getting on the bus. */
  | { type: 'travel'; area: AreaId; lostDogs: number; lostPay: number }
  /** Walked from one barrio into the next (contiguous Buenos Aires): no vehicle, nothing lost. */
  | { type: 'enterArea'; area: AreaId; from: AreaId }
  | { type: 'hire'; employee: number; cost: number }
  /** A capability circuit bought in a place (M3): the place pays the capability's weight more. */
  | { type: 'capCircuit'; area: AreaId; cap: CapId; cost: number }
  /** A step of the device ladder bought (config/devices.ts). */
  | { type: 'device'; device: DeviceId; cost: number }
  /** A part of a gate bought ('clones:pabellon'; config/progression.ts). */
  | { type: 'part'; part: string; cost: number }
  /** A place's (or crater base's) pioneer goal is done: its capability is earned and it can be inaugurated. */
  | { type: 'capability'; area: RuleArea | CraterId; id: CapId | null }
  | { type: 'recordStart'; employee: number }
  | { type: 'recordCancel' }
  | { type: 'routeResult'; employee: number; ok: boolean; problem?: RouteProblem }
  | { type: 'objective'; id: string; reward: number }
  // M4: GuauSap, stars, the desk, rutas de autor.
  /** A message arrived in GuauSap (sim/inbox.ts). */
  | { type: 'inbox'; id: number; kind: 'estado' | 'pedido' | 'oportunidad' | 'fiesta' }
  /** A pedido was met (paid) or ran out of time (costs nothing). */
  | { type: 'pedido'; id: number; state: 'done' | 'expired'; amount: number }
  /** An oportunidad answered; `first`: the first answer in person to its type (double, and a figurita). */
  | { type: 'oportunidad'; id: number; how: 'afar' | 'here'; amount: number; first: boolean; kind: string; area: AreaId }
  /** A star earned in a place for the first time ever (sim/stars.ts). */
  | { type: 'star'; area: AreaId; star: string }
  /** Hires from the desk in one go ("Contratar todo lo que alcance", or a place's policy). */
  | { type: 'bulkHire'; n: number; cost: number; area?: AreaId; policy?: boolean }
  /** A ruta de autor's 60 s trial started / ended (kept with 1 to 3 stars, or back to the standard circuit). */
  | { type: 'trialStart'; employee: number; area: AreaId }
  | { type: 'trial'; employee: number; area: AreaId; kept: boolean; stars: number; gain: number }
  /** A capability rule paid a lump (M5a): a postal, a paseo exprés, an abono. */
  | { type: 'capPay'; cap: CapId; area: AreaId; amount: number; x: number; y: number; auto: boolean }
  /** INVERSORES: the Semilla round paid (M5a). */
  | { type: 'semilla'; amount: number }
  /** A fiesta (M5a): you attended it ('attended', first: +45 s and a figurita), or it ended and paid. */
  | { type: 'fiesta'; id: number; area: AreaId; state: 'attended' | 'end'; amount: number; first: boolean }
  /** A place's especialidad changes (La oficina, M5a): the reforma started. */
  | { type: 'especialidad'; area: AreaId; mode: 'volumen' | 'boutique' };

export type LocalEventKind =
  /** A dog of yours ran through a canil (Palermo). */
  | 'canil'
  /** Passed a lakeside checkpoint / closed the loop around the lake (Nordelta). */
  | 'loopMark'
  | 'loopDone'
  /** Sharing a mate at the door / done, the dog comes out (Montevideo). */
  | 'mate'
  | 'mateDone'
  /** A quiltro started following you / quiltros adopted at a door (Santiago). */
  | 'quiltroJoin'
  | 'adopt'
  /** Filled the pack at one tower: n extra dogs (São Paulo). */
  | 'tower'
  /** A dog did its beach walk (Rio, Lima). */
  | 'beach'
  /** Glided down the cliff (Lima) / hopped over a crater (Luna): from x,y to `to`. */
  | 'glide'
  | 'hop'
  /** Mars storms: warning, it hits, it's over, you lost n dogs out in the open. */
  | 'stormWarn'
  | 'storm'
  | 'stormEnd'
  | 'stormLoss'
  /** A local bonus earned (`label` says which, `n` the multiplier): the tram ride, Evita, the dragon... */
  | 'bonus'
  /** A ride from x,y to `to` (`label`: the vehicle): tram, lancha, cable car, elevator; the Ávila (there and back). */
  | 'ride'
  /** Recoleta: a cemetery cat, the dogs pull. Reached Evita's vault. */
  | 'cat'
  | 'evita'
  /** La Boca: a dog stopped to watch the tango. */
  | 'stall'
  /** Nordelta: petted a carpincho (it counts as a lakeside flag). */
  | 'pet'
  /** Puerto Madero: the bell before it turns; it swings open / closed; someone slid back off the deck. */
  | 'bridgeWarn'
  | 'bridgeOpen'
  | 'bridgeClose'
  | 'bridgePush';

/** What a 'bonus' / 'ride' was (i18n key local.<label>). */
export type LocalLabel =
  | 'tram' | 'evita' | 'biela' | 'dragon' | 'wave' | 'caminito' | 'bridge' | 'island' | 'tour' | 'terere'
  | 'cable' | 'mirador' | 'avila' | 'border' | 'plaza' | 'comuna' | 'lancha' | 'elevator';

export type GameEventType = GameEvent['type'];
