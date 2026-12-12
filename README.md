# ДЗ 2 — Electron + NSIS + GitHub Releases

## Что заменить в package.json
- `author.name`, `author.email` — ваше имя и почта
- `build.productName` и `build.nsis.shortcutName` — название приложения (у каждого своё)
- `build.appId` — например `com.<фамилия>.videocall`
- `build.copyright` — ваше имя
- `repository.url` — ссылка на ваш репозиторий

## Запуск
```bash
npm install
npm start
```

## Установщик
```bash
npm run dist     # результат в папке release/
```

## Релиз
Settings → Actions → General → Workflow permissions → **Read and write**. Затем:
```bash
git tag v1.0.0
git push origin v1.0.0
```
Через несколько минут `.exe` появится в Releases.
