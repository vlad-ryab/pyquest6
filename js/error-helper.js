const CYR_TO_LAT = {
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y',
  'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H',
  'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X'
};

const SMART_QUOTES = new Set(['«', '»', '“', '”', '„', '‘', '’']);

function detectCodeTraps(code, targetLine) {
  const lines = String(code || '').replace(/\r\n/g, '\n').split('\n');
  const linesToScan = targetLine && lines[targetLine - 1]
    ? [{ num: targetLine, text: lines[targetLine - 1] }]
    : lines.map((text, idx) => ({ num: idx + 1, text }));

  for (const { num, text } of linesToScan) {
    let inQ = null;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '\\') { i++; continue; }
        if (ch === inQ) inQ = null;
        continue;
      }
      if (ch === '"' || ch === "'") { inQ = ch; continue; }
      if (ch === '#') break;
      if (SMART_QUOTES.has(ch)) {
        return { kind: 'smart_quote', char: ch, line: num };
      }
      if (CYR_TO_LAT[ch]) {
        return { kind: 'cyrillic', char: ch, latin: CYR_TO_LAT[ch], line: num };
      }
    }
  }
  return null;
}

export function translateError(errObj, userCode, lang = 'ru') {
  const isKz = lang === 'kz';
  const type = errObj.type || 'Error';
  const msg = String(errObj.message || '').toLowerCase();
  const line = errObj.line || null;
  const linePrefix = line
    ? (isKz ? `${line}-жолда қате табылды. ` : `На строке ${line} обнаружена ошибка. `)
    : '';

  // Сначала проверяем невидимые ловушки: русские буквы-двойники и типографские кавычки
  const trap = detectCodeTraps(userCode, line);
  if (trap && trap.kind === 'smart_quote') {
    return {
      badge: isKz ? `${type} (Қате тырнақша)` : `${type} (Неверные кавычки)`,
      explanation: (isKz
        ? `${trap.line}-жолда типографиялық «${trap.char}» тырнақшасы қолданылған. Python оны түсінбейді.`
        : `На строке ${trap.line} стоит типографская кавычка «${trap.char}». Python её не понимает.`),
      tip: isKz
        ? 'Оны пернетақтадағы қарапайым ағылшын тырнақшасына (" немесе \') ауыстырыңыз.'
        : 'Замените её на обычную прямую кавычку (" или \') в английской раскладке.',
      line: trap.line
    };
  }

  if (trap && trap.kind === 'cyrillic' && (type === 'NameError' || type === 'SyntaxError')) {
    return {
      badge: isKz ? `${type} (Кириллица әрпі)` : `${type} (Русская буква-двойник)`,
      explanation: (isKz
        ? `${trap.line}-жолда латын әрпінің орнына кириллицадағы «${trap.char}» әрпі жазылған — сырттай ұқсас болғанымен, Python үшін бұл бөлек таңба.`
        : `На строке ${trap.line} вместо латинской буквы написана русская «${trap.char}». Внешне они одинаковые, но для Python это разные символы.`),
      tip: isKz
        ? `Ағылшын пернелер тақтасына ауысып, «${trap.char}» әрпін латын «${trap.latin}» әрпіне ауыстырыңыз.`
        : `Переключите раскладку на английскую и замените «${trap.char}» на латинскую «${trap.latin}».`,
      line: trap.line
    };
  }

  if (type === 'EngineError') {
    return {
      badge: isKz ? 'Жүйелік қате (Skulpt)' : 'Ошибка движка (Skulpt)',
      explanation: isKz
        ? 'Python интерпретаторы жүктелмеді. Интернетті немесе vendor/skulpt/ қалтасын тексеріңіз.'
        : 'Не удалось загрузить интерпретатор Python. Проверьте интернет или файлы в vendor/skulpt/.',
      tip: isKz
        ? 'Бетті жаңартып, қайта көріңіз.'
        : 'Обновите страницу или добавьте локальные файлы Skulpt.',
      line: null
    };
  }

  if (type === 'IndentationError') {
    return {
      badge: isKz ? 'IndentationError (Шегініс қатесі)' : 'IndentationError (Ошибка отступа)',
      explanation: linePrefix + (isKz
        ? 'Python тілінде жол басындағы бос орындар өте маңызды! Сызықтық бағдарламада барлық командалар сол жақ шетінен жазылады.'
        : 'В Python очень важны пробелы в начале строки! В линейной программе все команды пишутся с самого левого края.'),
      tip: isKz
        ? 'Осы жолдың басындағы артық бос орындарды өшіріңіз.'
        : 'Удалите лишние пробелы в начале проблемной строки.',
      line
    };
  }

  if (type === 'SyntaxError') {
    if (msg.includes('eol') || msg.includes('string') || msg.includes('eof')) {
      return {
        badge: isKz ? 'SyntaxError (Жабылмаған жол/жақша)' : 'SyntaxError (Незакрытая кавычка или скобка)',
        explanation: linePrefix + (isKz
          ? 'Тырнақшаны (" немесе \') не жақшаны ( аштыңыз, бірақ соңында жабуды ұмыттыңыз.'
          : 'Вы открыли кавычку (" или \') или скобку (, но забыли закрыть её в конце.'),
        tip: isKz
          ? 'Әр мәтіннің екі жағында бірдей тырнақша, ал әр ашылған жақшаның жұбы бар екенін тексеріңіз.'
          : 'Проверьте парность скобок (...) и одинаковые кавычки в начале и конце каждой строки.',
        line
      };
    }
    return {
      badge: isKz ? 'SyntaxError (Синтаксистік қате)' : 'SyntaxError (Синтаксическая ошибка)',
      explanation: linePrefix + (isKz
        ? 'Python бұл жолды оқи алмады. Жақша, үтір, тырнақша және көбейту белгісін (*) тексеріңіз.'
        : 'Python не смог прочитать эту строку. Проверьте скобки, запятые, кавычки и знаки умножения (*).'),
      tip: isKz
        ? 'print() ішіндегі мәндерді үтірмен бөліңіз, ал көбейтуде міндетті түрде * қойыңыз (мысалы, 2 * x).'
        : 'Внутри print() разделяйте элементы запятой, а при умножении всегда ставьте * (например, 2 * x).',
      line
    };
  }

  if (type === 'NameError') {
    const nm = String(errObj.message || '').match(/'([^']+)'/);
    const badName = nm ? nm[1] : '';
    const knownLower = ['Print', 'Input', 'Int', 'Float', 'Str', 'Round', 'Abs'];
    if (knownLower.includes(badName)) {
      return {
        badge: isKz ? 'NameError (Әріп регистрі)' : 'NameError (Заглавная буква)',
        explanation: linePrefix + (isKz
          ? `«${badName}» командасы бас әріппен жазылған. Python командалары тек кіші әріппен жазылады!`
          : `Команда «${badName}» написана с заглавной буквы. В Python все встроенные команды пишутся только маленькими буквами!`),
        tip: isKz
          ? `«${badName}» орнына «${badName.toLowerCase()}» деп жазыңыз.`
          : `Замените «${badName}» на «${badName.toLowerCase()}».`,
        line
      };
    }
    return {
      badge: isKz ? 'NameError (Белгісіз атау)' : 'NameError (Неизвестное имя)',
      explanation: linePrefix + (isKz
        ? `Компьютер «${badName || 'айнымалы'}» деген атауды танымайды. Ол жоғарыда құрылмаған немесе мәтін тырнақшасыз жазылған.`
        : `Компьютер не знает имя «${badName || 'переменной'}». Возможно, переменная не создана выше или текст написан без кавычек.`),
      tip: isKz
        ? 'Егер бұл қарапайым мәтін болса — тырнақшаға алыңыз "...". Айнымалы болса — атауын қатесіз тексеріңіз.'
        : 'Если это обычный текст — возьмите его в кавычки "...". Если переменная — проверьте опечатки и порядок строк.',
      line
    };
  }

  if (type === 'TypeError') {
    return {
      badge: isKz ? 'TypeError (Дерек типі сәйкес емес)' : 'TypeError (Несовместимые типы)',
      explanation: linePrefix + (isKz
        ? 'Мәтін (str) мен санды (int/float) бірге қосуға болмайды немесе input() нәтижесі санға айналдырылмаған.'
        : 'Нельзя напрямую складывать текст (строку) и число, либо забыли обернуть input() в int() или float().'),
      tip: isKz
        ? 'print() ішінде мәтін мен санды үтірмен бөліңіз: print("Мән:", x). Ал енгізілетін сандарға int(input()) жазыңыз.'
        : 'В print() разделяйте текст и число запятой: print("Итог:", x). Для ввода чисел пишите int(input()).',
      line
    };
  }

  if (type === 'ValueError') {
    return {
      badge: isKz ? 'ValueError (Жарамсыз мән)' : 'ValueError (Некорректное значение)',
      explanation: linePrefix + (isKz
        ? 'int() немесе float() функциясына санның орнына әріп не бос жол берілді.'
        : 'Функция int() или float() получила текст или пустую строку вместо числа.'),
      tip: isKz
        ? '«Енгізу деректері» өрісін тексеріңіз: бөлшек сан нүкте арқылы жазылады (12.5).'
        : 'Проверьте поле «Входные данные»: числа по одному на строку, дробные — через точку (12.5).',
      line
    };
  }

  if (type === 'ZeroDivisionError') {
    return {
      badge: isKz ? 'ZeroDivisionError (Нөлге бөлу)' : 'ZeroDivisionError (Деление на ноль)',
      explanation: linePrefix + (isKz
        ? 'Бағдарламада нөлге бөлу орындалды (/, // немесе %).'
        : 'В программе произошло деление на ноль (/, // или %).'),
      tip: isKz
        ? 'Бөлгіштің 0-ге тең еместігін тексеріңіз.'
        : 'Проверьте делитель — он не должен быть равен 0.',
      line
    };
  }

  if (type === 'EOFError') {
    return {
      badge: isKz ? 'EOFError (Енгізу дерегі жеткіліксіз)' : 'EOFError (Не хватило входных данных)',
      explanation: linePrefix + (isKz
        ? 'Бағдарлама input() командасын шақырды, бірақ енгізу өрісінде дерек қалмады.'
        : 'Программа вызвала input(), но в поле «Входные данные» закончились строки.'),
      tip: isKz
        ? 'Әр input() үшін бөлек жолға мән енгізіңіз.'
        : 'Укажите по одному значению на строку для каждого вызова input().',
      line
    };
  }

  if (type === 'TimeoutError') {
    return {
      badge: isKz ? 'TimeoutError (Тым ұзақ орындалды)' : 'TimeoutError (Зацикливание)',
      explanation: linePrefix + (isKz
        ? 'Бағдарлама тым ұзақ жұмыс істеді (шексіз цикл болуы мүмкін).'
        : 'Программа выполнялась слишком долго — возможно, получился бесконечный цикл.'),
      tip: isKz
        ? 'Циклдің тоқтау шартын тексеріңіз.'
        : 'Проверьте условие выхода из цикла.',
      line
    };
  }

  return {
    badge: `${type}`,
    explanation: linePrefix + (isKz
      ? 'Бағдарламаны орындау кезінде қате орын алды.'
      : 'Во время работы программы возникла ошибка.'),
    tip: isKz
      ? 'Кодты лекция үлгісімен немесе қадамдық кеңеспен салыстырыңыз.'
      : 'Сверьте код с примером в лекции или откройте пошаговую подсказку.',
    line
  };
}
