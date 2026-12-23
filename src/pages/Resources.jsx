import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import SEOHead from "../components/SEOHead";
import { SITE, AUTHOR, breadcrumbSchema, homeCrumb } from "../lib/schema";
import { trackEvent } from "../lib/analytics";

function Budget({ en }) {
  const [values, set] = useState(["2","7","","","","",""]);
  const [people,nights,travel,room,day,extras,margin] = values.map(Number);
  const fields = en
    ? ["Travellers","Nights","Return transport per person (€)","Accommodation for the group per night (€)","Food and local transport per person per day (€)","Other costs for the group (€)","Contingency (%)"]
    : ["Viajeros","Noches","Transporte de ida y vuelta por persona (€)","Alojamiento del grupo por noche (€)","Comidas y transporte local por persona y día (€)","Otros gastos del grupo (€)","Margen para imprevistos (%)"];
  const total = (people * (travel + day * (nights + 1)) + room * nights + extras) * (1 + margin / 100);
  const valid = people >= 1 && Number.isInteger(people) && Number.isInteger(nights) && values[1] !== "" && values.every(v => Number(v) >= 0 && Number(v) <= 1000000);
  const money = n => new Intl.NumberFormat(en ? "en-IE" : "es-ES",{style:"currency",currency:"EUR"}).format(n);
  return <>
    <div className="grid gap-8 md:grid-cols-2 items-start">
      <div className="space-y-4">
        {fields.map((label,i) => <label key={i} className="block font-medium">{label}
          <input type="number" step={i<2 ? 1 : "any"} min={i===0?1:0} max="1000000" placeholder="0" value={values[i]}
            className="mt-1 block w-full rounded-xl border border-sand-300 bg-white p-3"
            onChange={e => set(values.map((v,k) => i===k ? e.target.value : v))} />
        </label>)}
      </div>
      <section className="rounded-3xl bg-brand-dark text-white p-7 md:sticky md:top-28 print:bg-white print:text-black" aria-live="polite">
        <h2 className="text-xl">{en ? "Estimated group total" : "Estimación para todo el grupo"}</h2>
        {valid ? <>
          <p className="font-serif text-4xl my-4">{money(total)}</p>
          <p>{money(total / people)} {en ? "per person" : "por persona"}</p>
          <p className="mt-6 text-sm">{en ? "Daily expenses cover one more day than the number of nights. Blank costs count as zero. Your figures stay in this browser." : "Contamos un día más que noches para los gastos diarios. Los importes en blanco cuentan como cero. Las cifras se quedan en tu navegador."}</p>
          <button type="button" className="mt-6 underline print:hidden" onClick={()=>{trackEvent("print_planner");window.print()}}>{en ? "Print or save as PDF" : "Imprimir o guardar en PDF"}</button>
        </> : <p>{en ? "Check the number of travellers, nights and amounts." : "Revisa viajeros, noches e importes."}</p>}
      </section>
    </div>
    <h2 className="font-serif text-3xl mt-12 mb-4">{en ? "Before comparing quotes" : "Antes de comparar presupuestos"}</h2>
    <p>{en ? "For two people sharing a €120 room for seven nights, enter 120 for accommodation. That adds €840 to the group total. If breakfast is included, leave it out of daily costs." : "Si dos personas comparten una habitación de 120 € durante siete noches, escribe 120 en alojamiento. El grupo pagará 840 €. Si el hotel incluye desayuno, descuéntalo de las comidas diarias."}</p>
    <ul className="mt-5 space-y-3">{(en ? ["Check baggage, airport transfers and arrival times.","Compare the same room and board basis.","Add excursions, insurance and any local charges once only.","For a honeymoon, check the last connection before booking a remote hotel."] : ["Revisa equipaje, traslados al aeropuerto y hora de llegada.","Compara la misma habitación y el mismo régimen de comidas.","Suma una sola vez las excursiones, el seguro y las tasas locales.","Para una luna de miel, comprueba la última conexión antes de reservar un hotel apartado."]).map(x=><li key={x}><label><input type="checkbox" className="mr-3"/>{x}</label></li>)}</ul>
  </>;
}

