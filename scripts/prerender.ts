import {incorporarFichasEditoriales,incorporarBarriosEditoriales,rutaLaTatuajeria} from "../client/src/data/fichasEditoriales.ts";
import { metaDescripcion, tituloPagina, valoracionVisible } from "../client/src/lib/seo.ts";
import { construirJsonLdResenas } from "../shared/opiniones.mjs";
import { guiaTatuajesCoruna as gt, mapaEstudio, mapaResenasTatuajeria as mr } from "../client/src/data/guiaTatuajesCoruna.ts";
import { comunidadDeCiudad } from "../client/src/lib/comunidades.ts";
import { TEXTO_IVA, TITULAR, PRECIOS_SEMANALES } from "../client/src/lib/destacadosContrato.ts";
import { negocioFueraDeEspana } from "../shared/fuera-espana.mjs";
import { esFichaTier1, robotsDeBarrio, robotsDeCategoria, robotsDeCiudad, robotsDeFicha } from "../shared/indexacion.mjs";
import { htmlAnuncioCiudad } from "../client/src/data/anunciosCiudad.ts";
/**
 * Pre-rendering script for SEO.
 * Generates static HTML files with REAL visible content inside <div id="root">
 * so search engines can index without JavaScript.
 *
 * Run after `vite build`: tsx scripts/prerender.ts
 */

