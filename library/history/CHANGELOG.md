# Летопись версий проекта ELAR (`elar.group`)

## [1.6.1] — 2026-12-31 (Блок 13: Инженерный аудит и исправление 7 боевых ошибок поиска и калькулятора)
### Сделано:
- **Поиск и фильтрация ГОСТ ([public-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/public-queries.ts)):**
  - Исправлен поиск кириллических стандартов `ГОСТ` в SQLite (независимо от регистра `ГОСТ`/`гост`).
  - Исправлен раздельный ввод размера (`шпилька м12 1000`, `болт м10 40`) — склейка в единый токен размера и точный фильтр по диаметру и длине.
  - Введён приоритет совпадения одиночного числа с диаметром (`шайба 12` → сначала `М12`, а не `М8` с покрытием `12 мкм`) и рейтинг ходовых базовых стандартов (`DIN 933/931/ГОСТ 7798`, `DIN 934/ГОСТ 5915`, `DIN 125/127`, `DIN 975`) при широких запросах без указания стандарта.
- **Калибровка весов БД ([fastener-normalizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/fastener-normalizer.ts), [calibrate-weights.ts](file:///Users/das/Projects/ELAR/scripts/calibrate-weights.ts)):**
  - Добавлена физическая валидация и санитарное исправление `weight_per_1000_kg` (устранение ошибок граммов/упаковок на `1 979` позициях и заполнение нулевых весов).
- **Инженерная защита конструктора узла и каскад (`шт ↔ кг`) ([calculator/route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/calculator/route.ts), [WeightCalculator.tsx](file:///Users/das/Projects/ELAR/src/components/WeightCalculator.tsx)):**
  - Исключены гайки и болты с мелким/левым шагом резьбы из стандартного узла; сортировка болтов переведена на ближайшую расчётную длину (`55 мм` раньше `60 мм`) + автопереход `DIN 933 → DIN 931` на длинных болтах.
  - Запрещено молчаливое смешивание нержавейки (`A2/A4`) с чёрной/оцинкованной сталью и занижение прочности без явного предупреждения `mismatchNote`.
  - Во вкладку `шт ↔ кг` добавлен каскадный выбор **«Категория → Стандарт → Диаметр → Длина»** и точность массы до `0.001` кг для мелкого крепежа.

## [1.6.0] — 2026-12-31 (Блок 12: Инженерный Супер-Калькулятор крепежа /calculator #5)
### Сделано:
- Создан API [api/catalog/calculator/route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/calculator/route.ts) с 2 режимами: живой поиск позиций с весом `weight_per_1000_kg` и инженерный конструктор болтового узла (расчёт длины болта по толщине пакета, момента затяжки, диаметра отверстия и подбор реальных SKU комплекта Болт + Гайка + Шайбы).
- Полностью обновлён [WeightCalculator.tsx](file:///Users/das/Projects/ELAR/src/components/WeightCalculator.tsx) и [calculator/page.tsx](file:///Users/das/Projects/ELAR/src/app/calculator/page.tsx) с добавлением комплекта или расчётного количества в «Ваш заказ» в 1 клик, а также выведена кнопка «Калькулятор» в шапку [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx).

## [1.5.0] — 2026-12-31 (Блок 11: Личный кабинет B2B /account и рассылка поступлений с Excel #6, #9)
### Сделано:
- **Схема БД и беспарольная авторизация ЛК:**
  - В [schema.ts](file:///Users/das/Projects/ELAR/src/lib/db/schema.ts) добавлены таблицы `b2b_customers`, `customer_otp_challenges`, `newsletter_campaigns`, `newsletter_deliveries` и `orders.customer_id`.
  - В [customer-auth.ts](file:///Users/das/Projects/ELAR/src/lib/auth/customer-auth.ts) и [smtp-mailer.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/smtp-mailer.ts) реализована беспарольная авторизация по E-mail + одноразовому 6-значному коду (с защитой HMAC, `honeypot`, `rate limiting` и Double Opt-In по 152-ФЗ РФ / ФЗ-38).
  - Созданы API [api/account/auth/route.ts](file:///Users/das/Projects/ELAR/src/app/api/account/auth/route.ts), [api/account/profile/route.ts](file:///Users/das/Projects/ELAR/src/app/api/account/profile/route.ts) и [api/account/unsubscribe/route.ts](file:///Users/das/Projects/ELAR/src/app/api/account/unsubscribe/route.ts).
- **Личный кабинет `/account` и интеграция с витриной:**
  - Созданы [account/page.tsx](file:///Users/das/Projects/ELAR/src/app/account/page.tsx) и [CustomerAccountClient.tsx](file:///Users/das/Projects/ELAR/src/components/CustomerAccountClient.tsx): карточка ЮЛ/ИП, персональная скидка `CLIENT_INN`, управление подпиской на новинки, история заказов и кнопка **«Повторить заказ в 1 клик»**.
  - В [CheckoutModal.tsx](file:///Users/das/Projects/ELAR/src/components/CheckoutModal.tsx) и [api/orders/route.ts](file:///Users/das/Projects/ELAR/src/app/api/orders/route.ts) подключены автоподстановка реквизитов из ЛК, применение персональной скидки клиента и предложение сохранить кабинет после заказа; в [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) и [SiteFooter.tsx](file:///Users/das/Projects/ELAR/src/components/SiteFooter.tsx) добавлена кнопка «Кабинет ЮЛ/ИП».
  - В [CookieBanner.tsx](file:///Users/das/Projects/ELAR/src/components/CookieBanner.tsx) и [privacy/page.tsx](file:///Users/das/Projects/ELAR/src/app/privacy/page.tsx) убраны оставшиеся упоминания «паллеты отгрузки».
- **Пульт рассылок и постоянных клиентов в `/admin`:**
  - В [admin-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/admin-queries.ts), [api/admin/customers/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/customers/route.ts), [api/admin/newsletter/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/newsletter/route.ts) и [AdminDashboard.tsx](file:///Users/das/Projects/ELAR/src/components/AdminDashboard.tsx) добавлены вкладки **«🏢 Постоянные клиенты»** (назначение персональных скидок и доверенного ИНН) и **«📧 Рассылка поступлений»** (подбор складских позиций, тест менеджеру, фоновая рассылка с `List-Unsubscribe` и прикреплённым `.xlsx`-файлом).

## [1.4.0] — 2026-12-31 (Блок 10: Большой спринт по фидбэкам отдела продаж #7, #8, #10–#23)
### Сделано:
- **Поисковое ядро, разделение DIN/ГОСТ и сортировка (`#13`, `#14`, `#19`):**
  - В [schema.ts](file:///Users/das/Projects/ELAR/src/lib/db/schema.ts) добавлена числовая колонка `diameter_mm` с автозаполнением и индексом `idx_products_dia_mm_len`; в [public-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/public-queries.ts) внедрена естественная сортировка от меньшего размера к большему (`М6×8 → М6×10 → М6×12...`) с переключателем на витрине.
  - Из `search_text` и основного `WHERE` поиска убрано автоподмешивание стандартов-аналогов: запросы по `DIN` и `ГОСТ` больше не смешиваются в одной выдаче, сохраняя раздельные карточки и SEO.
  - Расширен справочник `STANDARD_ANALOG_GROUPS` в [fastener-normalizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/fastener-normalizer.ts) до 45+ промышленных групп `DIN ↔ ГОСТ ↔ ISO`, устранен префиксный баг `DIN 1 / DIN 93`, переписан `findProductAnalogs()` с проверкой конструктивного подтипа, материала и класса прочности.
  - В [elar-naming-canonizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/elar-naming-canonizer.ts) и [smetiz-sync.ts](file:///Users/das/Projects/ELAR/src/lib/parser/smetiz-sync.ts) уточнено распознавание перфорации и подтипов анкеров, добавлена защита от повторного размножения фасовочных дублей (`#11`).
- **Два склада с понятной географией (`#8`, `#22`):**
  - Собственный склад переименован на витрине в **«Склад Ломоносов / Петергоф»** с отдельным фильтром-тумблером «В наличии · отгрузка сегодня».
  - Индикатор **«Удалённый склад (1–2 дн.)»** подключен к реальным агрегированным остаткам всех активных поставщиков из `competitor_offers` с безопасным обезличенным округлением объёма (`более 10 000 шт.`, `более 50 000 шт.`, `в наличии`).
- **100% переход на штуки и «Ваш заказ» (`#7`, `#15`, `#23`):**
  - Карточки каталога, [ProductPurchaseBox.tsx](file:///Users/das/Projects/ELAR/src/components/ProductPurchaseBox.tsx), [SizeMatrixGrid.tsx](file:///Users/das/Projects/ELAR/src/components/SizeMatrixGrid.tsx), [BulkSpecImporter.tsx](file:///Users/das/Projects/ELAR/src/components/BulkSpecImporter.tsx), [CheckoutModal.tsx](file:///Users/das/Projects/ELAR/src/components/CheckoutModal.tsx), [orders/route.ts](file:///Users/das/Projects/ELAR/src/app/api/orders/route.ts), [pallet-share/route.ts](file:///Users/das/Projects/ELAR/src/app/api/pallet-share/route.ts), [yml-generator.ts](file:///Users/das/Projects/ELAR/src/lib/feeds/yml-generator.ts) и Закупочный радар [admin-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/admin-queries.ts) переведены на поштучный учёт (`шт.`), «Паллета отгрузки» переименована в **«Ваш заказ»**.
- **Левый сайдбар фильтров, материалы и инфоблок доставки (`#10`, `#12`, `#16`, `#17`, `#18`, `#20`, `#21`):**
  - В [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) фильтры перенесены в левый сайдбар (`1. Стандарт → 2. Диаметр → 3. Длина → 4. Материал → 5. Покрытие → 6. Класс прочности`) с живыми выпадающими автоподсказками `SuggestInput`, укрупненными шрифтами и полным автосбросом при смене категории.
  - Нержавеющая сталь `А2`, `А4` и `Латунь` убраны из чипсов «Покрытие» в [context-filters.ts](file:///Users/das/Projects/ELAR/src/lib/catalog/context-filters.ts) и оставлены строго в «Материале».
  - В шапку, информационную полосу витрины, правую колонку и на страницу [about/page.tsx](file:///Users/das/Projects/ELAR/src/app/about/page.tsx) добавлены очевидные условия работы компании, самовывоза и доставки по РФ.

## [1.2.8] — 2026-12-23 (Симметричный блок фильтров фиксированной высоты lg:h-[252px])
### Сделано:
- В [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) блок фильтров переведен на 5 фиксированных однострочных полос с постоянной высотой `lg:h-[252px]` — нижний блок с выдачей и паллетой теперь абсолютно неподвижен при выборе любого вида крепежа.

## [1.2.7] — 2026-12-23 (Фиксация ленты категорий и устранение прыжков страницы)
### Сделано:
- В [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) кассетная лента категорий перенесена выше адаптивного блока фильтров (сразу под строкой поиска), добавлены `min-h-[168px]`, `items-start` и `[overflow-anchor:none]`, чтобы кнопки категорий не прыгали под курсором при смене высоты фильтров.

## [1.2.6] — 2026-12-23 (Плавность переключения фильтров и точный подбор чертежей)
### Сделано:
- В [blueprint-map.ts](file:///Users/das/Projects/ELAR/src/lib/media/blueprint-map.ts) и [public-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/public-queries.ts) приоритет подбора чертежа и JPG-рендера перенесен на точное наименование изделия (`r.name`) перед названием категории, чтобы изделия из общих разделов («Высокопрочный крепеж», «Рым-болты» и др.) всегда получали свой реальный чертеж.
- В [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) убрана задержка 220мс при кликах по вкладкам и фильтрам (оставлена 180мс только для текстового ввода), зафиксирован контейнер чертежа `aspect-[4/3]`, добавлен мгновенный сброс старой схемы при смене категории и плавный переход `transition-opacity`.

## [1.2.5] — 2026-12-23 (Персональная ссылка мессенджера MAX)
### Сделано:
- В [requisites.ts](file:///Users/das/Projects/ELAR/src/lib/company/requisites.ts) и [.env.example](file:///Users/das/Projects/ELAR/.env.example) ссылка MAX обновлена с общей `https://max.ru` на персональный профиль менеджера (извлечен из QR-кода).

## [1.2.4] — 2026-12-23 (Фикс socks5h:// для мгновенной отправки 2FA в админке /admin)
### Сделано:
- В [telegram-transport.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/telegram-transport.ts) схема прокси переведена с `socks5://` на `socks5h://` (DNS-резолвинг на стороне прокси, как `curl --socks5-hostname`) — устранены таймауты при отправке 2FA-кода во время входа в `/admin`.

## [1.2.3] — 2026-12-23 (Фикс работы фильтров и /admin по HTTP в локальной сети до SSL)
### Сделано:
- В [proxy.ts](file:///Users/das/Projects/ELAR/src/proxy.ts) и [api/admin/auth/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/auth/route.ts) флаг `secure` для cookies `elar_shield` и `elar_admin_session` переведен с жесткого `NODE_ENV === "production"` на определение реального протокола (`x-forwarded-proto === "https"` или `https:`). Теперь фильтры, поиск и админка работают в офисной локальной сети по HTTP и автоматически включат `Secure` при переходе на HTTPS.

## [1.2.2] — 2026-12-23 (Подключение SMTP-почты для уведомлений и КП)
### Сделано:
- Установлен `nodemailer` и создан модуль [smtp-mailer.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/smtp-mailer.ts).
- Подключена автоматическая отправка писем менеджеру (`sale@elar.group`) и клиенту (при указании e-mail) из [api/orders/route.ts](file:///Users/das/Projects/ELAR/src/app/api/orders/route.ts) и [services/telegram-order-bot/index.ts](file:///Users/das/Projects/ELAR/services/telegram-order-bot/index.ts).

## [1.2.1] — 2026-12-23 (Фикс SOCKS5-транспорта Telegram для сервера РФ)
### Сделано:
- Добавлен пакет `socks-proxy-agent` и единый транспорт [telegram-transport.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/telegram-transport.ts) для `2FA`, уведомлений о заказах и polling-бота через `TELEGRAM_SOCKS5_PROXY` (исключает `ETIMEDOUT` на сервере РФ).

## [1.2.0] — 2026-12-23 (Шаги 8.1–8.3: Закрытие всех блокеров преддеплойного аудита)
### Сделано:
- Создана страница политики 152-ФЗ РФ [privacy/page.tsx](file:///Users/das/Projects/ELAR/src/app/privacy/page.tsx) (`/privacy`) и добавлена ссылка в [CheckoutModal.tsx](file:///Users/das/Projects/ELAR/src/components/CheckoutModal.tsx) и подвал витрины.
- Обновлен `<company>ООО «Система ресурсов»</company>` в YML-фиде [yml-generator.ts](file:///Users/das/Projects/ELAR/src/lib/feeds/yml-generator.ts), актуализированы [robots.txt](file:///Users/das/Projects/ELAR/public/robots.txt) (`Sitemap:`) и [llms.txt](file:///Users/das/Projects/ELAR/public/llms.txt).
- В [radar-import/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/radar-import/route.ts) установлен лимит загрузки файлов `10 МБ`.
- В [elar-naming-canonizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/elar-naming-canonizer.ts) устранено задвоение первого слова у `759` позиций, удалены тестовые заказы из БД, выполнен `VACUUM` + `PRAGMA optimize`.
- Обновлен [ecosystem.config.cjs](file:///Users/das/Projects/ELAR/deploy/ecosystem.config.cjs) под единого бота и ежедневный горячий бэкап БД [prod-db-backup.sh](file:///Users/das/Projects/ELAR/scripts/prod-db-backup.sh), сгенерированы боевые `scrypt`-хэши паролей и секреты в `.env`.

## [1.1.0] — 2026-12-23 (Шаг 7.8: Реквизиты ООО «Система ресурсов» и актуальные контакты на витрине и в КП)
### Сделано:
- По согласованию с владельцем обновлен [.project-identity](file:///Users/das/Projects/ELAR/.project-identity) (`ООО «Система ресурсов»` — единое юрлицо для `elar.group`).
- Создан единый справочник [requisites.ts](file:///Users/das/Projects/ELAR/src/lib/company/requisites.ts) с реквизитами `ООО «Система ресурсов»` (ИНН `7840070398`, КПП `470701001`, ОГРН `1177847311586`, Владимировка зд. 1/1, рублевый счет Райффайзенбанка) и контактами (`+7 (812) 467-86-20`, `sale@elar.group`, WhatsApp/MAX `+7 (921) 426-80-78`, Telegram `@ELAR_service_bot`).
- Обновлены шапка и добавлен B2B-подвал в [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx), шапка [product/[slug]/page.tsx](file:///Users/das/Projects/ELAR/src/app/product/%5Bslug%5D/page.tsx), мессенджеры [messengers.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/messengers.ts) и печатное КП [quote/page.tsx](file:///Users/das/Projects/ELAR/src/app/orders/%5BorderNumber%5D/quote/page.tsx).

## [1.0.9] — 2026-12-23 (Шаг 7.7: Очистка 1080 замороженных позиций и расширенный ИНН-скоринг в Telegram)
### Сделано:
- Из таблицы `products` удалены `1 080` непрофильных позиций, ранее отсеченных канонизатором и вызывавших ложные алерты в пульте владельца (`is_frozen = 0` в базе).
- Создан общий модуль [telegram-notify.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/telegram-notify.ts) и подключен в [services/telegram-order-bot/index.ts](file:///Users/das/Projects/ELAR/services/telegram-order-bot/index.ts) + [api/orders/route.ts](file:///Users/das/Projects/ELAR/src/app/api/orders/route.ts): при любом заказе (с сайта или из Telegram) в группу команды отправляется полная карточка клиента (наименование, ЮЛ/ИП, ИНН/КПП/ОГРН, адрес, контакт `@username` и телефон), детальный скоринг (светофор 🟢/🟡/🔴, статус ЕГРЮЛ, дата регистрации, уставный капитал, факторы риска) и состав заказа (с пометкой Склад ЭЛАР / Закупка).
- В боте добавлен шаг ручного ввода организации (`WAIT_COMPANY`), если ключ `DADATA_API_KEY` еще не задан, и включен `dns.setDefaultResultOrder("ipv4first")` для стабильного long-polling.

## [1.0.8] — 2026-12-23 (Шаг 7.6: Подключение живого Telegram-бота @ELAR_service_bot для 2FA и заказов)
### Сделано:
- В локальный `.env` (вне Git) подключены токен `@ELAR_service_bot`, `TELEGRAM_ADMIN_CHAT_ID=-1006074798404` и включен реальный режим 2FA (`TELEGRAM_2FA_STUB=false`).
- В [messengers.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/messengers.ts) и [.env.example](file:///Users/das/Projects/ELAR/.env.example) ссылка на Telegram-бот обновлена на `https://t.me/ELAR_service_bot`.
- В [admin-auth.ts](file:///Users/das/Projects/ELAR/src/lib/auth/admin-auth.ts) убрана передача строки прокси в текстовых ответах 2FA.
- В [services/telegram-order-bot/index.ts](file:///Users/das/Projects/ELAR/services/telegram-order-bot/index.ts) и [services/telegram-owner-bot/index.ts](file:///Users/das/Projects/ELAR/services/telegram-owner-bot/index.ts) объединена работа единого бота `@ELAR_service_bot`: в личке — прием оптовых заказов от 30 000 ₽ с ИНН-скорингом, в закрытой группе команды — пульт владельца (`/status`, `/stop`, `/resume`, аудит 10%/20%) и уведомления о заказах/2FA.

## [1.0.7] — 2026-12-22 (Шаг 7.5: Правки менеджера Лерчика по фильтрам, покрытиям HDG/YZN и прокси Telegram)
### Сделано:
- В локальный `.env` (вне Git) сохранен SOCKS5-прокси `TELEGRAM_SOCKS5_PROXY` для стабильной работы Telegram-ботов.
- В [elar-naming-canonizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/elar-naming-canonizer.ts) и [canonize-catalog.ts](file:///Users/das/Projects/ELAR/src/lib/parser/canonize-catalog.ts) покрытия переведены на международные коды **`HDG`** (вместо `Гор.Zn`) и **`YZN`** (вместо `ZnЖ`), выполнен пересчет каталога (`56 852` позиций).
- В [context-filters.ts](file:///Users/das/Projects/ELAR/src/lib/catalog/context-filters.ts), [public-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/public-queries.ts), [api/catalog/search/route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/search/route.ts), [page.tsx](file:///Users/das/Projects/ELAR/src/app/page.tsx) и [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) реализованы все 4 замечания менеджера:
  1. Динамическая шкала диаметров `getAvailableDiameters()` строго по фактическому наличию в поиске (включая `М18`, `М22`, `М27` и др.);
  2. Ручной ввод стандарта/типа в строке `ТИП / СТАНДАРТ`;
  3. Линейка выбора классов прочности `4,8`, `5,8`, `6,8`, `8,8`, `10,9`, `12,9`;
  4. Поле ручного ввода точной длины в мм;
  5. Разделение нержавеющей стали на отдельные кнопки **`Нерж. А2`** и **`Нерж. А4`**, а также фильтры **`Гор. цинк (HDG)`** и **`Желт. цинк (YZN)`**.
- Все 4 обращения менеджера в `/admin` переведены в статус `DONE`.

## [1.0.6] — 2026-12-22 (Шаг 7.4-Б: Парсеры открытой матрицы Лерчика, правило общего прайса ОПМ и импорт Excel)
### Сделано:
- В [price-engine.ts](file:///Users/das/Projects/ELAR/src/lib/pricing/price-engine.ts) и [opm-sklad-sync.ts](file:///Users/das/Projects/ELAR/src/lib/parser/opm-sklad-sync.ts) уточнено правило по ОПМ: скидка `1–3%` для витрины считается **от открытых конкурентов** или **от расчетного общего прайса ОПМ (`+25%` к дилерской закупке)**, а не от дилерской цены Лерчика (чтобы исключить продажу в убыток при перекупке).
- Создан [open-suppliers-sync.ts](file:///Users/das/Projects/ELAR/src/lib/parser/open-suppliers-sync.ts) (`npm run sync:suppliers`) и подключен в [services/price-radar/index.ts](file:///Users/das/Projects/ELAR/services/price-radar/index.ts):
  - **Пуролат** (`purolat.com`): сбор позиций с ценами и остатками СПб;
  - **СВМ** (`svm24.ru`): сбор крепежа из разделов `/catalog/krep/` через JSON-LD `ItemList`;
  - **КРЕПКОМ** (`krepcom.ru`): сбор карточек и цен из `sitemap_products.part1.xml` через JSON-LD `Product`;
  - **1001 КРЕПЕЖ** (`1001krep.ru`): скачивание и парсинг открытых `.xlsx` прайс-листов со страницы `/price`;
  - **ЛЕТФИКС** (`letfix.ru`): добор редкой номенклатуры (`8.8 / 10.9 / 12.9 / A2 / A4`) через канонизатор ЭЛАР.
- Установлен пакет `xlsx` и расширены [api/admin/radar-import/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/radar-import/route.ts) + [AdminDashboard.tsx](file:///Users/das/Projects/ELAR/src/components/AdminDashboard.tsx): добавлена 1-клик загрузка файлов **`.xlsx` / `.xls` / `.csv`** прямо в Закупочный радар.

## [1.0.5] — 2026-12-22 (Шаг 7.4-А: Эталонная девятка поставщиков, ядро «Ниже всех» и B2B Онлайн-Склад ОПМ)
### Сделано:
- Обновлен реестр эталонных поставщиков в [competitors.json](file:///Users/das/Projects/ELAR/content/competitors.json), [competitors.csv](file:///Users/das/Projects/ELAR/content/competitors.csv) и [schema.ts](file:///Users/das/Projects/ELAR/src/lib/db/schema.ts): оставлены строго **8 компаний из таблицы менеджера** (`Стройметиз`, `ОПМ Онлайн-Склад`, `Пуролат`, `СВМ`, `КРЕПКОМ`, `1001 КРЕПЕЖ`, `Оникс Крепёж`, `ЛЕТФИКС`) + **9-я компания `Проминвест` с жестким ограничением `SHPILKI_ONLY` (строго только по резьбовым шпилькам)**. Остальные 11 старых компаний удалены из реестра и БД.
- В [price-engine.ts](file:///Users/das/Projects/ELAR/src/lib/pricing/price-engine.ts) внедрен алгоритм `recalculateLowestMarketPrices()` («Гарантированно ниже всех утвержденных конкурентов на 1–3%»): приведение всех цен к единому знаменателю за 1 шт, карантин аномальных провалов `> 40%` от медианы по позиции (`QUARANTINE_40`) и проверка предохранителей убытка (`10%` / `20%`).
- Создан авторизованный B2B-коннектор [opm-sklad-sync.ts](file:///Users/das/Projects/ELAR/src/lib/parser/opm-sklad-sync.ts) (`npm run sync:opm`) с хранением доступа строго в `.env`: выгружает живые остатки складов ОПМ (СПб и МСК), корректно пересчитывает единицы `[шт]` и `[тыс.шт]`, сопоставляет позиции и расширяет матрицу ЭЛАР новыми каноническими SKU `EL-XXXXXX`.
- В [services/price-radar/index.ts](file:///Users/das/Projects/ELAR/services/price-radar/index.ts) подключен единый цикл синхронизации (Сметиз + Проминвест-шпильки + B2B-склад ОПМ + пересчет минимальной цены рынка).

## [1.0.4] — 2026-12-22 (Шаг 7.3: Сбор предложений менеджера в /admin и HTTPS-туннель)
### Сделано:
- Добавлена таблица `manager_feedback` в [schema.ts](file:///Users/das/Projects/ELAR/src/lib/db/schema.ts), API [api/admin/feedback/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/feedback/route.ts) и вкладка **«💡 Предложить доработку»** в [AdminDashboard.tsx](file:///Users/das/Projects/ELAR/src/components/AdminDashboard.tsx).
- Установлен `cloudflared` и запущен защищенный HTTPS-туннель к локальной витрине и `/admin` для демонстрации менеджеру.

## [1.0.3] — 2026-12-22 (Шаг 7.2: Умные контекстные фильтры «Штангенциркуль-хамелеон»)
### Сделано:
- Создана конфигурация контекстных профилей [context-filters.ts](file:///Users/das/Projects/ELAR/src/lib/catalog/context-filters.ts) (отдельно для саморезов/шурупов, шайб/стопорных колец, гаек, болтов, винтов, шпилек, анкеров/дюбелей, заклепок).
- В [public-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/public-queries.ts) и [api/catalog/search/route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/search/route.ts) добавлена фильтрация по чипсам конструкции (`subtype`) и покрытия/материала (`finish`).
- В [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) панель автоматически перестраивает шкалу диаметров, скрывает «Длину» там, где её нет (шайбы/гайки), и показывает ровно 2 понятные полоски чипсов без перегрузки интерфейса.

## [1.0.2] — 2026-12-22 (Шаг 7.1: Канонизатор названий ЭЛАР, артикулы EL-XXXXXX и шлюз-фильтр)
### Сделано:
- Удалены 3 непрофильные позиции из `warehouse_stock`.
- Создан [elar-naming-canonizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/elar-naming-canonizer.ts) и встроен обязательным шлюзом-фильтром в [smetiz-sync.ts](file:///Users/das/Projects/ELAR/src/lib/parser/smetiz-sync.ts): ни одна строка со стоп-словами или без распознанного стандарта/профиля ЭЛАР больше не попадает на витрину.
- Добавлена закрытая таблица `supplier_sku_map` в [schema.ts](file:///Users/das/Projects/ELAR/src/lib/db/schema.ts) и выполнен прогон [canonize-catalog.ts](file:///Users/das/Projects/ELAR/src/lib/parser/canonize-catalog.ts) (`npm run canonize:catalog`): `56 434` SKU переведены на фирменный стандарт названий ЭЛАР и артикулы `EL-XXXXXX`, `1 080` непрофильных позиций отсечены шлюзом.

## [1.0.1] — 2026-12-22 (Растровые JPG 1000×1000 для Яндекс.Товаров и Директа)
### Сделано:
- Установлен `sharp` и создан генератор [yandex-feed-images.ts](file:///Users/das/Projects/ELAR/src/lib/media/yandex-feed-images.ts) (`npm run media:yandex`), сформированы **12 светлых студийных карточек `JPG 1000×1000 px`** в `public/images/yandex/` с аккуратным водяным знаком **`ELAR.GROUP`**.
- В [blueprint-map.ts](file:///Users/das/Projects/ELAR/src/lib/media/blueprint-map.ts) добавлена `getYandexImagePath()`, подключена в YML-фид [yml-generator.ts](file:///Users/das/Projects/ELAR/src/lib/feeds/yml-generator.ts) (`<picture>`) и в микроразметку `Schema.org/Product` на [product/[slug]/page.tsx](file:///Users/das/Projects/ELAR/src/app/product/%5Bslug%5D/page.tsx).

## [1.0.0-rc1] — 2026-12-21 (Шаг 6.3: Финальный аудит Белого + Черного хакеров и комплект VPS РФ)
### Сделано:
- Проведен глубокий двухконтурный аудит безопасности (White-Box + Black-Box по контуру ELAR 2.0) и устранены 5 тонких векторов:
  1. Закрыт обход `guardCatalogApi` через подделку заголовка `Sec-Fetch-Site` ([shield.ts](file:///Users/das/Projects/ELAR/src/lib/security/shield.ts));
  2. Исключена отдача кода 2FA в браузер при `NODE_ENV=production` и усилена генерация runtime-секретов ([admin-auth.ts](file:///Users/das/Projects/ELAR/src/lib/auth/admin-auth.ts));
  3. Добавлено экранирование `\u003c` против XSS в `JSON-LD` карточек товаров ([product/[slug]/page.tsx](file:///Users/das/Projects/ELAR/src/app/product/%5Bslug%5D/page.tsx));
  4. Разграничены права `MANAGER` (скидки 0..15%, чтение склада) и `OWNER` (редактирование себестоимости склада, скидки >15%, `EMERGENCY_STOP`);
  5. Включены HTTP Security Headers (`X-Frame-Options: DENY`, `nosniff`, `poweredByHeader: false`) в [next.config.ts](file:///Users/das/Projects/ELAR/next.config.ts) и усилен [scripts/hacker-scan.sh](file:///Users/das/Projects/ELAR/scripts/hacker-scan.sh).
- Подготовлен комплект выкладки на российский VPS по 152-ФЗ РФ: [deploy/nginx-elar.conf](file:///Users/das/Projects/ELAR/deploy/nginx-elar.conf), [deploy/ecosystem.config.cjs](file:///Users/das/Projects/ELAR/deploy/ecosystem.config.cjs) и [ИНСТРУКЦИЯ_ПО_ВЫКЛАДКЕ_НА_VPS_РФ.txt](file:///Users/das/Projects/ELAR/docs/ИНСТРУКЦИЯ_ПО_ВЫКЛАДКЕ_НА_VPS_РФ.txt).

## [0.7.1] — 2026-12-21 (Шаг 6.2: Программное SEO и GEO)
### Сделано:
- Созданы отдельные карточки товаров [product/[slug]/page.tsx](file:///Users/das/Projects/ELAR/src/app/product/%5Bslug%5D/page.tsx) с `generateMetadata`, микроразметкой `JSON-LD` (`Schema.org/Product` + `Offer`, НДС 22%), авторскими чертежами `ELAR.GROUP` и перелинковкой на применимые аналоги.
- Добавлены динамический [sitemap.ts](file:///Users/das/Projects/ELAR/src/app/sitemap.ts) (до 5 000 приоритетных SKU в первой карте) и [public/llms.txt](file:///Users/das/Projects/ELAR/public/llms.txt) для ИИ-поиска (GEO).

## [0.7.0] — 2026-12-21 (Шаг 6.1: Генератор YML/XML фида для Яндекс.Товаров)
### Сделано:
- Реализован генератор эталонных YML/XML-фидов [yml-generator.ts](file:///Users/das/Projects/ELAR/src/lib/feeds/yml-generator.ts) и защищенный секретным ключом маршрут [api/feeds/yandex/[secret]/route.ts](file:///Users/das/Projects/ELAR/src/app/api/feeds/yandex/%5Bsecret%5D/route.ts).
- Фид в реальном времени выгружает до 25 000+ активных SKU с ценой `-1%..-3%` ниже эталона, авторскими чертежами `ELAR.GROUP`, параметрами ГОСТ/DIN/твердости/фасовки и `sales_notes` «Опт ЮЛ/ИП от 30 000 р., кратно уп., с НДС 22%».

## [0.6.3] — 2026-12-21 (Шаг 5.4: Пульт владельца в Telegram-боте и Красный рубильник EMERGENCY_STOP)
### Сделано:
- Реализован **Telegram-пульт владельца** ([services/telegram-owner-bot/index.ts](file:///Users/das/Projects/ELAR/services/telegram-owner-bot/index.ts) → `npm run bot:owner`): алярмы `> 10%`, карточки авто-рубильника `≥ 20%` с кнопками «Разморозить / Оставить на паузе» и глобальная кнопка `EMERGENCY_STOP`.
- Добавлен API управления рубильником [api/admin/settings/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/settings/route.ts) (строго только для роли `OWNER`) и журнал событий предохранителей.

## [0.6.2] — 2026-12-21 (Шаг 5.3: Закупочный радар внутри заказа /admin/orders/[id])
### Сделано:
- Реализована функция [getAdminOrderProcurementRadar](file:///Users/das/Projects/ELAR/src/lib/db/admin-queries.ts) и защищенная страница [admin/orders/[id]/page.tsx](file:///Users/das/Projects/ELAR/src/app/admin/orders/%5Bid%5D/page.tsx).
- Внутри каждого заказа менеджер видит наличие и себестоимость на **Своем складе ЭЛАР**, предложения конкурентов/поставщиков из `competitor_offers`, разницу цены и итоговую маржу сделки в ₽ и % с индикаторами риска (`>10%` / `≥20%`).

## [0.6.1] — 2026-12-21 (Шаг 5.2: Закрытая Админка /admin с 2FA в группе Telegram)
### Сделано:
- Реализована двухфакторная аутентификация (2FA) для `/admin` ([admin-auth.ts](file:///Users/das/Projects/ELAR/src/lib/auth/admin-auth.ts), [api/admin/auth/route.ts](file:///Users/das/Projects/ELAR/src/app/api/admin/auth/route.ts)): пароль (`OWNER` / `MANAGER`) + 6-значный код в закрытую группу Telegram (с режимом безопасной заглушки `TELEGRAM_2FA_STUB=true` до подключения бота и `TELEGRAM_SOCKS5_PROXY`).
- Создан закрытый слой админки [admin-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/admin-queries.ts), API-роуты `/api/admin/{orders,discounts,warehouse,radar-import}` и интерфейс [AdminDashboard.tsx](file:///Users/das/Projects/ELAR/src/components/AdminDashboard.tsx) на `/admin`: заказы со светофором ИНН-скоринга, ручные скидки менеджера, склад ЭЛАР и 1-клик загрузка прайсов конкурентов.

## [0.6.0] — 2026-12-21 (Шаг 5.1: Разведка 18 конкурентов, Ценовой движок и Закупочный радар)
### Сделано:
- Проведена разведка открытых каналов всех 18 поставщиков из `content/competitors.json` без обхода капч и без зависаний: подтверждены открытые прайсы/разделы у `prominvest.spb.ru`, `opm.ru`, `letfix.ru`, `kmp-trade.ru`, `himtex.su`, `rus-bolt.ru`, `metizsnab.ru`, `1001krep.ru`, `vinto-vek.ru`, `bolt.ru`; защищенные экранами сайты выведены на шлюз 1-клик загрузки прайсов.
- Реализован модуль ценового ядра [price-engine.ts](file:///Users/das/Projects/ELAR/src/lib/pricing/price-engine.ts): универсальный импортер прайс-листов конкурентов с пересчетом `кг / шт / 1000шт → эквивалент упаковки SKU` и аудит предохранителей владельца (`ALARM_10` и авто-рубильник `KILLSWITCH_20`).
- Создан и запущен сервис [services/price-radar/index.ts](file:///Users/das/Projects/ELAR/services/price-radar/index.ts) (`npm run radar:sync`): загружено `17 841` предложение эталона `smetiz.ru` и `11 387` живых оптовых предложений завода/базы `prominvest.spb.ru` (СПб) в `competitor_offers`.

## [0.5.2] — 2026-12-21 (Шаг 4.3: Омниканальные заказы — Telegram-бот, WhatsApp и MAX)
### Сделано:
- Добавлен [messengers.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/messengers.ts) и встроены быстрые кнопки **Telegram / WhatsApp / MAX** в шапку терминала, «Паллету отгрузки» (с передачей состава заказа, НДС 22% и веса ТК) и окно импорта заявок.
- Реализован **Telegram-бот заказов** ([services/telegram-order-bot/index.ts](file:///Users/das/Projects/ELAR/services/telegram-order-bot/index.ts), `npm run bot:orders`): прием списков и `.csv/.txt`, подбор через `spec-matcher.ts`, контроль порога `30 000 ₽`, проверка ИНН со скорингом и сохранение в БД (`channel = 'TELEGRAM'`).

## [0.5.1] — 2026-12-21 (Шаг 4.2: Бесплатный ИНН-скоринг и печатное PDF-КП)
### Сделано:
- Реализован бесплатный скоринг благонадежности контрагента по ИНН ([inn-scoring.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/inn-scoring.ts)): проверка статуса ЕГРЮЛ/ЕГРИП, возраста компании, уставного капитала, отметки недостоверности ФНС со светофором `GREEN / YELLOW / RED` и кэшированием на 7 дней в закрытую таблицу `inn_scoring_cache`.
- Создана защищенная HMAC-токеном печатная форма КП / заявки на счет [quote/page.tsx](file:///Users/das/Projects/ELAR/src/app/orders/%5BorderNumber%5D/quote/page.tsx) (A4, НДС 22%, вес ТК, кнопка печати/PDF) и подключена в [CheckoutModal.tsx](file:///Users/das/Projects/ELAR/src/components/CheckoutModal.tsx).

## [0.5.0] — 2026-12-21 (Шаг 4.1: Железный Купол защиты + Заказ от 30 000 ₽ по ИНН + Сверка склада)
### Сделано:
- Проведено сопоставление собственного склада ([warehouse-reconcile.ts](file:///Users/das/Projects/ELAR/src/lib/parser/warehouse-reconcile.ts)): `2 300` позиций привязаны к каталогу, `376` без цены у эталона активированы, `549` уникальных складских позиций добавлены на витрину с ценой ниже рынка (`-1.5%..-3%`). Итого активных SKU с ценами: `18 529`.
- Внедрен «Железный Купол ELAR 2.0» ([shield.ts](file:///Users/das/Projects/ELAR/src/lib/security/shield.ts), [src/proxy.ts](file:///Users/das/Projects/ELAR/src/proxy.ts), [public/robots.txt](file:///Users/das/Projects/ELAR/public/robots.txt), [_export-chunk/route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/_export-chunk/route.ts)): `HMAC`-тикет сессии, проверка `FCrDNS` поисковиков/ИИ (SEO+GEO), поведенческий rate-limit и ловушка для скрейперов.
- Реализовано оформление заказа по 1 полю ИНН ([dadata.ts](file:///Users/das/Projects/ELAR/src/lib/integrations/dadata.ts), [by-inn/route.ts](file:///Users/das/Projects/ELAR/src/app/api/company/by-inn/route.ts), [orders/route.ts](file:///Users/das/Projects/ELAR/src/app/api/orders/route.ts), [CheckoutModal.tsx](file:///Users/das/Projects/ELAR/src/components/CheckoutModal.tsx)): проверка контрольной суммы ИНН, серверный контроль порога `≥ 30 000 ₽`, `honeypot`, тайм-чек и согласие 152-ФЗ РФ.

## [0.4.2] — 2026-12-21 (Шаг 3.3: Умный импорт заявок списком / Excel / CSV)
### Сделано:
- Разработан алгоритм пакетного сопоставления заявок [spec-matcher.ts](file:///Users/das/Projects/ELAR/src/lib/matcher/spec-matcher.ts) + серверный API [api/catalog/match-spec/route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/match-spec/route.ts) (разбор текста, TSV из Excel, CSV, пересчет `шт/тыс.шт/кг` в целые упаковки, подбор аналогов `DIN ↔ ГОСТ ↔ ISO`).
- Создан интерфейс [BulkSpecImporter.tsx](file:///Users/das/Projects/ELAR/src/components/BulkSpecImporter.tsx) и встроен в [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) с загрузкой `.csv/.tsv/.txt`, вставкой примера, выбором замен и отправкой всей заявки в «Паллету отгрузки».

## [0.4.1] — 2026-12-21 (Шаг 3.2: Интерактивная «Шахматка размеров» и синонимы поиска)
### Сделано:
- Добавлена интерактивная **«Шахматка размеров» (`Диаметр × Длина`)** [SizeMatrixGrid.tsx](file:///Users/das/Projects/ELAR/src/components/SizeMatrixGrid.tsx) + серверный API [api/catalog/matrix/route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/matrix/route.ts) с переключателем отображения `₽/уп. ↔ ₽/шт. ↔ ₽/кг` и фильтром по стандартам `DIN/ГОСТ/ISO`.
- В [public-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/public-queries.ts) расширено распознавание жаргона снабженца (`цб/бц/оц`, `гц`, `жц`, `выс/вп`, `нерж`, `12х50`).
- В [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) добавлен мгновенный переключатель `Список и Аналоги ↔ Шахматка размеров (Ø × L)`.

## [0.4.0] — 2026-12-21 (Шаг 3.1: Главная B2B-витрина «Цифровой Штангенциркуль & Кассетный Склад»)
### Сделано:
- Реализована главная страница [src/app/page.tsx](file:///Users/das/Projects/ELAR/src/app/page.tsx) и интерактивный B2B-терминал [CaliperTerminal.tsx](file:///Users/das/Projects/ELAR/src/components/CaliperTerminal.tsx) в утвержденном стиле «Цифровой Штангенциркуль».
- Создан API-поиск [route.ts](file:///Users/das/Projects/ELAR/src/app/api/catalog/search/route.ts) и расширен изолированный слой [public-queries.ts](file:///Users/das/Projects/ELAR/src/lib/db/public-queries.ts): быстрый поиск по токенам, шкала диаметров `M3–M48`, фильтр длины, тумблер высокопрочки, подбор применимых аналогов (`DIN ↔ ГОСТ ↔ ISO`), продажа строго кратно упаковкам и паллета отгрузки с порогом `30 000 ₽` и весом ТК.

## [0.3.5] — 2026-12-21 (Шаг 2.3: Авторские SVG-чертежи с водяным знаком ELAR.GROUP)
### Сделано:
- Создан генератор [blueprint-generator.ts](file:///Users/das/Projects/ELAR/src/lib/media/blueprint-generator.ts) и карта [blueprint-map.ts](file:///Users/das/Projects/ELAR/src/lib/media/blueprint-map.ts) (`npm run media:generate`).
- Сгенерированы 12 инженерных SVG-чертежей основных групп крепежа в `public/images/blueprints/` (болты, гайки, шайбы, винты, шпильки, анкеры, саморезы, такелаж, заклепки, хомуты, дюбели, перфорированный крепеж) в стиле «Цифровой Штангенциркуль» с защитным водяным знаком **`ELAR.GROUP`**.

## [0.3.4] — 2026-12-21 (Шаг 2.2: Движок парсера, санитайзер HTML, пересчет упаковок и импорт склада)
### Сделано:
- Утвержден уникальный дизайн Вариант №1 **«Цифровой Штангенциркуль & Кассетный Склад»** в [docs/brand.md](file:///Users/das/Projects/ELAR/docs/brand.md) с продажей строго кратно упаковкам и супер-поисковиком + аналогами в качестве главного ядра.
- Расширена схема БД [src/lib/db/schema.ts](file:///Users/das/Projects/ELAR/src/lib/db/schema.ts): добавлены поля твердости/высокопрочности (`hardness`, `is_high_strength`), кратности упаковки (`sell_by_pack`, `pack_pieces`, `pack_weight_kg`, `price_per_pack_rub`, `price_per_piece_rub`, `price_per_kg_rub`) и чекпоинты `parser_checkpoints`.
- Созданы модули Агента-парсера: [html-sanitizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/html-sanitizer.ts), [fastener-normalizer.ts](file:///Users/das/Projects/ELAR/src/lib/parser/fastener-normalizer.ts), [smetiz-sync.ts](file:///Users/das/Projects/ELAR/src/lib/parser/smetiz-sync.ts), [legacy-warehouse-import.ts](file:///Users/das/Projects/ELAR/src/lib/parser/legacy-warehouse-import.ts).
- Протестирована загрузка с эталона `smetiz.ru`: загружены первые `500 SKU` (`23` категории, `109` стандартов, `4` позиции отсечены карантином цен), а также импортированы `2 850` собственных складских позиций в закрытую таблицу `warehouse_stock`.

## [0.3.3] — 2026-12-21 (Назначение Агента-парсера № 26 и регламент сбора номенклатуры)
### Сделано:
- Назначен и регламентирован **Агент-парсер открытых прайсов, фидов и номенклатуры (Роль № 26)**: [docs/roles/parser-agent.md](file:///Users/das/Projects/ELAR/docs/roles/parser-agent.md) и русскоязычная памятка [docs/РЕГЛАМЕНТ_РАБОТЫ_АГЕНТА_ПАРСЕРА.txt](file:///Users/das/Projects/ELAR/docs/РЕГЛАМЕНТ_РАБОТЫ_АГЕНТА_ПАРСЕРА.txt).
- Закреплены правила: фильтрация HTML-ханипотов (скрытые DOM-ловушки/ссылки), принцип «нулевого зависания» с мгновенным переключением на альтернативные открытые каналы (`sitemap.xml`, открытые прайсы `.xlsx/.csv/.yml`, `JSON-LD`), обязательная нормализация единиц измерения (`1 шт / 1000 шт / 1 кг / уп`) и санитарный карантин `> 40%`.
- Приоритет **Шага 2.2** в `docs/plan.md` переключен на полную номенклатуру и цены по эталону `smetiz.ru` (свой склад — только фоновая подсказка для менеджера в `/admin`).

## [0.3.2] — 2026-12-21 (Шаг 2.1: Архитектура и инициализация БД SQLite)
### Сделано:
- Установлен `better-sqlite3` и создана схема БД `data/elar.db` (12 таблиц: `categories`, `standards`, `products`, `warehouse_stock`, `competitors`, `competitor_offers`, `manager_discounts`, `inn_scoring_cache`, `orders`, `order_items`, `system_settings`, `price_engine_logs`).
- Реализован изолированный публичный слой запросов `src/lib/db/public-queries.ts` (исключена утечка себестоимости склада, цен эталона и конкурентов).
- Загружен справочник 18 конкурентов/поставщиков из `content/competitors.json` и базовые настройки предохранителей убытка (`10%`, `20%`, `40%`, `30 000 ₽`).

## [0.3.1] — 2026-12-21 (Шаг 1.3: Инициализация ядра Next.js 16 + дизайн-система ELAR.GROUP)
### Сделано:
- Инициализирован чистый каркас **Next.js 16.5.3 (App Router + Turbopack) + React 19.3.1 + TypeScript 5 + Tailwind CSS 4.3.3** под **Node.js `v24.24.0` LTS / npm `11.21.3`**.
- Создана спецификация дизайн-системы `docs/brand.md` (индустриальный B2B-терминал `ELAR.GROUP`, палитра, табличная типографика, стандарт водяного знака).
- Настроены `src/app/globals.css`, `src/app/layout.tsx` (`lang="ru"`) и стартовый экран `src/app/page.tsx`, исключены тяжелые локальные папки (`backups`, `materials`, `data`, `storage`, `tmp`) в `tsconfig.json`.
- Успешно пройдены `npm run build`, `scripts/check.sh` и `scripts/hacker-scan.sh` (🟢).

## [0.3.0] — 2026-12-21 (Переход на архитектуру ELAR 2.0 с нуля на Next.js)
### Сделано:
- Принято стратегическое решение об отказе от платного продления 1С-Битрикс в пользу собственной сверхбыстрой B2B-платформы **ELAR 2.0 (Next.js + TypeScript + Tailwind CSS + БД)**.
- Бренд-материалы и реквизиты сохранены в `materials/legacy-brand/`, дамп старого склада сохранен в `backups/2026-12-21_rsystemru_bitrix_clean.sql.gz` (для импорта собственных остатков под распродажу в оборот), 4,7 ГБ кода старого Битрикса полностью удалены из проекта и GitHub.
- Сохранен реестр 18 отслеживаемых конкурентов/поставщиков РФ в `content/competitors.json` и `content/competitors.csv` (главный эталон матрицы и цены — `smetiz.ru`).
- Полностью обновлены `AGENTS.md`, `docs/spec.md`, `docs/plan.md`, `docs/test-plan.md`, роли команды и регламент экономии токенов с точной матрицей моделей пользователя (`Carbon` / `Hydrogen` / `Helium` / `Neon`).

## [0.2.1] — 2026-12-21 (Закон эффективной экономии токенов)
- Внедрен регламент экономии токенов и рекомендации моделей.

## [0.1.0–0.2.0] — 2026-12-21 (Инициализация проекта и первичный аудит старого сайта)
- Создана структура управления проектом, проведен аудит старого сайта, выявивший нецелесообразность сохранения старой CMS.
