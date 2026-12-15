export const config = {
  matcher: ["/404", "/404/"],
};

/** /404 no es una página: es el documento de error y tiene que responder 404. */
export default async function middleware(request) {
  const pagina = await fetch(new URL("/404.html", request.url));
  const cuerpo = await pagina.arrayBuffer();
  return new Response(cuerpo, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, follow",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}