import fs from "fs";
/* ── Destacado Limpitro (limpiezadesofasdomicilio.madrid) en limpieza ── */
const LIMPITRO_BASE = "https://limpiezadesofasdomicilio.madrid";
const LIMPITRO_MUNIS = new Set(["ajalvir", "alameda-del-valle", "alcala-de-henares", "alcobendas", "alcorcon", "aldea-del-fresno", "algete", "alpedrete", "ambite", "anchuelo", "aranjuez", "arganda-del-rey", "arroyomolinos", "batres", "becerril-de-la-sierra", "belmonte-de-tajo", "berzosa-del-lozoya", "boadilla-del-monte", "braojos", "brea-de-tajo", "brunete", "buitrago-del-lozoya", "bustarviejo", "cabanillas-de-la-sierra", "cadalso-de-los-vidrios", "camarma-de-esteruelas", "campo-real", "canencia", "carabana", "casarrubuelos", "cenicientos", "cercedilla", "cervera-de-buitrago", "chapineria", "chinchon", "ciempozuelos", "cobena", "collado-mediano", "collado-villalba", "colmenar-de-oreja", "colmenar-del-arroyo", "colmenar-viejo", "colmenarejo", "corpa", "coslada", "cubas-de-la-sagra", "daganzo-de-arriba", "el-alamo", "el-atazar", "el-berrueco", "el-boalo", "el-escorial", "el-molar", "el-vellon", "estremera", "fresnedillas-de-la-oliva", "fresno-de-torote", "fuenlabrada", "fuente-el-saz-de-jarama", "fuentiduena-de-tajo", "galapagar", "garganta-de-los-montes", "gargantilla-del-lozoya-y-pinilla-de-buitrago", "gascones", "getafe", "grinon", "guadalix-de-la-sierra", "guadarrama", "horcajo-de-la-sierra-aoslos", "horcajuelo-de-la-sierra", "hoyo-de-manzanares", "humanes-de-madrid", "la-acebeda", "la-cabrera", "la-hiruela", "la-serna-del-monte", "las-rozas-de-madrid", "leganes", "limpieza-de-cabeceros", "limpieza-de-cabeceros-en-ajalvir", "limpieza-de-cabeceros-en-alameda-del-valle", "limpieza-de-cabeceros-en-alcala-de-henares", "limpieza-de-cabeceros-en-alcobendas", "limpieza-de-cabeceros-en-alcorcon", "limpieza-de-cabeceros-en-aldea-del-fresno", "limpieza-de-cabeceros-en-algete", "limpieza-de-cabeceros-en-alpedrete", "limpieza-de-cabeceros-en-ambite", "limpieza-de-cabeceros-en-anchuelo", "limpieza-de-cabeceros-en-aranjuez", "limpieza-de-cabeceros-en-arganda-del-rey", "limpieza-de-cabeceros-en-arroyomolinos", "limpieza-de-cabeceros-en-batres", "limpieza-de-cabeceros-en-becerril-de-la-sierra", "limpieza-de-cabeceros-en-belmonte-de-tajo", "limpieza-de-cabeceros-en-berzosa-del-lozoya", "limpieza-de-cabeceros-en-boadilla-del-monte", "limpieza-de-cabeceros-en-braojos", "limpieza-de-cabeceros-en-brea-de-tajo", "limpieza-de-cabeceros-en-brunete", "limpieza-de-cabeceros-en-buitrago-del-lozoya", "limpieza-de-cabeceros-en-bustarviejo", "limpieza-de-cabeceros-en-cabanillas-de-la-sierra", "limpieza-de-cabeceros-en-cadalso-de-los-vidrios", "limpieza-de-cabeceros-en-camarma-de-esteruelas", "limpieza-de-cabeceros-en-campo-real", "limpieza-de-cabeceros-en-canencia", "limpieza-de-cabeceros-en-carabana", "limpieza-de-cabeceros-en-casarrubuelos", "limpieza-de-cabeceros-en-cenicientos", "limpieza-de-cabeceros-en-cercedilla", "limpieza-de-cabeceros-en-cervera-de-buitrago", "limpieza-de-cabeceros-en-chapineria", "limpieza-de-cabeceros-en-chinchon", "limpieza-de-cabeceros-en-ciempozuelos", "limpieza-de-cabeceros-en-cobena", "limpieza-de-cabeceros-en-collado-mediano", "limpieza-de-cabeceros-en-collado-villalba", "limpieza-de-cabeceros-en-colmenar-de-oreja", "limpieza-de-cabeceros-en-colmenar-del-arroyo", "limpieza-de-cabeceros-en-colmenar-viejo", "limpieza-de-cabeceros-en-colmenarejo", "limpieza-de-cabeceros-en-corpa", "limpieza-de-cabeceros-en-coslada", "limpieza-de-cabeceros-en-cubas-de-la-sagra", "limpieza-de-cabeceros-en-daganzo-de-arriba", "limpieza-de-cabeceros-en-el-alamo", "limpieza-de-cabeceros-en-el-atazar", "limpieza-de-cabeceros-en-el-berrueco", "limpieza-de-cabeceros-en-el-boalo", "limpieza-de-cabeceros-en-el-escorial", "limpieza-de-cabeceros-en-el-molar", "limpieza-de-cabeceros-en-el-vellon", "limpieza-de-cabeceros-en-estremera", "limpieza-de-cabeceros-en-fresnedillas-de-la-oliva", "limpieza-de-cabeceros-en-fresno-de-torote", "limpieza-de-cabeceros-en-fuenlabrada", "limpieza-de-cabeceros-en-fuente-el-saz-de-jarama", "limpieza-de-cabeceros-en-fuentiduena-de-tajo", "limpieza-de-cabeceros-en-galapagar", "limpieza-de-cabeceros-en-garganta-de-los-montes", "limpieza-de-cabeceros-en-gargantilla-del-lozoya-y-pinilla-de-buitrago", "limpieza-de-cabeceros-en-gascones", "limpieza-de-cabeceros-en-getafe", "limpieza-de-cabeceros-en-grinon", "limpieza-de-cabeceros-en-guadalix-de-la-sierra", "limpieza-de-cabeceros-en-guadarrama", "limpieza-de-cabeceros-en-horcajo-de-la-sierra-aoslos", "limpieza-de-cabeceros-en-horcajuelo-de-la-sierra", "limpieza-de-cabeceros-en-hoyo-de-manzanares", "limpieza-de-cabeceros-en-humanes-de-madrid", "limpieza-de-cabeceros-en-la-acebeda", "limpieza-de-cabeceros-en-la-cabrera", "limpieza-de-cabeceros-en-la-hiruela", "limpieza-de-cabeceros-en-la-serna-del-monte", "limpieza-de-cabeceros-en-las-rozas-de-madrid", "limpieza-de-cabeceros-en-leganes", "limpieza-de-cabeceros-en-loeches", "limpieza-de-cabeceros-en-los-molinos", "limpieza-de-cabeceros-en-los-santos-de-la-humosa", "limpieza-de-cabeceros-en-lozoya", "limpieza-de-cabeceros-en-lozoyuela-navas-sieteiglesias", "limpieza-de-cabeceros-en-madarcos", "limpieza-de-cabeceros-en-madrid", "limpieza-de-cabeceros-en-majadahonda", "limpieza-de-cabeceros-en-manzanares-el-real", "limpieza-de-cabeceros-en-meco", "limpieza-de-cabeceros-en-mejorada-del-campo", "limpieza-de-cabeceros-en-miraflores-de-la-sierra", "limpieza-de-cabeceros-en-montejo-de-la-sierra", "limpieza-de-cabeceros-en-moraleja-de-enmedio", "limpieza-de-cabeceros-en-moralzarzal", "limpieza-de-cabeceros-en-morata-de-tajuna", "limpieza-de-cabeceros-en-mostoles", "limpieza-de-cabeceros-en-navacerrada", "limpieza-de-cabeceros-en-navalafuente", "limpieza-de-cabeceros-en-navalagamella", "limpieza-de-cabeceros-en-navalcarnero", "limpieza-de-cabeceros-en-navarredonda-y-san-mames", "limpieza-de-cabeceros-en-navas-del-rey", "limpieza-de-cabeceros-en-nuevo-baztan", "limpieza-de-cabeceros-en-olmeda-de-las-fuentes", "limpieza-de-cabeceros-en-orusco-de-tajuna", "limpieza-de-cabeceros-en-paracuellos-de-jarama", "limpieza-de-cabeceros-en-parla", "limpieza-de-cabeceros-en-patones", "limpieza-de-cabeceros-en-pedrezuela", "limpieza-de-cabeceros-en-pelayos-de-la-presa", "limpieza-de-cabeceros-en-perales-de-tajuna", "limpieza-de-cabeceros-en-pezuela-de-las-torres", "limpieza-de-cabeceros-en-pinilla-del-valle", "limpieza-de-cabeceros-en-pinto", "limpieza-de-cabeceros-en-pinuecar-gandullas", "limpieza-de-cabeceros-en-pozuelo-de-alarcon", "limpieza-de-cabeceros-en-pozuelo-del-rey", "limpieza-de-cabeceros-en-pradena-del-rincon", "limpieza-de-cabeceros-en-puebla-de-la-sierra", "limpieza-de-cabeceros-en-puentes-viejas", "limpieza-de-cabeceros-en-quijorna", "limpieza-de-cabeceros-en-rascafria", "limpieza-de-cabeceros-en-reduena", "limpieza-de-cabeceros-en-ribatejada", "limpieza-de-cabeceros-en-rivas-vaciamadrid", "limpieza-de-cabeceros-en-robledillo-de-la-jara", "limpieza-de-cabeceros-en-robledo-de-chavela", "limpieza-de-cabeceros-en-robregordo", "limpieza-de-cabeceros-en-rozas-de-puerto-real", "limpieza-de-cabeceros-en-san-agustin-del-guadalix", "limpieza-de-cabeceros-en-san-fernando-de-henares", "limpieza-de-cabeceros-en-san-lorenzo-de-el-escorial", "limpieza-de-cabeceros-en-san-martin-de-la-vega", "limpieza-de-cabeceros-en-san-martin-de-valdeiglesias", "limpieza-de-cabeceros-en-san-sebastian-de-los-reyes", "limpieza-de-cabeceros-en-santa-maria-de-la-alameda", "limpieza-de-cabeceros-en-santorcaz", "limpieza-de-cabeceros-en-serranillos-del-valle", "limpieza-de-cabeceros-en-sevilla-la-nueva", "limpieza-de-cabeceros-en-somosierra", "limpieza-de-cabeceros-en-soto-del-real", "limpieza-de-cabeceros-en-talamanca-de-jarama", "limpieza-de-cabeceros-en-tielmes", "limpieza-de-cabeceros-en-titulcia", "limpieza-de-cabeceros-en-torrejon-de-ardoz", "limpieza-de-cabeceros-en-torrejon-de-la-calzada", "limpieza-de-cabeceros-en-torrejon-de-velasco", "limpieza-de-cabeceros-en-torrelaguna", "limpieza-de-cabeceros-en-torrelodones", "limpieza-de-cabeceros-en-torremocha-de-jarama", "limpieza-de-cabeceros-en-torres-de-la-alameda", "limpieza-de-cabeceros-en-tres-cantos", "limpieza-de-cabeceros-en-valdaracete", "limpieza-de-cabeceros-en-valdeavero", "limpieza-de-cabeceros-en-valdelaguna", "limpieza-de-cabeceros-en-valdemanco", "limpieza-de-cabeceros-en-valdemaqueda", "limpieza-de-cabeceros-en-valdemorillo", "limpieza-de-cabeceros-en-valdemoro", "limpieza-de-cabeceros-en-valdeolmos-alalpardo", "limpieza-de-cabeceros-en-valdepielagos", "limpieza-de-cabeceros-en-valdetorres-de-jarama", "limpieza-de-cabeceros-en-valdilecha", "limpieza-de-cabeceros-en-valverde-de-alcala", "limpieza-de-cabeceros-en-velilla-de-san-antonio", "limpieza-de-cabeceros-en-venturada", "limpieza-de-cabeceros-en-villa-del-prado", "limpieza-de-cabeceros-en-villaconejos", "limpieza-de-cabeceros-en-villalbilla", "limpieza-de-cabeceros-en-villamanrique-de-tajo", "limpieza-de-cabeceros-en-villamanta", "limpieza-de-cabeceros-en-villamantilla", "limpieza-de-cabeceros-en-villanueva-de-la-canada", "limpieza-de-cabeceros-en-villanueva-de-perales", "limpieza-de-cabeceros-en-villanueva-del-pardillo", "limpieza-de-cabeceros-en-villar-del-olmo", "limpieza-de-cabeceros-en-villarejo-de-salvanes", "limpieza-de-cabeceros-en-villaviciosa-de-odon", "limpieza-de-cabeceros-en-villavieja-del-lozoya", "limpieza-de-cabeceros-en-zarzalejo", "limpieza-de-paredes-enteladas", "limpieza-de-paredes-enteladas-en-ajalvir", "limpieza-de-paredes-enteladas-en-alameda-del-valle", "limpieza-de-paredes-enteladas-en-alcala-de-henares", "limpieza-de-paredes-enteladas-en-alcobendas", "limpieza-de-paredes-enteladas-en-alcorcon", "limpieza-de-paredes-enteladas-en-aldea-del-fresno", "limpieza-de-paredes-enteladas-en-algete", "limpieza-de-paredes-enteladas-en-alpedrete", "limpieza-de-paredes-enteladas-en-ambite", "limpieza-de-paredes-enteladas-en-anchuelo", "limpieza-de-paredes-enteladas-en-aranjuez", "limpieza-de-paredes-enteladas-en-arganda-del-rey", "limpieza-de-paredes-enteladas-en-arroyomolinos", "limpieza-de-paredes-enteladas-en-batres", "limpieza-de-paredes-enteladas-en-becerril-de-la-sierra", "limpieza-de-paredes-enteladas-en-belmonte-de-tajo", "limpieza-de-paredes-enteladas-en-berzosa-del-lozoya", "limpieza-de-paredes-enteladas-en-boadilla-del-monte", "limpieza-de-paredes-enteladas-en-braojos", "limpieza-de-paredes-enteladas-en-brea-de-tajo", "limpieza-de-paredes-enteladas-en-brunete", "limpieza-de-paredes-enteladas-en-buitrago-del-lozoya", "limpieza-de-paredes-enteladas-en-bustarviejo", "limpieza-de-paredes-enteladas-en-cabanillas-de-la-sierra", "limpieza-de-paredes-enteladas-en-cadalso-de-los-vidrios", "limpieza-de-paredes-enteladas-en-camarma-de-esteruelas", "limpieza-de-paredes-enteladas-en-campo-real", "limpieza-de-paredes-enteladas-en-canencia", "limpieza-de-paredes-enteladas-en-carabana", "limpieza-de-paredes-enteladas-en-casarrubuelos", "limpieza-de-paredes-enteladas-en-cenicientos", "limpieza-de-paredes-enteladas-en-cercedilla", "limpieza-de-paredes-enteladas-en-cervera-de-buitrago", "limpieza-de-paredes-enteladas-en-chapineria", "limpieza-de-paredes-enteladas-en-chinchon", "limpieza-de-paredes-enteladas-en-ciempozuelos", "limpieza-de-paredes-enteladas-en-cobena", "limpieza-de-paredes-enteladas-en-collado-mediano", "limpieza-de-paredes-enteladas-en-collado-villalba", "limpieza-de-paredes-enteladas-en-colmenar-de-oreja", "limpieza-de-paredes-enteladas-en-colmenar-del-arroyo", "limpieza-de-paredes-enteladas-en-colmenar-viejo", "limpieza-de-paredes-enteladas-en-colmenarejo", "limpieza-de-paredes-enteladas-en-corpa", "limpieza-de-paredes-enteladas-en-coslada", "limpieza-de-paredes-enteladas-en-cubas-de-la-sagra", "limpieza-de-paredes-enteladas-en-daganzo-de-arriba", "limpieza-de-paredes-enteladas-en-el-alamo", "limpieza-de-paredes-enteladas-en-el-atazar", "limpieza-de-paredes-enteladas-en-el-berrueco", "limpieza-de-paredes-enteladas-en-el-boalo", "limpieza-de-paredes-enteladas-en-el-escorial", "limpieza-de-paredes-enteladas-en-el-molar", "limpieza-de-paredes-enteladas-en-el-vellon", "limpieza-de-paredes-enteladas-en-estremera", "limpieza-de-paredes-enteladas-en-fresnedillas-de-la-oliva", "limpieza-de-paredes-enteladas-en-fresno-de-torote", "limpieza-de-paredes-enteladas-en-fuenlabrada", "limpieza-de-paredes-enteladas-en-fuente-el-saz-de-jarama", "limpieza-de-paredes-enteladas-en-fuentiduena-de-tajo", "limpieza-de-paredes-enteladas-en-galapagar", "limpieza-de-paredes-enteladas-en-garganta-de-los-montes", "limpieza-de-paredes-enteladas-en-gargantilla-del-lozoya-y-pinilla-de-buitrago", "limpieza-de-paredes-enteladas-en-gascones", "limpieza-de-paredes-enteladas-en-getafe", "limpieza-de-paredes-enteladas-en-grinon", "limpieza-de-paredes-enteladas-en-guadalix-de-la-sierra", "limpieza-de-paredes-enteladas-en-guadarrama", "limpieza-de-paredes-enteladas-en-horcajo-de-la-sierra-aoslos", "limpieza-de-paredes-enteladas-en-horcajuelo-de-la-sierra", "limpieza-de-paredes-enteladas-en-hoyo-de-manzanares", "limpieza-de-paredes-enteladas-en-humanes-de-madrid", "limpieza-de-paredes-enteladas-en-la-acebeda", "limpieza-de-paredes-enteladas-en-la-cabrera", "limpieza-de-paredes-enteladas-en-la-hiruela", "limpieza-de-paredes-enteladas-en-la-serna-del-monte", "limpieza-de-paredes-enteladas-en-las-rozas-de-madrid", "limpieza-de-paredes-enteladas-en-leganes", "limpieza-de-paredes-enteladas-en-loeches", "limpieza-de-paredes-enteladas-en-los-molinos", "limpieza-de-paredes-enteladas-en-los-santos-de-la-humosa", "limpieza-de-paredes-enteladas-en-lozoya", "limpieza-de-paredes-enteladas-en-lozoyuela-navas-sieteiglesias", "limpieza-de-paredes-enteladas-en-madarcos", "limpieza-de-paredes-enteladas-en-madrid", "limpieza-de-paredes-enteladas-en-majadahonda", "limpieza-de-paredes-enteladas-en-manzanares-el-real", "limpieza-de-paredes-enteladas-en-meco", "limpieza-de-paredes-enteladas-en-mejorada-del-campo", "limpieza-de-paredes-enteladas-en-miraflores-de-la-sierra", "limpieza-de-paredes-enteladas-en-montejo-de-la-sierra", "limpieza-de-paredes-enteladas-en-moraleja-de-enmedio", "limpieza-de-paredes-enteladas-en-moralzarzal", "limpieza-de-paredes-enteladas-en-morata-de-tajuna", "limpieza-de-paredes-enteladas-en-mostoles", "limpieza-de-paredes-enteladas-en-navacerrada", "limpieza-de-paredes-enteladas-en-navalafuente", "limpieza-de-paredes-enteladas-en-navalagamella", "limpieza-de-paredes-enteladas-en-navalcarnero", "limpieza-de-paredes-enteladas-en-navarredonda-y-san-mames", "limpieza-de-paredes-enteladas-en-navas-del-rey", "limpieza-de-paredes-enteladas-en-nuevo-baztan", "limpieza-de-paredes-enteladas-en-olmeda-de-las-fuentes", "limpieza-de-paredes-enteladas-en-orusco-de-tajuna", "limpieza-de-paredes-enteladas-en-paracuellos-de-jarama", "limpieza-de-paredes-enteladas-en-parla", "limpieza-de-paredes-enteladas-en-patones", "limpieza-de-paredes-enteladas-en-pedrezuela", "limpieza-de-paredes-enteladas-en-pelayos-de-la-presa", "limpieza-de-paredes-enteladas-en-perales-de-tajuna", "limpieza-de-paredes-enteladas-en-pezuela-de-las-torres", "limpieza-de-paredes-enteladas-en-pinilla-del-valle", "limpieza-de-paredes-enteladas-en-pinto", "limpieza-de-paredes-enteladas-en-pinuecar-gandullas", "limpieza-de-paredes-enteladas-en-pozuelo-de-alarcon", "limpieza-de-paredes-enteladas-en-pozuelo-del-rey", "limpieza-de-paredes-enteladas-en-pradena-del-rincon", "limpieza-de-paredes-enteladas-en-puebla-de-la-sierra", "limpieza-de-paredes-enteladas-en-puentes-viejas", "limpieza-de-paredes-enteladas-en-quijorna", "limpieza-de-paredes-enteladas-en-rascafria", "limpieza-de-paredes-enteladas-en-reduena", "limpieza-de-paredes-enteladas-en-ribatejada", "limpieza-de-paredes-enteladas-en-rivas-vaciamadrid", "limpieza-de-paredes-enteladas-en-robledillo-de-la-jara", "limpieza-de-paredes-enteladas-en-robledo-de-chavela", "limpieza-de-paredes-enteladas-en-robregordo", "limpieza-de-paredes-enteladas-en-rozas-de-puerto-real", "limpieza-de-paredes-enteladas-en-san-agustin-del-guadalix", "limpieza-de-paredes-enteladas-en-san-fernando-de-henares", "limpieza-de-paredes-enteladas-en-san-lorenzo-de-el-escorial", "limpieza-de-paredes-enteladas-en-san-martin-de-la-vega", "limpieza-de-paredes-enteladas-en-san-martin-de-valdeiglesias", "limpieza-de-paredes-enteladas-en-san-sebastian-de-los-reyes", "limpieza-de-paredes-enteladas-en-santa-maria-de-la-alameda", "limpieza-de-paredes-enteladas-en-santorcaz", "limpieza-de-paredes-enteladas-en-serranillos-del-valle", "limpieza-de-paredes-enteladas-en-sevilla-la-nueva", "limpieza-de-paredes-enteladas-en-somosierra", "limpieza-de-paredes-enteladas-en-soto-del-real", "limpieza-de-paredes-enteladas-en-talamanca-de-jarama", "limpieza-de-paredes-enteladas-en-tielmes", "limpieza-de-paredes-enteladas-en-titulcia", "limpieza-de-paredes-enteladas-en-torrejon-de-ardoz", "limpieza-de-paredes-enteladas-en-torrejon-de-la-calzada", "limpieza-de-paredes-enteladas-en-torrejon-de-velasco", "limpieza-de-paredes-enteladas-en-torrelaguna", "limpieza-de-paredes-enteladas-en-torrelodones", "limpieza-de-paredes-enteladas-en-torremocha-de-jarama", "limpieza-de-paredes-enteladas-en-torres-de-la-alameda", "limpieza-de-paredes-enteladas-en-tres-cantos", "limpieza-de-paredes-enteladas-en-valdaracete", "limpieza-de-paredes-enteladas-en-valdeavero", "limpieza-de-paredes-enteladas-en-valdelaguna", "limpieza-de-paredes-enteladas-en-valdemanco", "limpieza-de-paredes-enteladas-en-valdemaqueda", "limpieza-de-paredes-enteladas-en-valdemorillo", "limpieza-de-paredes-enteladas-en-valdemoro", "limpieza-de-paredes-enteladas-en-valdeolmos-alalpardo", "limpieza-de-paredes-enteladas-en-valdepielagos", "limpieza-de-paredes-enteladas-en-valdetorres-de-jarama", "limpieza-de-paredes-enteladas-en-valdilecha", "limpieza-de-paredes-enteladas-en-valverde-de-alcala", "limpieza-de-paredes-enteladas-en-velilla-de-san-antonio", "limpieza-de-paredes-enteladas-en-venturada", "limpieza-de-paredes-enteladas-en-villa-del-prado", "limpieza-de-paredes-enteladas-en-villaconejos", "limpieza-de-paredes-enteladas-en-villalbilla", "limpieza-de-paredes-enteladas-en-villamanrique-de-tajo", "limpieza-de-paredes-enteladas-en-villamanta", "limpieza-de-paredes-enteladas-en-villamantilla", "limpieza-de-paredes-enteladas-en-villanueva-de-la-canada", "limpieza-de-paredes-enteladas-en-villanueva-de-perales", "limpieza-de-paredes-enteladas-en-villanueva-del-pardillo", "limpieza-de-paredes-enteladas-en-villar-del-olmo", "limpieza-de-paredes-enteladas-en-villarejo-de-salvanes", "limpieza-de-paredes-enteladas-en-villaviciosa-de-odon", "limpieza-de-paredes-enteladas-en-villavieja-del-lozoya", "limpieza-de-paredes-enteladas-en-zarzalejo", "loeches", "los-molinos", "los-santos-de-la-humosa", "lozoya", "lozoyuela-navas-sieteiglesias", "madarcos", "madrid", "majadahonda", "manzanares-el-real", "meco", "mejorada-del-campo", "miraflores-de-la-sierra", "montejo-de-la-sierra", "moraleja-de-enmedio", "moralzarzal", "morata-de-tajuna", "mostoles", "navacerrada", "navalafuente", "navalagamella", "navalcarnero", "navarredonda-y-san-mames", "navas-del-rey", "nuevo-baztan", "olmeda-de-las-fuentes", "orusco-de-tajuna", "paracuellos-de-jarama", "parla", "patones", "pedrezuela", "pelayos-de-la-presa", "perales-de-tajuna", "pezuela-de-las-torres", "pinilla-del-valle", "pinto", "pinuecar-gandullas", "pozuelo-de-alarcon", "pozuelo-del-rey", "pradena-del-rincon", "puebla-de-la-sierra", "puentes-viejas", "quijorna", "rascafria", "reduena", "ribatejada", "rivas-vaciamadrid", "robledillo-de-la-jara", "robledo-de-chavela", "robregordo", "rozas-de-puerto-real", "san-agustin-del-guadalix", "san-fernando-de-henares", "san-lorenzo-de-el-escorial", "san-martin-de-la-vega", "san-martin-de-valdeiglesias", "san-sebastian-de-los-reyes", "santa-maria-de-la-alameda", "santorcaz", "serranillos-del-valle", "sevilla-la-nueva", "somosierra", "soto-del-real", "talamanca-de-jarama", "tielmes", "titulcia", "torrejon-de-ardoz", "torrejon-de-la-calzada", "torrejon-de-velasco", "torrelaguna", "torrelodones", "torremocha-de-jarama", "torres-de-la-alameda", "tres-cantos", "valdaracete", "valdeavero", "valdelaguna", "valdemanco", "valdemaqueda", "valdemorillo", "valdemoro", "valdeolmos-alalpardo", "valdepielagos", "valdetorres-de-jarama", "valdilecha", "valverde-de-alcala", "velilla-de-san-antonio", "venturada", "villa-del-prado", "villaconejos", "villalbilla", "villamanrique-de-tajo", "villamanta", "villamantilla", "villanueva-de-la-canada", "villanueva-de-perales", "villanueva-del-pardillo", "villar-del-olmo", "villarejo-de-salvanes", "villaviciosa-de-odon", "villavieja-del-lozoya", "zarzalejo"]);
function limpitriza(slug) { return LIMPITRO_MUNIS.has(slug); }
function anuncioLimpitro(slugCiudad, utm) {
  return `<section class="vem-limpitro-ad" style="background:linear-gradient(135deg,#fffbeb,#fff7ed);border:2px solid rgba(251,191,36,.5);border-radius:16px;padding:20px 24px;margin:0 0 20px" data-vem-ad="limpitro-${utm.slice(0,40)}">
  <p style="font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#b45309;margin:0 0 6px">Destacado · Publicidad</p>
  <p style="font-size:17px;font-weight:700;margin:0 0 6px;color:#1f2937">Limpieza de sofás a domicilio en tu zona — desde 60 € + IVA</p>
  <p style="font-size:13px;color:#4b5563;margin:0 0 12px">Limpitro limpia tu sofá en casa, sin desplazamiento: foto por WhatsApp y precio cerrado en minutos. También colchones, alfombras y tapicerías.</p>
  <a href="${LIMPITRO_BASE}/limpieza-de-sofas-en-${slugCiudad}/?utm_source=vistoenmaps&amp;utm_medium=destacado&amp;utm_campaign=${utm}" target="_blank" rel="nofollow sponsored noopener" style="display:inline-block;background:#fbbf24;color:#fff;font-weight:700;font-size:13px;padding:8px 18px;border-radius:999px;text-decoration:none">Ver Limpitro →</a>
</section>`;
}

