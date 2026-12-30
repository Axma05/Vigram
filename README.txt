VIGRAM: запуск настоящего мессенджера

A. Сервер (Supabase, есть бесплатный тариф)
 1. https://supabase.com -> регистрация -> New project.
 2. SQL Editor -> вставьте весь файл setup.sql -> Run.
 3. Authentication -> Sign In / Providers -> Email -> выключите "Confirm email".
    (Так проще для теста. Перед приглашением посторонних включите обратно и настройте свою почту.)
 4. Кнопка Connect или Project Settings -> API Keys: скопируйте Project URL и publishable (anon) key.
 5. Вставьте их в config.js. НИКОГДА не вставляйте secret / service_role ключ.

B. Сайт (GitHub Pages)
 1. Загрузите все файлы из этой папки в корень репозитория (старые файлы замените).
 2. Settings -> Pages -> Deploy from a branch -> main -> / (root) -> Save.
 3. Откройте выданный адрес. Установка: меню браузера -> "Установить" / "На экран Домой".

C. Проверка
 Зарегистрируйте два аккаунта на двух устройствах и найдите друг друга по логину.

Если названия пунктов в Supabase отличаются, пришлите скриншот.