export default function Resources() {
  const { pathname } = useLocation();
  const en = pathname.startsWith("/en/");
  const planner = pathname.includes("plan");
  const esPath = planner ? "/planificador-de-viaje" : "/sobre-angela";
  const enPath = planner ? "/en/trip-planner" : "/en/about-angela";
  const title = planner ? (en ? "Trip budget calculator" : "Calculadora de presupuesto de viaje") : (en ? "Meet Ángela, your travel designer" : "Ángela, tu diseñadora de viajes");
  const desc = planner ? (en ? "Estimate the cost of a trip per person and for the whole group. Compare transport, nights, meals and activities, then print your plan." : "Calcula cuánto cuesta tu viaje por persona y en grupo. Suma transporte, alojamiento, comidas y actividades y guarda tu presupuesto en PDF.") : (en ? "Meet Ángela at SaltySoulTrips and learn how she plans tailor-made trips from Spain, from your first enquiry to the final itinerary." : "Conoce a Ángela y cómo prepara viajes a medida desde España en SaltySoulTrips, desde la primera consulta hasta la propuesta de reservas.");
  const schema = { "@context":"https://schema.org", "@type": planner ? "WebPage" : "ProfilePage", name:title, url:SITE+pathname, inLanguage: en?"en":"es", ...(!planner && {mainEntity:{...AUTHOR,url:SITE+pathname}}) };
  return <div className="bg-sand-100 text-brand-dark font-sans min-h-screen">
    <SEOHead title={title+" | SaltySoulTrips"} description={desc} canonicalUrl={SITE+pathname} esUrl={SITE+esPath} enUrl={SITE+enPath} schemaData={[schema,breadcrumbSchema([homeCrumb(en?"en":"es"),{name:title,path:pathname}])]} />
    <div className="print:hidden"><Header/></div>
    <main className="mx-auto max-w-4xl px-6 pt-36 pb-24 leading-relaxed print:py-0">
      <h1 className="font-serif text-4xl md:text-5xl mb-5">{title}</h1>
      <p className="text-lg mb-9">{desc}</p>
      {planner ? <Budget en={en}/> : <div className="space-y-6 text-lg">
        <p>{en ? "Ángela is the person behind the SaltySoulTrips travel guides. She advises travellers online and by phone, starting with their dates, budget and departure city." : "Ángela está detrás de las guías de SaltySoulTrips. Atiende online y por teléfono. Para preparar cada viaje empieza por tus fechas, presupuesto y ciudad de salida."}</p>
        <h2 className="font-serif text-3xl">{en ? "How an itinerary takes shape" : "Cómo se prepara una ruta"}</h2>
        <p>{en ? "Tell her what you would hate to miss and what you would happily skip. For a first visit to New York, for example, choosing one observation deck can free up an afternoon for a neighbourhood walk. Once you agree on the route, the agency manages the bookings you select." : "Cuéntale qué te daría pena perderte y qué quitarías sin dudar. En una primera visita a Nueva York, por ejemplo, elegir un solo mirador puede liberar una tarde para recorrer un barrio a pie. Cuando la ruta encaja, la agencia gestiona las reservas acordadas."}</p>
        <h2 className="font-serif text-3xl">{en ? "Read her experiences" : "Experiencias que puedes leer"}</h2>
        <Link className="block underline" to={en?"/en/blog/diving-course-in-koh-tao":"/blog/curso-de-buceo-en-koh-tao"}>{en?"Learning to dive in Koh Tao":"El curso de buceo en Koh Tao"}</Link>
        <Link className="block underline" to={en?"/en/blog/rent-car-without-deposit-credit-card":"/blog/alquilar-coche-sin-deposito-sin-tarjeta-credito"}>{en?"Renting a car in Sardinia":"Alquilar un coche en Cerdeña"}</Link>
      </div>}
      <Link to={en?"/contact":"/contacto"} className="inline-block mt-10 rounded-full px-6 py-3 bg-brand-dark text-white print:hidden">{en?"Plan my trip with Ángela":"Preparar mi viaje con Ángela"} →</Link>
    </main>
    <div className="print:hidden"><Footer/></div>
  </div>
}
