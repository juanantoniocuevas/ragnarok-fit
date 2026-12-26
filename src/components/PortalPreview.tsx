// Muestra del portal para la portada. Todo es ficticio y fijo: no consulta la base de datos.
const MEDICIONES = [
  { mes: "Ago", cintura: 94 },
  { mes: "Sep", cintura: 93 },
  { mes: "Oct", cintura: 93.5 },
  { mes: "Nov", cintura: 92 },
  { mes: "Dic", cintura: 91 },
];

const RESUMEN = [
  { t: "Peso", v: "76,2 kg" },
  { t: "Cintura", v: "91 cm" },
  { t: "Muslo medio", v: "54 cm" },
  { t: "Brazo contraído", v: "33 cm" },
];

const x = (i: number) => 30 + i * 65;
const y = (cm: number) => 20 + (95 - cm) * 20;

export function PortalPreview() {
  const linea = MEDICIONES.map((m, i) => `${x(i)},${y(m.cintura)}`).join(" ");

  return (
    <figure className="mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-border bg-background p-5 shadow-2xl">
        <p className="font-serif text-2xl font-semibold">Hola, Marcela</p>
        <p className="text-muted-foreground">Aquí está tu resumen actual.</p>

        <dl className="mt-5 grid grid-cols-2 gap-3">
          {RESUMEN.map((r) => (
            <div key={r.t} className="surface-card p-4">
              <dt className="text-base text-muted-foreground">{r.t}</dt>
              <dd className="mt-1 font-serif text-xl font-semibold text-gold">{r.v}</dd>
            </div>
          ))}
        </dl>

        <div className="surface-card mt-3 p-4">
          <p className="text-base text-muted-foreground">Circunferencia de cintura (cm)</p>
          <svg viewBox="0 0 320 135" className="mt-2 w-full text-gold" role="img" aria-label="Gráfico de ejemplo: la cintura pasa de 94 a 91 centímetros entre agosto y diciembre">
            <polyline points={linea} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
            {MEDICIONES.map((m, i) => (
              <g key={m.mes}>
                <circle cx={x(i)} cy={y(m.cintura)} r="4" fill="currentColor" />
                <text x={x(i)} y="128" textAnchor="middle" fontSize="14" className="fill-muted-foreground">{m.mes}</text>
              </g>
            ))}
            <text x={x(0)} y={y(94) - 11} textAnchor="middle" fontSize="14" className="fill-foreground">94</text>
            <text x={x(4)} y={y(91) - 11} textAnchor="middle" fontSize="14" className="fill-foreground">91</text>
          </svg>
        </div>

        <div className="surface-card surface-card-active mt-3 p-4">
          <p className="text-base text-muted-foreground">Último mensaje de tu preparador</p>
          <p className="mt-1 text-lg">Buen avance con la sentadilla. Esta semana mantenemos el peso y cuidamos la técnica.</p>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-base text-muted-foreground">
        Ejemplo con datos ficticios.
      </figcaption>
    </figure>
  );
}
