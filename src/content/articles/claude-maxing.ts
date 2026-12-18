import type { KnowledgeArticle } from "./types";

export const article: KnowledgeArticle = {
  slug: "claude-maxing",
  publishedAt: "2026-12-19",
  readingMinutes: 5,
  keywords: [
    "claude maxing",
    "клод максинг",
    "claude-максинг",
    "что такое claude maxing",
    "claude maxing nima",
    "claude max подписка",
    "claude code",
    "claude code агенты параллельно",
    "claude max obuna",
    "claude skills mcp",
  ],

  ru: {
    title: "Что такое Claude-максинг и как маленькая команда работает как большая",
    metaTitle: "Что такое Claude-максинг (claude maxing)",
    description:
      "Claude-максинг: как выжать максимум из Claude. Подписка Max, Claude Code, несколько агентов параллельно, skills и MCP, долгие задачи. Опыт BUILDERS CLUB.",
    excerpt:
      "Claude-максинг — это привычка загружать Claude работой по максимуму: подписка Max, Claude Code, параллельные агенты, skills и MCP. Рассказываем, как это устроено у нас.",
    body: [
      {
        type: "p",
        text: "Claude-максинг (claude maxing, «клод максинг») — это практика, при которой команда выжимает из Claude максимум: берёт подписку Max с высокими лимитами, работает через Claude Code, запускает несколько агентов параллельно, подключает skills и MCP-серверы и отдаёт модели длинные задачи, которые она выполняет сама, без постоянного присмотра. Цель простая: чтобы два-три человека выдавали объём работы, для которого раньше нужен был отдел.",
      },
      {
        type: "p",
        text: "Термин пришёл из англоязычных сообществ разработчиков. Строгого определения у него нет, но смысл везде одинаковый: Claude используется как рабочая сила, а не как чат для редких вопросов. Мы в BUILDERS CLUB работаем именно так, поэтому расскажем, из чего это состоит на практике.",
      },
      { type: "h2", text: "Из чего состоит Claude-максинг" },
      {
        type: "p",
        text: "Это набор привычек и инструментов. Каждый по отдельности знаком многим, эффект появляется, когда они работают вместе.",
      },
      {
        type: "ul",
        items: [
          "Подписка Max. У неё заметно выше лимиты, чем у Pro, и она покрывает работу в Claude Code. Если агенты работают весь день, лимиты базового тарифа заканчиваются быстро.",
          "Claude Code. Агент в терминале, который читает проект, пишет код, запускает команды и тесты, делает коммиты. Он работает с реальными файлами, а не с кусками кода, вставленными в чат.",
          "Параллельные агенты. Несколько сессий Claude Code одновременно, каждая со своей задачей, часто в отдельных git worktree, чтобы не мешать друг другу.",
          "Skills. Папки с инструкциями и скриптами под конкретную работу: как мы оформляем лендинги, как пишем тексты, как готовим отчёт по рекламе. Агент подгружает нужный skill сам.",
          "MCP (Model Context Protocol). Открытый протокол, через который агент получает доступ к внешним сервисам: базе данных, хостингу, рекламному кабинету, документам.",
          "Длинные автономные задачи. Агенту дают цель и критерии готовности, и он работает час или больше: пишет, проверяет, исправляет.",
        ],
      },
      { type: "h2", text: "Как выглядит рабочий день" },
      {
        type: "p",
        text: "Утром человек раскладывает задачи. В одном терминале агент доделывает функцию в Telegram-боте. Во втором другой агент готовит черновик лендинга по брифу. Третий собирает отчёт по рекламным кампаниям за вчера. Человек переключается между ними, отвечает на вопросы агентов, смотрит результаты и принимает решения.",
      },
      {
        type: "p",
        text: "Важная деталь: агент сам проверяет свою работу. В наших проектах мы просим его запускать тесты, линтер и сборку перед тем, как сказать «готово». Так человек тратит время на смысл, а не на поиск опечаток.",
      },
      { type: "h2", text: "Почему маленькая команда получает выход большой" },
      {
        type: "p",
        text: "В обычной команде время уходит на передачу задач: дизайнер ждёт копирайтера, разработчик ждёт дизайнера, тестировщик ждёт разработчика. Когда большую часть исполнения делают агенты, ожидание сокращается. Человек формулирует задачу, агент делает первую версию за минуты, человек правит направление.",
      },
      {
        type: "p",
        text: "Второй фактор — параллельность. Один человек физически не пишет три вещи одновременно, а следить за тремя агентами вполне может. Узким местом становится не скорость набора кода, а скорость принятия решений и проверки.",
      },
      { type: "h2", text: "Где Claude-максинг не работает" },
      {
        type: "p",
        text: "Есть честные ограничения, о которых стоит знать заранее.",
      },
      {
        type: "ul",
        items: [
          "Размытая задача даёт размытый результат. Если вы сами не знаете, что хотите, десять агентов не помогут.",
          "Агентов нужно проверять. Модель может уверенно ошибиться, поэтому ревью, тесты и ручная проверка важных мест остаются обязательными.",
          "Лимиты конечны. Даже на Max при очень плотной работе можно упереться в ограничения, поэтому задачи стоит планировать.",
          "Доступы — это риск. Агенту с доступом к продакшену или деньгам нужны чёткие правила и подтверждение человека на опасных шагах.",
        ],
      },
      { type: "h2", text: "С чего начать, если хочется попробовать" },
      {
        type: "ol",
        items: [
          "Поставьте Claude Code и дайте ему одну реальную задачу в своём проекте, а не учебный пример.",
          "Опишите правила проекта в файле CLAUDE.md: стек, команды сборки и тестов, что нельзя трогать.",
          "Когда одна сессия работает уверенно, запустите вторую на независимой задаче.",
          "Повторяющиеся инструкции вынесите в skill, чтобы не писать их каждый раз.",
          "Подключите через MCP один-два сервиса, с которыми вы работаете каждый день.",
        ],
      },
      {
        type: "quote",
        text: "Claude-максинг — это скорее про дисциплину, чем про количество окон в терминале: ясная задача, проверка результата и человек, который принимает решения.",
      },
      { type: "h2", text: "Работа с BUILDERS CLUB" },
      {
        type: "p",
        text: "Мы небольшая команда из Ташкента и делаем всю работу через AI-агентов: сайты, Telegram-ботов, автоматизацию, рекламу. Если хотите запустить проект в таком формате или понять, как встроить агентов в свою команду, напишите нам. Расскажем, что получится сделать именно в вашем случае и что лучше оставить людям.",
      },
    ],
  },

  uz: {
    title: "Claude-maxing nima va kichik jamoa qanday qilib kattadek ishlaydi",
    metaTitle: "Claude maxing nima — oddiy tilda tushuntirish",
    description:
      "Claude maxing nima: Claude’dan maksimal foydalanish. Max obuna, Claude Code, parallel ishlaydigan agentlar, skills va MCP. BUILDERS CLUB tajribasi asosida.",
    excerpt:
      "Claude-maxing — Claude’ni ishga to‘liq yuklash odati: Max obuna, Claude Code, parallel agentlar, skills va MCP. Bizda bu qanday ishlashini aytib beramiz.",
    body: [
      {
        type: "p",
        text: "Claude-maxing (claude maxing) — bu jamoa Claude’dan maksimal darajada foydalanadigan ish uslubi: limitlari yuqori Max obunani oladi, Claude Code orqali ishlaydi, bir vaqtda bir nechta agentni ishga tushiradi, skills va MCP serverlarni ulaydi va modelga uzoq vazifalarni beradi. Model ularni har daqiqada nazorat qilinmasdan o‘zi bajaradi. Maqsad oddiy: ikki-uch kishi ilgari butun bo‘lim qiladigan hajmdagi ishni qilsin.",
      },
      {
        type: "p",
        text: "Atama ingliz tilidagi dasturchilar hamjamiyatidan kelgan. Uning qat’iy ta’rifi yo‘q, lekin ma’nosi hamma joyda bir xil: Claude vaqti-vaqti bilan savol beriladigan chat emas, ishchi kuch sifatida ishlatiladi. BUILDERS CLUB’da biz aynan shunday ishlaymiz, shuning uchun amalda bu nimalardan iboratligini aytib beramiz.",
      },
      { type: "h2", text: "Claude-maxing nimalardan iborat" },
      {
        type: "p",
        text: "Bu vositalar va odatlar to‘plami. Ularning har birini ko‘pchilik alohida biladi. Natija esa ular birga ishlaganda paydo bo‘ladi.",
      },
      {
        type: "ul",
        items: [
          "Max obuna. Limitlari Pro’ga qaraganda ancha yuqori va Claude Code’dagi ishni ham qamraydi. Agentlar kun bo‘yi ishlasa, oddiy tarif limiti tez tugaydi.",
          "Claude Code. Terminaldagi agent: loyihani o‘qiydi, kod yozadi, buyruq va testlarni ishga tushiradi, commit qiladi. U chatga tashlangan kod bo‘laklari bilan emas, haqiqiy fayllar bilan ishlaydi.",
          "Parallel agentlar. Bir vaqtda bir nechta Claude Code sessiyasi, har birida alohida vazifa. Ko‘pincha bir-biriga xalaqit bermasligi uchun alohida git worktree’da.",
          "Skills. Muayyan ish uchun yo‘riqnoma va skriptlar papkasi: landingni qanday qilamiz, matnni qanday yozamiz, reklama hisobotini qanday tayyorlaymiz. Agent keraklisini o‘zi yuklaydi.",
          "MCP (Model Context Protocol). Ochiq protokol. U orqali agent tashqi servislarga kiradi: ma’lumotlar bazasi, hosting, reklama kabineti, hujjatlar.",
          "Uzoq avtonom vazifalar. Agentga maqsad va «tayyor» mezonlari beriladi, u bir soat va undan ko‘p ishlaydi: yozadi, tekshiradi, tuzatadi.",
        ],
      },
      { type: "h2", text: "Ish kuni qanday o‘tadi" },
      {
        type: "p",
        text: "Ertalab odam vazifalarni taqsimlaydi. Bitta terminalda agent Telegram-botdagi funksiyani tugatyapti. Ikkinchisida boshqa agent brif bo‘yicha landing qoralamasini tayyorlayapti. Uchinchisi kechagi reklama kampaniyalari bo‘yicha hisobot yig‘yapti. Odam ular orasida almashib turadi, agentlarning savollariga javob beradi, natijani ko‘radi va qaror qabul qiladi.",
      },
      {
        type: "p",
        text: "Muhim jihat: agent o‘z ishini o‘zi tekshiradi. Loyihalarimizda «tayyor» deyishdan oldin testlar, linter va build’ni ishga tushirishini so‘raymiz. Shunda odam vaqtini xato qidirishga emas, mazmunga sarflaydi.",
      },
      { type: "h2", text: "Nega kichik jamoa katta jamoa natijasini beradi" },
      {
        type: "p",
        text: "Oddiy jamoada vaqt vazifani bir-biriga uzatishga ketadi: dizayner kopirayterni kutadi, dasturchi dizaynerni, testchi dasturchini. Bajarishning katta qismini agentlar qilganda kutish qisqaradi. Odam vazifani aytadi, agent bir necha daqiqada birinchi versiyani beradi, odam yo‘nalishni to‘g‘rilaydi.",
      },
      {
        type: "p",
        text: "Ikkinchi omil — parallellik. Bir odam bir vaqtda uchta narsani yoza olmaydi, lekin uchta agentni kuzatib turishi mumkin. Endi tor joy kod yozish tezligi emas, qaror qabul qilish va tekshirish tezligi bo‘lib qoladi.",
      },
      {
        type: "p",
        text: "Bizning loyihalarimizda odamning asosiy ishi uchta: vazifani aniq qo‘yish, agent bergan natijani baholash va pul yoki mijoz bilan bog‘liq qarorlarni qabul qilish. Qolgan bajarish ishini imkon qadar agentlarga beramiz.",
      },
      { type: "h2", text: "Claude-maxing qayerda ishlamaydi" },
      {
        type: "ul",
        items: [
          "Noaniq vazifa noaniq natija beradi. O‘zingiz nima xohlashingizni bilmasangiz, o‘nta agent ham yordam bermaydi.",
          "Agentlarni tekshirish kerak. Model ishonch bilan xato qilishi mumkin, shuning uchun review, testlar va muhim joylarni qo‘lda tekshirish majburiy.",
          "Limitlar cheksiz emas. Max’da ham juda zich ishlaganda cheklovga yetish mumkin, vazifalarni rejalashtirish kerak.",
          "Kirish huquqlari — xavf. Production yoki pulga kirishi bor agentga aniq qoidalar va xavfli qadamlarda odam tasdig‘i kerak.",
        ],
      },
      { type: "h2", text: "Sinab ko‘rmoqchi bo‘lsangiz, nimadan boshlash kerak" },
      {
        type: "ol",
        items: [
          "Claude Code’ni o‘rnating va unga o‘z loyihangizdan bitta haqiqiy vazifa bering.",
          "Loyiha qoidalarini CLAUDE.md fayliga yozing: stek, build va test buyruqlari, nimaga tegmaslik kerak.",
          "Bitta sessiya ishonchli ishlay boshlaganda, mustaqil vazifa bilan ikkinchisini ishga tushiring.",
          "Takrorlanadigan yo‘riqnomalarni skill’ga chiqaring, har safar qayta yozmaslik uchun.",
          "Har kuni ishlatadigan bir-ikkita servisni MCP orqali ulang.",
        ],
      },
      {
        type: "quote",
        text: "Claude-maxing terminaldagi oynalar soni haqida emas, intizom haqida: aniq vazifa, natijani tekshirish va qaror qabul qiladigan odam.",
      },
      { type: "h2", text: "BUILDERS CLUB bilan ishlash" },
      {
        type: "p",
        text: "Biz Toshkentdagi kichik jamoamiz va butun ishni AI-agentlar orqali qilamiz: saytlar, Telegram-botlar, avtomatlashtirish, reklama. Loyihangizni shu formatda ishga tushirmoqchi bo‘lsangiz yoki agentlarni o‘z jamoangizga qanday joriy qilishni tushunmoqchi bo‘lsangiz, bizga yozing. Sizning holatingizda nima qilish mumkinligini va nimani odamlarga qoldirgan ma’qulligini aytib beramiz.",
      },
    ],
  },

  en: {
    title: "What Is Claude Maxing and How a Small Team Ships Like a Big One",
    metaTitle: "What Is Claude Maxing? A Practical Explanation",
    description:
      "Claude maxing means getting the most out of Claude: a Max plan, Claude Code, parallel agents, skills, MCP and long autonomous tasks. How BUILDERS CLUB does it.",
    excerpt:
      "Claude maxing is the habit of keeping Claude fully loaded with real work: Max plan, Claude Code, parallel agents, skills and MCP. Here is how it looks in our team.",
    body: [
      {
        type: "p",
        text: "Claude maxing is the practice of getting as much real work out of Claude as possible. In practice that means a Max subscription with high usage limits, working through Claude Code, running several agents in parallel, connecting skills and MCP servers, and handing the model long tasks it completes on its own. The goal is for two or three people to produce the output that used to need a whole department.",
      },
      {
        type: "p",
        text: "The term comes from English-speaking developer communities and has no official definition. The meaning is consistent though: Claude is treated as a workforce rather than a chat window you open now and then. At BUILDERS CLUB we work this way every day, so here is what it actually involves.",
      },
      { type: "h2", text: "The building blocks" },
      {
        type: "ul",
        items: [
          "Max plan. Much higher limits than Pro, and it covers Claude Code usage. If agents run all day, a basic plan runs out fast.",
          "Claude Code. An agent in your terminal that reads the project, writes code, runs commands and tests, and commits. It works on real files, not snippets pasted into a chat.",
          "Parallel agents. Several Claude Code sessions at once, each on its own task, often in separate git worktrees so they do not collide.",
          "Skills. Folders of instructions and scripts for a specific job: how we build landing pages, how we write copy, how we prepare an ad report. The agent loads the right one when it needs it.",
          "MCP (Model Context Protocol). An open protocol that lets the agent reach external services: databases, hosting, ad accounts, documents.",
          "Long autonomous tasks. The agent gets a goal and a definition of done, then works for an hour or more: writing, checking, fixing.",
        ],
      },
      { type: "h2", text: "What a working day looks like" },
      {
        type: "p",
        text: "In the morning a person splits the work. In one terminal an agent is finishing a feature in a Telegram bot. In a second one another agent drafts a landing page from a brief. A third pulls yesterday's ad numbers into a report. The person moves between them, answers questions, reviews output and makes the calls.",
      },
      {
        type: "p",
        text: "One detail matters a lot: the agent checks its own work. In our projects we ask it to run tests, the linter and the build before it reports a task as done. That way human time goes into judgment, not into hunting typos.",
      },
      { type: "h2", text: "Why a small team gets big-team output" },
      {
        type: "p",
        text: "In a typical team much of the time goes into handoffs. The designer waits for the copywriter, the developer waits for the designer, QA waits for the developer. When agents do most of the execution, the waiting shrinks. A person states the task, the agent produces a first version in minutes, and the person corrects the direction.",
      },
      {
        type: "p",
        text: "The second factor is parallelism. Nobody can write three things at once, but one person can supervise three agents. The bottleneck moves from typing speed to decision and review speed.",
      },
      { type: "h2", text: "Where Claude maxing falls short" },
      {
        type: "ul",
        items: [
          "A vague task gives a vague result. If you do not know what you want, ten agents will not fix that.",
          "Agents need review. The model can be confidently wrong, so code review, tests and manual checks of critical parts stay mandatory.",
          "Limits are finite. Even on Max, very heavy use can hit them, so plan the work.",
          "Access is risk. An agent that can touch production or money needs clear rules and human approval for dangerous steps.",
        ],
      },
      { type: "h2", text: "How to start" },
      {
        type: "ol",
        items: [
          "Install Claude Code and give it one real task in your own project, not a toy example.",
          "Write the project rules in a CLAUDE.md file: stack, build and test commands, what not to touch.",
          "Once one session works reliably, start a second one on an independent task.",
          "Move repeated instructions into a skill so you stop retyping them.",
          "Connect one or two services you use daily through MCP.",
        ],
      },
      {
        type: "quote",
        text: "Claude maxing is more about discipline than about the number of terminal tabs: a clear task, a verified result and a human who makes the decisions.",
      },
      { type: "h2", text: "Working with BUILDERS CLUB" },
      {
        type: "p",
        text: "We are a small team in Tashkent and we do all of our work through AI agents: websites, Telegram bots, automation and ad campaigns. If you want to build a project this way, or figure out how agents could fit into your own team, get in touch. We will tell you honestly what makes sense for your case and what is better left to people.",
      },
    ],
  },
};
