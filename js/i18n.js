/* Interface text.
   Menus, buttons and labels are in Spanish (ES) with an optional small hint in the
   learner's language. Explanations, messages and help text are only in the
   learner's language (fa, en, pt, uk). */

export const L1S = ['fa', 'en', 'pt', 'uk'];
export const L1_INFO = {
  fa: { name: 'فارسی', short: 'فارسی', line: 'توضیحات به فارسی', dir: 'rtl', locale: 'fa-IR' },
  en: { name: 'English', short: 'English', line: 'Explanations in English', dir: 'ltr', locale: 'en-GB' },
  pt: { name: 'Português (Brasil)', short: 'Português', line: 'Explicações em português', dir: 'ltr', locale: 'pt-BR' },
  uk: { name: 'Українська', short: 'Українська', line: 'Пояснення українською', dir: 'ltr', locale: 'uk-UA' },
};

/* [es, fa, en, pt, uk] */
const T = {
  tagline: ['Español de España, paso a paso', 'اسپانیایی اسپانیا، قدم به قدم', 'Spanish from Spain, step by step', 'Espanhol da Espanha, passo a passo', 'Іспанська з Іспанії, крок за кроком'],
  user: ['Usuario', 'نام کاربری', 'Username', 'Usuário', "Ім'я користувача"],
  password: ['Contraseña', 'رمز عبور', 'Password', 'Senha', 'Пароль'],
  login: ['Entrar', 'ورود', 'Log in', 'Entrar', 'Увійти'],
  show: ['Mostrar', 'نمایش', 'Show', 'Mostrar', 'Показати'],
  hide: ['Ocultar', 'پنهان', 'Hide', 'Ocultar', 'Сховати'],
  errEmpty: ['Escribe tu usuario y tu contraseña.', 'نام کاربری و رمز عبور را وارد کنید.', 'Enter your username and password.', 'Digite seu usuário e sua senha.', "Введіть ім'я користувача і пароль."],
  errWrong: ['Usuario o contraseña incorrectos.', 'نام کاربری یا رمز عبور درست نیست.', 'Wrong username or password.', 'Usuário ou senha incorretos.', "Неправильне ім'я користувача або пароль."],
  pickTitle: ['¿En qué idioma quieres las explicaciones?', '', '', '', ''],
  pickNote: ['Los menús están en español. Puedes cambiar este idioma en Ajustes.', '', '', '', ''],
  homeSub: ['¿Qué practicamos hoy?', 'امروز چه چیزی تمرین کنیم؟', 'What shall we practise today?', 'O que vamos praticar hoje?', 'Що сьогодні потренуємо?'],
  secVocab: ['Vocabulario', 'لغات', 'Vocabulary', 'Vocabulário', 'Лексика'],
  secPhrases: ['Expresiones', 'عبارات و هم‌آیندها', 'Phrases and collocations', 'Expressões e colocações', 'Вирази та колокації'],
  secTenses: ['Tiempos verbales', 'زمان‌های فعل', 'Verb tenses', 'Tempos verbais', 'Часи дієслів'],
  soon: ['Próximamente', 'به‌زودی', 'Coming soon', 'Em breve', 'Незабаром'],
  soonMsg: ['', 'این بخش در مرحله بعد اضافه می‌شود.', 'This section is coming in the next stage.', 'Esta seção chega na próxima etapa.', "Цей розділ з'явиться на наступному етапі."],
  forToday: ['para hoy', 'برای امروز', 'for today', 'para hoje', 'на сьогодні'],
  start: ['Empezar', 'شروع', 'Start', 'Começar', 'Почати'],
  logout: ['Salir', 'خروج', 'Log out', 'Sair', 'Вийти'],
  settings: ['Ajustes', 'تنظیمات', 'Settings', 'Configurações', 'Налаштування'],
  home: ['Inicio', 'خانه', 'Home', 'Início', 'Головна'],
  levels: ['Niveles', 'سطح‌ها', 'Levels', 'Níveis', 'Рівні'],
  pickLevel: ['Elige un nivel', 'یک سطح انتخاب کنید', 'Choose a level', 'Escolha um nível', 'Оберіть рівень'],
  lvA1: ['Acceso', 'مبتدی', 'Beginner', 'Iniciante', 'Початковий'],
  lvA2: ['Plataforma', 'مقدماتی', 'Elementary', 'Básico', 'Елементарний'],
  lvB1: ['Umbral', 'متوسط', 'Intermediate', 'Intermediário', 'Середній'],
  lvMIX: ['Mixto', 'ترکیبی', 'Mixed', 'Misto', 'Змішаний'],
  lvMIXsub: ['Todos los niveles disponibles', 'همه سطح‌های موجود با هم', 'All available levels together', 'Todos os níveis disponíveis juntos', 'Усі доступні рівні разом'],
  navToday: ['Hoy', 'امروز', 'Today', 'Hoje', 'Сьогодні'],
  navCards: ['Tarjetas', 'کارت‌ها', 'Cards', 'Cartões', 'Картки'],
  cardsToday: ['tarjetas para hoy', 'کارت برای امروز', 'cards for today', 'cartões para hoje', 'карток на сьогодні'],
  toReview: ['para repasar', 'برای مرور', 'to review', 'para revisar', 'на повторення'],
  newOnes: ['nuevas', 'جدید', 'new', 'novas', 'нових'],
  startReview: ['Empezar repaso', 'شروع مرور', 'Start review', 'Começar revisão', 'Почати повторення'],
  doneToday: ['Hoy has terminado', 'امروز تمام شد', 'Done for today', 'Pronto por hoje', 'На сьогодні все'],
  moreNew: ['{n} palabras nuevas más', '{n} لغت جدید دیگر', '{n} more new words', 'Mais {n} palavras novas', 'Ще нових слів: {n}'],
  nextTomorrow: ['', 'فردا {n} کارت منتظر شماست.', 'Tomorrow: {cards}.', 'Amanhã: {cards}.', 'Завтра: {cards}.'],
  nextIn: ['', 'مرور بعدی {d} روز دیگر، {n} کارت.', 'Next review in {days}: {cards}.', 'Próxima revisão em {days}: {cards}.', 'Наступне повторення через {days}: {cards}.'],
  nothingLeft: ['', 'برای امروز کارتی نمانده.', 'No cards left for today.', 'Não há mais cartões para hoje.', 'На сьогодні карток не залишилося.'],
  boxes: ['Las cajas', 'خانه‌های جعبه', 'The boxes', 'As caixas', 'Скриньки'],
  box: ['Caja {n}', 'خانه {n}', 'Box {n}', 'Caixa {n}', 'Скринька {n}'],
  notStarted: ['Sin empezar', 'هنوز شروع‌نشده', 'Not started', 'Não iniciadas', 'Не почато'],
  mastered: ['Aprendidas', 'آموخته‌شده', 'Learned', 'Aprendidas', 'Вивчено'],
  stToday: ['Repasos hoy', 'مرور امروز', 'Reviews today', 'Revisões hoje', 'Повторень сьогодні'],
  stAcc: ['Aciertos hoy', 'درصد درست امروز', 'Correct today', 'Acertos hoje', 'Правильно сьогодні'],
  stStreak: ['Días seguidos', 'روز پشت سر هم', 'Day streak', 'Dias seguidos', 'Днів поспіль'],
  showAnswer: ['Ver respuesta', 'نمایش جواب', 'Show answer', 'Ver resposta', 'Показати відповідь'],
  didntKnow: ['No la sabía', 'بلد نبودم', "I didn't know", 'Não sabia', 'Не знаю'],
  knew: ['La sabía', 'بلد بودم', 'I knew it', 'Sabia', 'Знаю'],
  tapToFlip: ['Toca para ver la respuesta', 'برای دیدن جواب ضربه بزنید', 'Tap to see the answer', 'Toque para ver a resposta', 'Торкніться, щоб побачити відповідь'],
  newCard: ['Nueva', 'کارت جدید', 'New card', 'Cartão novo', 'Нова картка'],
  learnedTag: ['Aprendida', 'آموخته', 'Learned', 'Aprendida', 'Вивчено'],
  sessionDone: ['Sesión terminada', 'جلسه تمام شد', 'Session finished', 'Sessão concluída', 'Сесію завершено'],
  accuracy: ['', 'دقت شما {p}٪ بود.', 'Your accuracy: {p}%.', 'Seu acerto: {p}%.', 'Ваша точність: {p}%.'],
  back: ['Volver', 'بازگشت', 'Back', 'Voltar', 'Назад'],
  close: ['Cerrar', 'بستن', 'Close', 'Fechar', 'Закрити'],
  undo: ['Deshacer', 'برگرداندن', 'Undo', 'Desfazer', 'Скасувати'],
  listen: ['Escuchar', 'گوش دادن', 'Listen', 'Ouvir', 'Слухати'],
  progressSaved: ['', 'پیشرفت ذخیره شد.', 'Progress saved.', 'Progresso salvo.', 'Прогрес збережено.'],
  noCards: ['', 'کارتی برای مرور نیست.', 'No cards to review.', 'Nenhum cartão para revisar.', 'Немає карток для повторення.'],
  searchPh: ['', 'جستجو به اسپانیایی یا فارسی', 'Search in Spanish or English', 'Buscar em espanhol ou português', 'Пошук іспанською або українською'],
  fAll: ['Todas', 'همه', 'All', 'Todas', 'Усі'],
  fNew: ['Nuevas', 'جدید', 'New', 'Novas', 'Нові'],
  results: ['{results}', '{n} نتیجه', '{results}', '{results}', 'Результатів: {n}'],
  change: ['Cambiar', 'تغییر', 'Change', 'Alterar', 'Змінити'],
  nothingFound: ['', 'چیزی پیدا نشد.', 'Nothing found.', 'Nada encontrado.', 'Нічого не знайдено.'],
  emptyBox: ['', 'این خانه فعلاً خالی است.', 'This box is empty for now.', 'Esta caixa está vazia por enquanto.', 'Ця скринька поки порожня.'],
  moreItems: ['', '{n} کارت دیگر؛ برای پیدا کردن جستجو کنید.', '{n} more; use search to find them.', 'Mais {n}; use a busca para encontrá-los.', 'Ще {n}; скористайтеся пошуком.'],
  stNew: ['', 'هنوز مرور نشده.', 'Not reviewed yet.', 'Ainda não revisada.', 'Ще не повторювали.'],
  stBox: ['', 'در خانه {n}.', 'In box {n}.', 'Na caixa {n}.', 'У скриньці {n}.'],
  stMastered: ['', 'آموخته‌شده.', 'Learned.', 'Aprendida.', 'Вивчено.'],
  sDirection: ['Dirección', 'جهت پرسش', 'Question direction', 'Direção das perguntas', 'Напрямок запитань'],
  dirMixed: ['Mixta', 'ترکیبی', 'Mixed', 'Misturada', 'Змішаний'],
  sNewPerDay: ['Palabras nuevas al día', 'لغت جدید در روز', 'New words per day', 'Palavras novas por dia', 'Нових слів на день'],
  sNewHelp: ['', 'برای همه سطح‌های لغت با هم حساب می‌شود.', 'Counted across all vocabulary levels together.', 'Vale para todos os níveis de vocabulário juntos.', 'Рахується для всіх рівнів лексики разом.'],
  sAutoSpeak: ['Pronunciación automática', 'تلفظ خودکار', 'Automatic pronunciation', 'Pronúncia automática', 'Автоматична вимова'],
  sAutoHelp: ['', 'کلمه هنگام نمایش خوانده شود.', 'Play the word when it appears.', 'Tocar a palavra quando ela aparecer.', "Відтворювати слово, коли воно з'являється."],
  sIpa: ['Transcripción fonética', 'آوانگاری', 'Phonetic transcription', 'Transcrição fonética', 'Фонетична транскрипція'],
  sIpaHelp: ['', 'تلفظ کاستیانو به الفبای آوانگاری بین‌المللی (IPA).', 'Castilian pronunciation in the International Phonetic Alphabet (IPA).', 'Pronúncia castelhana no Alfabeto Fonético Internacional (AFI).', 'Кастильська вимова в Міжнародному фонетичному алфавіті (МФА).'],
  sVoice: ['Voz', 'صدا', 'Voice', 'Voz', 'Голос'],
  voiceOk: ['', 'صدای اسپانیایی اسپانیا (es-ES) فعال است.', 'A Spanish (Spain, es-ES) voice is active.', 'Voz de espanhol da Espanha (es-ES) ativa.', 'Активний голос іспанської (Іспанія, es-ES).'],
  voiceNone: ['', 'روی این دستگاه صدای اسپانیایی اسپانیا (es-ES) پیدا نشد. صدا پخش نمی‌شود تا تلفظ آمریکای لاتین یاد نگیرید. در آیفون: Settings › Accessibility › Spoken Content › Voices › Spanish (Spain). در اندروید: تنظیمات Text-to-speech › Google › Spanish (Spain).',
    'No Spanish (Spain, es-ES) voice was found on this device, so audio stays off rather than playing a Latin American accent. iPhone: Settings › Accessibility › Spoken Content › Voices › Spanish (Spain). Android: Text-to-speech settings › Google › Spanish (Spain).',
    'Não há voz de espanhol da Espanha (es-ES) neste aparelho; por isso o áudio fica desligado em vez de tocar um sotaque latino-americano. iPhone: Ajustes › Acessibilidade › Conteúdo Falado › Vozes › Espanhol (Espanha). Android: configurações de conversão de texto em voz › Google › Espanhol (Espanha).',
    'На цьому пристрої немає голосу іспанської (Іспанія, es-ES), тому звук вимкнено, щоб не звучав латиноамериканський акцент. iPhone: Settings › Accessibility › Spoken Content › Voices › Spanish (Spain). Android: налаштування синтезу мовлення › Google › Spanish (Spain). Назви пунктів можуть відрізнятися.'],
  voiceMissingShort: ['', 'صدای اسپانیایی اسپانیا (es-ES) روی این دستگاه نیست. راهنما در تنظیمات.', 'No Spain Spanish (es-ES) voice on this device. See Settings.', 'Não há voz de espanhol da Espanha (es-ES) neste aparelho. Veja Configurações.', 'На пристрої немає голосу іспанської (Іспанія, es-ES). Див. Налаштування.'],
  voiceUnsupported: ['', 'این مرورگر از تلفظ پشتیبانی نمی‌کند.', 'This browser cannot play pronunciation.', 'Este navegador não reproduz pronúncia.', 'Цей браузер не відтворює вимову.'],
  voiceTest: ['Probar', 'امتحان', 'Test', 'Testar', 'Перевірити'],
  sL1: ['Idioma de las explicaciones', 'زبان توضیحات', 'Explanation language', 'Idioma das explicações', 'Мова пояснень'],
  sHints: ['Traducción en los menús', 'ترجمه زیر منوها', 'Translation under menus', 'Tradução nos menus', 'Переклад під меню'],
  sHintsHelp: ['', 'منوها اسپانیایی‌اند؛ این گزینه ترجمه کوچکی زیرشان نشان می‌دهد.', 'Menus are in Spanish; this shows a small translation under them.', 'Os menus estão em espanhol; isto mostra uma pequena tradução embaixo.', 'Меню іспанською; ця опція показує під ними невеликий переклад.'],
  sAccount: ['Cuenta', 'حساب', 'Account', 'Conta', 'Обліковий запис'],
  loggedAs: ['Sesión de {name}', 'وارد شده با {name}', 'Logged in as {name}', 'Conectado como {name}', 'Ви увійшли як {name}'],
  sBackup: ['Copia de seguridad', 'پشتیبان', 'Backup', 'Backup', 'Резервна копія'],
  backupHelp: ['', 'داده‌ها فقط روی همین دستگاه ذخیره می‌شوند و بین دستگاه‌ها همگام نمی‌شوند. هر چند وقت یک بار پشتیبان بگیرید.', 'Your data is stored only on this device and does not sync. Make a backup now and then.', 'Seus dados ficam só neste aparelho e não sincronizam. Faça um backup de vez em quando.', 'Дані зберігаються лише на цьому пристрої й не синхронізуються. Час від часу робіть резервну копію.'],
  exportBtn: ['Guardar copia', 'ذخیره پشتیبان', 'Save backup', 'Salvar backup', 'Зберегти копію'],
  importBtn: ['Restaurar copia', 'بازگردانی پشتیبان', 'Restore backup', 'Restaurar backup', 'Відновити копію'],
  importOk: ['', 'پشتیبان بازگردانی شد.', 'Backup restored.', 'Backup restaurado.', 'Копію відновлено.'],
  importBad: ['', 'این فایل پشتیبان معتبر Lexia نیست.', 'This is not a valid Lexia backup file.', 'Este não é um arquivo de backup válido do Lexia.', 'Це не дійсний файл резервної копії Lexia.'],
  importConfirm: ['', 'این پشتیبان ({from}) جای همه پیشرفت فعلی {name} را می‌گیرد. ادامه می‌دهید؟', 'This backup ({from}) will replace all current progress of {name}. Continue?', 'Este backup ({from}) vai substituir todo o progresso atual de {name}. Continuar?', 'Ця копія ({from}) замінить увесь поточний прогрес {name}. Продовжити?'],
  sMethod: ['El método Leitner', 'روش لایتنر', 'The Leitner method', 'O método Leitner', 'Метод Лейтнера'],
  methodText: ['',
    'هر کارت در یکی از پنج خانه است. خانه ۱ هر روز، خانه ۲ هر ۲ روز، خانه ۳ هر ۴ روز، خانه ۴ هر ۸ روز و خانه ۵ هر ۱۶ روز مرور می‌شود. جواب درست کارت را یک خانه جلو می‌برد. جواب غلط آن را به خانه ۱ برمی‌گرداند و همان جلسه دوباره پرسیده می‌شود. کارتی که در خانه ۵ درست جواب داده شود آموخته‌شده است. هر لغت یک پیشرفت دارد، چه در سطح خودش مرورش کنید چه در حالت ترکیبی.',
    'Each card sits in one of five boxes. Box 1 comes back every day, box 2 every 2 days, box 3 every 4, box 4 every 8 and box 5 every 16 days. A right answer moves the card up one box. A wrong answer sends it back to box 1, and you see it again in the same session. A card answered right in box 5 is learned. Each word has a single progress record, whether you review it in its own level or in Mixed mode.',
    'Cada cartão fica em uma de cinco caixas. A caixa 1 volta todo dia, a 2 a cada 2 dias, a 3 a cada 4, a 4 a cada 8 e a 5 a cada 16 dias. Acertou: o cartão sobe uma caixa. Errou: volta para a caixa 1 e aparece de novo na mesma sessão. Acertou na caixa 5: aprendido. Cada palavra tem um só progresso, no seu nível ou no modo Misto.',
    "Кожна картка лежить в одній із п'яти скриньок. Скринька 1 повертається щодня, 2 через 2 дні, 3 через 4, 4 через 8, 5 через 16 днів. Правильна відповідь переносить картку на скриньку вище. Неправильна повертає її до скриньки 1, і ви побачите її ще раз у цій же сесії. Картка, на яку правильно відповіли у скриньці 5, вивчена. Кожне слово має один прогрес: і на своєму рівні, і в змішаному режимі."],
  sReset: ['Empezar de nuevo', 'شروع دوباره', 'Start over', 'Recomeçar', 'Почати спочатку'],
  resetBtn: ['Borrar progreso de vocabulario', 'پاک کردن پیشرفت لغات', 'Erase vocabulary progress', 'Apagar progresso de vocabulário', 'Стерти прогрес лексики'],
  resetConfirm: ['', 'همه پیشرفت بخش لغات {name} پاک می‌شود. ادامه می‌دهید؟', 'All vocabulary progress of {name} will be erased. Continue?', 'Todo o progresso de vocabulário de {name} será apagado. Continuar?', 'Увесь прогрес лексики {name} буде стерто. Продовжити?'],
  resetDone: ['', 'پیشرفت لغات پاک شد.', 'Vocabulary progress erased.', 'Progresso de vocabulário apagado.', 'Прогрес лексики стерто.'],
  sStorage: ['Memoria', 'حافظه', 'Storage', 'Armazenamento', 'Сховище'],
  persistOk: ['', 'مرورگر قول داده داده‌ها را خودکار پاک نکند.', 'The browser has promised not to clear your data automatically.', 'O navegador prometeu não apagar seus dados automaticamente.', 'Браузер обіцяє не видаляти дані автоматично.'],
  persistNo: ['', 'در Safari اگر مدتی از سایت استفاده نشود ممکن است داده‌ها پاک شوند. اپ را به صفحه اصلی اضافه کنید و پشتیبان بگیرید.', 'Safari may clear site data after a period without use. Add the app to your Home Screen and keep backups.', 'O Safari pode apagar os dados do site depois de um tempo sem uso. Adicione o app à Tela de Início e faça backups.', 'Safari може видалити дані сайту, якщо ним довго не користуватися. Додайте застосунок на головний екран і робіть резервні копії.'],
  version: ['Versión', 'نسخه', 'Version', 'Versão', 'Версія'],
  sources: ['',
    'لغات: ELELex (CEFRLex، CC BY-NC-SA 4.0)، گزینش‌شده و با افزودنی‌هایی مثل عددها، روزها و ماه‌ها. ترجمه‌ها با کمک هوش مصنوعی نوشته شده‌اند و هنوز به‌طور کامل بازبینی نشده‌اند. آوانگاری با قاعده تولید می‌شود.',
    'Words: ELELex (CEFRLex, CC BY-NC-SA 4.0), curated, with additions such as numbers, days and months. Translations were written with AI help and have not been fully reviewed yet. The transcription is generated by rule.',
    'Palavras: ELELex (CEFRLex, CC BY-NC-SA 4.0), selecionadas, com acréscimos como números, dias e meses. As traduções foram escritas com ajuda de IA e ainda não foram totalmente revisadas. A transcrição é gerada por regras.',
    'Слова: ELELex (CEFRLex, CC BY-NC-SA 4.0), відібрані, з доповненнями: числа, дні, місяці. Переклади написано за допомогою ШІ, їх ще не повністю перевірено. Транскрипцію згенеровано за правилами.'],
  legacyImported: ['', 'پیشرفت اسپانیایی شما از برنامه لایتنر قبلی منتقل شد: {n} لغت.', 'Your Spanish progress from the old Leitner app was imported: {words}.', 'Seu progresso de espanhol do antigo app Leitner foi importado: {words}.', 'Ваш прогрес з іспанської зі старого застосунку Leitner імпортовано: {words}.'],
  installHint: ['', 'برای نصب روی آیفون: در Safari دکمه Share را بزنید و Add to Home Screen را انتخاب کنید.', 'To install on iPhone: in Safari tap Share, then Add to Home Screen.', 'Para instalar no iPhone: no Safari toque em Compartilhar e depois em Adicionar à Tela de Início.', 'Щоб установити на iPhone: у Safari натисніть Share, потім Add to Home Screen.'],
  welcome: ['', 'خوش آمدید {name}!', 'Welcome, {name}!', 'Bem-vindo(a), {name}!', 'Вітаємо, {name}!'],
  saveFailed: ['', 'ذخیره نشد. حافظه پر است یا مرورگر در حالت خصوصی است.', 'Could not save. Storage is full or the browser is in private mode.', 'Não foi possível salvar. O armazenamento está cheio ou o navegador está em modo privado.', 'Не вдалося зберегти. Сховище заповнене або браузер у приватному режимі.'],
  loadFailed: ['', 'فایل لغات بارگیری نشد. اتصال اینترنت را بررسی کنید.', 'Could not load the word list. Check your connection.', 'Não foi possível carregar a lista de palavras. Verifique sua conexão.', 'Не вдалося завантажити список слів. Перевірте з’єднання.'],
  phraseCount: ['{phrases}', '{n} عبارت', '{phrases}', '{phrases}', 'Виразів: {n}'],
  gapPh: ['', 'کلمه جاافتاده را بنویسید', 'Type the missing word', 'Escreva a palavra que falta', 'Напишіть пропущене слово'],
  sPhrasesHelp: ['', 'برای همه سطح‌های عبارات با هم حساب می‌شود.', 'Counted across all phrase levels together.', 'Vale para todos os níveis de expressões juntos.', 'Рахується для всіх рівнів виразів разом.'],
  resetPhrasesBtn: ['Borrar progreso de expresiones', 'پاک کردن پیشرفت عبارات', 'Erase phrase progress', 'Apagar progresso de expressões', 'Стерти прогрес виразів'],
  resetPhrasesConfirm: ['', 'همه پیشرفت بخش عبارات {name} پاک می‌شود. ادامه می‌دهید؟', 'All phrase progress of {name} will be erased. Continue?', 'Todo o progresso de expressões de {name} será apagado. Continuar?', 'Увесь прогрес виразів {name} буде стерто. Продовжити?'],
  phrasesNote: ['',
    'عبارت‌ها هم‌آیندها و عبارت‌های کوتاه پرکاربرد اسپانیایی اسپانیا هستند که برای این برنامه با کمک هوش مصنوعی انتخاب و نوشته شده‌اند و هنوز به‌طور کامل بازبینی نشده‌اند. کلمه داخل جای خالی همان کلمه‌ای است که از روی زبان خودتان حدس زدنی نیست.',
    'Collocations and short everyday phrases of Spain Spanish, chosen and written for this app with AI help and not yet fully reviewed. The gap is the word you cannot guess from your own language.',
    'Colocações e expressões curtas do espanhol da Espanha, escolhidas e escritas para este app com ajuda de IA e ainda não totalmente revisadas. A lacuna é a palavra que não dá para adivinhar a partir da sua língua.',
    'Колокації та короткі вирази іспанської Іспанії, дібрані й написані для цього застосунку за допомогою ШІ і ще не повністю перевірені. Пропуск — це слово, яке не вгадаєш зі своєї мови.'],
  pickUnit: ['Elige un tema', 'یک مبحث انتخاب کنید', 'Choose a topic', 'Escolha um tema', 'Оберіть тему'],
  verbCount: ['{verbs}', '{n} فعل', '{verbs}', '{verbs}', 'Дієслів: {n}'],
  lesson: ['Lección', 'درس', 'Lesson', 'Lição', 'Урок'],
  lUse: ['Uso', 'کاربرد', 'When to use it', 'Quando usar', 'Коли вживати'],
  lForm: ['Formación', 'ساخت', 'How to form it', 'Como formar', 'Як утворювати'],
  lExamples: ['Ejemplos', 'مثال‌ها', 'Examples', 'Exemplos', 'Приклади'],
  lTip: ['Ojo', 'نکته', 'Tip', 'Dica', 'Порада'],
  lModels: ['Modelos', 'فعل‌های نمونه', 'Model verbs', 'Verbos modelo', 'Зразки дієслів'],
  check: ['Comprobar', 'بررسی', 'Check', 'Verificar', 'Перевірити'],
  typePh: ['', 'فعل را بنویسید', 'Type the verb form', 'Escreva a forma do verbo', 'Напишіть форму дієслова'],
  resOk: ['¡Bien!', 'درست است!', 'Correct!', 'Certo!', 'Правильно!'],
  resAccent: ['', 'تقریباً درست؛ به علامت تکیه دقت کنید.', 'Almost: check the accent.', 'Quase: atenção ao acento.', 'Майже: зверніть увагу на наголос.'],
  resWrong: ['', 'نوشتید: {x}', 'You wrote: {x}', 'Você escreveu: {x}', 'Ви написали: {x}'],
  alsoOk: ['También: {x}', 'این هم درست است: {x}', 'Also correct: {x}', 'Também correto: {x}', 'Також правильно: {x}'],
  sAnswerMode: ['Modo de respuesta', 'شیوه جواب دادن', 'Answer mode', 'Modo de resposta', 'Режим відповіді'],
  sAnswerHelp: ['', 'نوشتن جواب، یادگیری را محکم‌تر می‌کند.', 'Typing the answer makes it stick better.', 'Escrever a resposta ajuda a fixar.', 'Коли пишете відповідь, вона краще запам\'ятовується.'],
  modeType: ['Escribir', 'نوشتن', 'Type', 'Escrever', 'Писати'],
  sCardsPerDay: ['Tarjetas nuevas al día', 'کارت جدید در روز', 'New cards per day', 'Cartões novos por dia', 'Нових карток на день'],
  sCardsHelp: ['', 'برای همه مبحث‌های زمان فعل با هم حساب می‌شود.', 'Counted across all verb-tense topics together.', 'Vale para todos os temas de tempos verbais juntos.', 'Рахується для всіх тем часів дієслів разом.'],
  resetTensesBtn: ['Borrar progreso de tiempos verbales', 'پاک کردن پیشرفت زمان‌های فعل', 'Erase verb-tense progress', 'Apagar progresso de tempos verbais', 'Стерти прогрес часів дієслів'],
  resetTensesConfirm: ['', 'همه پیشرفت بخش زمان‌های فعل {name} پاک می‌شود. ادامه می‌دهید؟', 'All verb-tense progress of {name} will be erased. Continue?', 'Todo o progresso de tempos verbais de {name} será apagado. Continuar?', 'Увесь прогрес часів дієслів {name} буде стерто. Продовжити?'],
  conjNote: ['',
    'صرف فعل‌ها با قواعد اسپانیایی اسپانیا (همراه با vosotros و املای ۲۰۱۰ فرهنگستان) تولید و با جدول‌های مرجع آزموده شده است. فعل‌ها از فهرست لغات آمده‌اند. فعل‌هایی مثل gustar و llover که تقریباً فقط در یک شخص به کار می‌روند در تمرین نیستند.',
    'Conjugations are generated by rule for Spain Spanish (with vosotros and 2010 RAE spelling) and tested against reference tables. Verbs come from the vocabulary lists. Verbs used almost only in one person, such as gustar and llover, are not drilled.',
    'As conjugações são geradas por regras do espanhol da Espanha (com vosotros e a ortografia da RAE de 2010) e testadas com tabelas de referência. Os verbos vêm das listas de vocabulário. Verbos usados quase só numa pessoa, como gustar e llover, não entram nos exercícios.',
    'Відмінювання генерується за правилами іспанської Іспанії (з vosotros і правописом RAE 2010) і перевірене за довідковими таблицями. Дієслова взято зі списків лексики. Дієслова, що вживаються майже лише в одній особі, як-от gustar і llover, у вправах не трапляються.'],
  wordCount: ['{n} palabras', '{n} لغت', '{n} words', '{n} palavras', 'Слів: {n}'],
};