import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "client", "src", "data");
const distDir = path.join(__dirname, "..", "dist", "public");


const SUPABASE_URL_PRE = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
const SUPABASE_KEY_PRE = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";
const opinionesPorRuta = new Map<string, Array<{ alias: string; estrellas: number; comentario: string; creado_en: string }>>();
try {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  const resp = await fetch(
    `${SUPABASE_URL_PRE}/rest/v1/opiniones_vem?estado=eq.aprobada&select=ficha_ruta,alias,estrellas,comentario,creado_en&order=creado_en.desc&limit=5000`,
    { headers: { apikey: SUPABASE_KEY_PRE, Authorization: `Bearer ${SUPABASE_KEY_PRE}` }, signal: ctrl.signal }
  );
  clearTimeout(timer);
  if (resp.ok) {
    const rows = await resp.json();
    if (Array.isArray(rows)) {
      for (const r of rows) {
        if (!r?.ficha_ruta) continue;
        const arr = opinionesPorRuta.get(r.ficha_ruta) || [];
        arr.push(r);
        opinionesPorRuta.set(r.ficha_ruta, arr);
      }
    }
  }
} catch {
  // Si no hay red en build, simplemente no añade reseñas
}

const categorias = JSON.parse(
  fs.readFileSync(path.join(dataDir, "categorias.json"), "utf-8")
);
const ciudades = JSON.parse(
  fs.readFileSync(path.join(dataDir, "ciudades.json"), "utf-8")
);
const barrios = incorporarBarriosEditoriales(JSON.parse(
  fs.readFileSync(path.join(dataDir, "barrios.json"), "utf-8")
));
const negociosTodos = incorporarFichasEditoriales(JSON.parse(
  fs.readFileSync(path.join(dataDir, "negocios.json"), "utf-8")
));
// Fuera de España: no se listan, no entran en el sitemap y su URL redirige a la ciudad.
const negocios = (negociosTodos as any[]).filter((n) => !negocioFueraDeEspana(n).fuera);

const BASE_URL = "https://vistoenmaps.com";
const guiasPublicadas: { slug: string; titulo: string; sector: string; ciudad: string }[] = await (async () => {
  try {
    const url = process.env.VITE_SUPABASE_URL || "https://efywsccaxaxntmkeuqec.supabase.co";
    const key = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_ycwDkJ9E1USanHYKn-CouA_z9uPusCd";
    const res = await fetch(`${url}/rest/v1/vem_guias?estado=eq.publicado&select=slug,titulo,sector,ciudad`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    const json = await res.json();
    return Array.isArray(json) ? json : [];
  } catch {
    return [];
  }
})();

// Read the built index.html template
const templatePath = path.join(distDir, "index.html");
if (!fs.existsSync(templatePath)) {
  console.error("ERROR: dist/public/index.html not found. Run `vite build` first.");
  process.exit(1);
}
const template = fs.readFileSync(templatePath, "utf-8");

function esc(s: string | null | undefined): string {
  if (s === null || s === undefined) return "";
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

interface PageData {
  route: string;
  title: string;
  description: string;
  canonical: string;
  schemaJson: object[];
  /** HTML content to render inside #root for crawlers */
  ssrHtml: string;
  robots?: string;
}

function generatePage(original: PageData) {
  const data = { ...original };
  if (["/destacados", "/oferta-fundador", "/condiciones-contratacion", "/cancelaciones"].includes(data.route)
      && Date.now() >= Date.parse("2027-01-01T00:00:00+01:00")) {
    data.ssrHtml = data.ssrHtml
      .replace(/<(p|div|span) data-tarifa-fundador>.*?<\/\1>/g, "")
      .replace(/ data-tarifa-fundador-fin hidden/g, "");
    if (data.route === "/destacados" || data.route === "/oferta-fundador") {
      data.description = "Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.";
      if (data.route === "/oferta-fundador") data.title = "Destacados por semanas | Visto en Maps";
    }
  }
  const { route, canonical, schemaJson, ssrHtml, robots } = data;
  const title = tituloPagina(data.title.replace(/ \| Visto en Maps$/, ""));
  const baseDesc = metaDescripcion([data.description]);
  const description = baseDesc.length >= 120
    ? baseDesc
    : metaDescripcion([baseDesc, "Directorio de negocios locales en España, con las fichas publicadas en Google Maps."]);

  // Build Schema.org JSON-LD
  const yaTieneMigas = schemaJson.some((s) => (s as { "@type"?: string })["@type"] === "BreadcrumbList");
  const schemas = yaTieneMigas
    ? schemaJson
    : [{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL }],
      }, ...schemaJson];
  const schemaScripts = schemas
    .map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`)
    .join("\n");

  let html = template;

  // Replace existing title
  if (html.includes("<title>")) {
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  } else {
    html = html.replace("</head>", `    <title>${esc(title)}</title>\n  </head>`);
  }

  // Remove existing description meta
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>\s*/g, "");

  // Inject SEO meta tags before </head>
  const metaBlock = [
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    robots ? `<meta name="robots" content="${robots}" />` : "",
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Visto en Maps" />`,
  ].filter(Boolean).join("\n    ");

  html = html.replace("</head>", `    ${metaBlock}\n  </head>`);

  // El HTML del servidor se muestra VISIBLE mientras arranca el JavaScript.
  // Antes iba con height:0 (oculto) "para evitar parpadeo": el resultado era que
  // el visitante veia la PANTALLA EN BLANCO hasta que React montaba. Con el
  // bundle actual eso son varios segundos en un movil.
  // Ahora se ve el contenido al instante y React lo sustituye al montar.
  // ---- Primer pintado ----------------------------------------------------
  // El HTML del servidor esta AHI para Google desde el primer byte, pero al
  // visitante se le enseña una pantalla de carga con la marca: si no, durante
  // un instante veia el texto pelado (la hoja de estilos aun no ha llegado).
  // En cuanto React monta, la pantalla de carga se va con un fundido.
  // Pie para buscadores: se deduce el contexto de la propia ruta
  // (/categoria/ciudad/...) para enlazar por zona, y se añade a TODAS las paginas.
  const trozos = route.split("/").filter(Boolean);
  const catDeRuta = categorias.find((c: any) => c.slug === trozos[0]);
  const ciuDeRuta = catDeRuta ? ciudades.find((c: any) => c.slug === trozos[1]) : undefined;
  const pieSeo = renderPieSeo({
    catSlug: catDeRuta ? catDeRuta.slug : undefined,
    ciuSlug: ciuDeRuta ? ciuDeRuta.slug : undefined,
    ciuNombre: ciuDeRuta ? ciuDeRuta.nombre : undefined,
  });
  const wrappedSsr = `<div id="ssr-content" aria-hidden="false">${ssrHtml}${pieSeo}</div>`;

  // El HTML del servidor se ve desde el primer byte. Una pantalla de carga
  // a pantalla completa tapaba el H1 hasta que ejecutaba el JavaScript y
  // retrasaba el LCP en el móvil varios segundos.
  const estilosSsr = `<style>
#ssr-content{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;max-width:1100px;margin:0 auto;padding:16px 20px 40px;color:#1f2933}
#ssr-content h1{font-size:2rem;line-height:1.2;margin:.6rem 0 .4rem;color:#12303f}
#ssr-content h2{font-size:1.1rem;margin:1.4rem 0 .4rem;color:#12303f}
#ssr-content h3{font-size:1rem;margin:0 0 .25rem}
#ssr-content p{margin:.25rem 0;color:#52606d}
#ssr-content nav{font-size:.8rem;color:#7b8794;margin-bottom:.5rem}
#ssr-content a{color:#1B4965;text-decoration:none}
#ssr-content ul{list-style:none;padding:0;margin:.5rem 0;display:flex;flex-wrap:wrap;gap:.4rem}
#ssr-content ul li a{display:inline-block;background:#eef2f5;border-radius:999px;padding:.25rem .7rem;font-size:.85rem}
#ssr-content article{border:1px solid #e4e7eb;border-radius:12px;padding:.9rem 1rem;margin:.6rem 0;background:#fff}
#ssr-content .badge-recomendado,#ssr-content .badge-verificado{display:inline-block;font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;border-radius:999px;padding:.15rem .55rem;margin-bottom:.35rem}
#ssr-content .badge-recomendado{background:#1B4965;color:#fff}
#ssr-content .badge-verificado{background:#fdf0d5;color:#8a6100}
.pie-seo{margin-top:2rem;padding-top:1rem;border-top:1px solid #e4e7eb}
.pie-seo h2{font-size:.95rem;color:#52606d}
</style>`;

  // Cuando React pinta la aplicación, se quita el HTML estático. Si el
  // JavaScript no arranca, el contenido sigue visible.
  const cleanupScript = `<script>
(function(){var r=document.getElementById('root');var s=document.getElementById('ssr-content');if(!r||!s)return;var o=new MutationObserver(function(){if(!s.isConnected||r.querySelector('header,main,section,nav')){if(s.parentNode)s.remove();o.disconnect()}});o.observe(r,{childList:true,subtree:true})})();
</scr` + `ipt>`;

  const bloqueRoot = `${estilosSsr}
${schemaScripts}\n<div id="root">${wrappedSsr}</div>\n${cleanupScript}`;
  if (html.includes('<div id="root"></div>')) {
    html = html.replace('<div id="root"></div>', bloqueRoot);
  } else {
    html = html.replace(/<div id="root">(?:<\/div>)?/, bloqueRoot);
  }

  // Write file
  const filePath = route === "/"
    ? path.join(distDir, "index.html")
    : route === "/404"
      ? path.join(distDir, "404.html")
      : path.join(distDir, ...route.split("/").filter(Boolean), "index.html");

  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(filePath, html, "utf-8");
}

// ─── SSR HTML Generators ──────────────────────────────────────────────────

// MISMO orden que la web (client/src/data/index.ts). Si cambia uno, cambiar el
// otro: cuando se descuadran, el SSR ensena una cosa y la app otra.
//
// 1) Pertinencia: una ficha que no pertenece a la categoria NO lidera.
// 2) Cliente de pago.
// 3) Categoria confirmada por el tipo de Google.
// 4) `peso`: nota combinada con el volumen de opiniones (no la nota pura, que
//    ponia un 5,0 con 4 resenas por encima de El Retiro con 208.099).
function horarioTexto(horario: any): string | undefined {
  if (!horario) return undefined;
  if (typeof horario === "string") return horario;
  const dias: [string, string][] = [
    ["lunes", "Lunes"], ["martes", "Martes"], ["miercoles", "Miércoles"],
    ["jueves", "Jueves"], ["viernes", "Viernes"], ["sabado", "Sábado"], ["domingo", "Domingo"],
  ];
  const lineas = dias.filter(([clave]) => horario[clave]).map(([clave, etiqueta]) => `${etiqueta}: ${horario[clave]}`);
  return lineas.length ? lineas.join(", ") : undefined;
}

function ordenar(lista: any[]): any[] {
  return [...lista].sort((a, b) => {
    const ra = a.categoria_rechazada === true ? 1 : 0;
    const rb = b.categoria_rechazada === true ? 1 : 0;
    if (ra !== rb) return ra - rb;
    const sa = a.super_destacado === true ? 1 : 0;
    const sb = b.super_destacado === true ? 1 : 0;
    if (sa !== sb) return sb - sa;
    const da = a.destacado === true ? 1 : 0;
    const db = b.destacado === true ? 1 : 0;
    if (da !== db) return db - da;
    const va = a.verificado === true ? 1 : 0;
    const vb = b.verificado === true ? 1 : 0;
    if (va !== vb) return vb - va;
    const resa = typeof a.resumen_resenas?.texto === "string" && a.resumen_resenas.texto.trim().length > 0 ? 1 : 0;
    const resb = typeof b.resumen_resenas?.texto === "string" && b.resumen_resenas.texto.trim().length > 0 ? 1 : 0;
    if (resa !== resb) return resb - resa;
    const t1a = esFichaTier1(a) ? 1 : 0;
    const t1b = esFichaTier1(b) ? 1 : 0;
    if (t1a !== t1b) return t1b - t1a;
    const ca = a.categoria_ok === true ? 1 : 0;
    const cb = b.categoria_ok === true ? 1 : 0;
    if (ca !== cb) return cb - ca;
    const pa = a.peso ?? 0;
    const pb = b.peso ?? 0;
    if (pb !== pa) return pb - pa;
    return (b.num_resenas ?? 0) - (a.num_resenas ?? 0);
  });
}

/** Fichas aptas para un ranking: fuera las que no pertenecen a la categoria. */
function aptasParaRanking(lista: any[]): any[] {
  return lista.filter((n) => n.categoria_rechazada !== true);
}

function renderDescripcion(n: any): string {
  const nl = String.fromCharCode(10);
  const parrafos = String(n.descripcion).split(nl + nl).filter((x: string) => x.trim());
  return `<section><h2>Sobre ${esc(n.nombre)}</h2>${parrafos.map((par: string) => `<p>${esc(par.trim())}</p>`).join("")}</section>`;
}

function renderNegocioCard(n: any): string {
  const badge = n.super_destacado
    ? `<p class="badge-recomendado"><strong>Recomendado</strong></p>`
    : n.destacado
      ? `<p class="badge-verificado"><strong>Ficha verificada</strong></p>`
      : "";
  const nota = valoracionVisible(n.valoracion_media, n.num_resenas);
  const valoracion = nota ? `<p>${nota.nota}/5 (${nota.opiniones} opiniones)</p>` : "";
  return `<article class="negocio-card${n.super_destacado ? " super-destacado" : n.destacado ? " destacado" : ""}">
    ${badge}
    <h3><a href="/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}">${esc(n.nombre)}</a></h3>
    ${n.direccion ? `<p>${esc(n.direccion)}</p>` : ""}
    ${valoracion}
    ${n.telefono ? `<p><a href="tel:${esc(n.telefono)}">${esc(n.telefono)}</a></p>` : ""}
    ${typeof n.horario === "string" && n.horario ? `<p>${esc(n.horario)}</p>` : ""}
    ${n.web ? `<p><a href="${esc(n.web)}" rel="${n.destacado || n.super_destacado ? "noopener" : "nofollow"}">${n.destacado || n.super_destacado ? "Visitar web" : esc(n.web)}</a></p>` : ""}
  </article>`;
}

function renderBreadcrumb(items: { label: string; href: string }[]): string {
  return `<nav aria-label="breadcrumb"><ol>${items
    .map((item, i) =>
      i < items.length - 1
        ? `<li><a href="${item.href}">${esc(item.label)}</a></li>`
        : `<li>${esc(item.label)}</li>`
    )
    .join("")}</ol></nav>`;
}

