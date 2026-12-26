// Datos de contacto y del equipo. Para cambiarlos, edita solo este archivo.

const whatsapp = (numero: string, nombre: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(`Hola ${nombre}, le hablo desde Ragnarok Fit.`)}`;

export const UBICACION = "Vilcún, La Araucanía";

export const COACH = {
  whatsappUrl: whatsapp("56965612792", "Erner"),
  phoneDisplay: "+56 9 6561 2792",
  phoneLink: "tel:+56965612792",
  email: "e.garrido03@ufromail.cl",
  emailLink: "mailto:e.garrido03@ufromail.cl",
};

export const NUTRICIONISTA = {
  nombre: "Carolina Espinoza Calfullán",
  iniciales: "CE",
  titulo: "Nutricionista — Universidad de La Frontera",
  whatsappUrl: whatsapp("56991490823", "Carolina"),
  especialidades: [
    "Nutrición deportiva",
    "Composición corporal",
    "Obesidad infantil",
    "Nutrición escolar",
    "Longevidad activa y rehabilitación",
    "Enfermedades crónicas",
    "Alimentación en TEA",
  ],
  credenciales: [
    "Diplomado en Nutrición Deportiva",
    "Diplomado en Obesidad Infantil",
    "Diplomado en Sarcopenia y Fragilidad Muscular",
  ],
};