const IDX = { es: 0, fa: 1, en: 2, pt: 3, uk: 4 };

export const POS = {
  n: { fa: 'اسم', en: 'noun', pt: 'substantivo', uk: 'іменник' },
  v: { fa: 'فعل', en: 'verb', pt: 'verbo', uk: 'дієслово' },
  adj: { fa: 'صفت', en: 'adjective', pt: 'adjetivo', uk: 'прикметник' },
  adv: { fa: 'قید', en: 'adverb', pt: 'advérbio', uk: 'прислівник' },
  prep: { fa: 'حرف اضافه', en: 'preposition', pt: 'preposição', uk: 'прийменник' },
  conj: { fa: 'حرف ربط', en: 'conjunction', pt: 'conjunção', uk: 'сполучник' },
  pron: { fa: 'ضمیر', en: 'pronoun', pt: 'pronome', uk: 'займенник' },
  det: { fa: 'صفت اشاره، ملکی یا مقدار', en: 'determiner', pt: 'determinante', uk: 'займенник (означальний)' },
  interj: { fa: 'صوت', en: 'interjection', pt: 'interjeição', uk: 'вигук' },
  num: { fa: 'عدد', en: 'number', pt: 'numeral', uk: 'числівник' },
  phr: { fa: 'عبارت', en: 'expression', pt: 'expressão', uk: 'вираз' },
};

