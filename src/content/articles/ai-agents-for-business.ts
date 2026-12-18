import type { KnowledgeArticle } from "./types";

export const article: KnowledgeArticle = {
  slug: "ai-agents-for-business",
  publishedAt: "2026-12-19",
  readingMinutes: 5,
  keywords: [
    "AI-агенты",
    "ИИ агенты для бизнеса",
    "что такое AI-агент",
    "AI agents for business",
    "what is an AI agent",
    "AI-agent nima",
    "AI agentlar biznes uchun",
    "агенты Claude",
    "автоматизация бизнеса ИИ Ташкент",
    "sun'iy intellekt agent",
  ],

  ru: {
    title: "AI-агенты: что это такое и как мы делаем всё через агентов",
    metaTitle: "AI-агенты для бизнеса: что это и как работают",
    description:
      "AI-агент — это модель, инструменты и цикл действий. Какие задачи агенты делают в нашей команде: код, деплой, контент, аналитика, реклама, и что остаётся людям.",
    excerpt:
      "AI-агент — это языковая модель, которая сама пользуется инструментами и доводит задачу до результата. Показываем, какую работу агенты делают у нас, а какую мы оставляем людям.",
    body: [
      {
        type: "p",
        text: "AI-агент — это программа, в которой языковая модель сама решает, какие действия выполнить, выполняет их через инструменты и смотрит на результат, пока задача не будет готова. Формула простая: модель + инструменты + цикл. Обычный чат-бот отвечает текстом. Агент открывает файлы, запускает команды, обращается к API, проверяет, что получилось, и делает следующий шаг.",
      },
      {
        type: "p",
        text: "В BUILDERS CLUB почти вся исполнительская работа идёт через агентов, в основном через Claude и Claude Code. Ниже рассказываем, как это устроено и где проходит граница между агентом и человеком.",
      },
      { type: "h2", text: "Как устроен AI-агент" },
      {
        type: "ul",
        items: [
          "Модель. Например, Claude. Она читает задачу, рассуждает и выбирает следующий шаг.",
          "Инструменты. Всё, чем агент может действовать: чтение и запись файлов, терминал, браузер, API сервисов, база данных. Часто их подключают через MCP — открытый протокол для таких интеграций.",
          "Цикл. Агент делает действие, получает ответ инструмента, оценивает его и решает, что дальше. Цикл повторяется, пока цель не достигнута или пока агенту не нужен человек.",
          "Инструкции и контекст. Правила проекта, примеры, ограничения. Без них агент работает как толковый новичок, который не знает ваших договорённостей.",
        ],
      },
      {
        type: "p",
        text: "Пример. Задача: «добавь в бота кнопку записи на консультацию». Агент находит код бота, пишет обработчик, добавляет таблицу в базу, запускает тесты, видит ошибку, исправляет, снова запускает и только потом сообщает о готовности.",
      },
      {
        type: "p",
        text: "От классической автоматизации агент отличается гибкостью. Скрипт или сценарий в сервисе автоматизации выполняет заранее прописанные шаги и ломается, когда что-то идёт не по плану. Агент может прочитать ошибку, понять, что изменилось, и попробовать другой путь. Обратная сторона — его поведение менее предсказуемо, поэтому нужны правила и проверки.",
      },
      { type: "h2", text: "Какую работу агенты делают в нашей команде" },
      {
        type: "ul",
        items: [
          "Код. Сайты, Telegram-боты, админки, интеграции. Агент пишет, тестирует и коммитит изменения.",
          "Деплой. Сборка, выкладка на хостинг, проверка, что сайт открывается после релиза.",
          "Контент. Черновики текстов для сайтов и постов на русском, узбекском и английском, варианты заголовков.",
          "Аналитика. Выгрузки из баз и сервисов, сводные таблицы, поиск странностей в данных.",
          "Отчёты по рекламе. Ежедневная сводка по кампаниям: расход, заявки, стоимость заявки, что изменилось со вчера.",
          "Поддержка. Ответы на типовые вопросы клиентов в Telegram с передачей сложных случаев человеку.",
        ],
      },
      {
        type: "p",
        text: "У каждой такой работы есть свой набор инструкций — мы оформляем их как skills. Агент подгружает нужный, когда берётся за задачу, и не приходится каждый раз объяснять одно и то же.",
      },
      { type: "h2", text: "Что остаётся людям" },
      {
        type: "p",
        text: "Агенты хорошо исполняют. Решать, что именно исполнять, и отвечать за последствия всё ещё должен человек.",
      },
      {
        type: "ul",
        items: [
          "Решения. Что строим, для кого, что важнее сейчас, от чего отказываемся.",
          "Вкус. Хорошо ли выглядит дизайн, звучит ли текст по-человечески, подходит ли тон бренду.",
          "Деньги. Любое действие, которое тратит деньги — запуск рекламы, увеличение бюджета, оплата сервиса, — проходит через подтверждение человека.",
          "Общение с клиентом. Договорённости, ожидания, сложные разговоры.",
          "Финальная проверка. Перед тем как что-то увидят пользователи, это смотрит человек.",
        ],
      },
      { type: "h2", text: "Правила, без которых агентам нельзя доверять" },
      {
        type: "ol",
        items: [
          "Минимальные доступы. Агент получает только те ключи и права, которые нужны для конкретной задачи.",
          "Всё обратимо. Код — в git, изменения данных — с резервной копией, публикации — через черновик.",
          "Агент проверяет себя. Тесты, сборка, скриншот страницы — до того, как он скажет «готово».",
          "Опасные действия — с подтверждением. Удаление данных, траты, отправка сообщений клиентам.",
          "Логи. Видно, что агент делал и почему, чтобы разобраться, если что-то пошло не так.",
        ],
      },
      { type: "h2", text: "С чего начать бизнесу" },
      {
        type: "p",
        text: "Не нужно сразу строить систему из десяти агентов. Возьмите одну повторяющуюся задачу, которая отнимает у сотрудника несколько часов в неделю: отчёт, выгрузку, ответы на одинаковые вопросы. Опишите, как её делает человек, и отдайте агенту под присмотром. Через пару недель станет понятно, что работает, а что требует доработки.",
      },
      {
        type: "quote",
        text: "Агент — это исполнитель, который работает быстро и без усталости. Решения и ответственность остаются у людей.",
      },
      { type: "h2", text: "Агенты для вашей задачи" },
      {
        type: "p",
        text: "BUILDERS CLUB — небольшая команда из Ташкента, которая сама работает через AI-агентов и строит их для других. Если хотите понять, какие процессы в вашем бизнесе можно отдать агентам, напишите нам. Разберём вашу ситуацию и предложим, с чего разумно начать.",
      },
    ],
  },

  uz: {
    title: "AI-agentlar: bu nima va biz hamma ishni agentlar orqali qanday qilamiz",
    metaTitle: "AI-agentlar biznes uchun: bu nima va qanday ishlaydi",
    description:
      "AI-agent — model, vositalar va harakat sikli. Jamoamizda agentlar qaysi ishlarni qiladi: kod, deploy, kontent, tahlil, reklama, va nima odamlarda qoladi.",
    excerpt:
      "AI-agent — vositalardan o‘zi foydalanib, vazifani oxiriga yetkazadigan til modeli. Bizda agentlar qaysi ishni qiladi va qaysi ishni odamlarga qoldiramiz.",
    body: [
      {
        type: "p",
        text: "AI-agent — bu dastur bo‘lib, unda til modeli qanday harakat qilishni o‘zi hal qiladi, uni vositalar orqali bajaradi va vazifa tayyor bo‘lguncha natijani tekshirib boradi. Formula oddiy: model + vositalar + sikl. Oddiy chat-bot matn bilan javob beradi. Agent esa fayllarni ochadi, buyruqlarni ishga tushiradi, API’ga murojaat qiladi, nima chiqqanini tekshiradi va keyingi qadamni qo‘yadi.",
      },
      {
        type: "p",
        text: "BUILDERS CLUB’da bajarish ishining deyarli hammasi agentlar orqali, asosan Claude va Claude Code orqali bo‘ladi. Quyida bu qanday tuzilganini va agent bilan odam o‘rtasidagi chegara qayerdan o‘tishini aytib beramiz.",
      },
      { type: "h2", text: "AI-agent qanday tuzilgan" },
      {
        type: "ul",
        items: [
          "Model. Masalan, Claude. U vazifani o‘qiydi, fikr yuritadi va keyingi qadamni tanlaydi.",
          "Vositalar. Agent harakat qila oladigan hamma narsa: fayllarni o‘qish va yozish, terminal, brauzer, servislar API’si, ma’lumotlar bazasi. Ko‘pincha ular MCP orqali ulanadi — bunday integratsiyalar uchun ochiq protokol.",
          "Sikl. Agent harakat qiladi, vositadan javob oladi, uni baholaydi va keyin nima qilishni hal qiladi. Maqsadga yetguncha yoki odam kerak bo‘lguncha shu takrorlanadi.",
          "Yo‘riqnoma va kontekst. Loyiha qoidalari, misollar, cheklovlar. Ularsiz agent sizning kelishuvlaringizni bilmaydigan aqlli yangi xodimdek ishlaydi.",
        ],
      },
      {
        type: "p",
        text: "Misol. Vazifa: «botga konsultatsiyaga yozilish tugmasini qo‘sh». Agent bot kodini topadi, handler yozadi, bazaga jadval qo‘shadi, testlarni ishga tushiradi, xatoni ko‘radi, tuzatadi, yana ishga tushiradi va shundan keyingina tayyor deb xabar beradi.",
      },
      {
        type: "p",
        text: "Klassik avtomatlashtirishdan agentning farqi — moslashuvchanlik. Skript yoki avtomatlashtirish servisidagi ssenariy oldindan yozilgan qadamlarni bajaradi va reja bo‘yicha ketmasa buziladi. Agent esa xatoni o‘qiy oladi, nima o‘zgarganini tushunadi va boshqa yo‘lni sinab ko‘radi. Teskari tomoni ham bor: uning xatti-harakati kamroq oldindan aytib bo‘ladigan, shuning uchun qoidalar va tekshiruvlar kerak.",
      },
      { type: "h2", text: "Jamoamizda agentlar qanday ishlarni qiladi" },
      {
        type: "ul",
        items: [
          "Kod. Saytlar, Telegram-botlar, admin panellar, integratsiyalar. Agent yozadi, test qiladi va o‘zgarishlarni commit qiladi.",
          "Deploy. Build, hostingga chiqarish, reliz’dan keyin sayt ochilayotganini tekshirish.",
          "Kontent. Saytlar va postlar uchun o‘zbek, rus va ingliz tilidagi matn qoralamalari, sarlavha variantlari.",
          "Tahlil. Bazalar va servislardan ma’lumot yuklab olish, jamlanma jadvallar, ma’lumotlardagi g‘alati joylarni topish.",
          "Reklama hisobotlari. Kampaniyalar bo‘yicha kunlik xulosa: xarajat, arizalar, ariza narxi, kechagiga nisbatan nima o‘zgardi.",
          "Qo‘llab-quvvatlash. Telegram’da mijozlarning odatiy savollariga javob, murakkab holatlarni odamga uzatish bilan.",
        ],
      },
      {
        type: "p",
        text: "Har bir ish turi uchun o‘z yo‘riqnomalar to‘plami bor, biz ularni skills sifatida rasmiylashtiramiz. Agent vazifani olganda keraklisini o‘zi yuklaydi, bir xil narsani har safar tushuntirish shart emas.",
      },
      { type: "h2", text: "Odamlarga nima qoladi" },
      {
        type: "p",
        text: "Agentlar bajarishni yaxshi uddalaydi. Aynan nimani bajarishni hal qilish va oqibatlarga javob berish esa hamon odamning ishi.",
      },
      {
        type: "ul",
        items: [
          "Qarorlar. Nima quramiz, kim uchun, hozir nima muhimroq, nimadan voz kechamiz.",
          "Did. Dizayn yaxshi ko‘rinyaptimi, matn odamdek yangrayaptimi, ohang brendga mosmi.",
          "Pul. Pul sarflaydigan har qanday harakat — reklamani ishga tushirish, byudjetni oshirish, servis uchun to‘lov — odam tasdig‘idan o‘tadi.",
          "Mijoz bilan muloqot. Kelishuvlar, kutilmalar, qiyin suhbatlar.",
          "Yakuniy tekshiruv. Foydalanuvchilar biror narsani ko‘rishidan oldin uni odam ko‘rib chiqadi.",
        ],
      },
      { type: "h2", text: "Agentlarga ishonish uchun kerakli qoidalar" },
      {
        type: "ol",
        items: [
          "Minimal ruxsatlar. Agent faqat aniq vazifa uchun kerakli kalit va huquqlarni oladi.",
          "Hammasi qaytariladigan. Kod — git’da, ma’lumot o‘zgarishlari — zaxira nusxa bilan, nashrlar — qoralama orqali.",
          "Agent o‘zini tekshiradi. «Tayyor» deyishdan oldin testlar, build, sahifa skrinshoti.",
          "Xavfli harakatlar — tasdiq bilan. Ma’lumotni o‘chirish, pul sarflash, mijozlarga xabar yuborish.",
          "Loglar. Agent nima qilgani va nima uchun qilgani ko‘rinib turadi, biror narsa noto‘g‘ri ketsa tushunish oson.",
        ],
      },
      { type: "h2", text: "Biznes nimadan boshlashi mumkin" },
      {
        type: "p",
        text: "Darhol o‘nta agentdan iborat tizim qurish shart emas. Xodimingizning haftasiga bir necha soatini oladigan bitta takrorlanuvchi vazifani oling: hisobot, ma’lumot yuklab olish, bir xil savollarga javob. Odam uni qanday qilishini yozib chiqing va nazorat ostida agentga bering. Bir-ikki haftadan keyin nima ishlayotgani va nimani yaxshilash kerakligi aniq bo‘ladi.",
      },
      {
        type: "quote",
        text: "Agent — tez va charchamasdan ishlaydigan ijrochi. Qarorlar va javobgarlik odamlarda qoladi.",
      },
      { type: "h2", text: "Sizning vazifangiz uchun agentlar" },
      {
        type: "p",
        text: "BUILDERS CLUB — Toshkentdagi kichik jamoa. O‘zimiz AI-agentlar orqali ishlaymiz va boshqalar uchun ham ularni quramiz. Biznesingizdagi qaysi jarayonlarni agentlarga berish mumkinligini bilmoqchi bo‘lsangiz, bizga yozing. Vaziyatingizni ko‘rib chiqamiz va nimadan boshlash oqilona ekanini taklif qilamiz.",
      },
    ],
  },

  en: {
    title: "AI Agents: What They Are and How We Run Everything Through Them",
    metaTitle: "AI Agents for Business: What They Are, How They Work",
    description:
      "An AI agent is a model plus tools plus a loop. What agents do in our team, from code and deploys to content, analytics and ad reports, and what people still do.",
    excerpt:
      "An AI agent is a language model that uses tools on its own and works a task through to the end. Here is what agents do in our team and what we keep for people.",
    body: [
      {
        type: "p",
        text: "An AI agent is a program where a language model decides which actions to take, carries them out through tools, and checks the result, repeating until the task is done. The formula is simple: model + tools + loop. A regular chatbot answers with text. An agent opens files, runs commands, calls APIs, looks at what happened and takes the next step.",
      },
      {
        type: "p",
        text: "At BUILDERS CLUB almost all execution work runs through agents, mostly Claude and Claude Code. Below is how that works and where we draw the line between the agent and the person.",
      },
      { type: "h2", text: "How an AI agent is built" },
      {
        type: "ul",
        items: [
          "The model. Claude, for example. It reads the task, reasons about it and picks the next step.",
          "Tools. Everything the agent can act with: reading and writing files, a terminal, a browser, service APIs, a database. These are often connected through MCP, an open protocol for exactly this kind of integration.",
          "The loop. The agent acts, gets the tool's response, evaluates it and decides what comes next. This repeats until the goal is reached or the agent needs a human.",
          "Instructions and context. Project rules, examples, constraints. Without them an agent behaves like a smart new hire who does not know your conventions.",
        ],
      },
      {
        type: "p",
        text: "An example. The task: add a book-a-consultation button to the bot. The agent finds the bot code, writes the handler, adds a database table, runs the tests, sees a failure, fixes it, runs them again, and only then reports that it is done.",
      },
      { type: "h2", text: "What agents do in our team" },
      {
        type: "ul",
        items: [
          "Code. Websites, Telegram bots, admin panels, integrations. The agent writes, tests and commits the changes.",
          "Deploys. Building, shipping to hosting, and checking that the site actually loads after a release.",
          "Content. Draft copy for websites and posts in Uzbek, Russian and English, plus headline variants.",
          "Analytics. Pulling data from databases and services, building summary tables, spotting anomalies.",
          "Ad reports. A daily summary per campaign: spend, leads, cost per lead, and what changed since yesterday.",
          "Support. Answering routine customer questions in Telegram and handing tricky cases to a person.",
        ],
      },
      {
        type: "p",
        text: "Each of these jobs has its own set of instructions, which we package as skills. The agent loads the right one when it picks up a task, so nobody has to explain the same thing every time.",
      },
      { type: "h2", text: "What people still own" },
      {
        type: "p",
        text: "Agents are good at execution. Deciding what to execute and owning the consequences is still a human job.",
      },
      {
        type: "ul",
        items: [
          "Decisions. What we build, for whom, what matters most right now, what we drop.",
          "Taste. Whether the design looks right, whether the copy sounds human, whether the tone fits the brand.",
          "Money. Any action that spends money, such as launching ads, raising a budget or paying for a service, goes through human approval.",
          "Client relationships. Agreements, expectations, difficult conversations.",
          "Final review. Before users see anything, a person looks at it.",
        ],
      },
      { type: "h2", text: "Rules that make agents trustworthy" },
      {
        type: "ol",
        items: [
          "Least privilege. The agent gets only the keys and permissions the specific task needs.",
          "Everything is reversible. Code lives in git, data changes come with a backup, publishing goes through drafts.",
          "The agent checks itself. Tests, a build, a screenshot of the page, all before it says done.",
          "Dangerous actions need approval. Deleting data, spending money, messaging customers.",
          "Logs. You can see what the agent did and why, which makes it easy to investigate when something goes wrong.",
        ],
      },
      { type: "h2", text: "Where a business can start" },
      {
        type: "p",
        text: "You do not need a ten-agent system on day one. Pick one repetitive task that eats a few hours of someone's week: a report, a data export, answering the same questions. Write down how a person does it today and hand it to an agent under supervision. Within a couple of weeks you will see what works and what needs adjusting.",
      },
      {
        type: "quote",
        text: "An agent is an executor that works fast and does not get tired. Decisions and accountability stay with people.",
      },
      { type: "h2", text: "Agents for your use case" },
      {
        type: "p",
        text: "BUILDERS CLUB is a small team in Tashkent that runs its own work through AI agents and builds them for others. If you want to find out which processes in your business could be handed to agents, write to us. We will look at your situation and suggest a sensible place to start.",
      },
    ],
  },
};
