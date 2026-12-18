# TF2 Mod Manager

Десктоп-приложение для управления модами Team Fortress 2 (Windows).

## Что умеет

- Показывает моды из папки `tf/custom`.
- Включение/выключение модов.
- Импорт модов перетаскиванием (drag & drop) файлов-архивов `.zip`, `.7z`, `.rar` в окно приложения.
- Импорт через выбор файлов.
- Удаление модов.

## Скачать и запустить (без сборки)

1. Откройте раздел **Releases**: https://github.com/<OWNER>/TF2-MODS/releases/latest
2. Скачайте архив `TF2-Mod-Manager-v1.0.0-win-x64.zip` из Assets.
3. Распакуйте архив в любую папку.
4. Запустите `TF2 Mod Manager.exe`.

> Если Windows SmartScreen показывает предупреждение (неподписанная сборка), нажмите «Подробнее» → «Выполнить в любом случае».

## Требования

- Windows 10/11 (x64)
- Установленная Team Fortress 2
- Для `.7z`/`.rar` может потребоваться установленный 7-Zip (`.zip` обычно работает без него)

## Сборка из исходников

Требования:
- Node.js 20+
- npm

```bash
npm install
npm run build
npm run start
```

Сборка релизного архива (Windows):

```bash
npm run dist:dir
```

Результат: `dist/win-unpacked/` (можно запустить `TF2 Mod Manager.exe`).

## Структура проекта

- `src/main/` — main/preload Electron
- `src/renderer/` — интерфейс (React + Vite)
- `scripts/` — скрипты сборки

## Лицензия

MIT (см. `LICENSE`, при добавлении).