/* plural forms for counted nouns, chosen with Intl.PluralRules */
const NOUNS = {
  cards: { es: { one: 'tarjeta', other: 'tarjetas' }, fa: { other: 'کارت' }, en: { one: 'card', other: 'cards' }, pt: { one: 'cartão', other: 'cartões' }, uk: { one: 'картка', few: 'картки', many: 'карток', other: 'картки' } },
  words: { es: { one: 'palabra', other: 'palabras' }, fa: { other: 'لغت' }, en: { one: 'word', other: 'words' }, pt: { one: 'palavra', other: 'palavras' }, uk: { one: 'слово', few: 'слова', many: 'слів', other: 'слова' } },
  phrases: { es: { one: 'expresión', other: 'expresiones' }, fa: { other: 'عبارت' }, en: { one: 'phrase', other: 'phrases' }, pt: { one: 'expressão', other: 'expressões' }, uk: { one: 'вираз', few: 'вирази', many: 'виразів', other: 'вирази' } },
  verbs: { es: { one: 'verbo', other: 'verbos' }, fa: { other: 'فعل' }, en: { one: 'verb', other: 'verbs' }, pt: { one: 'verbo', other: 'verbos' }, uk: { one: 'дієслово', few: 'дієслова', many: 'дієслів', other: 'дієслова' } },
  results: { es: { one: 'resultado', other: 'resultados' }, fa: { other: 'نتیجه' }, en: { one: 'result', other: 'results' }, pt: { one: 'resultado', other: 'resultados' }, uk: { one: 'результат', few: 'результати', many: 'результатів', other: 'результату' } },
  days: { es: { one: 'día', other: 'días' }, fa: { other: 'روز' }, en: { one: 'day', other: 'days' }, pt: { one: 'dia', other: 'dias' }, uk: { one: 'день', few: 'дні', many: 'днів', other: 'дня' } },
};

