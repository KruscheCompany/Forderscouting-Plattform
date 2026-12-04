# Funding source default logos

Default logos for the funding sources (PAV-217). The file name is the `key` of the funding source; a logo uploaded to the funding source in the Strapi admin panel (Content Manager → Funding Source) overrides the file. `landkreis` and `stiftung` have no default file on purpose (the app shows a generic icon unless a logo is uploaded).

All flags come from Wikimedia Commons and are tagged *Public domain* there (licence checked 2026-11-27 via the Commons API).

| Key | Commons file | Licence |
| --- | --- | --- |
| `eu` | [Flag_of_Europe.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Europe.svg) | Public domain |
| `bund` | [Flag_of_Germany.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Germany.svg) | Public domain |
| `baden-wuerttemberg` | [Flag_of_Baden-Württemberg.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Baden-Württemberg.svg) | Public domain |
| `bayern` | [Flag_of_Bavaria_(lozengy).svg](https://commons.wikimedia.org/wiki/File:Flag_of_Bavaria_(lozengy).svg) | Public domain |
| `berlin` | [Flag_of_Berlin.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Berlin.svg) | Public domain |
| `brandenburg` | [Flag_of_Brandenburg.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Brandenburg.svg) | Public domain |
| `bremen` | [Flag_of_Bremen.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Bremen.svg) | Public domain |
| `hamburg` | [Flag_of_Hamburg.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Hamburg.svg) | Public domain |
| `hessen` | [Flag_of_Hesse.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Hesse.svg) | Public domain |
| `mecklenburg-vorpommern` | [Flag_of_Mecklenburg-Vorpommern.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Mecklenburg-Vorpommern.svg) | Public domain |
| `niedersachsen` | [Flag_of_Lower_Saxony.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Lower_Saxony.svg) | Public domain |
| `nordrhein-westfalen` | [Flag_of_North_Rhine-Westphalia.svg](https://commons.wikimedia.org/wiki/File:Flag_of_North_Rhine-Westphalia.svg) | Public domain |
| `rheinland-pfalz` | [Flag_of_Rhineland-Palatinate.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Rhineland-Palatinate.svg) | Public domain |
| `saarland` | [Flag_of_Saarland.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Saarland.svg) | Public domain |
| `sachsen` | [Flag_of_Saxony.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Saxony.svg) | Public domain |
| `sachsen-anhalt` | [Flag_of_Saxony-Anhalt_(state).svg](https://commons.wikimedia.org/wiki/File:Flag_of_Saxony-Anhalt_(state).svg) | Public domain |
| `schleswig-holstein` | [Flag_of_Schleswig-Holstein.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Schleswig-Holstein.svg) | Public domain |
| `thueringen` | [Flag_of_Thuringia.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Thuringia.svg) | Public domain |

## Federal state keys

The key of a Bundesland is its title, lowercased, with `ä ö ü ß` written `ae oe ue ss` and every other run of characters turned into a hyphen (`Baden-Württemberg` becomes `baden-wuerttemberg`). A Bundesland whose key has no file here shows the generic icon. The key is set once, when the source is created; renaming the Bundesland later renames the source but keeps its key, so the logo file still matches.

Stage had these federal states on 2026-11-27: Rheinland-Pfalz, Schleswig-Holstein, plus two test entries (`Fördermittelland`, `test`) that have no flag.