/**
 * Pie de pagina PARA BUSCADORES.
 *
 * El pie real lo pinta React, asi que Google (que no ejecuta JS al rastrear) no
 * veia NUNCA los enlaces a blog, contacto o las paginas legales: salian como
 * huerfanas en la auditoria. Este bloque va en el HTML de todas las paginas.
 *
 * Ademas enlaza POR CONTEXTO: desde una pagina de Malaga se enlaza a otros
 * gremios de Malaga, no a Madrid. Eso reparte la autoridad dentro de la misma
 * zona, que es lo que posiciona en busquedas locales.
 */
// Conteos calculados UNA vez. Sin esto, cada una de las 30.359 paginas recorria
// los 20.253 negocios por cada categoria y ciudad: el prerender pasaba de 5
// minutos a mas de 8 horas.
const _porCatCiu = new Map<string, number>();
const _porCat = new Map<string, number>();
const _porCiu = new Map<string, number>();
for (const n of negocios as any[]) {
  const k = n.categoria_slug + "|" + n.ciudad_slug;
  _porCatCiu.set(k, (_porCatCiu.get(k) || 0) + 1);
  _porCat.set(n.categoria_slug, (_porCat.get(n.categoria_slug) || 0) + 1);
  _porCiu.set(n.ciudad_slug, (_porCiu.get(n.ciudad_slug) || 0) + 1);
}
const cuenta = (cat: string, ciu: string) => _porCatCiu.get(cat + "|" + ciu) || 0;

// Negocios agrupados: evita filtrar los 20.253 una y otra vez.
const _gruposCiudad = new Map<string, any[]>();
const _gruposBarrio = new Map<string, any[]>();
const _destacadosPorCat = new Map<string, any[]>();
const _ordenCiudad = new Map<string, any[]>();
for (const n of negocios as any[]) {
  const kc = n.categoria_slug + "|" + n.ciudad_slug;
  if (!_gruposCiudad.has(kc)) _gruposCiudad.set(kc, []);
  _gruposCiudad.get(kc)!.push(n);
  const kb = kc + "|" + n.barrio_slug;
  if (!_gruposBarrio.has(kb)) _gruposBarrio.set(kb, []);
  _gruposBarrio.get(kb)!.push(n);
  if (n.destacado || n.super_destacado) {
    if (!_destacadosPorCat.has(n.categoria_slug)) _destacadosPorCat.set(n.categoria_slug, []);
    _destacadosPorCat.get(n.categoria_slug)!.push(n);
  }
}

// Los bloques del pie se repiten mucho: se guardan ya montados.
const _cacheOtrosGremios = new Map<string, string>();
const _cacheOtrasCiudades = new Map<string, string>();

const ENLACES_FIJOS = `<nav aria-label="Pie"><ul class="lista-enlaces">
<li><a href="/">Inicio</a></li>
<li><a href="/directorios">Directorios</a></li>
<li><a href="/blog">Blog</a></li>
<li><a href="/guias">Guías locales</a></li>
<li><a href="/blog/consultores-seo-local-espana">Consultores SEO local</a></li>
<li><a href="/herramientas">Herramientas</a></li>
<li><a href="/precios">Antes de contratar</a></li>
<li><a href="/eventos">Eventos</a></li>
<li><a href="/comunidades">Comunidades</a></li>
<li><a href="/provincias">Provincias</a></li>
<li><a href="/contacto">Contacto</a></li>
<li><a href="/aviso-legal">Aviso legal</a></li>
<li><a href="/privacidad">Privacidad</a></li>
<li><a href="/cookies">Cookies</a></li>
<li><a href="/destacados">Destacar ficha</a></li>
<li><a href="/condiciones-contratacion">Condiciones de contratación</a></li>
<li><a href="/cancelaciones">Cancelaciones</a></li>
</ul></nav>`;

/**
 * Pie de pagina PARA BUSCADORES.
 *
 * El pie real lo pinta React, asi que Google (que rastrea sin ejecutar JS) no
 * veia los enlaces a blog, contacto ni las paginas legales: salian huerfanas.
 * Ademas enlaza POR CONTEXTO: desde una pagina de Malaga se enlaza a otros
 * gremios de Malaga, que es lo que reparte autoridad en busquedas locales.
 */
function renderPieSeo(ctx: { catSlug?: string; ciuSlug?: string; ciuNombre?: string } = {}): string {
  const partes: string[] = [];

  if (ctx.ciuSlug) {
    const clave = (ctx.catSlug || "") + "|" + ctx.ciuSlug;
    let bloque = _cacheOtrosGremios.get(clave);
    if (bloque === undefined) {
      const otros = (categorias as any[])
        .filter((c) => c.slug !== ctx.catSlug && cuenta(c.slug, ctx.ciuSlug!) > 0)
        .sort((a, b) => cuenta(b.slug, ctx.ciuSlug!) - cuenta(a.slug, ctx.ciuSlug!))
        .slice(0, 12);
      bloque = otros.length
        ? `<section><h2>Otros servicios en ${esc(ctx.ciuNombre || "")}</h2><ul class="lista-enlaces">${otros
            .map((c) => `<li><a href="/${c.slug}/${ctx.ciuSlug}">${esc(c.nombre)} en ${esc(ctx.ciuNombre || "")}</a></li>`)
            .join("")}</ul></section>`
        : "";
      _cacheOtrosGremios.set(clave, bloque);
    }
    if (bloque) partes.push(bloque);
  }

  if (ctx.catSlug) {
    const clave = ctx.catSlug + "|" + (ctx.ciuSlug || "");
    let bloque = _cacheOtrasCiudades.get(clave);
    if (bloque === undefined) {
      const cat = (categorias as any[]).find((c) => c.slug === ctx.catSlug);
      const otras = (ciudades as any[])
        .filter((c) => c.slug !== ctx.ciuSlug && cuenta(ctx.catSlug!, c.slug) > 0)
        .sort((a, b) => cuenta(ctx.catSlug!, b.slug) - cuenta(ctx.catSlug!, a.slug))
        .slice(0, 12);
      bloque = otras.length && cat
        ? `<section><h2>${esc(cat.nombre)} en otras ciudades</h2><ul class="lista-enlaces">${otras
            .map((c) => `<li><a href="/${ctx.catSlug}/${c.slug}">${esc(cat.nombre)} en ${esc(c.nombre)}</a></li>`)
            .join("")}</ul></section>`
        : "";
      _cacheOtrasCiudades.set(clave, bloque);
    }
    if (bloque) partes.push(bloque);
  }

  partes.push(ENLACES_FIJOS);
  return `<footer class="pie-seo">${partes.join("")}</footer>`;
}

function renderCategoryLinks(catSlug: string): string {
  const ciuWithNegocios = ciudades.filter((c: any) =>
    cuenta(catSlug, c.slug) > 0
  );
  return `<ul>${ciuWithNegocios
    .map((c: any) => {
      const count = cuenta(catSlug, c.slug);
      return `<li><a href="/${catSlug}/${c.slug}">${esc(c.nombre)} (${count})</a></li>`;
    })
    .join("")}</ul>`;
}

// ─── Generate All Pages ───────────────────────────────────────────────────
const costes: any[] = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "..", "client", "public", "datos", "costes.json"),
    "utf-8"
  )
);

let count = 0;

let ultimasResenas: any[] = [];
try {
  ultimasResenas = JSON.parse(fs.readFileSync(path.join(dataDir, "ultimasResenas.json"), "utf-8"));
} catch {
  ultimasResenas = [];
}
const ultimasResenasHtml = ultimasResenas.length
  ? "<section><h2>Últimas fichas con análisis de opiniones</h2><p>Negocios locales con resumen editorial reciente basado en reseñas reales de clientes.</p><ul>" +
    ultimasResenas
      .map((n: any) => {
        const nota = n.valoracion_media > 0 ? " (" + n.valoracion_media + "/5, " + n.num_resenas + " opiniones)" : "";
        return "<li><a href=\"/" + n.categoria_slug + "/" + n.ciudad_slug + "/" + n.barrio_slug + "/" + n.slug + "\">" + esc(n.nombre) + "</a> — " + esc(n.categoria_nombre) + " en " + esc(n.ciudad_nombre) + nota + "</li>";
      })
      .join("") +
    "</ul></section>"
  : "";

// Enlazado interno: fichas Tier 1 incorporadas o actualizadas hace poco, para que
// Google las descubra desde la home y desde los hubs de categoría.
const _fechasFichas: Record<string, string> = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(dataDir, "fechas-fichas.json"), "utf-8"));
  } catch {
    return {};
  }
})();
const _tier1Recientes = (negocios as any[])
  .filter((n: any) => n?.slug && n.categoria_slug && n.ciudad_slug && n.barrio_slug && esFichaTier1(n))
  .map((n: any) => ({ n, fecha: _fechasFichas[n.slug] || "" }))
  .filter((x) => x.fecha >= "2026-12-01")
  .sort((a, b) => (a.fecha === b.fecha ? String(a.n.slug).localeCompare(String(b.n.slug)) : b.fecha.localeCompare(a.fecha)));
const catNombrePorSlugRecientes = new Map<string, string>((categorias as any[]).map((c) => [c.slug, c.nombre]));
const ciuNombrePorSlugRecientes = new Map<string, string>((ciudades as any[]).map((c) => [c.slug, c.nombre]));
function enlaceFichaReciente(n: any, conCategoria: boolean): string {
  const cat = conCategoria ? catNombrePorSlugRecientes.get(n.categoria_slug) : "";
  const ciu = ciuNombrePorSlugRecientes.get(n.ciudad_slug) || n.ciudad_slug;
  const detalle = [cat, ciu].filter(Boolean).join(" en ");
  return "<li><a href=\"/" + n.categoria_slug + "/" + n.ciudad_slug + "/" + n.barrio_slug + "/" + n.slug + "\">" + esc(n.nombre) + "</a>" + (detalle ? " — " + esc(detalle) : "") + "</li>";
}
const recientesHomeHtml = (() => {
  const lista = _tier1Recientes.slice(0, 12).map((x) => x.n);
  if (!lista.length) return "";
  return "<section><h2>Fichas incorporadas recientemente</h2><ul>" + lista.map((n: any) => enlaceFichaReciente(n, true)).join("") + "</ul></section>";
})();
function recientesCategoriaHtml(catSlug: string, catNombre: string): string {
  const lista = _tier1Recientes.filter((x) => x.n.categoria_slug === catSlug).slice(0, 12).map((x) => x.n);
  if (!lista.length) return "";
  return "<section><h2>" + esc(catNombre) + ": fichas incorporadas recientemente</h2><ul>" + lista.map((n: any) => enlaceFichaReciente(n, false)).join("") + "</ul></section>";
}

// Home
generatePage({
  route: "/",
  title: "Visto en Maps — Directorio de profesionales verificados en España",
  description: `Encuentra profesionales verificados en ${ciudades.length} ciudades de España. ${negocios.length} negocios con teléfono, dirección, valoraciones y horarios.`,
  canonical: `${BASE_URL}/`,
  schemaJson: [{
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Visto en Maps",
    url: BASE_URL,
    description: "Directorio de profesionales y negocios locales verificados en Google Maps",
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${BASE_URL}/?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  }],
  ssrHtml: `
    <header><h1>Encuentra al profesional que necesitas hoy</h1>
    <p>${negocios.length} negocios de toda España con su ficha real de Google Maps: valoración, teléfono y horario. Sin registros ni intermediarios. ${ciudades.length} ciudades · ${categorias.length} sectores.</p></header>
    <main>
    ${ultimasResenasHtml}
    <section><h2>Antes de llamar, infórmate</h2>
    <p>Cuántos profesionales hay en tu ciudad, cuántos atienden urgencias y qué preguntar por teléfono.</p>
    <ul>${costes
      .slice(0, 8)
      .map(
        (g: any) =>
          `<li><a href="/precios/${g.slug}">${esc(g.categoria_nombre)} en ${esc(g.ciudad_nombre)}</a> — ${g.total} profesionales${g.urgencias > 0 ? `, ${g.urgencias} atienden 24 horas` : ""}</li>`
      )
      .join("")}</ul>
    <p><a href="/precios">Ver las ${costes.length} guías</a></p>
    </section>
    <section><h2>¿Qué necesitas hoy?</h2>
    <ul>${categorias.map((c: any) => `<li><a href="/${c.slug}">${esc(c.nombre)}</a> — ${esc(c.descripcion)}</li>`).join("")}</ul>
    </section>
    <section><h2>Ciudades principales</h2>
    <ul>${[...ciudades]
      .filter((c: any) => (_porCiu.get(c.slug) || 0) > 0)
      .sort((a: any, b: any) => (_porCiu.get(b.slug) || 0) - (_porCiu.get(a.slug) || 0))
      .slice(0, 24)
      .map((c: any) => {
        let mejor = "";
        let cantidad = 0;
        for (const cat of categorias as any[]) {
          const n = cuenta(cat.slug, c.slug);
          if (n > cantidad) {
            cantidad = n;
            mejor = cat.slug;
          }
        }
        const href = mejor ? `/${mejor}/${c.slug}` : "/";
        return `<li><a href="${href}">${esc(c.nombre)}</a> (${_porCiu.get(c.slug)} negocios)</li>`;
      }).join("")}</ul>
    </section>
    ${recientesHomeHtml}
    </main>`,
});
count++;

// Eventos
generatePage({
  route: "/eventos",
  title: "Eventos y conciertos en España | Visto en Maps",
  description: "Próximos eventos, conciertos y espectáculos en España. Descubre qué hacer en tu ciudad.",
  canonical: `${BASE_URL}/eventos`,
  schemaJson: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
    { "@type": "ListItem", position: 2, name: "Eventos", item: `${BASE_URL}/eventos` },
  ]}],
  ssrHtml: `<header><h1>Eventos y conciertos en España</h1><p>Próximos eventos, conciertos y espectáculos en las principales ciudades de España.</p></header>`,
});
count++;

// Herramientas: pagina real con contenido, enlazada desde el pie de todas las
// paginas. Explica que hace cada producto y para quien es.
generatePage({
  route: "/herramientas",
  title: "Herramientas para posicionar tu negocio en Google Maps | Visto en Maps",
  description: "Qué usamos para medir posiciones en Google Maps, conseguir reseñas y gestionar fichas: Trafikazo, Local Brain y YinYang SEO. Para dueños de negocio y para agencias.",
  canonical: `${BASE_URL}/herramientas`,
  schemaJson: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
    { "@type": "ListItem", position: 2, name: "Herramientas", item: `${BASE_URL}/herramientas` },
  ]}],
  ssrHtml: `<main>
    <h1>Aparecer aqui es gratis. Salir el primero en Google es otra cosa.</h1>
    <p>Herramientas para medir posiciones en Google Maps, conseguir resenas y gestionar fichas.</p>
    <h2>Trafikazo</h2>
    <p>Mide en que puesto sales en Google Maps calle por calle, ayuda a conseguir resenas y avisa si alguien cambia los datos de tu ficha. Para duenos de negocio y agencias.</p>
    <h2>Local Brain</h2>
    <p>Gestiona varias fichas de Google desde un solo panel: publicaciones, resenas, preguntas, posiciones y citaciones. Para quien lleva varias ubicaciones o varios clientes.</p>
    <h2>YinYang SEO</h2>
    <p>Formacion en SEO local y servicios de agencia.</p>
  </main>`,
});
count++;


