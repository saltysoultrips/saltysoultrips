// Last departure date of each package, taken from its description (2026-11-30).
// null = no fixed departure: the package never expires.
// Apply (from studio-saltysoultrips/):
//   npx sanity exec content/apply-package-dates.mjs --with-user-token
export default {
  // already departed
  "brasil": "2026-09-09",                          // 9-24 septiembre
  "praga": "2026-09-17",                           // 17-20 septiembre
  "este-canadiense": "2026-10-09",                 // salida 9 octubre 2026
  "cataluna-7-dias": "2026-10-18",                 // salida 18 octubre 2026
  "india-triangulo": "2026-10-30",                 // salida 30 octubre 2026
  "dubai-mauricio": "2026-11-03",                  // 3-13 noviembre 2026
  "estambul": "2026-11-06",                        // 6-13 noviembre 2026
  "riviera-mexicana-los-angeles-en-crucero": "2026-11-07", // 7-16 noviembre 2026
  "andalucia-7-dias-desde-canarias": "2026-11-08", // última salida 8 noviembre 2026
  "euskadi-8-dias": "2026-11-08",                  // salida 8 noviembre 2026
  "galicia-rias-baixas-8-dias": "2026-11-22",      // 22-29 noviembre 2026

  // December 2026
  "nueva-york-navidad": "2026-12-01",              // 1-8 diciembre
  "praga-viena": "2026-12-01",                     // 1-9 diciembre
  "malaga-diciembre-2026": "2026-12-04",           // 4-8 diciembre 2026
  "madeira": "2026-12-10",                         // 10-15 diciembre 2026
  "paris": "2026-12-14",                           // 14-17 diciembre 2026
  "estrasburgo-alsacia": "2026-12-14",             // 14-18 diciembre
  "disneyland-paris": "2026-12-19",                // 19-22 diciembre 2026
  "colombia-esencial-12-dias": "2026-12-22",       // salidas hasta 22 diciembre 2026

  // future departures
  "laponia-en-familia": "2027-01-13",              // 13-17 enero 2027
  "escapada-paris-7-dias-desde-madrid": "2027-02-28", // domingos hasta febrero 2027
  "jordania-ven-y-vivelo-8-dias": "2027-02-28",    // domingos hasta febrero 2027
  "nueva-york-maldivas": "2027-03-01",             // 1-14 marzo 2027
  "japon-semana-santa-2027": "2027-03-19",         // salida 19 marzo 2027
  "el-salvador-11-dias": "2027-03-28",             // domingos hasta marzo 2027
  "atenas-grecia-5-dias": "2027-03-31",            // miércoles hasta marzo 2027
  "argentina-imprescindible-12-dias": "2027-04-20", // salida 20 abril 2027
  "new-york-and-disney": "2027-05-03",             // 3-13 mayo 2027
  "japon-bali": "2027-05-03",                      // 3-16 mayo 2027
  "ruta-66-de-chicago-a-los-angeles": "2027-05-08", // 8-24 mayo 2027
  "dubai-5-dias": "2027-06-19",                    // salida 19 junio 2027
  "vietnam-bali-14-dias": "2027-09-30",            // salidas mayo-septiembre 2027
  "valencia-barcelona-4-dias": "2028-12-31",       // jueves hasta 2028

  // no fixed date: never expire
  "tanzania": null,
  "shanghai-magia-oriente": null,
  "vietnam-esencial-11-dias": null,
  "polinesia-francesa-11-dias": null,
  "sensaciones-de-india-12-dias": null,            // todos los martes
};
