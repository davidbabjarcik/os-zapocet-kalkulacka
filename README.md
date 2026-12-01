# Kalkulačka zápočtu z OS

Neoficiálna kalkulačka bodov na zápočet z Operačných systémov (denné štúdium, 2026/2027).

**Otvoriť kalkulačku: https://davidbabjarcik.github.io/os-zapocet-kalkulacka/**

Pri každej zápočtovke zadáš buď body a maximum (napríklad 12 z 25), alebo percentá. Kalkulačka výsledok prepočíta na body z 30, pripočíta ostatné aktivity a ukáže:

- celkový počet bodov a či je to **dobre** alebo **zle**,
- výsledok v MAISe,
- limit bonusov a koľko sa z nich započíta,
- koľko percent treba z každej zápočtovky na zápočet.

| Body v MAISe | Hodnotenie |
|---|---|
| najviac 20 | Zle |
| viac ako 20 a menej ako 21 | Dobre, ale tesne (treba overiť) |
| aspoň 21 | Dobre |

Hodnotenie sa týka len bodov. Chýbajúce povinné podmienky sa zobrazia zvlášť.

## Výpočet

| Aktivita | Max. bodov |
|---|---:|
| Zápočtovka 1 | 30 |
| Zápočtovka 2 | 30 |
| COPYMASTER | 9 |
| IPC | 9 |
| IPC – dokumentácia | 2 |
| COPYMASTER – priebežná kontrola | 4 |
| Bleskovky | 20 |
| Pretesty | 8 |
| Samostatné úlohy | 32 |
| **Spolu** | **144** |

1. Percentá zo zápočtovky sa prepočítajú na 30 bodov.
2. Ak je niektorá zápočtovka pod 20 bodov, započíta sa najviac `(Z1 + Z2) / 2` bonusových bodov.
3. Súčet sa vynásobí 0,4. Do MAISu ide najviac 40 bodov a tretina bodov nad 40 sa pripočíta ku skúške.

## Čo si overiť u cvičiaceho

- **Prepočet testu:** pravidlá presne neopisujú prepočet testu s iným maximom na 30 bodov.
- **Bleskovky:** nie je jasné, či patria do limitu bonusov. V kalkulačke sa to dá prepnúť a predvolená je opatrnejšia možnosť.
- **Hranica na zápočet:** [študijný poriadok TUKE](https://ugv.fberg.tuke.sk/wp-content/uploads/2021/11/Studijny_poriadok_TUKE_regMSSRw.pdf) (§ 16 ods. 5, súbor nahraný v roku 2021) vyžaduje viac ako polovicu, teda viac ako 20 zo 40. Či stačí menej ako 21, treba overiť.

O zápočte rozhoduje cvičiaci. Zadané body sa ukladajú len v prehliadači.

## Spustenie a testy

Stačí otvoriť `index.html`, nič netreba inštalovať. Testy sa spúšťajú v Node.js:

```
node --test test/calc.test.js
```