generatePage({
 route: "/blog/"+gt.slug, title: gt.title+" | Visto en Maps",description:gt.description,canonical:BASE_URL+"/blog/"+gt.slug,
 schemaJson:[{"@context":"https://schema.org","@type":"Article",headline:gt.title,description:gt.description,datePublished:gt.date,dateModified:gt.date,author:{"@type":"Organization",name:"Visto en Maps"},publisher:{"@type":"Organization",name:"Visto en Maps"},mainEntityOfPage:BASE_URL+"/blog/"+gt.slug},{"@context":"https://schema.org","@type":"ItemList",name:gt.title,numberOfItems:gt.studios.length,itemListElement:gt.studios.map((s,i)=>({"@type":"ListItem",position:i+1,name:s.nombre,url:i===0?BASE_URL+rutaLaTatuajeria:mapaEstudio(s)}))},{"@context":"https://schema.org","@type":"TattooParlor",name:gt.studios[0].nombre,url:BASE_URL+rutaLaTatuajeria,telephone:gt.studios[0].telefono,address:{"@type":"PostalAddress",streetAddress:"Av. Buenos Aires, 5, bajo",postalCode:"15004",addressLocality:"A Coruña",addressCountry:"ES"},hasMap:mr.viewer,sameAs:[gt.studios[0].web]}],
 ssrHtml: `<main><nav><a href="/">Inicio</a> › <a href="/blog">Guías</a></nav><h1>${esc(gt.title)}</h1><p>${esc(gt.intro)}</p><p>${esc(gt.criterio)}</p>${gt.studios.map((s,i)=>`<section><h2>${i+1}. ${esc(s.nombre)}${i===0?" · Estudio destacado":""}</h2><p>${s.rating.toFixed(1)} / 5 · ${s.opiniones} opiniones en Google Maps</p><p>${esc(s.direccion)}</p><p>${esc(s.texto)}</p>${i===0?`<a href="${rutaLaTatuajeria}">Ver ficha en Visto en Maps</a> · `:""}${s.web?`<a href="${esc(s.web)}" rel="sponsored noopener">Visitar La Tatuajería</a> · `:""}<a href="${esc(mapaEstudio(s))}">Ver en Google Maps</a>${i===0?`<h3>Lo que dicen sus clientes: mapa de reseñas</h3><iframe src="${esc(mr.embed)}" title="${esc(mr.titulo)}" loading="lazy" width="100%" height="450" style="border:0"></iframe><p><a href="${esc(mr.viewer)}">Abrir el mapa completo de reseñas</a></p><h3>Opiniones por tema</h3>${mr.extractos.map(e=>`<blockquote><strong>${esc(e.tema)}</strong>: «${esc(e.cita)}»</blockquote>`).join("")}<h3>Cómo llegar a La Tatuajería desde tu barrio</h3><ul>${mr.zonas.map(z=>`<li>${esc(z.zona)} · desde ${esc(z.ref)}: ≈ ${esc(z.km)} km</li>`).join("")}</ul><p>${esc(mr.notaZonas)}</p><p><a href="${rutaLaTatuajeria}">Ficha de La Tatuajería</a> · <a href="/tatuajes/a-coruna">Estudios de tatuaje en A Coruña</a></p>`:""}</section>`).join("")}<h2>Cómo elegir un estudio de tatuajes en A Coruña</h2>${gt.consejos.map(c=>`<h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p>`).join("")}<a href="https://www.aemps.gob.es/informa/campanas-institucionales/recomendaciones-de-la-aemps-sobre-tintas-de-tatuaje-y-de-maquillaje-permanente/">Recomendaciones de la AEMPS</a></main>`
});
count++;

// Guia editorial: consultores de SEO local en Espana. Distinta de las 241
// guias automaticas del blog: esta esta escrita a mano, con fuentes
// verificadas por navegador real para cada cifra (24/09/2026).
generatePage({
  route: "/blog/consultores-seo-local-espana",
  title: "Consultores de SEO local en España: quién es quién | Visto en Maps",
  description: "Siete perfiles de SEO local en España, con lo que cada uno hace bien y con fuentes verificables para cada dato.",
  canonical: `${BASE_URL}/blog/consultores-seo-local-espana`,
  schemaJson: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
    { "@type": "ListItem", position: 2, name: "Blog", item: `${BASE_URL}/blog` },
    { "@type": "ListItem", position: 3, name: "Consultores de SEO local en España", item: `${BASE_URL}/blog/consultores-seo-local-espana` },
  ]}],
  ssrHtml: `<main>
    <h1>Consultores de SEO local en España: quién es quién</h1>
    <p>Siete perfiles del sector, con la fuente de cada dato.</p>
    <h2>Edu Laborda — Trafikazo, Local Brain, YinyangSEO Academy</h2>
    <p>Consultor de SEO local desde 2011. Cofunda YinyangSEO en 2019. Su web declara +500 negocios posicionados y +2.000 alumnos formados.</p>
    <h2>Javier Agote y Jaime Toural — LocalMetric</h2>
    <p>Agencia de SEO local para restaurantes con sede en Torrelodones, Madrid, registrada desde 2019. Mencionados en Forbes España, septiembre de 2026.</p>
    <h2>Guillermo Suils — Zaragoza</h2>
    <p>Cobertura de cerca de 235 ciudades por comunidad autónoma. Mencionado por la Cámara de Comercio de Zaragoza en junio de 2026.</p>
    <h2>Rubén Santaella — Torremolinos, Málaga</h2>
    <p>Consultor freelance desde 2012, ingeniero informático, especializado en pymes de la Costa del Sol.</p>
    <h2>Marc García — La Tribu Local</h2>
    <p>Comunidad de pago centrada en Rank & Rent, con herramientas propias RANKIT y GestionaLeads.</p>
    <h2>Irene Lázaro — Academia GEO</h2>
    <p>Consultora especializada en SEO local y Google Business Profile, creadora de una plataforma gratuita sobre posicionamiento en IA.</p>
    <h2>Toni Valls — Aistudio</h2>
    <p>SEO local combinado con inteligencia artificial. El perfil con menor huella pública verificable del grupo.</p>
  </main>`,
});
count++;


// Criterios: como se selecciona y ordena. Da credibilidad y responde a la duda
// legitima de "y por que me fio de vuestro ranking".
generatePage({
  route: "/criterios",
  title: "Cómo seleccionamos y ordenamos los negocios | Visto en Maps",
  description: "De dónde salen los datos del directorio, cómo se ordenan los listados y qué hacen los espacios destacados. Sin letra pequeña.",
  canonical: `${BASE_URL}/criterios`,
  schemaJson: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
    { "@type": "ListItem", position: 2, name: "Criterios", item: `${BASE_URL}/criterios` },
  ]}],
  ssrHtml: `<main>
    <h1>Como seleccionamos y ordenamos los negocios</h1>
    <h2>De donde salen los datos</h2>
    <p>De las fichas publicas de Google Maps. Decimos "valoraciones publicadas en Google Maps" y no "resenas reales" porque no podemos comprobar una por una si cada opinion es autentica.</p>
    <h2>Como comprobamos que un negocio pertenece a su categoria</h2>
    <p>El nombre no basta: comparamos con el tipo que Google asigna a cada ficha. Solo los confirmados entran en las guias.</p>
    <h2>Como se ordenan los listados</h2>
    <p>Combinando la nota con el numero de opiniones, no por la nota a secas. Un 5 con tres opiniones no dice lo mismo que un 4,7 con veinte mil.</p>
    <h2>Que hacen los espacios destacados</h2>
    <p>Aparecer en el directorio es gratis. No cambia la nota de nadie y no saca a ningun competidor del listado.</p>
  </main>`,
});
count++;

// Pagina 404 propia. Vercel sirve /404.html cuando no existe la ruta, asi el
// visitante ve algo util y Google recibe un 404 de verdad (no un 200 con la
// portada, que es lo que provocaba que indexara URLs inventadas).
generatePage({
  route: "/404",
  title: tituloPagina("Página no encontrada"),
  description: metaDescripcion([
    "La página que buscas no existe en Visto en Maps.",
    "Busca el servicio por categoría y ciudad en el directorio.",
  ]),
  canonical: BASE_URL,
  robots: "noindex,follow",
  schemaJson: [],
  ssrHtml: `<main><h1>Esta página no existe</h1>
    <p>Puede que el negocio ya no esté o que la dirección esté mal escrita.</p>
    <h2>Empieza por aquí</h2>
    <ul class="lista-enlaces">
      <li><a href="/">Inicio del directorio</a></li>
      ${categorias.slice(0, 10).map((c: any) => `<li><a href="/${c.slug}">${esc(c.nombre)}</a></li>`).join("")}
    </ul></main>`,
});
count++;

// ── Guias "antes de contratar" (/precios) ─────────────────────────────────
// No son guias de PRECIOS: no tenemos tarifas y no se inventan. Responden a lo
// que la gente busca antes de llamar: cuantos hay, cuantos abren 24h, que
// preguntar y como detectar un sobreprecio.


const costesPorSector = new Map<string, any[]>();
for (const g of costes) {
  const l = costesPorSector.get(g.categoria_nombre) || [];
  l.push(g);
  costesPorSector.set(g.categoria_nombre, l);
}

generatePage({
  route: "/precios",
  title: "Antes de contratar: qué preguntar y cuántos hay en tu ciudad | Visto en Maps",
  description:
    "Guías por sector y ciudad: cuántos profesionales hay, cuántos atienden urgencias, qué preguntar antes de contratar y cómo detectar un sobreprecio.",
  canonical: `${BASE_URL}/precios`,
  schemaJson: [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
        { "@type": "ListItem", position: 2, name: "Antes de contratar", item: `${BASE_URL}/precios` },
      ],
    },
  ],
  ssrHtml: `<main>
    <h1>Qué preguntar antes de llamar a un profesional</h1>
    <p>${costes.length} guías por sector y ciudad: cuánta competencia hay, cuántos atienden urgencias, qué preguntar por teléfono y cómo detectar que te están clavando. <a href="/criterios">Cómo trabajamos con los datos</a>.</p>
    ${[...costesPorSector.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(
        ([sector, lista]) => `<section><h2>${esc(sector)}</h2><ul>${lista
          .map(
            (g: any) =>
              `<li><a href="/precios/${g.slug}">${esc(g.categoria_nombre)} en ${esc(g.ciudad_nombre)}</a> — ${g.total} profesionales${g.urgencias > 0 ? `, ${g.urgencias} atienden 24 horas` : ""}</li>`
          )
          .join("")}</ul></section>`
      )
      .join("")}
  </main>`,
});
count++;

for (const g of costes) {
  const cat = g.categoria_nombre.toLowerCase();
  const titulo = `${g.categoria_nombre} en ${g.ciudad_nombre}: lo que debes saber antes de llamar`;
  const top = (g.top || [])
    .map(
      (n: any, i: number) =>
        `<li><a href="/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}">${esc(n.nombre)}</a>${n.valoracion_media ? ` — ${String(n.valoracion_media).replace(".", ",")} sobre 5` : ""}${n.num_resenas ? ` (${n.num_resenas} opiniones)` : ""}</li>`
    )
    .join("");

  generatePage({
    route: `/precios/${g.slug}`,
    title: `${titulo} | Visto en Maps`,
    description: `${g.total} ${cat} en ${g.ciudad_nombre} con ficha en Google Maps. Cuántos atienden urgencias, qué preguntar antes de contratar y cómo detectar un sobreprecio.`,
    canonical: `${BASE_URL}/precios/${g.slug}`,
    schemaJson: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Antes de contratar", item: `${BASE_URL}/precios` },
          { "@type": "ListItem", position: 3, name: titulo, item: `${BASE_URL}/precios/${g.slug}` },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: `¿Cuántos ${cat} hay en ${g.ciudad_nombre}?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `En ${g.ciudad_nombre} hay ${g.total} ${cat} con ficha en Google Maps, con una valoración media de ${String(g.media).replace(".", ",")} sobre 5 y ${g.opiniones} opiniones entre todos.`,
            },
          },
          {
            "@type": "Question",
            name: `¿Qué debo preguntar antes de contratar ${cat} en ${g.ciudad_nombre}?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: (g.preguntar || []).join(" "),
            },
          },
        ],
      },
    ],
    ssrHtml: `<main>
      <nav><a href="/">Inicio</a> › <a href="/precios">Antes de contratar</a> › ${esc(titulo)}</nav>
      <h1>${esc(titulo)}</h1>
      <p>No publicamos tarifas porque no las tenemos: en este sector casi nadie las hace públicas y las pocas que hay no son comparables. Lo que sí podemos decirte es cuánta competencia hay, qué nivel tiene y qué preguntar para que no te claven.</p>
      <p>En ${esc(g.ciudad_nombre)} hay <strong>${g.total} ${esc(cat)}</strong> con ficha en Google Maps, repartidos por ${g.barrios} ${g.barrios === 1 ? "barrio" : "barrios"}${g.barrio_top ? ` (el que más concentra es ${esc(g.barrio_top)}, con ${g.barrio_top_n})` : ""}. Entre todos suman ${g.opiniones} opiniones y ${g.sobre45} pasan de 4,5 sobre 5. ${g.con_telefono} se pueden llamar directamente desde su ficha${g.urgencias > 0 ? `, y ${g.urgencias} anuncian servicio 24 horas` : ""}.</p>
      <section><h2>Qué preguntar antes de contratar</h2><ul>${(g.preguntar || [])
        .map((p: string) => `<li>${esc(p)}</li>`)
        .join("")}</ul></section>
      <section><h2>Señales de que algo no va bien</h2><ul>${(g.alarma || [])
        .map((p: string) => `<li>${esc(p)}</li>`)
        .join("")}</ul></section>
      <section><h2>Los 5 mejor valorados de ${esc(g.ciudad_nombre)}</h2><ol>${top}</ol>
      <p><a href="/${g.categoria_slug}/${g.ciudad_slug}">Ver los ${g.total} ${esc(cat)} de ${esc(g.ciudad_nombre)}</a></p></section>
      <section><h2>¿Por qué no ponemos precios?</h2><p>Porque no los tenemos y no nos los vamos a inventar. Nuestros datos salen de las fichas públicas de Google Maps, que no incluyen tarifas. Miramos las webs de los propios negocios y solo una de cada ocho publica algún precio, en formatos que no se pueden comparar entre sí. Preferimos decirte qué preguntar antes que darte una cifra que no se sostiene. <a href="/criterios">Cómo trabajamos con los datos</a>.</p></section>
    </main>`,
  });
  count++;
}

// ── Guias del blog ────────────────────────────────────────────────────────
// IMPORTANTE: antes esto no existia y /blog/<slug> devolvia 404. Las 241 guias
// solo vivian en el JavaScript: Google no veia ninguna y compartir un enlace no
// abria nada. Ahora cada guia es una pagina de verdad, legible sin JS.
const guias: any[] = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "..", "client", "public", "datos", "blog.json"),
    "utf-8"
  )
);

