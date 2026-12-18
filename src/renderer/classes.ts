import type { CatalogMod } from '../shared/types';

export type ClassKey = 'scout' | 'soldier' | 'pyro' | 'demoman' | 'heavy' | 'engineer' | 'medic' | 'sniper' | 'spy';

export const CLASS_ORDER: ClassKey[] = [
  'scout',
  'soldier',
  'pyro',
  'demoman',
  'heavy',
  'engineer',
  'medic',
  'sniper',
  'spy',
];

export const CLASS_META: Record<ClassKey, { label: string; color: string; icon: string }> = {
  scout: { label: 'Разведчик', color: '#e8b84b', icon: '⚡' },
  soldier: { label: 'Солдат', color: '#d0604a', icon: '🚀' },
  pyro: { label: 'Поджигатель', color: '#ff8a3c', icon: '🔥' },
  demoman: { label: 'Подрывник', color: '#a97b50', icon: '💣' },
  heavy: { label: 'Пулемётчик', color: '#e0537a', icon: '💪' },
  engineer: { label: 'Инженер', color: '#9ccc65', icon: '🔧' },
  medic: { label: 'Медик', color: '#5aa9e6', icon: '✚' },
  sniper: { label: 'Снайпер', color: '#4db6ac', icon: '🎯' },
  spy: { label: 'Шпион', color: '#b388ff', icon: '🕵' },
};

const ALL_CLASSES: ClassKey[] = CLASS_ORDER;

