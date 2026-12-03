export interface TimeGreeting {
  period: 'morning' | 'day' | 'evening' | 'night';
  title: string;
  subtitle: string;
}

export function getTimeOfDayGreeting(
  hour: number = new Date().getHours()
): TimeGreeting {
  const normalizedHour = ((Math.floor(hour) % 24) + 24) % 24;

  if (normalizedHour >= 5 && normalizedHour < 12) {
    return {
      period: 'morning',
      title: 'Доброе утро, мама',
      subtitle: 'Пусть утренний свет над Невой будет неспешным и тихим.',
    };
  }
  if (normalizedHour >= 12 && normalizedHour < 18) {
    return {
      period: 'day',
      title: 'Светлого дня, мама',
      subtitle: 'Пусть сегодняшний день звучит легко — в твоём собственном темпе.',
    };
  }
  if (normalizedHour >= 18 && normalizedHour < 23) {
    return {
      period: 'evening',
      title: 'Тихого вечера, мама',
      subtitle: 'Время зажечь настольную лампу и выдохнуть после дня.',
    };
  }
  return {
    period: 'night',
    title: 'Спокойной ночи, мама',
    subtitle: 'Когда Петербург затихает, даже паузы звучат особенно бережно.',
  };
}

/**
 * 40 thoughtful, quiet, philosophical compliments and wishes for mom.
 */
export const WARM_NOTES: string[] = [
  'Настоящая свобода возраста — когда больше не нужно никому ничего доказывать, и можно наконец выбирать только то, от чего на душе тихо и светло.',
  'В музыке пауза значит не меньше, чем звук. Пусть в твоих днях всегда будет достаточно воздуха и неспешной тишины.',
  'У тебя удивительно живой взгляд на мир: ты умеешь заметить красивое окно, удачную фразу и тонкую интонацию там, где другие пройдут мимо.',
  'Быть собой — самое спокойное состояние на свете. Рядом с тобой не хочется притворяться и спешить.',
  'Ты столько лет бережно ставила чужие руки на клавиши — пусть теперь твои собственные дни звучат так же ровно, свободно и без лишнего напряжения.',
  'Зимний Петербург бывает суров, но он удивительно идёт людям с внутренним теплом. В такой паре он отвечает взаимностью.',
  'Хорошо, когда утро начинается не с будильника, а с горячей чашки чая и понимания, что весь день принадлежит тебе.',
  'В тебе есть редкое сочетание мягкости и достоинства: ты никогда не давишь на мир, и при этом всегда остаёшься верна себе.',
  'Даже самый короткий зимний день становится длиннее, если прожить его внимательно — с прогулкой, хорошей книгой или любимой прелюдией.',
  'Шопен говорил, что простота — высшая ступень искусства. В твоём вкусе к жизни есть именно эта благородная простота.',
  'Иногда лучшая забота о себе — отложить лишние дела ради прогулки по набережной, пока над рекой ещё держится свет.',
  'Твоё чувство юмора и лёгкая самоирония согревают лучше любого пледа — с ними любые перемены становятся по плечу.',
  'Ты не боишься начинать новое там, где многие предпочли бы привычку. Это качество людей по-настоящему молодых душой.',
  'В твоей доброте нет громких слов, зато в ней всегда чувствуется надёжная, спокойная опора.',
  'Пусть каждый твой шаг по заснеженным аллеям приносит ощущение, что ты никуда не опаздываешь и находишься ровно там, где нужно.',
  'Умение слушать — редкий дар. Но ещё реже встречается умение слышать полутона настроения, и ты владеешь им в совершенстве.',
  'Как хорошо, что вкус к красоте не стареет: с годами он лишь очищается от случайного и оставляет главное.',
  'Пусть в доме всегда будет то тёплое пятно света от настольной лампы, под которым уютно молчать, читать и думать о хорошем.',
  'Бывают люди, после разговора с которыми внутри становится чище и спокойнее. Для всех нас такой человек — ты.',
  'Не нужно ждать особого повода, чтобы нарядиться, заварить хороший чай или сходить в театр — сам обычный вторник вполне этого достоин.',
  'Твои руки помнят сотни мелодий, и в каждом твоём простом жесте до сих пор чувствуется эта бережная музыкальная культура.',
  'Петербургская погода учит ценить маленькие радости: тёплый шарф, свет в окне напротив и неожиданный просвет среди облаков.',
  'Самое важное в жизни редко бывает громким. Чаще оно похоже на тихое «я рядом», сказанное без повода.',
  'Пусть в новом году твоей жизни будет больше любопытства и меньше забот — ты честно заслужила право выбирать свой ритм.',
  'Есть особая мудрость в том, чтобы позволять себе менять планы в последний момент просто потому, что захотелось иначе.',
  'Ты умеешь создавать уют не вещами, а атмосферой: рядом с тобой любой вечер кажется чуть более осмысленным.',
  'Как в хорошем ноктюрне, пусть в каждом твоём дне будет нежная главная тема и ни одной фальшивой ноты суеты.',
  'Оглядываться назад приятно, когда видишь, скольким людям ты помогла почувствовать уверенность и радость. Но впереди — не меньше интересного.',
  'Иногда достаточно одного часа у воды или среди сосен, чтобы мысли встали на свои места. Чаще дари себе такие часы.',
  'В тебе удивительно соединяются тонкость музыканта и здравый смысл — с тобой можно и помечтать, и спокойно решить любую задачу.',
  'Пусть здоровье будет ровным и надёжным фоном, о котором почти не приходится думать — как хорошо настроенный инструмент.',
  'Вещи, сделанные с любовью, живут долго. Точно так же долго живут и твои уроки в памяти тех, кто когда-то сидел рядом за роялем.',
  'Не торопись быть строгой к себе: даже великим пианистам нужна тишина после концерта и право просто отдохнуть.',
  'Пусть билеты в театр, поездки в Выборг и утренние прогулки складываются в красивый узор без лишних усилий.',
  'Счастье часто прячется не в больших событиях, а в ровном, ясном течении обычных дней, где тебе хорошо самой с собой.',
  'Твоя нежность к близким всегда деликатна — она согревает, не стесняя, и поддерживает, не навязываясь.',
  'Даже 9 декабря, в самом сердце зимы, у человека может быть своя внутренняя весна — спокойная, чистая и тёплая.',
  'Пусть музыка звучит в твоей жизни только тогда, когда ты сама этого хочешь — как радость, а не как обязанность.',
  'Ты научила нас очень важной вещи: замечать глубину и не довольствоваться поверхностным. Это бесценный подарок.',
  'Как бы ни менялись времена года, помни: ты очень любима — не за роли и заслуги, а просто за то, какая ты есть.',
];

