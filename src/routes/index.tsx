import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
const heroBg = { url: "/hero-warriors.png" };
import { CoachAvatar } from "@/components/CoachAvatar";
import { PortalPreview } from "@/components/PortalPreview";
import { COACH, NUTRICIONISTA, UBICACION } from "@/lib/site-content";
import { MessageCircle, GraduationCap, Award, Mail, Phone, Salad, MapPin } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ragnarok Fit — Entrena como un guerrero. Vive más tiempo." },
      { name: "description", content: "Acompañamiento personalizado para mejorar tu salud, movilidad y calidad de vida en Vilcún, La Araucanía. Dirigido por Erner Garrido Ibarra, Magíster en Educación Física." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo className="h-16 w-auto md:h-20" />
          <nav className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login" className="btn-secondary text-sm">Ingresar</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden drip-top">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroBg.url})` }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-background/80 dark:bg-background/85" aria-hidden />
        <div className="absolute inset-0 knot-pattern opacity-30 dark:opacity-40" aria-hidden />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_color-mix(in_oklab,var(--color-gold)_15%,transparent),_transparent_65%)]" aria-hidden />

        <div className="braid-vertical absolute left-0 top-0 hidden h-full w-10 opacity-60 lg:block" aria-hidden />
        <div className="braid-vertical absolute right-0 top-0 hidden h-full w-10 opacity-60 lg:block" aria-hidden />

        <div className="relative mx-auto max-w-5xl px-4 py-28 text-center md:py-36">
          <Logo className="mx-auto mb-8 h-44 w-auto md:h-60 lg:h-72 drop-shadow-2xl" />
          <h1 className="font-rune text-5xl leading-none text-gold md:text-7xl lg:text-8xl">
            Entrena como un guerrero.
          </h1>
          <p className="mt-4 font-serif text-2xl font-semibold text-foreground/90 md:text-3xl">
            Vive más tiempo.
          </p>
          <p className="mx-auto mt-8 max-w-2xl font-body text-xl text-foreground/90 md:text-2xl">
            Entrenamiento y nutrición a tu medida, con Erner Garrido y Carolina Espinoza.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 font-body text-lg text-foreground/90">
            <MapPin className="h-5 w-5 text-gold" aria-hidden /> {UBICACION}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <a href={COACH.whatsappUrl} target="_blank" rel="noreferrer" className="btn-primary">
              <MessageCircle className="mr-2 h-5 w-5" /> Hablar por WhatsApp
            </a>
            <a href="#coach" className="btn-secondary">Conocer a Erner</a>
          </div>
        </div>
      </section>

      <div className="runic-divider mx-auto max-w-3xl" />

      {/* El Camino */}
      <section id="camino" className="relative mx-auto max-w-6xl px-4 py-24">
        <div className="absolute inset-0 knot-pattern opacity-25 dark:opacity-30" aria-hidden />
        <div className="relative">
          <p className="eyebrow text-center">Capítulo I</p>
          <h2 className="mt-2 text-center font-display text-4xl md:text-5xl">
            El Camino del <span className="text-gold">Guerrero</span>
          </h2>
          <ol className="mx-auto mt-12 max-w-3xl divide-y divide-border border-y border-border">
            {[
              { n: "I", t: "Evaluación inicial", d: "Vemos cómo estás hoy, qué quieres lograr y si tienes alguna lesión o limitación." },
              { n: "II", t: "Plan personalizado", d: "Con eso armamos un plan para ti, no una rutina copiada." },
              { n: "III", t: "Entrenamiento guiado", d: "Entrenas con la supervisión de un profesional que corrige tu técnica." },
              { n: "IV", t: "Seguimiento", d: "Te medimos cada cierto tiempo y ajustamos el plan según cómo vas." },
            ].map((s) => (
              <li key={s.n} className="flex gap-6 py-6">
                <span className="w-10 shrink-0 text-right font-serif text-3xl font-semibold leading-tight text-gold" aria-hidden>{s.n}</span>
                <div>
                  <h3 className="text-xl">{s.t}</h3>
                  <p className="mt-1 font-body text-lg text-muted-foreground">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="runic-divider mx-auto max-w-3xl" />

      {/* Filosofía y beneficios */}
      <section id="filosofia" className="mx-auto max-w-6xl px-4 py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="eyebrow">Capítulo II</p>
            <h2 className="mt-2 font-rune text-5xl leading-none text-gold md:text-6xl">
              Cada guerrero tiene su propia batalla.
            </h2>
            <div className="mt-6 space-y-4 font-body text-xl text-foreground/90">
              <p>
                Hay quien llega porque le duele la espalda, quien quiere volver a jugar con sus hijos y quien
                nunca ha pisado un gimnasio. No tiene sentido que todos hagan lo mismo.
              </p>
              <p>
                Tampoco prometemos cambios en treinta días. Preferimos que dentro de unos años sigas
                entrenando.
              </p>
              <p>
                Entrenan mujeres, hombres, jóvenes, niños, personas mayores y personas con discapacidad. No
                necesitas estar en forma para empezar.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-2xl">Para qué te sirve</h3>
            <dl className="mt-4 divide-y divide-border border-y border-border">
              {[
                { t: "Movilidad", d: "Agacharte, girar y levantar los brazos con más libertad." },
                { t: "Fuerza", d: "Cargar las bolsas, subir escaleras, mover un mueble." },
                { t: "Equilibrio", d: "Pisar con más seguridad y reducir el riesgo de caídas." },
                { t: "Independencia", d: "Seguir haciendo tus cosas por tu cuenta con los años." },
                { t: "Energía", d: "Llegar mejor al final del día y descansar mejor." },
              ].map((b) => (
                <div key={b.t} className="py-4 sm:flex sm:gap-6">
                  <dt className="w-40 shrink-0 font-serif text-lg font-semibold text-gold">{b.t}</dt>
                  <dd className="font-body text-lg text-foreground/90">{b.d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="runic-divider mx-auto max-w-3xl" />

      {/* Coach / Fundador */}
      <section id="coach" className="relative mx-auto max-w-6xl px-4 py-24">
        <div className="absolute inset-0 knot-pattern opacity-20 dark:opacity-30" aria-hidden />
        <div className="relative">
          <p className="eyebrow text-center">Capítulo III</p>

          <h2 className="mt-2 text-center font-display text-4xl md:text-5xl">
            Conoce a tu <span className="text-gold">Coach</span>
          </h2>
          <div className="mt-12 grid gap-8 lg:grid-cols-5">
            {/* Portrait / Identity */}
            <div className="surface-card surface-card-active lg:col-span-2 p-8 flex flex-col items-center text-center">
              <div className="relative">
                <div className="absolute -inset-2 rounded-full bg-gold/20 blur-xl" aria-hidden />
                <CoachAvatar className="relative h-40 w-40 text-6xl" />
              </div>
              <p className="eyebrow mt-6">Entrenador Principal</p>
              <h3 className="mt-2 font-serif text-2xl text-gold">
                Erner Garrido Ibarra
              </h3>
              <p className="mt-3 font-body text-base text-muted-foreground">
                "Tu fuerza no se mide en kilos, se mide en años de vida con energía."
              </p>

              <div className="mt-6 w-full space-y-2 text-left">
                <a href={COACH.whatsappUrl} target="_blank" rel="noreferrer" className="btn-primary w-full">
                  <MessageCircle className="mr-2 h-5 w-5" /> WhatsApp
                </a>
                <a href={COACH.phoneLink} className="btn-secondary w-full">
                  <Phone className="mr-2 h-4 w-4" /> {COACH.phoneDisplay}
                </a>
                <a href={COACH.emailLink} className="btn-secondary w-full normal-case tracking-normal">
                  <Mail className="mr-2 h-4 w-4" /> {COACH.email}
                </a>
              </div>
            </div>

            {/* Credentials */}
            <div className="lg:col-span-3 space-y-4">
              <div className="surface-card p-6">
                <p className="font-body text-lg leading-relaxed text-foreground/90">
                  Llevo más de una década trabajando con personas que quieren recuperar movilidad, fuerza y
                  bienestar. Me importa que entiendas lo que haces, que te sientas acompañado y que puedas
                  sostenerlo en el tiempo.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    icon: GraduationCap,
                    title: "Magíster en Educación Física",
                    detail: "Mención Condición Física y Vida Saludable",
                  },
                  {
                    icon: GraduationCap,
                    title: "Profesor de Educación Física",
                    detail: "Deportes y Recreación",
                  },
                  {
                    icon: Award,
                    title: "Kettlebell Fitness · Nivel 1",
                    detail: "Instructor certificado",
                  },
                  {
                    icon: Award,
                    title: "Kettlebell Fitness · Nivel 2",
                    detail: "Instructor certificado avanzado",
                  },
                ].map((c) => (
                  <div key={c.title} className="surface-card p-5">
                    <div className="flex items-start gap-3">
                      <div className="rounded-md border border-gold/40 bg-gold/10 p-2">
                        <c.icon className="h-5 w-5 text-gold" />
                      </div>
                      <div>
                        <h4 className="font-serif text-base text-foreground">{c.title}</h4>
                        <p className="mt-1 font-body text-base text-muted-foreground">{c.detail}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Equipo de Apoyo — Nutrición */}
          <div className="mt-16">
            <div className="mb-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/40 to-gold/40" aria-hidden />
              <p className="eyebrow whitespace-nowrap">Equipo de Apoyo</p>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/40 to-gold/40" aria-hidden />
            </div>

            <div className="surface-card surface-card-active overflow-hidden">
              <div className="grid gap-0 lg:grid-cols-5">
                {/* Identidad */}
                <div className="relative flex flex-col items-center justify-center border-b border-border/60 bg-gradient-to-br from-navy/30 via-background to-background p-8 text-center lg:col-span-2 lg:border-b-0 lg:border-r">
                  <div className="absolute inset-0 knot-pattern opacity-20" aria-hidden />
                  <div className="relative">
                    <div className="absolute -inset-2 rounded-full bg-gold/20 blur-xl" aria-hidden />
                    <div className="relative h-28 w-28 rounded-full border-2 border-gold bg-gradient-to-br from-navy to-background flex items-center justify-center font-rune text-4xl text-gold">
                      {NUTRICIONISTA.iniciales}
                    </div>
                  </div>
                  <p className="eyebrow mt-5">Nutrición Deportiva</p>
                  <h3 className="mt-2 font-serif text-xl text-gold">
                    {NUTRICIONISTA.nombre}
                  </h3>
                  <p className="mt-2 font-body text-base text-muted-foreground">
                    {NUTRICIONISTA.titulo}
                  </p>
                  <a
                    href={NUTRICIONISTA.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary mt-6 w-full"
                  >
                    <MessageCircle className="mr-2 h-5 w-5" /> Agendar Evaluación Nutricional
                  </a>
                </div>

                {/* Detalles */}
                <div className="p-7 lg:col-span-3">
                  <p className="font-body text-base leading-relaxed text-foreground/90">
                    Carolina evalúa tu alimentación y tu composición corporal, con antropometría y bioimpedancia,
                    y arma un plan de comidas pensado para ti.
                  </p>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Salad className="h-4 w-4 text-gold" />
                        <h4 className="font-serif text-base">Especialidades</h4>
                      </div>
                      <ul className="mt-2 space-y-1 font-body text-base text-muted-foreground">
                        {NUTRICIONISTA.especialidades.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-gold" />
                        <h4 className="font-serif text-base">Credenciales</h4>
                      </div>
                      <ul className="mt-2 space-y-1 font-body text-base text-muted-foreground">
                        {NUTRICIONISTA.credenciales.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="runic-divider mx-auto max-w-3xl" />

      {/* Portal */}
      <section id="portal" className="mx-auto max-w-6xl px-4 py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Capítulo IV</p>
            <h2 className="mt-2 font-display text-4xl md:text-5xl">
              Tu <span className="text-gold">portal personal</span>
            </h2>
            <p className="mt-6 font-body text-xl text-foreground/90">
              Cada alumno tiene su cuenta. Ahí quedan guardadas tus mediciones, ves en gráficos cómo han
              cambiado y lees los mensajes de tu preparador.
            </p>
            <p className="mt-4 font-body text-xl text-foreground/90">Puedes revisarlo desde el celular cuando quieras.</p>
            <Link to="/login" className="mt-6 inline-block font-body text-lg text-gold underline underline-offset-4">
              Ya tengo cuenta
            </Link>
          </div>
          <PortalPreview />
        </div>
      </section>

      <div className="runic-divider mx-auto max-w-3xl" />

      {/* Contact */}
      <section id="contacto" className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="eyebrow">Contacto</p>
        <h2 className="mt-2 font-display text-4xl md:text-5xl">
          Habla con <span className="text-gold">Erner</span>
        </h2>
        <p className="mt-3 font-body text-lg text-muted-foreground">
          Cuéntame qué te gustaría lograr y vemos por dónde partir.
        </p>
        <p className="mt-2 font-body text-lg text-muted-foreground">{UBICACION}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a href={COACH.whatsappUrl} target="_blank" rel="noreferrer" className="btn-primary">
            <MessageCircle className="mr-2 h-5 w-5" /> WhatsApp
          </a>
          <a href={COACH.phoneLink} className="btn-secondary">
            <Phone className="mr-2 h-4 w-4" /> {COACH.phoneDisplay}
          </a>
          <a href={COACH.emailLink} className="btn-secondary">
            <Mail className="mr-2 h-4 w-4" /> Correo
          </a>
        </div>
      </section>

      <footer className="border-t border-border py-10 text-center text-sm text-muted-foreground">
        <Logo className="mx-auto mb-3 h-16 w-auto" />
        <p className="font-serif text-foreground">Erner Garrido Ibarra</p>
        <p className="mt-1">Magíster en Educación Física · Instructor Kettlebell Nivel 1 y 2</p>
        <p className="mt-1">{UBICACION}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <a href={COACH.whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-gold hover:underline">
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>
          <span className="opacity-40">·</span>
          <a href={COACH.phoneLink} className="inline-flex items-center gap-1 text-gold hover:underline">
            <Phone className="h-4 w-4" /> {COACH.phoneDisplay}
          </a>
          <span className="opacity-40">·</span>
          <a href={COACH.emailLink} className="inline-flex items-center gap-1 text-gold hover:underline">
            <Mail className="h-4 w-4" /> {COACH.email}
          </a>
        </div>
        <p className="mt-6">© {new Date().getFullYear()} Ragnarok Fit. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
