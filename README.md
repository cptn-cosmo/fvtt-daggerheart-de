# Foundryborne – Deutsche Übersetzung

Deutsche Übersetzung für das [Foundryborne-Daggerheart-System](https://github.com/Foundryborne/daggerheart) in Foundry VTT: die gesamte Oberfläche und alle 15 Kompendien (über [Babele](https://gitlab.com/riccisi/foundryvtt-babele)).

> [!IMPORTANT]
> **Hope & Fear ist inoffiziell übersetzt.** Für die Inhalte aus „Hope & Fear“ gibt es noch keine offizielle deutsche Fassung. Namen, Begriffe und Regeltexte daraus sind eigene Übersetzungen und werden ersetzt, sobald offizielle Texte verfügbar sind. Darauf weist auch eine einmalige Chatnachricht an die SL beim ersten Start hin.

> [!WARNING]
> **Dieses Repository muss privat bleiben.** Die Grundregeln verwenden den Wortlaut des deutschen Regelwerks. Vor einer Veröffentlichung müssen diese Texte entfernt werden, und zwar auch aus der Git-Historie. Sie liegen in `translations/*.json`, `compendium/`, `lang/de.json` und `glossary/`.

## Voraussetzungen

| | Version |
| --- | --- |
| Foundry VTT | 14 |
| Daggerheart-System | 2.14.1 |
| Babele (benötigt libWrapper) | ab 2.9 |

## Installation

Weil das Repository privat ist, kann Foundry das Modul nicht über eine Manifest-URL installieren.

1. `daggerheart-de.zip` aus dem neuesten [Release](https://github.com/cptn-cosmo/fvtt-daggerheart-de/releases) herunterladen (mit GitHub-Anmeldung) oder mit `npm run pack` unter `dist/` selbst erzeugen.
2. Das Archiv in den Ordner `Data/modules/` von Foundry entpacken. Es enthält bereits den Ordner `daggerheart-de`.
3. In der Welt „Babele“, „libWrapper“ und dieses Modul aktivieren und als Sprache **Deutsch** einstellen.

Bereits in der Welt vorhandene Akteure und Gegenstände bleiben unverändert. Erst neu aus dem Kompendium gezogene Einträge sind deutsch.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `lang/de.json` | Oberfläche des Systems |
| `translations/*.json` | Übersetzungsspeicher der Grundregeln, je Kompendium Englisch → Deutsch |
| `translations/hope-and-fear/*.json` | Inoffizielle Texte zu Hope & Fear |
| `translations/overrides.json` | Ausnahmen für einzelne Felder |
| `compendium/` | Erzeugte Babele-Dateien, nicht von Hand ändern |
| `glossary/`, [GLOSSAR.md](GLOSSAR.md) | Wörterbuch der Regelbegriffe und Namen |
| `SRC/` | Lokale Quell-PDFs, von Git ausgeschlossen |

## Übersetzung ändern

Benötigt Node.js ab Version 20 und einen Klon des Systems. In den Beispielen liegt er unter `../daggerheart`.

```sh
npm run build -- ../daggerheart   # Kompendien nach einer Änderung neu erzeugen
npm test                          # Platzhalter, Verweise und Vollständigkeit prüfen
```

## Neue Systemversion

```sh
npm run update -- ../daggerheart           # schreibt alle neuen oder geänderten Texte in todo.json
# todo.json ausfüllen
npm run update -- ../daggerheart --apply   # übernimmt die ausgefüllten Texte
npm run build -- ../daggerheart && npm test
```

## Release erstellen

Ein Versions-Tag startet den Workflow `Release`. Er führt die Tests aus und veröffentlicht `daggerheart-de.zip` und `module.json` als Release. Die Version im Manifest kommt aus dem Tag.

```sh
git tag v1.0.0
git push origin v1.0.0
```

Von Hand gestartet (Actions → Release → Run workflow) baut er beide Dateien nur als Download des Laufs, ohne Release.

## Lizenz und Rechte

Der Programmcode steht unter der [MIT-Lizenz](LICENSE). Sie gilt nicht für Spieltexte und deren Übersetzungen.

This product includes materials from the Daggerheart System Reference Document 2.0, © Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at https://www.daggerheart.com. The materials have been modified: they were translated into German. There are no previous modifications by others. License: https://darringtonpress.com/license/

Daggerheart™ Compatible. Dieses Fanprojekt steht in keiner Verbindung zu Darrington Press, Critical Role oder Pegasus Spiele. Die deutschen Regeltexte sind urheberrechtlich geschütztes Material der jeweiligen Rechteinhaber.