export function createShuffledNoteOrder(
  length: number = WARM_NOTES.length,
  randomFn: () => number = Math.random
): number[] {
  const indices = Array.from({length}, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export function drawNextNoteFromDeck(
  deck: number[],
  cursor: number,
  lastNoteIdx: number | null,
  randomFn: () => number = Math.random
): {deck: number[]; cursor: number; noteIndex: number} {
  if (deck.length === 0) {
    const fresh = createShuffledNoteOrder(WARM_NOTES.length, randomFn);
    return {
      deck: fresh,
      cursor: 1,
      noteIndex: fresh[0] ?? 0,
    };
  }

  if (cursor < deck.length) {
    return {
      deck,
      cursor: cursor + 1,
      noteIndex: deck[cursor],
    };
  }

  const reshuffled = createShuffledNoteOrder(deck.length, randomFn);
  if (
    reshuffled.length > 1 &&
    lastNoteIdx !== null &&
    reshuffled[0] === lastNoteIdx
  ) {
    [reshuffled[0], reshuffled[1]] = [reshuffled[1], reshuffled[0]];
  }
  return {
    deck: reshuffled,
    cursor: 1,
    noteIndex: reshuffled[0],
  };
}

const NOTE_DECK_STORAGE_KEY = 'opus62_note_deck_v1';

export interface PersistedNoteDeck {
  deck: number[];
  cursor: number;
  lastNoteIdx: number | null;
}

export function loadPersistedNoteDeck(
  storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null
): PersistedNoteDeck {
  const total = WARM_NOTES.length;
  const fallback = (): PersistedNoteDeck => ({
    deck: createShuffledNoteOrder(total),
    cursor: 0,
    lastNoteIdx: null,
  });

  if (!storage) return fallback();
  try {
    const raw = storage.getItem(NOTE_DECK_STORAGE_KEY);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as Partial<PersistedNoteDeck>;
    if (
      !Array.isArray(parsed.deck) ||
      parsed.deck.length !== total ||
      new Set(parsed.deck).size !== total ||
      parsed.deck.some(
        (n) => typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n >= total
      )
    ) {
      return fallback();
    }
    const cursor =
      typeof parsed.cursor === 'number' &&
      Number.isInteger(parsed.cursor) &&
      parsed.cursor >= 0 &&
      parsed.cursor <= total
        ? parsed.cursor
        : 0;
    const lastNoteIdx =
      typeof parsed.lastNoteIdx === 'number' &&
      Number.isInteger(parsed.lastNoteIdx) &&
      parsed.lastNoteIdx >= 0 &&
      parsed.lastNoteIdx < total
        ? parsed.lastNoteIdx
        : null;
    return {deck: parsed.deck, cursor, lastNoteIdx};
  } catch {
    return fallback();
  }
}

export function savePersistedNoteDeck(
  state: PersistedNoteDeck,
  storage: Pick<Storage, 'setItem'> | null = typeof window !== 'undefined'
    ? window.localStorage
    : null
): void {
  if (!storage) return;
  try {
    storage.setItem(NOTE_DECK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