// /blog: listado real con enlaces (antes: 0 enlaces, pagina vacia para Google)
const guiasPorCiudad = new Map<string, any[]>();
for (const g of guias) {
  const lista = guiasPorCiudad.get(g.ciudad_nombre) || [];
  lista.push(g);
  guiasPorCiudad.set(g.ciudad_nombre, lista);
}
const ciudadesOrdenadas = [...guiasPorCiudad.entries()].sort(
  (a, b) => b[1].length - a[1].length
);

generatePage({
  route: "/blog",
  title: "Guías: los mejores de cada ciudad | Visto en Maps",
  description:
    "Guías de los mejores negocios y sitios de cada ciudad de España, ordenados por las valoraciones publicadas en Google Maps.",
  canonical: `${BASE_URL}/blog`,
  schemaJson: [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
        { "@type": "ListItem", position: 2, name: "Guías", item: `${BASE_URL}/blog` },
      ],
    },
  ],
  ssrHtml: `<main>
    <h1>Los mejores de cada ciudad</h1>
    <p><a href="/blog/mejores-estudios-tatuajes-a-coruna">Los mejores estudios de tatuajes en A Coruña</a> — La Tatuajería, estudio destacado.</p>
    <p>${guias.length} guías ordenadas por las valoraciones publicadas en Google Maps, teniendo en cuenta cuánta gente ha opinado. <a href="/criterios">Cómo las ordenamos</a>.</p>
    ${ciudadesOrdenadas
      .map(
        ([ciudad, lista]) => `<section><h2>${esc(ciudad)}</h2><ul>${lista
          .map(
            (g: any) =>
              `<li><a href="/blog/${g.slug}">${esc(g.titulo)}</a> — ${g.numNegocios} sitios comparados</li>`
          )
          .join("")}</ul></section>`
      )
      .join("")}
  </main>`,
});
count++;

// Una pagina por guia, con la tabla completa visible sin JavaScript.
for (const g of guias) {
  const filas = (g.negocios || [])
    .map((n: any, i: number) => {
      const nota = n.valoracion_media
        ? `${String(n.valoracion_media).replace(".", ",")}${
            n.num_resenas ? ` (${n.num_resenas} opiniones)` : ""
          }`
        : "Sin valoraciones";
      const contacto = [n.telefono, n.direccion].filter(Boolean).map(esc).join(" · ");
      const href = `/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}`;
      return `<tr><td>${i + 1}</td><td><a href="${href}">${esc(n.nombre)}</a></td><td>${nota}</td><td>${contacto}</td></tr>`;
    })
    .join("");

  generatePage({
    route: `/blog/${g.slug}`,
    title: `${g.titulo} | Visto en Maps`,
    description: g.extracto,
    canonical: `${BASE_URL}/blog/${g.slug}`,
    schemaJson: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Guías", item: `${BASE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: g.titulo, item: `${BASE_URL}/blog/${g.slug}` },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: g.titulo,
        numberOfItems: g.numNegocios,
        itemListElement: (g.negocios || []).map((n: any, i: number) => ({
          "@type": "ListItem",
          position: i + 1,
          name: n.nombre,
          url: `${BASE_URL}/${n.categoria_slug}/${n.ciudad_slug}/${n.barrio_slug}/${n.slug}`,
        })),
      },
    ],
    ssrHtml: `<main>
      <nav><a href="/">Inicio</a> › <a href="/blog">Guías</a> › ${esc(g.titulo)}</nav>
      <h1>${esc(g.titulo)}</h1>
      <p>${esc(g.intro || g.extracto)}</p>
      <table><thead><tr><th>#</th><th>Nombre</th><th>Valoración</th><th>Contacto</th></tr></thead>
      <tbody>${filas}</tbody></table>
      ${(g.analisis || []).length ? `<section><h2>Lo que dicen los datos</h2>${(g.analisis || [])
        .map((p: string) => `<p>${esc(p)}</p>`)
        .join("")}</section>` : ""}
      <p><a href="/${g.categoria_slug}/${g.ciudad_slug}">Ver todos los ${esc(
        g.categoria_nombre.toLowerCase()
      )} de ${esc(g.ciudad_nombre)}</a> · <a href="/criterios">Cómo elegimos y ordenamos</a></p>
    </main>`,
  });
  count++;
}


// Directorios
generatePage({
  route: "/directorios",
  title: "Directorios de negocios en España | Visto en Maps",
  description: "Los mejores directorios para dar de alta tu negocio en España.",
  canonical: `${BASE_URL}/directorios`,
  schemaJson: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
    { "@type": "ListItem", position: 2, name: "Directorios", item: `${BASE_URL}/directorios` },
  ]}],
  ssrHtml: `<header><h1>Directorios de negocios en España</h1><p>Guía completa de directorios donde dar de alta tu negocio.</p></header>`,
});
count++;

// Paginas legales (obligatorias en España). Contenido corto en el HTML para
// que Google las indexe aunque el visitante no ejecute JS.
const LEGALES = [
  { ruta: "aviso-legal", titulo: "Aviso legal",
    desc: "Aviso legal y condiciones de uso de Visto en Maps, directorio de negocios locales de España.",
    intro: "Condiciones de uso del directorio, origen de la informacion publicada y como corregir o retirar la ficha de un negocio." },
  { ruta: "privacidad", titulo: "Politica de privacidad",
    desc: "Como trata Visto en Maps los datos personales: que se recoge, para que y como ejercer tus derechos.",
    intro: "Navegar por el directorio no exige facilitar datos personales. Aqui se explica que se trata al escribir por el formulario o crear una cuenta de negocio." },
  { ruta: "cookies", titulo: "Politica de cookies",
    desc: "Que cookies usa Visto en Maps y como controlarlas.",
    intro: "Este directorio no usa cookies de publicidad ni de seguimiento entre sitios." },
];
for (const lg of LEGALES) {
  generatePage({
    route: `/${lg.ruta}`,
    title: `${lg.titulo} | Visto en Maps`,
    description: lg.desc,
    canonical: `${BASE_URL}/${lg.ruta}`,
    schemaJson: [{ "@context": "https://schema.org", "@type": "WebPage", name: lg.titulo, url: `${BASE_URL}/${lg.ruta}` }],
    ssrHtml: `<main><h1>${esc(lg.titulo)}</h1><p>${esc(lg.intro)}</p></main>`,
  });
  count++;
}
generatePage({
  route: "/destacados",
  title: "Destaca tu negocio | Visto en Maps",
  description: "Destacados en Visto en Maps: Tarifa Fundador de 50 €/año hasta el 31 de diciembre de 2026; desde el 1 de enero de 2027, por semanas desde 8 €/semana. Sin IVA.",
  canonical: `${BASE_URL}/destacados`,
  schemaJson: [],
  ssrHtml: `<main><h1>Destaca tu ficha</h1><p data-tarifa-fundador>Hasta el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) siguen vigentes la Tarifa Fundador, de 50 €/año por 1 ficha destacada regional, y el Pack Agencias, de 199 €/año por 5 fichas (sin IVA, pago único y sin renovación automática).</p><p>Los Destacados se contratan por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España.</p><p>Sin devolución una vez activado el destacado.</p><p>${esc(TEXTO_IVA)}</p><p>Prestador: ${esc(TITULAR.nombre)}, EIN ${esc(TITULAR.ein)}, ${esc(TITULAR.direccion)}. ${esc(TITULAR.email)}.</p><p><a href="/condiciones-contratacion">Condiciones de contratación</a> · <a href="/cancelaciones">Cancelaciones</a></p><div data-tarifa-fundador-fin hidden><h2>Contratar Destacados por semanas</h2><p>Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com.</p><ul>${PRECIOS_SEMANALES.map((p) => `<li><a href="${esc(p.urlPago)}" target="_blank" rel="noopener noreferrer">${esc(p.accion)}, ${esc(p.precio)}</a></li>`).join("")}</ul><p><a href="/contacto">Solicitar un destacado</a></p></div><script>(function(){if(Date.now()>=Date.parse("2027-01-01T00:00:00+01:00")){var a=document.querySelectorAll("[data-tarifa-fundador]");for(var i=0;i<a.length;i++){a[i].hidden=true;}var f=document.querySelectorAll("[data-tarifa-fundador-fin]");for(var j=0;j<f.length;j++){f[j].hidden=false;}var m=document.querySelector('meta[name="description"]');if(m && (location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0)){m.setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}if(location.pathname.indexOf("/oferta-fundador")===0){document.title="Destacados por semanas | Visto en Maps";var ts=document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]');for(var k=0;k<ts.length;k++){ts[k].setAttribute("content",document.title);}}if(location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0){var ds=document.querySelectorAll('meta[property="og:description"],meta[name="twitter:description"]');for(var q=0;q<ds.length;q++){ds[q].setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}}}})();<\/script><p>Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.</p></main>`,
});
count++;
generatePage({
  route: "/oferta-fundador",
  title: "Oferta Fundador: Negocio Destacado regional | Visto en Maps",
  description: "Negocio Destacado regional en Visto en Maps con Tarifa Fundador: 50 €/año por 1 ficha o Pack Agencias de 5 fichas por 199 €/año, hasta el 31 de diciembre de 2026. Después, Destacados por semanas. Sin IVA.",
  canonical: `${BASE_URL}/oferta-fundador`,
  robots: "noindex,follow",
  schemaJson: [],
  ssrHtml: `<main><div data-tarifa-fundador><h1>Tu negocio, el primero de su categoría en toda tu comunidad autónoma</h1><p>Con el Negocio Destacado regional, tu ficha queda fijada la primera y marcada como destacada en su categoría dentro de toda tu comunidad, con enlace directo a tu web y acceso inmediato a tu contacto.</p></div><div data-tarifa-fundador-fin hidden><h1>Tu negocio, el primero de su categoría en la zona que elijas</h1><p>Con el Negocio Destacado, tu ficha queda fijada la primera y marcada como destacada en su categoría en el código postal, la ciudad, la comunidad autónoma o toda España, con enlace directo a tu web y acceso inmediato a tu contacto.</p></div><div data-tarifa-fundador><h2>Tarifas de la Edición Fundador</h2><p>Tarifa Fundador: 1 ficha destacada regional, 50 €/año (sin IVA). La Tarifa Fundador termina el 31 de diciembre de 2026 a las 23:59 (hora de Madrid). <a href="https://buy.stripe.com/3cI3cu4X37Mb98D9nq6g80v">Activar Tarifa Fundador</a>.</p><p>Pack Agencias: 5 fichas destacadas regionales, 199 €/año (sin IVA). <a href="https://buy.stripe.com/dRm5kC89f6I770v2Z26g80w">Contratar Pack Agencias</a>.</p><p>Pago único anual, sin renovación automática.</p></div><div data-tarifa-fundador-fin hidden><h2>Destacados por semanas</h2><p>Los Destacados se contratan por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España.</p><p>Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com.</p><ul>${PRECIOS_SEMANALES.map((p) => `<li><a href="${esc(p.urlPago)}" target="_blank" rel="noopener noreferrer">${esc(p.accion)}, ${esc(p.precio)}</a></li>`).join("")}</ul><p><a href="/contacto">Solicitar un destacado</a></p></div><p data-tarifa-fundador>Desde el 1 de enero de 2027, los Destacados se contratan por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España.</p><script>(function(){if(Date.now()>=Date.parse("2027-01-01T00:00:00+01:00")){var a=document.querySelectorAll("[data-tarifa-fundador]");for(var i=0;i<a.length;i++){a[i].hidden=true;}var f=document.querySelectorAll("[data-tarifa-fundador-fin]");for(var j=0;j<f.length;j++){f[j].hidden=false;}var m=document.querySelector('meta[name="description"]');if(m && (location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0)){m.setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}if(location.pathname.indexOf("/oferta-fundador")===0){document.title="Destacados por semanas | Visto en Maps";var ts=document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]');for(var k=0;k<ts.length;k++){ts[k].setAttribute("content",document.title);}}if(location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0){var ds=document.querySelectorAll('meta[property="og:description"],meta[name="twitter:description"]');for(var q=0;q<ds.length;q++){ds[q].setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}}}})();<\/script><p data-tarifa-fundador>Hasta el 31 de diciembre de 2026, 1 plaza regional por categoría y comunidad autónoma.</p><p>Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.</p><p>${esc(TITULAR.nombre)} · ${esc(TITULAR.email)}.</p><p><a href="/condiciones-contratacion">Condiciones de contratación</a> · <a href="/cancelaciones">Cancelaciones</a></p></main>`,
});
count++;
generatePage({
  route: "/condiciones-contratacion",
  title: "Condiciones de contratación | Visto en Maps",
  description: "Condiciones del destacado: precio sin IVA, contratación y prestador PANOJITO LLC.",
  canonical: `${BASE_URL}/condiciones-contratacion`,
  schemaJson: [],
  ssrHtml: `<main><h1>Condiciones de contratación</h1><p>${esc(TITULAR.nombre)}, ${esc(TITULAR.forma)}. Domicilio: ${esc(TITULAR.direccion)}. EIN: ${esc(TITULAR.ein)}. Contacto: ${esc(TITULAR.email)}.</p><p data-tarifa-fundador>Hasta el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) siguen vigentes la Tarifa Fundador, de 50 €/año por 1 ficha destacada regional, y el Pack Agencias, de 199 €/año por 5 fichas (sin IVA, pago único y sin renovación automática).</p><p data-tarifa-fundador-fin hidden>La Tarifa Fundador y el Pack Agencias terminaron el 31 de diciembre de 2026 a las 23:59 (hora de Madrid) y ya no están disponibles.</p><p>Desde el 1 de enero de 2027, los Destacados se contratan por semanas (sin IVA): 8 €/semana por código postal, 15 €/semana por ciudad, 25 €/semana por comunidad autónoma y 80 €/semana en toda España.</p><p><span data-tarifa-fundador>La Tarifa Fundador y el Pack Agencias son pagos únicos anuales, sin renovación automática. </span><span data-tarifa-fundador-fin hidden>Los planes anuales contratados hasta esa fecha son pagos únicos, sin renovación automática. </span>Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com.</p><p>${esc(TEXTO_IVA)}</p><p>Los Destacados semanales tienen 1 sola plaza exclusiva por categoría y zona, en cada nivel: código postal, ciudad, comunidad autónoma y toda España.</p><script>(function(){if(Date.now()>=Date.parse("2027-01-01T00:00:00+01:00")){var a=document.querySelectorAll("[data-tarifa-fundador]");for(var i=0;i<a.length;i++){a[i].hidden=true;}var f=document.querySelectorAll("[data-tarifa-fundador-fin]");for(var j=0;j<f.length;j++){f[j].hidden=false;}var m=document.querySelector('meta[name="description"]');if(m && (location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0)){m.setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}if(location.pathname.indexOf("/oferta-fundador")===0){document.title="Destacados por semanas | Visto en Maps";var ts=document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]');for(var k=0;k<ts.length;k++){ts[k].setAttribute("content",document.title);}}if(location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0){var ds=document.querySelectorAll('meta[property="og:description"],meta[name="twitter:description"]');for(var q=0;q<ds.length;q++){ds[q].setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}}}})();<\/script></main>`,
});
count++;
generatePage({
  route: "/cancelaciones",
  title: "Política de cancelaciones | Visto en Maps",
  description: "Sin devolución una vez activado el destacado. Condiciones de renovación y cancelación.",
  canonical: `${BASE_URL}/cancelaciones`,
  schemaJson: [],
  ssrHtml: `<main><h1>Política de cancelaciones</h1><p>La reserva dura 30 minutos. Una vez activado el destacado no hay devolución. <span data-tarifa-fundador>La Tarifa Fundador y el Pack Agencias son pagos únicos anuales, sin renovación automática. </span><span data-tarifa-fundador-fin hidden>Los planes anuales contratados hasta esa fecha son pagos únicos, sin renovación automática. </span>Los Destacados semanales se renuevan automáticamente cada semana. Para detener las siguientes renovaciones, escribe a hola@vistoenmaps.com. El precio no lleva IVA añadido. ${esc(TITULAR.nombre)} · ${esc(TITULAR.email)}.</p><script>(function(){if(Date.now()>=Date.parse("2027-01-01T00:00:00+01:00")){var a=document.querySelectorAll("[data-tarifa-fundador]");for(var i=0;i<a.length;i++){a[i].hidden=true;}var f=document.querySelectorAll("[data-tarifa-fundador-fin]");for(var j=0;j<f.length;j++){f[j].hidden=false;}var m=document.querySelector('meta[name="description"]');if(m && (location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0)){m.setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}if(location.pathname.indexOf("/oferta-fundador")===0){document.title="Destacados por semanas | Visto en Maps";var ts=document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]');for(var k=0;k<ts.length;k++){ts[k].setAttribute("content",document.title);}}if(location.pathname.indexOf("/destacados")===0 || location.pathname.indexOf("/oferta-fundador")===0){var ds=document.querySelectorAll('meta[property="og:description"],meta[name="twitter:description"]');for(var q=0;q<ds.length;q++){ds[q].setAttribute("content","Destacados por semanas: código postal 8 €, ciudad 15 €, comunidad 25 € y España 80 €. Sin IVA. 1 plaza exclusiva por categoría y zona.");}}}})();<\/script></main>`,
});
count++;

