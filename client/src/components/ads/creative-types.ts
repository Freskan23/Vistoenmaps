export const formatos=[
 {id:"simple",nombre:"Banner compacto",descripcion:"Una imagen, un mensaje y un botón."},
 {id:"grande",nombre:"Tarjeta premium",descripcion:"Imagen protagonista y mensaje de gran impacto."},
 {id:"doble",nombre:"Doble imagen",descripcion:"Dos fotografías para mostrar servicios o resultados."},
 {id:"promo",nombre:"Oferta destacada",descripcion:"Una cifra o beneficio protagonista."},
 {id:"animada",nombre:"Motion graphic",descripcion:"Titular, beneficio y llamada a la acción en secuencia."},
] as const;
export type TipoCreativo=typeof formatos[number]["id"];
export const temas=[
 {id:"marino",nombre:"Azul noche",fondo:"#102b43",texto:"#ffffff",acento:"#ffaf45",boton:"#ff9a19",botonTexto:"#142131"},
 {id:"naranja",nombre:"Terracota",fondo:"#873816",texto:"#ffffff",acento:"#ffdbac",boton:"#fff2d6",botonTexto:"#713016"},
 {id:"verde",nombre:"Verde bosque",fondo:"#0a493d",texto:"#ffffff",acento:"#b8f1c6",boton:"#c2f5cf",botonTexto:"#12382a"},
 {id:"violeta",nombre:"Violeta",fondo:"#39275e",texto:"#ffffff",acento:"#e8caff",boton:"#ead3ff",botonTexto:"#39275e"},
 {id:"claro",nombre:"Marfil",fondo:"#fff3e0",texto:"#192f42",acento:"#964200",boton:"#153c54",botonTexto:"#ffffff"},
] as const;
export type TemaCreativo=typeof temas[number]["id"];
export type Creativo={tipo?:TipoCreativo;tema?:TemaCreativo;titular?:string;cta?:string;gancho?:string;imagen1?:string;imagen2?:string};
export function normalizarCreativo(v?:Creativo):Required<Creativo>{return {tipo:formatos.some(f=>f.id===v?.tipo)?v!.tipo!:"simple",tema:temas.some(t=>t.id===v?.tema)?v!.tema!:"marino",titular:typeof v?.titular==="string"?v.titular.slice(0,90):"",cta:typeof v?.cta==="string"?v.cta.slice(0,30):"",gancho:typeof v?.gancho==="string"?v.gancho.slice(0,40):"",imagen1:typeof v?.imagen1==="string"&&/^[a-f0-9-]{36}\.(webp|jpg|png)$/.test(v.imagen1)?v.imagen1:"",imagen2:typeof v?.imagen2==="string"&&/^[a-f0-9-]{36}\.(webp|jpg|png)$/.test(v.imagen2)?v.imagen2:""}}
export function formatoHueco(slot:string,card=false):TipoCreativo{
 if(card)return slot.endsWith("8")?"promo":"grande";
 if(slot==="footer")return "simple";
 if(slot==="home-principal")return "animada";
 if(slot.includes("categoria")||slot.includes("barrio"))return "doble";
 if(slot.includes("ciudad")||slot.includes("territorio")||slot.includes("eventos"))return "grande";
 if(slot.includes("ficha"))return "promo";
 return "animada";
}
