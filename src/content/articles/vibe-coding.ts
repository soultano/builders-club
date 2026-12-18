import type { KnowledgeArticle } from "./types";

export const article: KnowledgeArticle = {
  slug: "vibe-coding",
  publishedAt: "2026-12-19",
  readingMinutes: 5,
  keywords: [
    "вайб-кодинг",
    "что такое вайб-кодинг",
    "вайб кодинг",
    "vibe coding",
    "what is vibe coding",
    "vibe-coding nima",
    "vibe coding karpathy",
    "вайбкодинг claude",
    "vibe coding xavfsizlik",
    "программирование с ИИ",
  ],

  ru: {
    title: "Что такое вайб-кодинг и где он ломается",
    metaTitle: "Что такое вайб-кодинг (vibe coding)",
    description:
      "Вайб-кодинг — разработка, где код пишет ИИ по описанию на обычном языке. Откуда термин, чем отличается от классики, где ломается и как сделать его надёжным.",
    excerpt:
      "Вайб-кодинг — способ делать программы, описывая их словами, а не набирая код. Объясняем, где он хорош, где опасен и как мы совмещаем его скорость с проверкой.",
    body: [
      {
        type: "p",
        text: "Вайб-кодинг (vibe coding) — это способ разработки, при котором человек описывает словами, что хочет получить, а код пишет ИИ. Человек почти не читает этот код: смотрит на результат, говорит, что поправить, и так по кругу. Термин придумал Андрей Карпатый, один из основателей OpenAI и бывший директор по AI в Tesla, в феврале 2025 года. Он описал это как режим, в котором ты «отдаёшься вайбу» и забываешь, что код вообще существует.",
      },
      {
        type: "p",
        text: "Карпатый писал о выходных проектах, которые не жалко выбросить. Но слово быстро ушло дальше, и сейчас вайб-кодингом называют почти любую разработку с помощью ИИ. Это путаница, и из-за неё одни переоценивают метод, а другие его зря ругают.",
      },
      {
        type: "p",
        text: "Полезно различать две вещи. Вайб-кодинг в узком смысле — когда код не читают совсем. Разработка с ИИ-агентом — когда код тоже пишет модель, но человек задаёт архитектуру, смотрит изменения и отвечает за результат. Снаружи они похожи, а по надёжности отличаются сильно.",
      },
      { type: "h2", text: "Чем вайб-кодинг отличается от классической разработки" },
      {
        type: "p",
        text: "В классической разработке программист пишет и читает каждую строку. Он понимает, почему код устроен именно так, и отвечает за него. В вайб-кодинге человек работает с результатом: открыл страницу, нажал кнопку, увидел ошибку, описал её модели.",
      },
      {
        type: "ul",
        items: [
          "Вход: вместо синтаксиса языка — обычная речь, иногда голосом.",
          "Скорость: первая рабочая версия появляется за минуты или часы.",
          "Контроль: человек проверяет поведение программы, а не её устройство.",
          "Ошибки: их не ищут в коде, а просто показывают модели текст ошибки.",
        ],
      },
      { type: "h2", text: "Где вайб-кодинг работает хорошо" },
      {
        type: "p",
        text: "Есть задачи, для которых этот режим подходит почти идеально. Общее у них одно: цена ошибки низкая, а скорость важна.",
      },
      {
        type: "ul",
        items: [
          "Прототипы, чтобы показать идею инвестору, клиенту или команде.",
          "Внутренние инструменты: скрипт для выгрузки данных, простая админка, конвертер файлов.",
          "Проверка гипотез: сделать лендинг и посмотреть, будут ли заявки.",
          "Личные проекты и обучение, когда интересно попробовать, а не построить систему на годы.",
        ],
      },
      { type: "h2", text: "Где он ломается" },
      {
        type: "p",
        text: "Проблемы начинаются, когда код из режима «попробовать» попадает к реальным пользователям, деньгам и данным.",
      },
      {
        type: "ul",
        items: [
          "Безопасность. Модель может оставить ключ API прямо в коде, забыть проверку прав доступа или собрать SQL-запрос из пользовательского ввода. Если код никто не читает, это никто не заметит.",
          "Поддержка. Через месяц проект разрастается, и ни человек, ни модель уже не держат в голове, как он устроен. Каждая правка ломает что-то в другом месте.",
          "Зависимости. ИИ охотно добавляет библиотеки, иногда устаревшие или лишние.",
          "Скрытые ошибки. Программа работает в простом сценарии и падает на краевых случаях: пустое поле, медленный интернет, два одновременных платежа.",
        ],
      },
      { type: "h2", text: "Как мы совмещаем скорость и надёжность" },
      {
        type: "p",
        text: "Мы в BUILDERS CLUB пишем практически весь код через Claude Code, но не называем это чистым вайб-кодингом. Скорость оставляем, а слепую веру убираем. В наших проектах это выглядит так:",
      },
      {
        type: "ol",
        items: [
          "Перед стартом пишем короткий бриф: что делаем, для кого, что считается готовым.",
          "Агент работает в git-репозитории, каждое изменение — отдельный коммит, который можно откатить.",
          "Агент сам запускает типизацию, линтер, тесты и сборку перед тем, как сказать «готово».",
          "Отдельная сессия агента делает ревью изменений: ищет баги, утечки ключей, лишние зависимости.",
          "Человек вручную проверяет то, что касается денег, персональных данных и прав доступа.",
          "Секреты хранятся в переменных окружения, а не в коде, и это правило записано в инструкции агента.",
        ],
      },
      {
        type: "p",
        text: "Получается быстро, как в вайб-кодинге, но с понятной историей изменений и проверками. Код при этом остаётся читаемым, потому что мы требуем от агента придерживаться структуры проекта.",
      },
      {
        type: "p",
        text: "Ещё одно правило: если проект живёт дольше пары недель, мы просим агента вести короткую документацию — как запустить, где лежат настройки, какие решения приняты и почему. Это помогает и людям, и следующим сессиям агента, которые начинают работу без памяти о прошлых.",
      },
      {
        type: "quote",
        text: "Вайб-кодинг хорош для старта. Для продукта, которым пользуются люди, к нему нужно добавить ревью, тесты и человека, который отвечает за результат.",
      },
      { type: "h2", text: "Обсудить проект" },
      {
        type: "p",
        text: "Если у вас есть прототип, собранный на вайбе, и вы хотите довести его до рабочего продукта, или идея, которую нужно быстро проверить, напишите BUILDERS CLUB. Посмотрим, что уже есть, и честно скажем, что можно оставить, а что лучше переделать.",
      },
    ],
  },

  uz: {
    title: "Vibe-coding nima va u qayerda buziladi",
    metaTitle: "Vibe-coding nima — oddiy tilda tushuntirish",
    description:
      "Vibe-coding — kodni AI oddiy tildagi tavsif bo‘yicha yozadigan dasturlash usuli. Atama qayerdan chiqdi, qayerda yaxshi ishlaydi va qayerda xavfli bo‘ladi.",
    excerpt:
      "Vibe-coding — dasturni kod yozib emas, so‘z bilan tushuntirib yaratish usuli. Qayerda foydali, qayerda xavfli va biz uni tekshiruv bilan qanday birlashtiramiz.",
    body: [
      {
        type: "p",
        text: "Vibe-coding (vayb-koding) — bu dasturlash usuli: odam nima olmoqchi ekanini so‘z bilan aytadi, kodni esa AI yozadi. Odam bu kodni deyarli o‘qimaydi: natijaga qaraydi, nimani tuzatish kerakligini aytadi va yana shunday davom etadi. Atamani 2025-yil fevralida OpenAI asoschilaridan biri va Tesla’ning sobiq AI direktori Andrej Karpatiy o‘ylab topgan. U buni «vaybga berilib», kod borligini ham unutib qo‘yadigan holat deb ta’riflagan.",
      },
      {
        type: "p",
        text: "Karpatiy dam olish kunlari qilinadigan, tashlab yuborsa ham achinmaydigan loyihalar haqida yozgan edi. Lekin so‘z tez tarqaldi va hozir AI yordamidagi deyarli har qanday dasturlashni vibe-coding deyishadi. Bu chalkashlik tufayli kimdir usulni haddan tashqari maqtaydi, kimdir esa bekorga yomonlaydi.",
      },
      {
        type: "p",
        text: "Ikki narsani farqlash foydali. Tor ma’nodagi vibe-coding — kod umuman o‘qilmaydigan holat. AI-agent bilan dasturlash — kodni yana model yozadi, lekin arxitekturani odam belgilaydi, o‘zgarishlarni ko‘radi va natijaga javob beradi. Tashqaridan ular o‘xshash, ishonchlilik jihatidan esa juda farq qiladi.",
      },
      { type: "h2", text: "Vibe-coding klassik dasturlashdan nimasi bilan farq qiladi" },
      {
        type: "p",
        text: "Klassik dasturlashda dasturchi har bir qatorni yozadi va o‘qiydi. U kod nega aynan shunday ekanini tushunadi va unga javob beradi. Vibe-coding’da odam natija bilan ishlaydi: sahifani ochdi, tugmani bosdi, xatoni ko‘rdi va modelga aytdi.",
      },
      {
        type: "ul",
        items: [
          "Kirish: dasturlash tili sintaksisi o‘rniga oddiy gap, ba’zan ovoz bilan.",
          "Tezlik: birinchi ishlaydigan versiya bir necha daqiqa yoki soatda chiqadi.",
          "Nazorat: odam dasturning ichki tuzilishini emas, xatti-harakatini tekshiradi.",
          "Xatolar: ularni kod ichidan qidirmaydi, xato matnini modelga ko‘rsatadi.",
        ],
      },
      { type: "h2", text: "Vibe-coding qayerda yaxshi ishlaydi" },
      {
        type: "p",
        text: "Bu usul ayniqsa xato qilish arzon va tezlik muhim bo‘lgan joylarda qo‘l keladi.",
      },
      {
        type: "ul",
        items: [
          "Prototiplar: g‘oyani investor, mijoz yoki jamoaga ko‘rsatish uchun.",
          "Ichki vositalar: ma’lumot yuklab olish skripti, oddiy admin panel, fayl konvertori.",
          "Gipotezani tekshirish: landing qilib, ariza keladimi-yo‘qmi ko‘rish.",
          "Shaxsiy loyihalar va o‘rganish, yillarga mo‘ljallangan tizim kerak bo‘lmaganda.",
        ],
      },
      { type: "h2", text: "U qayerda buziladi" },
      {
        type: "p",
        text: "Muammolar «sinab ko‘rish» rejimidagi kod haqiqiy foydalanuvchilar, pul va ma’lumotlarga yetib borganda boshlanadi.",
      },
      {
        type: "ul",
        items: [
          "Xavfsizlik. Model API kalitini to‘g‘ridan-to‘g‘ri kodda qoldirishi, ruxsatlarni tekshirishni unutishi yoki SQL so‘rovni foydalanuvchi kiritgan matndan yig‘ishi mumkin. Kodni hech kim o‘qimasa, buni hech kim sezmaydi.",
          "Qo‘llab-quvvatlash. Bir oydan keyin loyiha kattalashadi va na odam, na model uning qanday tuzilganini eslaydi. Har bir tuzatish boshqa joyni buzadi.",
          "Kutubxonalar. AI kutubxonalarni bajonidil qo‘shadi, ba’zan eskirgan yoki keraksizlarini.",
          "Yashirin xatolar. Dastur oddiy holatda ishlaydi, lekin chekka holatlarda yiqiladi: bo‘sh maydon, sekin internet, bir vaqtda ikkita to‘lov.",
        ],
      },
      { type: "h2", text: "Biz tezlik va ishonchlilikni qanday birlashtiramiz" },
      {
        type: "p",
        text: "BUILDERS CLUB’da deyarli butun kodni Claude Code orqali yozamiz, lekin buni sof vibe-coding demaymiz. Tezlikni qoldiramiz, ko‘r-ko‘rona ishonchni olib tashlaymiz. Loyihalarimizda bu shunday ko‘rinadi:",
      },
      {
        type: "ol",
        items: [
          "Boshlashdan oldin qisqa brif yozamiz: nima qilyapmiz, kim uchun, «tayyor» nimani anglatadi.",
          "Agent git-repozitoriyada ishlaydi, har bir o‘zgarish alohida commit, uni orqaga qaytarish mumkin.",
          "Agent «tayyor» deyishdan oldin tiplarni tekshirish, linter, testlar va build’ni o‘zi ishga tushiradi.",
          "Agentning alohida sessiyasi o‘zgarishlarni review qiladi: bag, kalit sizib chiqishi, ortiqcha kutubxonalarni qidiradi.",
          "Pul, shaxsiy ma’lumotlar va kirish huquqlariga tegishli joylarni odam qo‘lda tekshiradi.",
          "Maxfiy kalitlar kodda emas, muhit o‘zgaruvchilarida saqlanadi va bu qoida agent yo‘riqnomasida yozilgan.",
        ],
      },
      {
        type: "p",
        text: "Natijada vibe-coding kabi tez, lekin o‘zgarishlar tarixi va tekshiruvlari aniq bo‘ladi. Kod ham o‘qiladigan bo‘lib qoladi, chunki agentdan loyiha tuzilishiga rioya qilishni talab qilamiz.",
      },
      {
        type: "p",
        text: "Yana bitta qoida: loyiha ikki haftadan ko‘proq yashasa, agentdan qisqa hujjat yuritishni so‘raymiz. Unda loyihani qanday ishga tushirish, sozlamalar qayerda turgani, qanday qarorlar qabul qilingani va nima uchun ekani yoziladi. Bu odamlarga ham, oldingi ishni eslamay boshlaydigan keyingi agent sessiyalariga ham yordam beradi.",
      },
      {
        type: "quote",
        text: "Vibe-coding boshlash uchun yaxshi. Odamlar foydalanadigan mahsulot uchun esa unga review, testlar va natijaga javob beradigan odam qo‘shilishi kerak.",
      },
      { type: "h2", text: "Loyihani muhokama qilish" },
      {
        type: "p",
        text: "Agar sizda vibe-coding bilan yig‘ilgan prototip bo‘lsa va uni ishlaydigan mahsulotga aylantirmoqchi bo‘lsangiz yoki tez tekshirish kerak bo‘lgan g‘oya bo‘lsa, BUILDERS CLUB’ga yozing. Bor narsani ko‘rib chiqamiz va nimani qoldirish, nimani qayta qilish yaxshiroq ekanini ochiq aytamiz. Ba’zan prototipni tozalash yetarli bo‘ladi, ba’zan esa uni noldan, lekin to‘g‘ri tuzilma bilan qayta yozish tezroq chiqadi.",
      },
    ],
  },

  en: {
    title: "What Is Vibe Coding and Where It Breaks",
    metaTitle: "What Is Vibe Coding? Meaning, Limits, Practice",
    description:
      "Vibe coding means building software by describing it in plain language while AI writes the code. Where the term came from, where it works and where it breaks.",
    excerpt:
      "Vibe coding is building software by describing it instead of typing it. Where it shines, where it gets risky, and how we pair its speed with review and tests.",
    body: [
      {
        type: "p",
        text: "Vibe coding is a way of building software where you describe what you want in plain language and an AI model writes the code. You barely read that code: you look at the result, say what to change, and repeat. Andrej Karpathy, an OpenAI co-founder and former head of AI at Tesla, coined the term in February 2025. He described it as fully giving in to the vibes and forgetting that the code even exists.",
      },
      {
        type: "p",
        text: "Karpathy was talking about throwaway weekend projects. The word spread fast, though, and now people use it for almost any AI-assisted development. That blur is why some people oversell the approach and others dismiss it unfairly.",
      },
      { type: "h2", text: "How it differs from classic programming" },
      {
        type: "p",
        text: "In classic development a programmer writes and reads every line, understands why it is structured that way, and owns it. In vibe coding you work with behavior: open the page, click the button, see the error, paste it back to the model.",
      },
      {
        type: "ul",
        items: [
          "Input: everyday language instead of syntax, sometimes by voice.",
          "Speed: a first working version in minutes or hours.",
          "Control: you check what the program does, not how it is built.",
          "Debugging: you do not hunt through code, you hand the error message to the model.",
        ],
      },
      { type: "h2", text: "Where vibe coding works well" },
      {
        type: "p",
        text: "It fits tasks where mistakes are cheap and speed matters.",
      },
      {
        type: "ul",
        items: [
          "Prototypes to show an idea to an investor, a client or your team.",
          "Internal tools: a data export script, a simple admin page, a file converter.",
          "Testing a hypothesis: ship a landing page and see if anyone signs up.",
          "Personal projects and learning, when you want to try something rather than build a system for years.",
        ],
      },
      { type: "h2", text: "Where it breaks" },
      {
        type: "p",
        text: "Trouble starts when code written in try-it mode reaches real users, real money and real data.",
      },
      {
        type: "ul",
        items: [
          "Security. The model may hardcode an API key, skip an authorization check or build a SQL query from user input. If nobody reads the code, nobody notices.",
          "Maintainability. A month later the project has grown and neither you nor the model remembers how it fits together. Every fix breaks something else.",
          "Dependencies. AI adds libraries freely, sometimes outdated or unnecessary ones.",
          "Hidden bugs. The happy path works, edge cases fail: an empty field, a slow connection, two payments at the same moment.",
        ],
      },
      { type: "h2", text: "How we keep the speed and add reliability" },
      {
        type: "p",
        text: "At BUILDERS CLUB nearly all of our code is written through Claude Code, but we would not call it pure vibe coding. We keep the speed and drop the blind trust. In our projects it looks like this:",
      },
      {
        type: "ol",
        items: [
          "Before starting we write a short brief: what we are building, for whom, and what done means.",
          "The agent works in a git repository and every change is a separate commit that can be reverted.",
          "The agent runs type checks, the linter, tests and the build before calling anything done.",
          "A separate agent session reviews the diff for bugs, leaked secrets and needless dependencies.",
          "A human manually checks anything that touches money, personal data or access rights.",
          "Secrets live in environment variables, never in code, and that rule is written into the agent's instructions.",
        ],
      },
      {
        type: "p",
        text: "The result moves as fast as vibe coding but has a clear change history and real checks. The code stays readable too, because we ask the agent to follow the project structure.",
      },
      {
        type: "quote",
        text: "Vibe coding is a good way to start. A product people rely on also needs review, tests and a person who is accountable for the result.",
      },
      { type: "h2", text: "Talk to us" },
      {
        type: "p",
        text: "If you have a prototype built on vibes and want to turn it into a working product, or an idea you need to test quickly, write to BUILDERS CLUB. We will look at what you have and tell you plainly what can stay and what should be rebuilt.",
      },
    ],
  },
};