// Alta pública: el HTML estático explica el flujo. La búsqueda vive en el cliente.
generatePage({
  route: "/alta",
  title: "Añade o reclama tu negocio | Visto en Maps",
  description: "Busca tu ficha en Visto en Maps. Si ya está, reclámala. Si no está, dala de alta en un solo paso.",
  canonical: `${BASE_URL}/alta`,
  schemaJson: [{ "@context": "https://schema.org", "@type": "WebPage", name: "Añade o reclama tu negocio", url: `${BASE_URL}/alta` }],
  ssrHtml: `<header><h1>Añade o reclama tu negocio</h1><p>Busca por nombre y ciudad. Si la ficha ya está, reclámala. Si no está, créala. La revisamos antes de publicarla.</p></header>`,
});
count++;

// Contacto
generatePage({
  route: "/contacto",
  title: "Contacto | Visto en Maps",
  description: "Contacta con Visto en Maps. Añade tu negocio al directorio.",
  canonical: `${BASE_URL}/contacto`,
  schemaJson: [{ "@context": "https://schema.org", "@type": "ContactPage", name: "Contacto", url: `${BASE_URL}/contacto` }],
  ssrHtml: `<header><h1>Contacto — Visto en Maps</h1><p>¿Tienes un negocio y no apareces aquí? Contacta con nosotros.</p></header>`,
});
count++;

// Rutas de publicidad y territorios con HTML real para acceso directo.
generatePage({route:"/comparar",title:"Comparar negocios",description:"Comparación de fichas reales. No se inventan valoraciones.",canonical:BASE_URL+"/comparar",robots:"noindex,follow",schemaJson:[],ssrHtml:'<main><h1>Comparar negocios</h1><p>Elige de 2 a 4 fichas en un listado de ciudad.</p></main>'});count++;
generatePage({route:"/guias",title:"Guías locales",description:"Guías locales publicadas a partir de fichas reales.",canonical:BASE_URL+"/guias",schemaJson:[],ssrHtml:'<main><h1>Guías locales</h1><p>Las guías aprobadas se publican en esta sección.</p></main>'});count++;
generatePage({route:"/para-negocios",title:"Para negocios",description:"Alta gratuita de tu ficha y plan Destacados.",canonical:BASE_URL+"/para-negocios",schemaJson:[],ssrHtml:'<main><h1>Tu ficha, gratis</h1><p><a href="/alta">Alta gratuita</a> · <a href="/destacados">Destacados</a></p></main>'});count++;
generatePage({route:"/agencias",title:"Panel de agencias SEO — Subida masiva CSV y Excel | Visto en Maps",description:"Sube y actualiza en lote hasta 300 fichas de tus clientes gratis en Visto en Maps mediante CSV o Excel, con validación previa y detección de duplicados.",canonical:BASE_URL+"/agencias",schemaJson:[],ssrHtml:'<main><h1>Panel de agencias: subida masiva de fichas por CSV o Excel</h1><p>Sube y actualiza en lote hasta 300 fichas de tus clientes gratis en Visto en Maps con plantilla CSV compatible con Excel, validación previa y detección automática de duplicados.</p><p><a href="/destacados">Ver Destacados</a></p></main>'});count++;
generatePage({route:"/agencias-seo",title:"Panel de agencias SEO — Subida masiva CSV y Excel | Visto en Maps",description:"Sube y actualiza en lote hasta 300 fichas de tus clientes gratis en Visto en Maps mediante CSV o Excel.",canonical:BASE_URL+"/agencias",schemaJson:[],ssrHtml:'<main><h1>Panel de agencias: subida masiva de fichas por CSV o Excel</h1><p>Accede al panel gratuito de subida masiva por CSV o Excel para agencias y consultores SEO local.</p><p><a href="/agencias">Ir al panel de agencias</a></p></main>'});count++;
for(const ruta of ["/admin/correo","/admin/colaboradores","/admin/agencias","/panel/agencias","/admin/leads","/admin/guias","/admin/estadisticas","/admin/destacados","/admin/automatizaciones","/admin/patrocinios","/admin/opiniones","/admin","/admin/negocios","/admin/usuarios","/admin/notificaciones","/admin/configuracion","/panel/estadisticas","/login","/register","/dashboard","/dashboard/mi-negocio"]){
 generatePage({route:ruta,title:"Acceso privado | Visto en Maps",description:"Acceso a tu cuenta.",canonical:BASE_URL+ruta,robots:"noindex,nofollow",schemaJson:[],ssrHtml:'<main><h1>Acceso a tu cuenta</h1></main>'});count++;
}
// Territorios (17/12/2026): no se indexan.
// Son listas de enlaces que repiten categoría y categoría+ciudad, con títulos
// duplicados entre comunidad y provincia homónimas (Madrid, Asturias…). Con la
// autoridad actual del sitio, 2.200 páginas finas competirían con las que sí
// pueden posicionar. Se quedan noindex,follow, fuera del sitemap, con H1 distinto,
// una cifra real y enlaces en el HTML estático (también desde el pie).
const territorioSlug=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function tituloDeTerritorio(nombre: string, ambito: string) {
  if (ambito === "comunidad") {
    if (/comunidad|principado|regi[oó]n/i.test(nombre)) return `${nombre} (comunidad autónoma)`;
    return `${nombre}, comunidad autónoma`;
  }
  return `${nombre}, provincia`;
}
function tituloDeSector(categoria: string, nombre: string, ambito: string) {
  if (ambito === "comunidad") {
    if (/^comunidad\b/i.test(nombre)) return `${categoria} en la ${nombre}`;
    if (/^(principado|regi[oó]n)\b/i.test(nombre)) return `${categoria} en el ${nombre}`;
    return `${categoria} en la comunidad de ${nombre}`;
  }
  return `${categoria} en la provincia de ${nombre}`;
}
const fichasEn = (ciuSlug: string) => (ciudades as any[]).length && [..._porCatCiu.entries()].filter(([k]) => k.endsWith("|" + ciuSlug)).reduce((s, [, n]) => s + (n as number), 0);
for(const [base,campo,tituloHub,ambito] of [["/comunidades","comunidad_autonoma","Comunidades autónomas de España","comunidad"],["/provincias","provincia","Provincias de España","provincia"]]){
 const nombres=[...new Set<string>(ciudades.map((c:any)=>c[campo]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
 const generar=(ruta:string,title:string,html:string)=>{generatePage({route:ruta,title,description:metaDescripcion([title,"Directorio de negocios locales en Visto en Maps."]),canonical:BASE_URL+ruta,robots:"noindex,follow",schemaJson:[],ssrHtml:"<main><h1>"+esc(title)+"</h1>"+html+"</main>"});count++};
 const introHub = ambito === "comunidad"
   ? `<p>${nombres.length} comunidades autónomas con fichas publicadas. Cada una enlaza a sus sectores y, desde ahí, a la página de categoría y ciudad.</p>`
   : `<p>${nombres.length} provincias con fichas publicadas. Desde cada provincia se llega al sector y a la ciudad.</p>`;
 generar(base,tituloHub,introHub+"<ul>"+nombres.map(n=>'<li><a href="'+base+'/'+territorioSlug(n)+'">'+esc(n)+'</a></li>').join("")+"</ul>");
 for(const nombre of nombres){
  const lista=ciudades.filter((c:any)=>c[campo]===nombre);
  const ruta=base+"/"+territorioSlug(nombre);
  const sectores=categorias.filter((c:any)=>lista.some((ciu:any)=>cuenta(c.slug,ciu.slug)>0));
  const fichas = lista.reduce((s:number, ciu:any) => s + fichasEn(ciu.slug), 0);
  const tituloTerritorio = tituloDeTerritorio(nombre, ambito);
  generar(ruta,tituloTerritorio,`<p>${lista.length} ${lista.length===1?"ciudad":"ciudades"} y ${fichas} fichas en ${ambito === "comunidad" ? "esta comunidad" : "esta provincia"}.</p><ul>`+sectores.map((c:any)=>'<li><a href="'+ruta+'/'+c.slug+'">'+esc(c.nombre)+'</a></li>').join("")+"</ul>");
  for(const cat of sectores){
    const disponibles=lista.filter((ciu:any)=>cuenta(cat.slug,ciu.slug)>0);
    const nFichas = disponibles.reduce((s:number, ciu:any) => s + cuenta(cat.slug, ciu.slug), 0);
    const tituloSector = tituloDeSector(cat.nombre, nombre, ambito);
    generar(ruta+"/"+cat.slug,tituloSector,`<p>${nFichas} ${String(cat.nombre).toLowerCase()} en ${disponibles.length} ${disponibles.length===1?"ciudad":"ciudades"}.</p><ul>`+disponibles.map((ciu:any)=>'<li><a href="/'+cat.slug+'/'+ciu.slug+'">'+esc(cat.nombre)+' en '+esc(ciu.nombre)+'</a></li>').join("")+"</ul>");
  }
 }
}
const nombresPorCiudad = new Map<string, number>();
for (const n of negocios as any[]) {
  const clave = `${n.nombre}|${n.ciudad_slug}`;
  nombresPorCiudad.set(clave, (nombresPorCiudad.get(clave) || 0) + 1);
}

function migas(items: { name: string; item: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.item,
    })),
  };
}

function listaItems(nombre: string, items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: nombre,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      url: it.url,
    })),
  };
}

function textoSabPrerender(neg: any, ciu: any): string {
  const radio = Math.min(40, Math.max(1, Number(neg.area_radio_km) || 20));
  const munis = Array.isArray(neg.area_municipios) ? neg.area_municipios.filter((m: any) => typeof m === "string" && m.trim()) : [];
  if (munis.length > 0) {
    return `Da servicio en: ${munis.join(", ")} (hasta ${radio} km desde ${ciu.nombre})`;
  }
  return `Da servicio hasta ${radio} km desde ${ciu.nombre}`;
}

function areaServedPrerender(neg: any, ciu: any) {
  const items: Record<string, unknown>[] = [];
  const radio = Math.min(40, Math.max(1, Number(neg.area_radio_km) || 20));
  const centro = neg.area_centro && (neg.area_centro.lat || neg.area_centro.lng)
    ? neg.area_centro
    : (ciu.coordenadas && (ciu.coordenadas.lat || ciu.coordenadas.lng) ? ciu.coordenadas : null);
  if (centro) {
    items.push({
      "@type": "GeoCircle",
      geoMidpoint: { "@type": "GeoCoordinates", latitude: centro.lat, longitude: centro.lng },
      geoRadius: String(radio * 1000),
    });
  }
  const munis = Array.isArray(neg.area_municipios) && neg.area_municipios.length
    ? neg.area_municipios
    : [ciu.nombre];
  for (const m of munis) {
    if (typeof m === "string" && m.trim()) items.push({ "@type": "City", name: m.trim() });
  }
  return items;
}

function addressDe(neg: any, ciu: any) {
  const region = comunidadDeCiudad(ciu.slug) || ciu.comunidad_autonoma || ciu.provincia;
  return {
    "@type": "PostalAddress",
    ...(!neg.es_sab && neg.direccion ? { streetAddress: neg.direccion } : {}),
    addressLocality: ciu.nombre,
    ...(region ? { addressRegion: region } : {}),
    addressCountry: "ES",
  };
}

function tituloFicha(neg: any, ciu: any) {
  const choca = (nombresPorCiudad.get(`${neg.nombre}|${ciu.slug}`) || 0) > 1;
  let extra = "";
  if (choca && neg.direccion) {
    const calle = String(neg.direccion).split(",")[0].replace(/^(C\/|Calle|Carrer|Avenida|Avda\.|Av\.)\s+/i, "").trim();
    if (calle && calle.length <= 28 && !calle.startsWith("|")) extra = calle;
  }
  const completo = extra ? `${neg.nombre} (${extra}) en ${ciu.nombre}` : `${neg.nombre} en ${ciu.nombre}`;
  if (completo.length <= 65) return tituloPagina(completo);
  let h = 0;
  for (const ch of String(neg.slug)) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  const token = h.toString(36).slice(-4);
  return tituloPagina(`${token} ${ciu.nombre}: ${neg.nombre}`);
}