/** Подкатегория GameBanana → класс(ы) владельцев оружия/предмета. */
const SUBCATEGORY_CLASSES: Record<string, ClassKey[]> = {
  // Разведчик
  scattergun: ['scout'],
  'force-a-nature': ['scout'],
  'short stop': ['scout'],
  'soda popper': ['scout'],
  "baby face's blaster": ['scout'],
  'back scatter': ['scout'],
  bat: ['scout'],
  batsaber: ['scout'],
  sandman: ['scout'],
  'candy cane': ['scout'],
  'boston basher': ['scout'],
  'three-rune blade': ['scout'],
  atomizer: ['scout'],
  "fan o'war": ['scout'],
  'sun-on-a-stick': ['scout'],
  'wrap assassin': ['scout'],
  'holy mackerel': ['scout'],
  holymackerel: ['scout'],
  'bonk! atomic punch': ['scout'],
  'crit-a-cola': ['scout'],
  'mad milk': ['scout'],
  'mutated milk': ['scout'],
  'pretty boys pocket pistol': ['scout'],
  "pretty boy's pocket pistol": ['scout'],
  winger: ['scout'],
  'flying guillotine': ['scout'],
  'the scout': ['scout'],

  // Солдат
  'rocket launcher': ['soldier'],
  'black box': ['soldier'],
  'direct hit': ['soldier'],
  'liberty launcher': ['soldier'],
  "beggar's bazooka": ['soldier'],
  'rocket jumper': ['soldier'],
  'cow mangler 5000': ['soldier'],
  original: ['soldier'],
  'air strike': ['soldier'],
  'buff banner': ['soldier'],
  "battalion's backup": ['soldier'],
  concheror: ['soldier'],
  gunboats: ['soldier'],
  mantreads: ['soldier'],
  'market gardener': ['soldier'],
  equalizer: ['soldier'],
  'escape plan': ['soldier'],
  'disciplinary action': ['soldier'],
  shovel: ['soldier'],
  'righteous bison': ['soldier'],
  'the soldier': ['soldier'],

  // Поджигатель
  flamethrower: ['pyro'],
  backburner: ['pyro'],
  degreaser: ['pyro'],
  phlogistinator: ['pyro'],
  rainblower: ['pyro'],
  'nostromo napalmer': ['pyro'],
  "dragon's fury": ['pyro'],
  'flare gun': ['pyro'],
  detonator: ['pyro'],
  manmelter: ['pyro'],
  'scorch shot': ['pyro'],
  axtinguisher: ['pyro'],
  'postal pummeler': ['pyro'],
  homewrecker: ['pyro'],
  maul: ['pyro'],
  powerjack: ['pyro'],
  'back scratcher': ['pyro'],
  'sharpened volcano fragment': ['pyro'],
  'third degree': ['pyro'],
  'neon annihilator': ['pyro'],
  'hot hand': ['pyro'],
  lollichop: ['pyro'],
  'fire axe': ['pyro'],
  'gas passer': ['pyro'],
  'thermal thruster': ['pyro'],
  'the pyro': ['pyro'],

  // Подрывник
  'grenade launcher': ['demoman'],
  'sticky bomb launcher': ['demoman'],
  'sticky jumper': ['demoman'],
  'scottish resistance': ['demoman'],
  "chargin' targe": ['demoman'],
  'splendid screen': ['demoman'],
  'tide turner': ['demoman'],
  eyelander: ['demoman'],
  "scotsman's skullcutter": ['demoman'],
  'ullapool caber': ['demoman'],
  'claidheamh mor': ['demoman'],
  'persian persuader': ['demoman'],
  'scottish handshake': ['demoman'],
  bottle: ['demoman'],
  "ali baba's wee booties": ['demoman'],
  bootlegger: ['demoman'],
  'loch-n-load': ['demoman'],
  'iron bomber': ['demoman'],
  'quickiebomb launcher': ['demoman'],
  'loose cannon': ['demoman'],
  "nessie's nine-iron": ['demoman'],
  'the demoman': ['demoman'],

  // Пулемётчик
  minigun: ['heavy'],
  'brass beast': ['heavy'],
  natascha: ['heavy'],
  tomislav: ['heavy'],
  'huo-long heater': ['heavy'],
  'iron curtain': ['heavy'],
  sandvich: ['heavy'],
  'dalokohs bar': ['heavy'],
  'buffalo steak sandvich': ['heavy'],
  'second banana': ['heavy'],
  fishcake: ['heavy'],
  'bread bite': ['heavy'],
  fists: ['heavy'],
  'fists of steel': ['heavy'],
  "warrior's spirit": ['heavy'],
  'killing gloves of boxing': ['heavy'],
  'g.r.u.': ['heavy'],
  'eviction notice': ['heavy'],
  'holiday punch': ['heavy'],
  'apoco-fist': ['heavy'],
  'apoco-fists': ['heavy'],
  'family business': ['heavy'],
  'the heavy': ['heavy'],

  // Инженер
  wrench: ['engineer'],
  gunslinger: ['engineer'],
  jag: ['engineer'],
  'eureka effect': ['engineer'],
  'southern hospitality': ['engineer'],
  'golden wrench': ['engineer'],
  'frontier justice': ['engineer'],
  widowmaker: ['engineer'],
  'pomson 6000': ['engineer'],
  'rescue ranger': ['engineer'],
  wrangler: ['engineer'],
  'short circuit': ['engineer'],
  pda: ['engineer'],
  'sentry gun': ['engineer'],
  dispenser: ['engineer'],
  teleporter: ['engineer'],
  buildables: ['engineer'],
  'the engineer': ['engineer'],

  // Медик
  'medi gun': ['medic'],
  medigun: ['medic'],
  kritzkrieg: ['medic'],
  'quick-fix': ['medic'],
  vaccinator: ['medic'],
  blutsauger: ['medic'],
  overdose: ['medic'],
  'crusaders crossbow': ['medic'],
  "crusader's crossbow": ['medic'],
  'syringe gun': ['medic'],
  bonesaw: ['medic'],
  ubersaw: ['medic'],
  'vita-saw': ['medic'],
  amputator: ['medic'],
  'solemn vow': ['medic'],
  'the medic': ['medic'],

  // Снайпер
  'sniper rifle': ['sniper'],
  'awper hand': ['sniper'],
  'bazaar bargain': ['sniper'],
  huntsman: ['sniper'],
  'fortified compound': ['sniper'],
  machina: ['sniper'],
  "hitman's heatmaker": ['sniper'],
  'sydney sleeper': ['sniper'],
  classic: ['sniper'],
  'shooting star': ['sniper'],
  smg: ['sniper'],
  "cleaner's carbine": ['sniper'],
  jarate: ['sniper'],
  razorback: ['sniper'],
  "darwin's danger shield": ['sniper'],
  'cozy camper': ['sniper'],
  'kukri machete': ['sniper'],
  "tribalman's shiv": ['sniper'],
  shahanshah: ['sniper'],
  bushwacka: ['sniper'],
  'the sniper': ['sniper'],

  // Шпион
  revolver: ['spy'],
  ambassador: ['spy'],
  "l'etranger": ['spy'],
  enforcer: ['spy'],
  diamondback: ['spy'],
  'big kill': ['spy'],
  'cloak and dagger': ['spy'],
  'invis watch': ['spy'],
  'dead ringer': ['spy'],
  'quäckenbirdt': ['spy'],
  'electro sapper': ['spy'],
  'red-tape recorder': ['spy'],
  'ap-sap': ['spy'],
  'butterfly knife': ['spy'],
  "conniver's kunai": ['spy'],
  'your eternal reward': ['spy'],
  'eternal reward': ['spy'],
  'big earner': ['spy'],
  'spy-cicle': ['spy'],
  'wanga prick': ['spy'],
  'sharp dresser': ['spy'],
  'black rose': ['spy'],
  'disguise case': ['spy'],
  "the enthusiast's timepiec": ['spy'],
  'the spy': ['spy'],

  // Оружие, которым пользуются несколько классов
  pistol: ['scout', 'engineer'],
  lugermorph: ['scout', 'engineer'],
  'c.a.p.p.e.r': ['scout', 'engineer'],
  shotgun: ['soldier', 'pyro', 'heavy', 'engineer'],
  'reserve shooter': ['soldier', 'pyro', 'heavy', 'engineer'],
  'panic attack': ['soldier', 'pyro', 'heavy', 'engineer'],
  'half-zatoichi': ['soldier', 'demoman'],
  'pain train': ['soldier', 'demoman'],
  'b.a.s.e. jumper': ['soldier', 'demoman'],
  'horsemann\'s headtaker': ['demoman'],
  'pip-boy': ['engineer'],
  'frying pan': ALL_CLASSES,
  'conscientious objector': ALL_CLASSES,
  'ham shank': ALL_CLASSES,
  'freedom staff': ALL_CLASSES,
  'bat outta hell': ALL_CLASSES,
  'prinny machete': ALL_CLASSES,
};

