# Termwerk

**Algebra zum Anfassen.** Eine freie, interaktive Mathematikwerkstatt für den Browser – entwickelt für den Mathematikunterricht, insbesondere am bayerischen Gymnasium.

[**Termwerk im Browser öffnen**](https://tjrschmidbauer.github.io/termwerk/) · [**Anleitung (PDF)**](docs/anleitung.pdf) · [Anleitung als Text](docs/anleitung.md) · [Impressum](https://schmidbauer.io/impressum/) · [Datenschutz](https://schmidbauer.io/datenschutz/)

Ein Projekt von Tobias Schmidbauer · [schmidbauer.io](https://schmidbauer.io)

![Termwerk mit zwei Rechenwegen auf dem Blatt](docs/images/blatt.png)

Termwerk verbindet das Rechnen wie auf einem Schulheft mit einer frei gestaltbaren digitalen Arbeitsfläche. Schülerinnen und Schüler verschieben Terme und Gleichungen, erproben eigene Lösungswege und behalten die einzelnen Rechenschritte im Blick. Die App ist keine automatische Lösungsmaschine: Auch mathematisch zulässige Umwege sollen möglich bleiben. Sie läuft im Browser, ohne Anmeldung und ohne Server.

## Für Lehrkräfte

* [**Anleitung als PDF**](docs/anleitung.pdf): Schnellstart, Bedienung, Üben, Textaufgaben, QR-Codes, Beamer, Sicherung und Checkliste, mit Bildern.
* [Anleitung als Markdown](docs/anleitung.md): derselbe Text zum Lesen auf GitHub.

## In Bildern

| | |
|---|---|
| ![Textaufgabe in fünf Stufen](docs/images/textstufen.png) **Vom Text zur Gleichung** in fünf Stufen | ![Beamer-Ansicht mit zwei Wegen](docs/images/beamer.png) **Beamer:** Rechenwege vergleichen |
| ![Rechenweg als QR-Code](docs/images/qr.png) **Teilen** per QR-Code und Link | ![Übersicht der Rechenwege](docs/images/rechenwege.png) **Rechenwege:** zwei Wege, Einschränkung, Fehlersuche |
| ![Arbeitsblatt erstellen](docs/images/arbeitsblatt.png) **Arbeitsblätter** mit Musterlösung | ![Aufgabensammlung](docs/images/sammlung.png) **Aufgabensammlung** in drei Stufen ★ bis ★★★ |
| ![Falsche Antwort mit Erklärung](docs/images/fehler.png) **Typische Fehler** werden erklärt | ![Seite Lehrplan](docs/images/lehrplan.png) **Lehrplan:** alles zu einem Lernbereich |

## Schnellstart

1. Die Datei [index.html](index.html) herunterladen (in GitHub über die Schaltfläche zum Herunterladen der Rohdatei oder über **Code → Download ZIP**).
2. Im Browser öffnen. Auf einem iPad empfiehlt sich die über eine Website bereitgestellte Fassung in Safari, da lokale HTML-Dateien je nach iPadOS-Version nur in einer Vorschau geöffnet werden.
3. Über die Werkzeugleiste eine Rechnung, Gleichung, Aufgabe oder einen Graphen hinzufügen und direkt auf dem Blatt arbeiten.
4. Über das Dateimenü die Arbeitsfläche als JSON speichern oder ausdrucken; alles zusammen sichert die [Sicherung](#sicherung).

Die `index.html` funktioniert allein, auch per Doppelklick. Nur für die Installation als App und den Betrieb ohne Netz im Browser braucht es zusätzlich die übrigen Dateien auf einem https-Server (siehe [Selbst hosten](#selbst-hosten)). Kein Build, keine Paketinstallation, kein Backend und kein Konto erforderlich. Alternativ kann man im Projektordner lokal `python3 -m http.server 8000` starten und `http://localhost:8000` aufrufen.

## Bedienung

| Geste / Werkzeug | Funktion |
| --- | --- |
| Zahl, Variable, Vorzeichen oder Operator ziehen | Den gewählten Bestandteil umformen; die Vorschau zeigt den möglichen nächsten Schritt. |
| Halten | Die Auswahl auf einen größeren zusammengehörigen Ausdruck erweitern. |
| Zwischen Summanden ablegen | Summanden umordnen; auf gleichartigen Summanden ablegen, um zusammenzufassen. |
| Auf freie Fläche ziehen | Eine Nebenrechnung anlegen; ganze Rechnungen über das Gleichheitszeichen oder den Griff verschieben. |
| Rechten Verbindungspunkt ziehen | Zwei Gleichungen verknüpfen oder auf freier Fläche einen alternativen Rechenweg beginnen. |
| Lösung in eine Variable ziehen | Beispielsweise aus `x = 3` den Wert 3 in eine andere Gleichung einsetzen. |
| Senkrechten Befehlsstrich antippen | Eine Operation für beide Seiten eingeben, etwa `│ − 3` oder `│ : 2`. |
| Einkreisen | Mehrere Summanden oder Faktoren als Gruppe auswählen. |
| Schreibwerkzeug | Direkt auf die Fläche schreiben, Erkennungsvorschlag prüfen und übernehmen. |
| Rückgängig / Wiederholen | Lösungswege nachvollziehen und korrigieren. |

Nicht jede beliebige Geste ist mathematisch zulässig. Die App bietet für erkannte Kontexte passende Operationen an, weist ungültige Schritte zurück und lässt bewusst auch längere, korrekte Wege zu.

## Teilen

Eigene Aufgaben, Aufgaben aus der Sammlung, Rechenwege, Textaufgaben, Arbeitsblätter und gelöste Wege lassen sich als QR-Code oder Link weitergeben (**Als QR-Code teilen**). Bei eigenen Aufgaben und gelösten Wegen enthalten Code und Link die Aufgabe selbst. Bei Aufgaben aus der Sammlung, Rechenwegen und Textaufgaben (auch in Arbeitsblättern) verweisen sie auf Aufgaben, die in Termwerk enthalten sind. Es wird nichts hochgeladen. Links aus der lokal geöffneten `index.html` zeigen auf die öffentliche Website <https://tjrschmidbauer.github.io/termwerk/>. Zum Öffnen den Code mit der Kamera-App scannen oder den Link unter **Lernen → Unterricht → Aufgabe öffnen** einfügen. Auf das Blatt kommt nur, was man antippt.

## Beamer

**Lernen → Unterricht → Beamer** (oder **Datei → Ansicht → Beamer**) zeigt bis zu vier Rechenwege groß nebeneinander und deckt sie Zeile für Zeile auf. Blatt und Einstellungen bleiben unverändert.

## Textaufgaben

**Lernen → Üben → Textaufgaben** führt in fünf Stufen vom Text zur Gleichung: Angaben markieren, Variable festlegen, Terme und Gleichung aufstellen, rechnen und antworten.

## Installation

Von einer https-Adresse geöffnet, lässt sich Termwerk als App einrichten und startet danach auch ohne Netz.

- **iPad und iPhone:** in Safari auf **Teilen → Zum Home-Bildschirm** tippen.
- **Android, Chromebook, Rechner:** **Datei → Hilfe → App und Sicherung → Installieren**, wenn der Browser es anbietet, sonst über das Browsermenü.

Die installierte App hat auf iPad und iPhone einen eigenen Speicher. Wer schon in Safari gearbeitet hat, speichert dort zuerst eine Sicherung und lädt sie in der App. Für den Umzug aufs iPad dabei **Alles ersetzen** wählen; solange dort noch das unveränderte Startblatt liegt, ist dieser Knopf hervorgehoben. Gibt es eine neue Fassung, erscheint ein Hinweis; neu geladen wird erst auf Antippen.

## Sicherung

**Datei → Hilfe → App und Sicherung** speichert Blatt, eigene Aufgaben, Lernspuren, Rechenwege und Textaufgaben in einer Datei `Termwerk-Sicherung-JJJJ-MM-TT.json`. Beim Laden erscheint zuerst eine Vorschau:

- **Fortschritt ergänzen:** Das Blatt bleibt. Je Aufgabe zählt der weitere Stand: Ist eine Aufgabe in der Datei weiter, gilt der Stand aus der Datei. Eigene Lösungswege bleiben dabei erhalten, solange Platz ist (zwei je Aufgabe). Eigene Aufgaben kommen ohne Doppelte dazu.
- **Alles ersetzen:** Nach einer Rückfrage ist alles wie in der Datei.

Ist Termwerk in mehreren Fenstern offen, übernimmt jedes den Stand der anderen, bevor es selbst speichert; der Rückgängig-Verlauf beginnt dann neu.

Beides lässt sich mit **Rückgängig machen** zurücknehmen, bis die Seite neu geladen oder die nächste Datei geladen wird. Andere offene Fenster speichern nach dem Laden nichts mehr und bitten darum, neu zu laden.

Blatt-Dateien aus **Datei → Speichern** werden erkannt und wie bisher geöffnet. **Datei → Öffnen** und **Sicherung laden** prüfen jede Datei gleich streng; eine fehlerhafte Datei ändert nichts.

## Selbst hosten

Für eine eigene Website, etwa auf dem Schulserver, diese Dateien zusammen in einen Ordner legen; Unterordner sind möglich:

```text
index.html
manifest.webmanifest
sw.js
icons/
```

Installation und Betrieb ohne Netz setzen https voraus (oder `localhost`). Wer Manifest oder Icons ändert, erhöht `VERSION` in `sw.js`. Zum Ausprobieren im Projektordner `python3 -m http.server 8000` starten und `http://localhost:8000` aufrufen.

## Funktionsumfang und Unterricht

- Freie Arbeitsfläche mit Rechenwegen, Verbindungen, Abzweigungen und Nebenrechnungen.
- Termumformungen, lineare Gleichungen und Gleichungssysteme (Einsetzungs-, Gleichsetzungs- und Additionsverfahren), Brüche, Potenzen und Wurzeln.
- Funktionsgraphen, ausgewählte algebraische und funktionale Lernbereiche sowie Formeln und physikalische Anwendungsaufgaben.
- Aufgabensammlung mit Themen, Jahrgangsbezug, Anforderungsbereichen, gestuften Hilfen und Lösungen; Schwerpunkt Jahrgangsstufen 7–9.
- Aufgaben in drei Stufen (★ bis ★★★) mit „Schwerer“ und „Leichter“ sowie Erklärungen zu typischen Fehlern bei Termen, linearen Gleichungen und Ungleichungen.
- Lehrplanseite: alle Inhalte nach Jahrgang und Lernbereich.
- Regelkarten, Übungsangebote, Rechenwege (verschiedene Lösungswege, Einschränkungen, Fehlersuche) und lokale Lernspuren.
- Werkzeuge für Lehrkräfte: eigene Aufgaben, Import/Export und Druck.
- Finger-, Stift- und Mausbedienung; alternative Zielauswahl durch Antippen; Rechnen und Umstellen auch mit der Tastatur.

Die Aufgaben orientieren sich an [LehrplanPLUS Bayern](https://www.lehrplanplus.bayern.de/). Die Zuordnung zu Lernbereichen und Anforderungsbereichen ist ein didaktischer Vorschlag, keine amtliche Freigabe und kein vollständiger Lehrplanersatz.

## Datenschutz und Technik

Die Anwendung steckt vollständig in einer HTML-Datei (HTML, CSS, JavaScript); Manifest, Icons und der Service Worker `sw.js` kommen nur für Installation und Betrieb ohne Netz dazu und übertragen nichts an Dritte. Die mathematische Verarbeitung und die Handschrifterkennung erfolgen lokal im Browser. Schriften sind eingebettet; die Content Security Policy unterbindet externe Verbindungen der App (`connect-src 'none'`). Es sind keine Konten, Analyse- oder Trackingdienste eingebunden. Bei Bereitstellung im Internet gelten zusätzlich die Datenschutzbedingungen des jeweiligen Webhosters.

Arbeitsstände und Lernspuren werden im lokalen Browserspeicher gespeichert. Sie sind nicht geräteübergreifend synchronisiert und können beim Löschen von Browserdaten verloren gehen. Deshalb wichtige Arbeiten sichern. Es wird nichts übertragen: Der Speicher liegt auf dem Gerät, die Sicherungsdatei bleibt bei der Person, die sie erstellt. Sicherungen und Exporte enthalten eigene Eingaben und Lernspuren; beim Weitergeben entsprechend sorgfältig umgehen. Geteilte Links und QR-Codes enthalten eigene Aufgaben und Wege selbst; bei Sammlung, Rechenwegen und Textaufgaben verweisen sie auf die in Termwerk enthaltenen Aufgaben.

## Entwicklungsstand und bekannte Schwächen

Termwerk befindet sich in aktiver Entwicklung. Es ist für die Erprobung im Unterricht gedacht, aber noch kein vollständig validiertes Computeralgebrasystem.

| Bereich | Aktuelle Grenze |
| --- | --- |
| Mathematik | Umformungen mit Brüchen, Wurzeln und Quadraten werden mit Zufallsaufgaben gegengeprüft; Bruch- und Wurzelgleichungen erhalten eine Probe. Das ist kein Beweis: Geprüft wird an Stichproben, die Probe findet keine verloren gegangenen Lösungen, Ungleichungen haben keine Probe, und Definitionsmengen stehen als Bedingung da, nicht nach x aufgelöst (bei tan fehlen sie). |
| Funktionsanalyse | Kurvendiskussion für ganzrationale Funktionen bis Grad 4 und gebrochen-rationale bis Grad 2 in Zähler und Nenner (höher nur bei rationalen Nullstellen), numerisch gegengeprüft. Wurzel-, Betrags-, trigonometrische, Exponential- und Logarithmusfunktionen werden nicht unterstützt. |
| Direkte Manipulation | Beim Greifen wird der gefasste Ausdruck benannt, die Einheit lässt sich größer oder kleiner wählen. Es fehlen unter anderem: Variablen kürzen, quadratische Ergänzung, Faktorisieren wie bei x² + 5x + 6, p-q-Formel als Schritt, Wurzel im Nenner beseitigen. |
| Handschrift | Lokale, vereinfachte Zeichenerkennung. Brüche (eine Ebene verschachtelt), Hochzahlen und Wurzeln werden gelesen, gemessen jedoch nur mit künstlich erzeugten Strichen. Indizes werden nicht unterstützt; Zeichen, die sich berühren, und uneindeutige Zeichen können falsch erkannt werden. Vorschläge stets prüfen. |
| Touch und Layout | Die Fingerbedienung wurde vom Projektinitiator auf seinem iPad positiv beurteilt. Die jüngste visuelle Überarbeitung wurde noch nicht erneut auf realer Hardware geprüft. Kleine Displays, Stiftbedienung, Mehrfinger-Gesten und Safari brauchen weitere Tests. |
| Didaktik | Lehrplanabdeckung, Aufgabenvielfalt, AFB-Kennzeichnung und Rückmeldungen sind noch nicht flächendeckend fachlich validiert. |
| Barrierefreiheit | Tastaturbedienung, Screenreader, Fokusführung und Kontraste müssen umfassender geprüft werden. |
| Installation | Installation, Teilen der Sicherung und die installierte App wurden noch nicht auf einem echten iPad geprüft. |
| Wartbarkeit | Die Anwendung steckt derzeit bewusst in einer einzelnen HTML-Datei; mit wachsendem Umfang werden getrennte Module und reproduzierbare Builds sinnvoll. |

Die automatisierten Tests prüfen ausgewählte mathematische und Interaktionsfälle mit einem simulierten DOM. Sie ersetzen weder Browser- noch reale Gerätetests.

## Weiterentwicklung

### Priorität 1 – Stabilität und Bedienung

- Reale Testmatrix für iPad/Safari (Finger und Pencil), iPhone, Android, Chromebook und Desktop; dabei besonders eng stehende Terme und lange Rechenwege testen.
- Präzisere Griffbereiche, stabile Auswahl beim Halten und eindeutige Vorschauen auch bei negativen Zahlen, Brüchen und verschachtelten Ausdrücken.
- Systematische Äquivalenz-, Definitionsmengen- und Regressionstests; mathematisch richtige Umwege ebenso prüfen wie korrekte Ablehnungen.
- Handschrifterkennung lokal erweitern, Korrekturmöglichkeiten vereinfachen und mehrdeutige Zeichen besser behandeln.
- Rechenpfade und Verknüpfungen auch bei komplexen Gleichungssystemen lesbar halten.

### Priorität 2 – Unterrichtsqualität

- Aufgabenbank am Fachlehrplan systematisch überprüfen und bis zur Oberstufe ausbauen.
- Verschiedene Lösungswege vergleichen, Fehler diagnostizieren und begründen lassen; Hilfen stärker auf den konkreten Teilschritt abstimmen.
- Funktionsanalyse, Parameteruntersuchungen und mathematisch konsistente Verbindungen zwischen Graphen und Termen ausbauen.
- Barrierefreiheit verbessern und unabhängige Rückmeldungen von Lehrkräften und Lernenden sammeln.

### Später

- Optionale lokale Unterrichtsvorlagen, verbesserte Arbeitsblatt- und Lösungswegexporte.
- Modulare Quellcode-Struktur mit automatisierten Browser- und Gerätetests.
- Weiterführende experimentelle Interaktionsideen erst nach Stabilisierung der Kernfunktionen. Kein gemeinsames Ökosystem, kein Cloud-Zwang.

## Entwicklung und Tests

Die Datei `index.html` ist der aktuelle vollständige Quellcode. Die mitgelieferten JavaScript-Regressionstests benötigen lediglich Node.js und keine zusätzlichen Pakete. Im Projektordner ausführen:

```sh
for test in tests/*.cjs; do node "$test" || exit 1; done
```

Die Bedienung im Browser prüfen zusätzlich die Dateien unter `tests/browser/`, zum Beispiel `node tests/browser/pwa.cjs` (benötigt Playwright mit Chromium).

Fehlermeldungen und Verbesserungsvorschläge sind willkommen. Bei einem Fehler bitte Ausdruck, erwarteten Rechenschritt, tatsächliches Ergebnis sowie Gerät, Browser und Eingabemethode angeben. Keine personenbezogenen Schülerdaten hochladen.

## KI-Hinweis

Konzeption, didaktische Vorgaben und praktische Erprobung stammen von Tobias Schmidbauer. Die technische Umsetzung, Überarbeitung, Dokumentation und Teile der Testentwicklung entstanden mit Unterstützung generativer KI (ChatGPT/Codex und KI-Agenten). Die Anwendung selbst benötigt zur Laufzeit keine generative KI und keinen KI-Dienst. KI-generierter Code und didaktische Inhalte können Fehler enthalten; Hinweise und fachliche Prüfungen sind ausdrücklich erwünscht.

## Verwandte Programme

Das Prinzip, Terme direkt zu bewegen, ist auch aus Programmen wie Graspable Math und Algebra Touch bekannt. Termwerk ist ein unabhängiges Projekt und steht in keiner Verbindung zu ihnen.

Diese Seite ist ein privates Angebot und steht in keinem Zusammenhang mit meinem Dienstherrn oder einer Schule. Alle Inhalte, Einschätzungen und Meinungen sind ausschließlich meine persönliche, private Sicht.

## Lizenz

Der ursprüngliche Programmcode und die Projektdokumentation stehen unter der [MIT-Lizenz](LICENSE). Eine Nutzung, Veränderung und Weitergabe ist unter deren Bedingungen möglich.

Die eingebetteten Schriftarten **Space Grotesk** und **Atkinson Hyperlegible Next** werden separat unter der **SIL Open Font License 1.1** weitergegeben; siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) und die vollständigen Lizenztexte im HTML-Quellcode. Die MIT-Lizenz umfasst diese Drittanbieter-Schriften nicht.

Termwerk ist ein eigenständiges Projekt. Projektname, ts.-Marke und Websitegestaltung sind nicht als Freigabe von Markenrechten zu verstehen.
