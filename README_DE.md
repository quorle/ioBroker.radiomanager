# ioBroker.radiomanager

[English](README.md) | Deutsch

**0.6.1 Alpha — Entwicklungsversion, nicht produktionsreif.**

Radiosteuerung über vorhandene Alexa2-Instanzen. Die Sendersuche nutzt Radio Browser, die Wiedergabe TuneIn über Alexa2.

## Voraussetzungen
Node.js ab 22.19.0, js-controller ab 7.2.5, Admin ab 8.1.0, eingerichtetes Alexa2 mit TuneIn-fähigen Geräten sowie Internetzugang.

## Installation
Im Admin den Expertenmodus aktivieren und über eine benutzerdefinierte URL installieren:
`https://github.com/quorle/ioBroker.radiomanager/tree/release`
Nur den vorkompilierten Release-Branch nach erfolgreichen CI-Prüfungen installieren. Nicht main installieren, da der Build auf dem Zielsystem erhebliche Ressourcen beanspruchen kann. Bestehende Instanz behalten oder neue anlegen, RadioManager in der Admin-Seitenleiste öffnen und Browser aktualisieren.

## Konfiguration und Bedienung
Der Länderfilter begrenzt die Sendersuche (Standard DE). Geräte werden automatisch erkannt. Multiroom ist experimentell und standardmäßig deaktiviert. Der Konfig-Manager wurde entfernt. Im Admin Gerät auswählen, Sender suchen oder TuneIn-Sendernamen eingeben und abspielen. Favoriten speichern Sendernamen, der Verlauf enthält angeforderte Sender. Lautstärke, Stopp, Sleep-Timer und Wochenwecker sind gerätebezogen.

## Datenpunkte
Instanzpräfix voranstellen, z. B. radiomanager.0. Befehle mit ack=false schreiben.

| Pfad | Typ | Zugriff | Bedeutung |
|---|---|---|---|
| info.connection | Boolean | Lesen | Verbindung |
| catalog.query | String | Lesen/Schreiben | Suchbegriff |
| catalog.results | JSON-String | Lesen | Suchergebnisse |
| catalog.error | String | Lesen | Suchfehler |
| favorites | JSON-String | Lesen/Schreiben | Liste der Favoriten |
| recent | JSON-String | Lesen | Letzte Anforderungen |
| devices.*.station | String | Lesen/Schreiben | TuneIn-Sendername |
| devices.*.volume | Zahl | Lesen/Schreiben | Lautstärke in Prozent |
| devices.*.stop | Boolean | Lesen/Schreiben | Stopp |
| devices.*.sleepMinutes | Zahl | Lesen/Schreiben | Minuten, 0 deaktiviert |
| devices.*.sleepUntil | Zahl | Lesen | Abschaltzeitpunkt |
| devices.*.enabled | Boolean | Lesen/Schreiben | Steuerung aktiv |
| devices.*.displayName | String | Lesen/Schreiben | Anzeigename |
| devices.*.alarms | JSON-String | Lesen/Schreiben | Wochenwecker |
| devices.*.name / title / artist / album / artwork / provider / error | String | Lesen | Geräte- und Wiedergabeinformationen |
| devices.*.playing / reachable / group | Boolean | Lesen | Status |

Weckerbeispiel: `[{"time":"07:00","days":[1,2,3,4,5],"station":"Bayern 3","enabled":true}]`. Server-Ortszeit, Sonntag=0. In Blockly den Baustein „steuere“ statt „aktualisiere“ verwenden, damit ack=false gesetzt wird.

## VIS-2
Native Widgets sind **noch nicht enthalten**. Geplant sind Player, Mini-Player, Favoriten, Cover, Wecker, Sleep-Timer und Multiroom. Die native VIS-2-Schnittstelle soll ohne Simple-API verwendet werden. Bis dahin können vorhandene VIS-2-Widgets mit den oben genannten Datenpunkten verbunden werden.

## Fehlerbehebung
Bei Suchproblemen catalog.query mit ack=false beschreiben und catalog.results sowie catalog.error kontrollieren. Funktioniert dies, Browserkonsole, installierte UI-Version und Sitzungsrechte prüfen. Bei HTTP 403 nicht die Authentifizierung deaktivieren. Bei fehlenden Geräten Alexa2 und TuneIn prüfen. Adapterprotokoll und GitHub-Prüfläufe bei Fehlermeldungen angeben.

## Einschränkungen
Radio Browser liefert keine verifizierten TuneIn-IDs. Doppelte Sendernamen sind möglich. Multiroom ist experimentell. Wecker können bei Ausfall verpasst oder nach Neustart wiederholt werden. Sleep-Timer werden zyklisch geprüft. Admin-Browsertests sind noch nicht vollständig erfolgt.

## Entwicklung
npm install, npm test, npm run lint und npm run test:integration ausführen. CI erstellt und prüft das Installationspaket vor Veröffentlichung des Release-Branches. VIS-2-Vorlage: https://github.com/ioBroker/ioBroker.vis-2-widgets-react-template

## Lizenz
MIT — quorle.