/** Подкатегории, которые всегда «общие» (не привязываем к классу даже по названию). */
const ALWAYS_GENERIC = new Set(['all class', 'multi class']);

/** Подкатегории без привязки к классу — пробуем угадать класс по названию мода. */
const GENERIC_SUBCATEGORIES = new Set([
  '',
  'player model',
  'cosmetics',
  'packs',
  'war paints',
  'animations',
  'taunts',
  'other',
  'weapon replacements',
  'map props/decals',
  'health and ammo',
  'lightwarp',
  'robots',
  'payloads',
  'collection',
  'mercenaries',
  'projectiles',
  'festive item decorations',
  'ragdolls',
  'gibs',
  'shells',
  'stat clock',
  'medals',
  'botkiller',
  'pass time ball',
  'saxton hale',
  'hh horsemann',
  'pyro vision',
  'sentry buster',
  'monoculus',
  'necro smasher',
  'voodoo-cursed souls',
  'skeletons',
  'saxxy',
  'contracker',
  'merasmus',
  'grappling hook',
  'team fortress 2',
  'serverside skin',
  'intelligence briefcase',
  'axe',
]);

/** Ключи подкатегорий, которые слишком общие для поиска в названии мода. */
const TITLE_AMBIGUOUS_KEYS = new Set([
  'original',
  'classic',
  'bat',
  'bottle',
  'fists',
  'wrench',
  'shovel',
  'smg',
  'pda',
  'buildables',
  'the scout',
  'the soldier',
  'the pyro',
  'the demoman',
  'the heavy',
  'the engineer',
  'the medic',
  'the sniper',
  'the spy',
]);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Один общий regex по названиям оружия/предметов: так косметика и замены
 * без своей подкатегории («Harvester over Third Degree») попадают к классу.
 */
