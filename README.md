# NaviLights

Trenażer do nauki rozpoznawania świateł nawigacyjnych i znaków dziennych statków według części C międzynarodowych przepisów o zapobieganiu zderzeniom na morzu (COLREG 1972).

## Uruchomienie

Pobierz repozytorium i otwórz `index.html` w przeglądarce. Instalacja ani połączenie z internetem nie są potrzebne.

Aplikację można też udostępnić studentom przez GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

## Moduły

- **Podstawy**: sektory świateł, zasady odczytu, znaki dzienne i wymagana widzialność.
- **Nauka**: symulator 41 przypadków w 7 tematach, z oznaczonym poziomem trudności. Statek można obracać, oglądać w nocy i w dzień, z podpisami i bez.
- **Sprawdzian**: test w trybie ćwiczenia lub egzaminu, z wyborem tematów, poziomu, liczby pytań, limitu czasu i progu zaliczenia. Wynik można wydrukować albo pobrać jako CSV.

Ten sam **kod zestawu** i te same ustawienia dają wszystkim identyczne pytania.

Wyniki i postępy są zapisywane tylko w przeglądarce użytkownika. Aplikacja nie wysyła ich na serwer i nie zabezpiecza przed ich zmianą, więc egzamin na ocenę wymaga nadzoru.

## Tematy

| Temat | Prawidło |
|---|---|
| Statki o napędzie mechanicznym | 23 |
| Statki żaglowe i wiosłowe | 25 |
| Na kotwicy i na mieliźnie | 30 |
| Statki pilotowe | 29 |
| Ograniczenia manewrowe i zanurzenie | 27, 28 |
| Statki zajęte połowem | 26, załącznik II |
| Holowanie i pchanie | 24, 27 c) |

Treść oparto na wydaniu ujednoliconym z 2018 r. Sylwetki, wymiary i odległości są uproszczone. Aplikacja jest pomocą dydaktyczną i nie zastępuje tekstu przepisów. Nie obejmuje m.in. reflektorów przy trałowaniu parami ani wodnosamolotów.

## Budowa

| Plik | Zawartość |
|---|---|
| `js/data.js` | baza jednostek: światła, znaki, opisy, poziomy |
| `js/models.js` | uproszczone bryły statków |
| `js/geometry.js` | sektory widoczności i rzutowanie |
| `js/render.js` | rysowanie scen |
| `js/quiz.js` | generator pytań |
| `js/app.js` | interfejs |

Testy (Node.js, bez zależności): `node tests/run.js`