function descripcionFicha(neg: any, cat: any, ciu: any, bar: any) {
  const propia = typeof neg.meta_descripcion === "string" ? neg.meta_descripcion.trim() : "";
  if (propia.length >= 140 && propia.length <= 160 && !/[Ѐ-ӿ]/.test(propia)) return propia;
  const nota = valoracionVisible(neg.valoracion_media, neg.num_resenas);
  return metaDescripcion([
    `${neg.nombre} es ${String(cat.nombre).toLowerCase()} en ${bar.nombre}, ${ciu.nombre}.`,
    neg.es_sab ? `${textoSabPrerender(neg, ciu)}.` : (neg.direccion ? `Dirección: ${neg.direccion}.` : null),
    neg.telefono ? `Teléfono ${neg.telefono}.` : null,
    nota ? `Nota ${nota.nota} sobre 5, con ${nota.opiniones} opiniones publicadas en Google Maps.` : null,
    Array.isArray(neg.servicios_destacados) && neg.servicios_destacados.length
      ? `Servicios: ${neg.servicios_destacados.slice(0, 3).join(", ")}.`
      : null,
    "Ficha del directorio Visto en Maps.",
  ]);
}

// Categories
for (const cat of categorias) {
  const ciudadesCat = (ciudades as any[]).filter((c) => cuenta(cat.slug, c.slug) > 0);
  const categoriaVacia = (_porCat.get(cat.slug) || 0) === 0;
  generatePage({
    route: `/${cat.slug}`,
    title: tituloPagina(`${cat.nombre} en España`),
    description: metaDescripcion([
      cat.descripcion,
      categoriaVacia
        ? `Todavía no hay fichas de ${String(cat.nombre).toLowerCase()} publicadas en el directorio.`
        : `${ciudadesCat.length} ciudades con fichas de ${String(cat.nombre).toLowerCase()}.`,
      "Directorio Visto en Maps.",
    ]),
    canonical: `${BASE_URL}/${cat.slug}`,
    robots: robotsDeCategoria(_porCat.get(cat.slug) || 0),
    schemaJson: [
      migas([
        { name: "Inicio", item: BASE_URL },
        { name: cat.nombre, item: `${BASE_URL}/${cat.slug}` },
      ]),
      ...(ciudadesCat.length
        ? [listaItems(`${cat.nombre} por ciudad`, ciudadesCat.map((c) => ({
            name: `${cat.nombre} en ${c.nombre}`,
            url: `${BASE_URL}/${cat.slug}/${c.slug}`,
          })))]
        : []),
    ],
    ssrHtml: `
      ${renderBreadcrumb([{ label: "Inicio", href: "/" }, { label: cat.nombre, href: `/${cat.slug}` }])}
      <header><h1>${esc(cat.nombre)} en España</h1><p>${esc(cat.descripcion)}</p></header>
      <main><h2>Ciudades con ${esc(cat.nombre.toLowerCase())}</h2>
      ${renderCategoryLinks(cat.slug)}
      ${recientesCategoriaHtml(cat.slug, cat.nombre)}
      </main>`,
  });
  count++;

  // Category + City
  for (const ciu of ciudades) {
    const cityBarrios = barrios.filter((b: any) => b.ciudad_slug === ciu.slug);
    const locales = _gruposCiudad.get(cat.slug + "|" + ciu.slug) || [];
    // Sin negocios de esa categoria en esa ciudad no hay pagina que generar:
    // evita decenas de miles de paginas vacias (y 38 GB de salida).
    if (locales.length === 0) continue;
    const comunidad = comunidadDeCiudad(ciu.slug);
    const vistos = new Set(locales.map((n: any) => n.slug));
    const extra = (_destacadosPorCat.get(cat.slug) || []).filter((n: any) => {
      if (vistos.has(n.slug)) return false;
      if (n.destacado_alcance === "espana") return true;
      const suya = comunidadDeCiudad(n.ciudad_slug);
      return Boolean(comunidad && suya && comunidad === suya);
    });
    const cityNegocios = ordenar([...locales, ...extra]);

    const barriosWithNegocios = cityBarrios.filter(
      (b: any) => (_gruposBarrio.get(cat.slug + "|" + ciu.slug + "|" + b.slug) || []).length > 0
    );

    generatePage({
      route: `/${cat.slug}/${ciu.slug}`,
      title: tituloPagina(`${cat.nombre} en ${ciu.nombre}`),
      description: metaDescripcion([
        `${cityNegocios.length} ${String(cat.nombre).toLowerCase()} en ${ciu.nombre}, repartidos en ${barriosWithNegocios.length} ${barriosWithNegocios.length === 1 ? "barrio" : "barrios"}.`,
        "La dirección y el teléfono aparecen cuando la ficha de Google Maps los publica.",
        "Directorio Visto en Maps.",
      ]),
      canonical: `${BASE_URL}/${cat.slug}/${ciu.slug}`,
      robots: robotsDeCiudad(locales.length),
      schemaJson: [
        migas([
          { name: "Inicio", item: BASE_URL },
          { name: cat.nombre, item: `${BASE_URL}/${cat.slug}` },
          { name: ciu.nombre, item: `${BASE_URL}/${cat.slug}/${ciu.slug}` },
        ]),
        listaItems(`${cat.nombre} en ${ciu.nombre}`, barriosWithNegocios.map((b: any) => ({
          name: `${cat.nombre} en ${b.nombre}`,
          url: `${BASE_URL}/${cat.slug}/${ciu.slug}/${b.slug}`,
        }))),
      ],
      ssrHtml: `
        ${renderBreadcrumb([
          { label: "Inicio", href: "/" },
          { label: cat.nombre, href: `/${cat.slug}` },
          { label: ciu.nombre, href: `/${cat.slug}/${ciu.slug}` },
        ])}
        <header><h1>${esc(cat.nombre)} en ${esc(ciu.nombre)}</h1>
        <p>${cityNegocios.length} profesionales verificados</p></header>
        <main>
        ${htmlAnuncioCiudad(cat.slug, ciu.slug)}
        <h2>Barrios</h2>
        <ul>${barriosWithNegocios.map((b: any) => {
          const bCount = (_gruposBarrio.get(cat.slug + "|" + ciu.slug + "|" + b.slug) || []).length;
          return `<li><a href="/${cat.slug}/${ciu.slug}/${b.slug}">${esc(b.nombre)} (${bCount})</a></li>`;
        }).join("")}</ul>
        ${(() => {
          const otras = (categorias as any[]).filter((otra) => otra.slug !== cat.slug && cuenta(otra.slug, ciu.slug) > 0);
          if (!otras.length) return "";
          return `<h2>Otras categorías en ${esc(ciu.nombre)}</h2><ul>${otras
            .map((otra) => `<li><a href="/${otra.slug}/${ciu.slug}">${esc(otra.nombre)} en ${esc(ciu.nombre)}</a></li>`)
            .join("")}</ul>`;
        })()}
        ${(() => {
          const guias = guiasPublicadas.filter((g) => g.sector === cat.slug && g.ciudad === ciu.slug);
          if (!guias.length) return "";
          return `<h2>Guías</h2><ul>${guias.map((g) => `<li><a href="/guias/${g.slug}">${esc(g.titulo)}</a></li>`).join("")}</ul>`;
        })()}
        <h2>Todos los ${esc(cat.nombre.toLowerCase())} en ${esc(ciu.nombre)}</h2>
        ${cityNegocios.slice(0, 30).map(renderNegocioCard).join("")}
        </main>`,
    });
    count++;

    // Category + City + Barrio
    for (const bar of cityBarrios) {
      const barNegocios = ordenar(_gruposBarrio.get(cat.slug + "|" + ciu.slug + "|" + bar.slug) || []);

      if (barNegocios.length === 0) continue;

      const barrioIgualCiudad = barriosWithNegocios.length === 1;
      generatePage({
        route: `/${cat.slug}/${ciu.slug}/${bar.slug}`,
        title: tituloPagina(`${cat.nombre} en ${bar.nombre}, ${ciu.nombre}`),
        description: metaDescripcion([
          `${barNegocios.length} ${String(cat.nombre).toLowerCase()} en ${bar.nombre}, ${ciu.nombre}.`,
          "Dirección y teléfono de cada ficha cuando Google Maps los publica.",
          "Directorio Visto en Maps.",
        ]),
        canonical: barrioIgualCiudad
          ? `${BASE_URL}/${cat.slug}/${ciu.slug}`
          : `${BASE_URL}/${cat.slug}/${ciu.slug}/${bar.slug}`,
        robots: robotsDeBarrio(barNegocios.length, barrioIgualCiudad),
        schemaJson: [
          migas([
            { name: "Inicio", item: BASE_URL },
            { name: cat.nombre, item: `${BASE_URL}/${cat.slug}` },
            { name: ciu.nombre, item: `${BASE_URL}/${cat.slug}/${ciu.slug}` },
            { name: bar.nombre, item: `${BASE_URL}/${cat.slug}/${ciu.slug}/${bar.slug}` },
          ]),
          listaItems(`${cat.nombre} en ${bar.nombre}`, barNegocios.map((n: any) => ({
            name: n.nombre,
            url: `${BASE_URL}/${cat.slug}/${ciu.slug}/${bar.slug}/${n.slug}`,
          }))),
        ],
        ssrHtml: `
          ${renderBreadcrumb([
            { label: "Inicio", href: "/" },
            { label: cat.nombre, href: `/${cat.slug}` },
            { label: ciu.nombre, href: `/${cat.slug}/${ciu.slug}` },
            { label: bar.nombre, href: `/${cat.slug}/${ciu.slug}/${bar.slug}` },
          ])}
          <header><h1>${esc(cat.nombre)} en ${esc(bar.nombre)}, ${esc(ciu.nombre)}</h1>
          <p>${barNegocios.length} profesionales verificados en este barrio</p></header>
          <main>${barNegocios.slice(0, 30).map(renderNegocioCard).join("")}</main>`,
      });
      count++;

      // Individual businesses
      for (const neg of barNegocios) {
        const notaFicha = valoracionVisible(neg.valoracion_media, neg.num_resenas);
        generatePage({
          route: `/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}`,
          title: tituloFicha(neg, ciu),
          description: descripcionFicha(neg, cat, ciu, bar),
          canonical: `${BASE_URL}/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}`,
          robots: robotsDeFicha(neg),
          schemaJson: [{
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            name: neg.nombre,
            url: `${BASE_URL}/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}`,
            address: addressDe(neg, ciu),
            ...(neg.telefono ? { telephone: neg.telefono } : {}),
            ...(neg.email ? { email: neg.email } : {}),
            ...(neg.es_sab ? { areaServed: areaServedPrerender(neg, ciu) } : {}),
            ...(!neg.es_sab && neg.coordenadas && (neg.coordenadas.lat || neg.coordenadas.lng) ? { geo: { "@type": "GeoCoordinates", latitude: neg.coordenadas.lat, longitude: neg.coordenadas.lng } } : {}),
            ...(horarioTexto(neg.horario) ? { openingHours: horarioTexto(neg.horario) } : {}),
            ...construirJsonLdResenas(opinionesPorRuta.get(`/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}`) || []),
          }, {
            // Sin esto Google pinta una ruta inventada bajo el titulo del resultado.
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: BASE_URL },
              { "@type": "ListItem", position: 2, name: cat.nombre, item: `${BASE_URL}/${cat.slug}` },
              { "@type": "ListItem", position: 3, name: ciu.nombre, item: `${BASE_URL}/${cat.slug}/${ciu.slug}` },
              { "@type": "ListItem", position: 4, name: bar.nombre, item: `${BASE_URL}/${cat.slug}/${ciu.slug}/${bar.slug}` },
              { "@type": "ListItem", position: 5, name: neg.nombre, item: `${BASE_URL}/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}` },
            ],
          }],
          ssrHtml: `
            ${renderBreadcrumb([
              { label: "Inicio", href: "/" },
              { label: cat.nombre, href: `/${cat.slug}` },
              { label: ciu.nombre, href: `/${cat.slug}/${ciu.slug}` },
              { label: bar.nombre, href: `/${cat.slug}/${ciu.slug}/${bar.slug}` },
              { label: neg.nombre, href: `/${cat.slug}/${ciu.slug}/${bar.slug}/${neg.slug}` },
            ])}
            <main>
            <article>
              <h1>${esc(neg.nombre)}</h1>
              ${notaFicha ? `<p>${notaFicha.nota}/5 (${notaFicha.opiniones} opiniones en Google Maps)</p>` : ""}
              ${neg.super_destacado ? `<p><strong>Recomendado en Visto en Maps</strong></p>` : neg.destacado ? `<p><strong>Ficha verificada</strong></p>` : ""}
              ${neg.es_sab ? `<p>${esc(textoSabPrerender(neg, ciu))}</p>` : (neg.direccion ? `<p>${esc(neg.direccion)}</p>` : "")}
              ${neg.telefono ? `<p>📞 <a href="tel:${neg.telefono}">${esc(neg.telefono)}</a></p>` : ""}
              ${horarioTexto(neg.horario) ? `<p>🕐 ${esc(horarioTexto(neg.horario) || "")}</p>` : ""}
              ${neg.web ? `<p>🌐 <a href="${esc(neg.web)}" rel="${neg.destacado || neg.super_destacado ? "noopener" : "nofollow"}">${neg.destacado || neg.super_destacado ? "Visitar web" : esc(neg.web)}</a></p>` : ""}
              ${neg.email ? `<p>Correo electrónico: <a href="mailto:${esc(neg.email)}">${esc(neg.email)}</a></p>` : ""}
              ${neg.servicios_destacados?.length ? `<p>Servicios: ${neg.servicios_destacados.map(esc).join(", ")}</p>` : ""}
              ${neg.descripcion ? renderDescripcion(neg) : ""}
              ${neg.resumen_resenas?.texto ? `<section><h2>Resumen de opiniones de clientes</h2><p>${esc(neg.resumen_resenas.texto)}</p>${Array.isArray(neg.resumen_resenas.temas) && neg.resumen_resenas.temas.length ? `<ul>${neg.resumen_resenas.temas.map((t: string) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</section>` : ""}
              ${neg.url_google_maps ? `<p><a href="${esc(neg.url_google_maps)}" rel="nofollow">Ver en Google Maps</a></p>` : ""}
              <p><a href="/alta?reclamar=${encodeURIComponent(neg.slug)}&amp;categoria=${encodeURIComponent(neg.categoria_slug)}">¿Es tu negocio? Reclama o corrige esta ficha</a></p>
              ${(() => {
                const clave = cat.slug + "|" + ciu.slug;
                if (!_ordenCiudad.has(clave)) _ordenCiudad.set(clave, ordenar(_gruposCiudad.get(clave) || []));
                const cerca = (_ordenCiudad.get(clave) || []).filter((otro: any) => otro.slug !== neg.slug).slice(0, 6);
                if (!cerca.length) return "";
                return `<section><h2>Otros negocios cerca</h2><ul>${cerca.map((otro: any) => `<li><a href="/${otro.categoria_slug}/${otro.ciudad_slug}/${otro.barrio_slug}/${otro.slug}">${esc(otro.nombre)}</a></li>`).join("")}</ul></section>`;
              })()}
            </article>
            </main>`,
        });
        count++;
      }
    }
  }
}

// Las URLs planas /{slug} ya no se publican como HTML 200. El middleware
// responde 301 a la ficha (o a la ciudad, si el negocio está fuera de España)
// con el mapa generado en el build. Un 200 con meta refresh contaba como página fina.

console.log(`✅ Pre-rendered: ${count} pages -> ${distDir}`);