const WEAPON_TITLE_KEYS = Object.keys(SUBCATEGORY_CLASSES)
  .filter((key) => !TITLE_AMBIGUOUS_KEYS.has(key) && /^[a-z0-9]/.test(key) && /[a-z0-9]$/.test(key))
  .sort((a, b) => b.length - a.length);

const WEAPON_TITLE_PATTERN = new RegExp(
  `(?<![a-z0-9])(${WEAPON_TITLE_KEYS.map(escapeRegExp).join('|')})(?![a-z0-9])`,
  'gi',
);

/** Слова в названии мода, по которым можно понять класс. */
const TITLE_CLASS_PATTERNS: Array<[RegExp, ClassKey]> = [
  [/\bscout\b|\bscattergun\b|\bforce-a-nature\b|\bsoda popper\b|\bbonk\b|\bsandman\b|\bmackerel\b/i, 'scout'],
  [/\bsoldier\b|\brocket launcher\b|\bmarket gardener\b|\bblack box\b|\bdirect hit\b|\bbuff banner\b|\bbison\b/i, 'soldier'],
  [/\bpyro\b|\bflamethrower\b|\bdegreaser\b|\bbackburner\b|\bflare gun\b|\baxtinguisher\b|\bgas passer\b|\bpyroland\b/i, 'pyro'],
  [/\bdemoman\b|\bdemo\b|\bgrenade launcher\b|\bsticky (bomb )?launcher\b|\beyelander\b|\bchargin' targe\b|\bloch-n-load\b/i, 'demoman'],
  [/\bheavy\b|\bminigun\b|\btomislav\b|\bsandvich\b|\bbrass beast\b|\bnatascha\b|\bdalokohs\b/i, 'heavy'],
  [/\bengineer\b|\bengie\b|\bengi\b|\bsentry\b|\bdispenser\b|\bteleporter\b|\bgunslinger\b|\bfrontier justice\b|\bwidowmaker\b|\bwrangler\b/i, 'engineer'],
  [/\bmedic\b|\bmedi ?gun\b|\bkritzkrieg\b|\bubersaw\b|\bblutsauger\b|\bcrossbow\b|\bquick-fix\b|\bvaccinator\b/i, 'medic'],
  [/\bsniper\b|\bhuntsman\b|\bjarate\b|\brazorback\b|\bbushwacka\b|\bmachina\b|\bawper\b|\bfortified compound\b/i, 'sniper'],
  [/\bspy\b|\bbutterfly knife\b|\bkunai\b|\bdead ringer\b|\binvis(ibility)? watch\b|\bsapper\b|\bambassador\b|\bl'etranger\b|\bspy-cicle\b|\beternal reward\b/i, 'spy'],
  [/\bnatasha\b/i, 'heavy'],
  [/\bharvester\b/i, 'pyro'],
  [/\bbranding iron\b/i, 'scout'],
];

function detectClasses(text: string): ClassKey[] {
  const found = new Set<ClassKey>();
  for (const [pattern, key] of TITLE_CLASS_PATTERNS) {
    if (pattern.test(text)) found.add(key);
  }
  for (const match of text.matchAll(WEAPON_TITLE_PATTERN)) {
    for (const key of SUBCATEGORY_CLASSES[match[1].toLowerCase()] ?? []) found.add(key);
  }
  return CLASS_ORDER.filter((key) => found.has(key));
}

/**
 * Определяет классы для мода из вкладки «Скины».
 * Пустой массив — мод общий (подходит всем классам / без привязки).
 */
export function skinClasses(mod: CatalogMod): ClassKey[] {
  const sub = (mod.subcategory || '').trim().toLowerCase();
  const mapped = SUBCATEGORY_CLASSES[sub];
  if (mapped) return mapped;
  if (ALWAYS_GENERIC.has(sub)) return [];
  if (GENERIC_SUBCATEGORIES.has(sub)) return detectClasses(mod.title || '');
  // Неизвестная подкатегория: если в названии явно виден класс — покажем его, иначе в «Общие».
  return detectClasses(mod.title || '');
}
