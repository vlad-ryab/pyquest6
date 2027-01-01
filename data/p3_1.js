export const MODULE_P3_1 = {
  id: 'p3_1',
  code: '§ 3.1',
  pages: '72–76',
  quizId: 'p3_1',
  title: {
    ru: '§ 3.1. Знакомство с Python и команда print()',
    kz: '§ 3.1. Python-мен танысу және print() командасы'
  },
  textbookRef: {
    ru: 'Учебник 6 класса РК (Р. А. Кадиркулов, Г. К. Нурмуханбетова), Раздел 3, § 3.1, с. 72–76',
    kz: '6-сынып ҚР оқулығы (Р. А. Кадиркулов, Г. К. Нурмуханбетова), 3-бөлім, § 3.1, 72–76 беттер'
  },

  lecture: [
    {
      type: 'text',
      title: {
        ru: '1. Первая команда Python — print()',
        kz: '1. Python-дағы алғашқы команда — print()'
      },
      body: {
        ru: `<p>В Python любая программа выполняется <strong>строго сверху вниз</strong>, по одной команде за раз. Чтобы вывести текст или число на экран, используют команду <code>print()</code>.</p>
             <p>Обычный текст (строку) обязательно берут в кавычки: двойные <code>"..."</code> или одинарные <code>'...'</code>. А числа и имена переменных пишут без кавычек.</p>
             <p><em>См. учебник § 3.1 (с. 72–74).</em></p>`,
        kz: `<p>Python тілінде кез келген бағдарлама <strong>жоғарыдан төмен қарай</strong>, кезекпен орындалады. Экранға мәтін немесе сан шығару үшін <code>print()</code> командасы қолданылады.</p>
             <p>Қарапайым мәтін (жол) міндетті түрде тырнақшаға алынады: <code>"..."</code> немесе <code>'...'</code>. Ал сандар мен айнымалы атаулары тырнақшасыз жазылады.</p>
             <p><em>Оқулықтың § 3.1 (72–74 б.) қараңыз.</em></p>`
      },
      sampleCode: `print("Salem, 6-klass!")\nprint(2027)\nprint("A =", 5 + 3)`,
      tryCode: `print("Salem, 6-klass!")\nprint(2027)\nprint("A =", 5 + 3)`
    },
    {
      type: 'bad_vs_good',
      title: {
        ru: '2. Как нельзя и как нужно писать код',
        kz: '2. Кодты қалай жазуға болмайды және қалай дұрыс'
      },
      intro: {
        ru: 'Четыре самые частые ошибки новичков в § 3.1. Нажми «Попробовать», чтобы увидеть живую ошибку Python в редакторе!',
        kz: '§ 3.1 тақырыбындағы ең жиі 4 қате. «Сынап көру» батырмасын басып, нақты қатені редакторда көр!'
      },
      pairs: [
        {
          badTitle: { ru: '❌ Нельзя: заглавная буква', kz: '❌ Болмайды: бас әріп' },
          badCode: 'Print("Salem")',
          goodTitle: { ru: '✅ Можно: строчные буквы', kz: '✅ Дұрыс: кіші әріп' },
          goodCode: 'print("Salem")',
          note: {
            ru: 'В Python команды чувствительны к регистру: Print() вызовет NameError.',
            kz: 'Python-да әріп регистрі маңызды: Print() NameError қатесін береді.'
          }
        },
        {
          badTitle: { ru: '❌ Нельзя: текст без кавычек', kz: '❌ Болмайды: тырнақшасыз мәтін' },
          badCode: 'print(Salem)',
          goodTitle: { ru: '✅ Можно: строка в кавычках', kz: '✅ Дұрыс: тырнақшадағы мәтін' },
          goodCode: 'print("Salem")',
          note: {
            ru: 'Без кавычек Python считает, что Salem — это переменная.',
            kz: 'Тырнақша болмаса, Python Salem дегенді айнымалы деп ойлайды.'
          }
        },
        {
          badTitle: { ru: '❌ Нельзя: типографские кавычки', kz: '❌ Болмайды: типографиялық тырнақша' },
          badCode: 'print(«Salem»)',
          goodTitle: { ru: '✅ Можно: прямые кавычки', kz: '✅ Дұрыс: тік тырнақша' },
          goodCode: 'print("Salem")',
          note: {
            ru: 'Кавычки ставим только в английской раскладке: " или \'.',
            kz: 'Тырнақша тек ағылшын пернелер тақтасында қойылады: " немесе \'.'
          }
        },
        {
          badTitle: { ru: '❌ Нельзя: незакрытая строка', kz: '❌ Болмайды: жабылмаған жол' },
          badCode: 'print("Salem)',
          goodTitle: { ru: '✅ Можно: парные кавычки и скобки', kz: '✅ Дұрыс: жұп тырнақша мен жақша' },
          goodCode: 'print("Salem")',
          note: {
            ru: 'Открыл кавычку и скобку — обязательно закрой обе.',
            kz: 'Ашылған тырнақша мен жақшаның екеуін де міндетті түрде жап.'
          }
        }
      ]
    },
    {
      type: 'scratch_bridge',
      title: {
        ru: '3. Мостик из Scratch в Python',
        kz: '3. Scratch-тен Python-ға көпір'
      },
      intro: {
        ru: 'Ты уже знаешь блоки Scratch из прошлых классов. В Python те же идеи записываются короткими текстовыми командами (с. 74–76):',
        kz: 'Алдыңғы сыныптардан Scratch блоктарын білесің. Python-да сол ойлар қысқа мәтіндік командалармен жазылады (74–76 б.):'
      },
      scratchBlocks: [
        { cls: 'scratch-looks', html: 'говорить <span class="scratch-input">текст</span>' },
        { cls: 'scratch-looks', html: 'говорить <span class="scratch-block scratch-operators" style="margin:0;padding:2px 8px;">объединить <span class="scratch-input">слово1</span> и <span class="scratch-input">слово2</span></span>' }
      ],
      pyLines: [
        { code: 'print(текст)', note: { ru: '# показать на экране', kz: '# экранға шығару' } },
        { code: 'часть1 + часть2', note: { ru: '# склеить строки (конкатенация)', kz: '# жолдарды біріктіру' } },
        { code: 'слово * 3', note: { ru: '# повторить строку 3 раза', kz: '# жолды 3 рет қайталау' } }
      ],
      note: {
        ru: 'В Scratch готового блока «повторить текст N раз» нет — в Python это делается простым знаком *!',
        kz: 'Scratch-те «мәтінді N рет қайталау» блогы жоқ — Python-да бұл * белгісімен орындалады!'
      }
    },
    {
      type: 'animation',
      animType: 'concat_repeat',
      title: {
        ru: '4. Как работают «+» и «*» со строками',
        kz: '4. Жолдармен «+» және «*» қалай жұмыс істейді'
      },
      steps: [
        {
          caption: {
            ru: 'Шаг 1. Создаём три коробки (переменные) с кусочками текста: a = "Kaz", b = "-", c = "Lab".',
            kz: '1-қадам. Мәтін бөліктері бар үш ұяшық құрамыз: a = "Kaz", b = "-", c = "Lab".'
          }
        },
        {
          caption: {
            ru: 'Шаг 2. Знак + склеивает строки вплотную, без пробелов: a + b + c → "Kaz-Lab".',
            kz: '2-қадам. + таңбасы жолдарды бос орынсыз біріктіреді: a + b + c → "Kaz-Lab".'
          }
        },
        {
          caption: {
            ru: 'Шаг 3. Чтобы повторить ВСЮ склейку, берём её в круглые скобки: (a + b + c).',
            kz: '3-қадам. БАРЛЫҚ біріктірілген жолды қайталау үшін оны жақшаға аламыз: (a + b + c).'
          }
        },
        {
          caption: {
            ru: 'Шаг 4. Умножение * 3 клонирует строку трижды: "Kaz-LabKaz-LabKaz-Lab".',
            kz: '4-қадам. * 3 көбейтуі жолды үш рет қайталайды: "Kaz-LabKaz-LabKaz-Lab".'
          }
        }
      ],
      tryCode: `a = "Kaz"\nb = "-"\nc = "Lab"\nprint((a + b + c) * 3)`
    },
    {
      type: 'animation',
      animType: 'priority_trap',
      title: {
        ru: '5. Ловушка со скобками (порядок действий)',
        kz: '5. Жақшадағы тұзақ (амалдар реті)'
      },
      steps: [
        {
          caption: {
            ru: 'В Python, как и на математике, умножение (*) сильнее сложения (+).',
            kz: 'Python-да, математикадағыдай, көбейту (*) қосудан (+) бұрын орындалады.'
          }
        },
        {
          caption: {
            ru: 'БЕЗ скобок: "A" + "B" * 3 сначала умножит "B" на 3 ("BBB"), и только потом приклеит "A" → "ABBB".',
            kz: 'ЖақшаСЫЗ: "A" + "B" * 3 алдымен "B"-ны 3-ке көбейтеді ("BBB"), содан кейін "A"-ны қосады → "ABBB".'
          }
        },
        {
          caption: {
            ru: 'СО скобками: ("A" + "B") * 3 сначала склеит "AB", а затем повторит 3 раза → "ABABAB"!',
            kz: 'ЖақшаМЕН: ("A" + "B") * 3 алдымен "AB" біріктіреді, содан кейін 3 рет қайталайды → "ABABAB"!'
          }
        }
      ],
      tryCode: `print("Bez skobok:", "A" + "B" * 3)\nprint("So skobkami:", ("A" + "B") * 3)`
    }
  ],

  quiz: {
    id: 'p3_1',
    title: {
      ru: 'Мини-тест § 3.1: «print() и строки»',
      kz: 'Мини-тест § 3.1: «print() және жолдар»'
    },
    desc: {
      ru: '4 быстрых вопроса для повторения. Можно пропустить без потери очков — отметка передастся учителю.',
      kz: 'Қайталауға арналған 4 жылдам сұрақ. Ұпай жоғалтпай өткізіп жіберуге болады — мұғалімге белгі түседі.'
    },
    questions: [
      {
        id: 'q1',
        q: {
          ru: '1. Какая команда выведет слово Salem без ошибки?',
          kz: '1. Қай команда Salem сөзін қатесіз шығарады?'
        },
        options: ['Print("Salem")', 'print("Salem")', "print('Salem)", 'print(Salem)'],
        correct: 1,
        explanation: {
          ru: 'Команда пишется с маленькой буквы print, а текст берётся в парные кавычки.',
          kz: 'Команда кіші әріппен print деп жазылады, ал мәтін жұп тырнақшаға алынады.'
        }
      },
      {
        id: 'q2',
        q: {
          ru: '2. Что выведет эта программа?',
          kz: '2. Бұл бағдарлама не шығарады?'
        },
        code: 'print("A" * 3)',
        options: ['A3', 'A * 3', 'AAA', 'TypeError'],
        correct: 2,
        explanation: {
          ru: 'Умножение строки на целое число повторяет строку без пробелов: "AAA".',
          kz: 'Жолды бүтін санға көбейту оны бос орынсыз қайталайды: "AAA".'
        }
      },
      {
        id: 'q3',
        q: {
          ru: '3. Какой будет вывод без круглых скобок вокруг сложения?',
          kz: '3. Қосудың сыртында жақша болмаса, нәтиже қандай болады?'
        },
        code: 'print("Hi" + "!" * 2)',
        options: ['Hi!Hi!', 'Hi!!', 'Hi!2', 'SyntaxError'],
        correct: 1,
        explanation: {
          ru: 'Умножение выполняется раньше сложения: сначала "!" * 2 → "!!", затем "Hi" + "!!" → "Hi!!".',
          kz: 'Көбейту қосудан бұрын орындалады: алдымен "!" * 2 → "!!", кейін "Hi" + "!!" → "Hi!!".'
        }
      },
      {
        id: 'q4',
        q: {
          ru: '4. Как исправить строку print("Py" + 6), чтобы Python не выдал TypeError?',
          kz: '4. Python TypeError бермеуі үшін print("Py" + 6) жолын қалай түзетеміз?'
        },
        options: ['Print("Py" + 6)', 'print("Py", 6)', 'print(Py + 6)', 'print("Py" * "6")'],
        correct: 1,
        explanation: {
          ru: 'В print() строку и число нельзя склеивать знаком +, но можно вывести вместе через запятую.',
          kz: 'print() ішінде жол мен санды + таңбасымен қосуға болмайды, бірақ үтір арқылы шығаруға болады.'
        }
      }
    ]
  },

  missions: [
    {
      id: 'p3_1_1',
      codeNum: '1.1',
      xp: 120,
      requiresInput: false,
      visualizerType: 'signal',
      visualizerTitle: { ru: 'Радиомаяк станции', kz: 'Станция радиомаягы' },
      visualizerTag: { ru: 'Эфир', kz: 'Эфир' },
      shortTitle: { ru: 'Первый сигнал', kz: 'Алғашқы сигнал' },
      title: { ru: 'Миссия 1.1: «Первый сигнал»', kz: 'Миссия 1.1: «Алғашқы сигнал»' },
      subtitle: {
        ru: '§ 3.1 (с. 75–76) · Конкатенация (+) и умножение строк (*)',
        kz: '§ 3.1 (75–76 б.) · Жолдарды біріктіру (+) және көбейту (*)'
      },
      story: {
        ru: 'Вы бортовой программист станции «Байконур-Орбита». В памяти передатчика записаны три фрагмента позывного: "Nur", "-" и "Sultan". Склейте их и отправьте в эфир 4 раза подряд.',
        kz: 'Сіз «Байқоңыр-Орбита» станциясының программисісіз. Таратқыш жадында үш бөлік сақталған: "Nur", "-" және "Sultan". Оларды біріктіріп, эфирге 4 рет қатар жіберіңіз.'
      },
      taskHtml: {
        ru: `<p>1. В шаблоне уже есть переменные <code>p1 = "Nur"</code>, <code>p2 = "-"</code> и <code>p3 = "Sultan"</code>.</p>
             <p>2. Соберите строку из них через <code>+</code> и выведите её <strong>4 раза подряд без пробелов</strong> с помощью <code>* 4</code>.</p>`,
        kz: `<p>1. Үлгіде <code>p1 = "Nur"</code>, <code>p2 = "-"</code> және <code>p3 = "Sultan"</code> айнымалылары дайын.</p>
             <p>2. Оларды <code>+</code> арқылы біріктіріп, <code>* 4</code> көмегімен <strong>бос орынсыз 4 рет қатар</strong> шығарыңыз.</p>`
      },
      exampleInput: { ru: 'Ввод не нужен', kz: 'Енгізу қажет емес' },
      exampleOutput: 'Nur-SultanNur-SultanNur-SultanNur-Sultan',
      defaultStdin: '',
      starterCode: `p1 = "Nur"\np2 = "-"\np3 = "Sultan"\n\n# Склейте p1, p2, p3 и выведите результат 4 раза подряд\n`,
      theoryHtml: {
        ru: `<p>Знак <code>+</code> склеивает строки: <code>p1 + p2 + p3</code>.</p>
             <p>Знак <code>*</code> повторяет строку нужное число раз. Обязательно возьмите склейку в скобки, иначе умножится только последняя переменная!</p>`,
        kz: `<p><code>+</code> белгісі жолдарды біріктіреді: <code>p1 + p2 + p3</code>.</p>
             <p><code>*</code> белгісі жолды бірнеше рет қайталайды. Біріктіруді міндетті түрде жақшаға алыңыз, әйтпесе тек соңғы айнымалы көбейтіледі!</p>`
      },
      scratchHtml: {
        ru: `<div class="scratch-grid">
               <div class="scratch-card">
                 <div class="scratch-block scratch-looks">говорить <span class="scratch-block scratch-operators" style="margin:0;padding:2px 8px;">объединить <span class="scratch-input">слово1</span> и <span class="scratch-input">слово2</span></span></div>
                 <div style="font-size:11.5px;color:#64748b">В Scratch нет готового блока «повторить строку N раз».</div>
               </div>
               <div class="scratch-py-card">
                 <div>print(текст) <span style="color:#94a3b8"># вывести</span></div>
                 <div>часть1 + часть2 <span style="color:#94a3b8"># склеить</span></div>
                 <div>слово * 3 <span style="color:#94a3b8"># повторить 3 раза</span></div>
               </div>
             </div>`,
        kz: `<div class="scratch-grid">
               <div class="scratch-card">
                 <div class="scratch-block scratch-looks">айту <span class="scratch-block scratch-operators" style="margin:0;padding:2px 8px;">біріктіру <span class="scratch-input">сөз1</span> және <span class="scratch-input">сөз2</span></span></div>
                 <div style="font-size:11.5px;color:#64748b">Scratch-те «жолды N рет қайталау» блогы жоқ.</div>
               </div>
               <div class="scratch-py-card">
                 <div>print(мәтін) <span style="color:#94a3b8"># шығару</span></div>
                 <div>бөлік1 + бөлік2 <span style="color:#94a3b8"># біріктіру</span></div>
                 <div>сөз * 3 <span style="color:#94a3b8"># 3 рет қайталау</span></div>
               </div>
             </div>`
      },
      hintHtml: {
        ru: `<p><strong>1.</strong> В шаблоне уже есть три переменные с частями текста.</p>
             <p><strong>2.</strong> Склейте их через <code>+</code> без лишних пробелов.</p>
             <p><strong>3.</strong> Умножение сильнее сложения: либо возьмите склейку в круглые скобки <code>(...)</code>, либо сохраните её в новую переменную.</p>
             <p><strong>4.</strong> Выведите результат через <code>print(...)</code> без кавычек вокруг имени переменной.</p>`,
        kz: `<p><strong>1.</strong> Үлгіде мәтіннің үш бөлігі бар айнымалылар дайын.</p>
             <p><strong>2.</strong> Оларды <code>+</code> арқылы бос орынсыз біріктіріңіз.</p>
             <p><strong>3.</strong> Көбейту қосудан бұрын орындалады: біріктіруді жақшаға <code>(...)</code> алыңыз не жаңа айнымалыға сақтаңыз.</p>
             <p><strong>4.</strong> Нәтижені <code>print(...)</code> арқылы айнымалы атын тырнақшаға алмай шығарыңыз.</p>`
      },
      rules: {
        forbidLiterals: [
          {
            value: 'nur-sultan',
            caseInsensitive: true,
            hardcode: true,
            msg: {
              ru: 'Не пишите "Nur-Sultan" готовой строкой — соберите его из переменных p1, p2 и p3.',
              kz: '"Nur-Sultan" жолын дайын күйде жазбаңыз — p1, p2, p3 айнымалыларынан құрастырыңыз.'
            }
          }
        ],
        mustUseOperators: [
          { op: '+', msg: { ru: 'Используйте сложение строк (+).', kz: 'Жолдарды біріктіруді (+) қолданыңыз.' } },
          { op: '*', msg: { ru: 'Используйте умножение строки на число (*).', kz: 'Жолды санға көбейтуді (*) қолданыңыз.' } }
        ],
        mustUseVars: [
          { name: 'p1', minCount: 2, msg: { ru: 'Используйте переменную p1 в выражении.', kz: 'Өрнекте p1 айнымалысын қолданыңыз.' } },
          { name: 'p2', minCount: 2, msg: { ru: 'Используйте переменную p2 в выражении.', kz: 'Өрнекте p2 айнымалысын қолданыңыз.' } },
          { name: 'p3', minCount: 2, msg: { ru: 'Используйте переменную p3 в выражении.', kz: 'Өрнекте p3 айнымалысын қолданыңыз.' } }
        ]
      },
      tests: [
        { input: '', expected: 'Nur-SultanNur-SultanNur-SultanNur-Sultan' }
      ]
    },
    {
      id: 'p3_1_2',
      codeNum: '1.2',
      xp: 130,
      requiresInput: false,
      visualizerType: 'radar',
      visualizerTitle: { ru: 'Неоновый радар', kz: 'Неон радар' },
      visualizerTag: { ru: 'Графика', kz: 'Графика' },
      shortTitle: { ru: 'Графический радар', kz: 'Графикалық радар' },
      title: { ru: 'Миссия 1.2: «Графический радар»', kz: 'Миссия 1.2: «Графикалық радар»' },
      subtitle: {
        ru: '§ 3.1 (с. 76) · Умножение строк для псевдографики',
        kz: '§ 3.1 (76 б.) · Псевдографика үшін жолдарды көбейту'
      },
      story: {
        ru: 'Для проверки дисплея локатора нужно вывести световую шкалу из звёздочек в виде лесенки из 4 уровней.',
        kz: 'Локатор дисплейін тексеру үшін жұлдызшалардан 4 деңгейлі баспалдақ шығарыңыз.'
      },
      taskHtml: {
        ru: `<p>Выведите 4 строки со звёздочками <code>*</code> (1, 2, 3 и 4 символа), используя в каждом <code>print()</code> умножение строки <code>"*" * k</code>.</p>`,
        kz: `<p>Әр <code>print()</code> ішінде <code>"*" * k</code> көбейтуін қолданып, жұлдызшалардан 4 жол (1, 2, 3, 4 таңба) шығарыңыз.</p>`
      },
      exampleInput: { ru: 'Ввод не нужен', kz: 'Енгізу қажет емес' },
      exampleOutput: '*\n**\n***\n****',
      defaultStdin: '',
      starterCode: `# Выведите лесенку из 4 строк с помощью умножения "*" * k\nprint("*" * 1)\nprint("*" * 2)\n`,
      theoryHtml: {
        ru: `<p>Каждый вызов <code>print()</code> сам начинает новую строку. Выражение <code>"*" * 3</code> создаёт три звёздочки подряд.</p>`,
        kz: `<p>Әр <code>print()</code> жаңа жолдан бастайды. <code>"*" * 3</code> өрнегі үш жұлдызша жасайды.</p>`
      },
      scratchHtml: {
        ru: `<div class="scratch-grid">
               <div class="scratch-card">
                 <div class="scratch-block scratch-looks">говорить <span class="scratch-input">строка 1</span></div>
                 <div class="scratch-block scratch-looks">говорить <span class="scratch-input">строка 2</span></div>
               </div>
               <div class="scratch-py-card">
                 <div>print("#" * 2) <span style="color:#94a3b8"># ##</span></div>
                 <div>print("#" * 5) <span style="color:#94a3b8"># #####</span></div>
               </div>
             </div>`,
        kz: `<div class="scratch-grid">
               <div class="scratch-card">
                 <div class="scratch-block scratch-looks">айту <span class="scratch-input">1-жол</span></div>
                 <div class="scratch-block scratch-looks">айту <span class="scratch-input">2-жол</span></div>
               </div>
               <div class="scratch-py-card">
                 <div>print("#" * 2) <span style="color:#94a3b8"># ##</span></div>
                 <div>print("#" * 5) <span style="color:#94a3b8"># #####</span></div>
               </div>
             </div>`
      },
      hintHtml: {
        ru: `<p><strong>1.</strong> Команды выполняются сверху вниз — сколько <code>print()</code>, столько строк.</p>
             <p><strong>2.</strong> Посмотрите на готовые строки в шаблоне и продлите ряд множителей до нужной высоты.</p>
             <p><strong>3.</strong> Все команды пишите с самого левого края без пробелов в начале.</p>`,
        kz: `<p><strong>1.</strong> Командалар жоғарыдан төмен орындалады — қанша <code>print()</code>, сонша жол.</p>
             <p><strong>2.</strong> Үлгідегі дайын жолдарға қарап, көбейткіштер қатарын жалғастырыңыз.</p>
             <p><strong>3.</strong> Барлық командаларды сол жақ шетінен бос орынсыз жазыңыз.</p>`
      },
      rules: {
        forbidLiterals: [
          {
            value: '***',
            hardcode: true,
            msg: {
              ru: 'Не пишите "***" и "****" вручную — используйте умножение "*" * 3 и "*" * 4.',
              kz: '"***" және "****" қолмен жазбаңыз — "*" * 3 және "*" * 4 көбейтуін қолданыңыз.'
            }
          }
        ],
        mustUseOperators: [
          { op: '*', msg: { ru: 'Используйте умножение строки (*).', kz: 'Жолды көбейтуді (*) қолданыңыз.' } }
        ]
      },
      tests: [
        { input: '', expected: '*\n**\n***\n****' }
      ]
    }
  ],

  sandboxPresets: [
    {
      key: 'greet',
      label: { ru: 'Строки', kz: 'Жолдар' },
      code: `city = "Astana"\nprint("Salem,", city)\nprint("=" * 15)`,
      stdin: ''
    },
    {
      key: 'steps',
      label: { ru: 'Шаг памяти', kz: 'Жад қадамы' },
      code: `a = 4\nb = 12\na = a + b\nprint("Result:", a)`,
      stdin: ''
    },
    {
      key: 'bug',
      label: { ru: 'Пример ошибки', kz: 'Қате үлгісі' },
      code: `Print("Salem")`,
      stdin: ''
    }
  ]
};