const LOCALE = { es: 'es-ES', fa: 'fa-IR', en: 'en-GB', pt: 'pt-BR', uk: 'uk-UA' };

export function makeI18n(getL1) {
  const fmtNum = (lang, n) => Number(n).toLocaleString(LOCALE[lang]);
  const counted = (lang, noun, n) => {
    const forms = NOUNS[noun][lang];
    const cat = new Intl.PluralRules(LOCALE[lang]).select(n);
    return `${fmtNum(lang, n)} ${forms[cat] || forms.other}`;
  };
  const fill = (lang, s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => {
    if (k in NOUNS) return counted(lang, k, vars[k]);
    const v = vars[k];
    return typeof v === 'number' ? fmtNum(lang, v) : (v ?? '');
  });
  /* Spanish label */
  const es = (key, vars) => fill('es', T[key][0], vars);
  /* learner-language text (falls back to English) */
  const t = (key, vars) => {
    const l = getL1() || 'en';
    const s = T[key][IDX[l]] || T[key][IDX.en] || T[key][0];
    return fill(l, s, vars);
  };
  const tIn = (lang, key, vars) => fill(lang, T[key][IDX[lang]] || T[key][IDX.en], vars);
  return { es, t, tIn, fmtNum, counted, has: key => key in T };
}
