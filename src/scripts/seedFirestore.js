/**
 * Script para poblar Firestore con los datos iniciales.
 *
 * Se corre una sola vez (o cuando quiera resetear el catálogo) con:
 *   npm run seed
 *
 * Antes de correrlo hay que tener habilitado en la consola de Firebase:
 *   - Firestore Database (modo nativo)
 *   - Authentication → Email/Password
 *
 * Colecciones que crea:
 *   tours, lanchas, horarios, usuarios (perfil del admin)
 *
 * Colecciones que quedan vacías (se llenan solas con el uso normal):
 *   usuarios (clientes), reservas, mensajes
 *
 * Nota: unifiqué Cliente + Usuario + Administrador en una sola colección
 * "usuarios", usando el UID de Firebase Auth como ID de documento. Las
 * contraseñas las maneja Firebase Auth, acá no se guardan.
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, Timestamp, terminate } from 'firebase/firestore';
import { initializeAuth, inMemoryPersistence, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';

// ── config de Firebase (sin Analytics, no funciona en Node) ──────────────────
const firebaseConfig = {
  apiKey: 'AIzaSyDs6DNoUazENbn9HdzvFQXOKhr0IFdak6k',
  authDomain: 'sequeirachavarriatours2026.firebaseapp.com',
  projectId: 'sequeirachavarriatours2026',
  storageBucket: 'sequeirachavarriatours2026.firebasestorage.app',
  messagingSenderId: '236184136650',
  appId: '1:236184136650:web:22e8aef803713ce0adfd33',
};

const app  = initializeApp(firebaseConfig);
const db   = getFirestore(app);
const auth = initializeAuth(app, { persistence: inMemoryPersistence });

// ── Datos de seed ─────────────────────────────────────────────────────────────

/**
 * Colección: tours
 *
 * El precio base cubre de 1 a "personasBase" personas.
 * De ahí en adelante se suma "precioPersonaAdicional" por cada una.
 */
const TOURS = [
  {
    id: 'tour-manglares',
    nombre: 'Tour de Manglares',
    categoria: 'Aventura',
    duracionHoras: 3,
    descripcionCorta: 'Recorré en bote los canales del manglar y descubrí la biodiversidad del bosque que camina.',
    descripcionLarga: [
      '¡Hola! Somos locales y queremos llevarte a conocer el "bosque que camina". En este recorrido por los manglares de Golfito, te sumergís en un laberinto de canales naturales de tranquilidad absoluta y biodiversidad extraordinaria.',
      'Es un viaje perfecto para familias y amantes de la naturaleza que buscan desconectarse del ruido y conectar con la vida. Nuestros guías, nacidos y criados aquí, te contarán historias reales sobre cómo estas raíces protegen la costa, y si tenemos suerte, hasta algún pequeño caimán en su hábitat natural.',
    ],
    imagen: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=800&auto=format&fit=crop',
    imagenHero: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=1600&auto=format&fit=crop',
    galeria: [
      'https://images.unsplash.com/photo-1517954611969-9c5ca984f23d?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1552083375-1447ce886485?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1516214104703-d870798883c5?q=80&w=600&auto=format&fit=crop',
    ],
    lugarSalida: {
      nombre: 'Muelle de Golfito',
      descripcion: 'Punto de encuentro principal. Estaremos esperándote 15 minutos antes de la salida.',
    },
    precioBase: 250,
    personasBase: 5,
    precioPersonaAdicional: 25,
    activo: true,
    promocion: false,
  },
  {
    id: 'avistamiento-delfines',
    nombre: 'Avistamiento de Delfines',
    categoria: 'Naturaleza',
    duracionHoras: 4,
    descripcionCorta: 'Navegá el Golfo Dulce y observá delfines espineros y nariz de botella en su hábitat natural.',
    descripcionLarga: [
      'El Golfo Dulce es uno de los pocos fiordos tropicales del mundo y hogar de manadas residentes de delfines. Zarpamos temprano, cuando el mar está en calma y las probabilidades de avistamiento son mayores.',
      'Nuestros capitanes conocen las rutas y horarios en los que las manadas suelen alimentarse cerca de la superficie, siempre manteniendo distancias responsables que respetan a la fauna marina.',
    ],
    imagen: 'https://images.unsplash.com/photo-1607153333879-c174d265f1d2?q=80&w=800&auto=format&fit=crop',
    imagenHero: 'https://images.unsplash.com/photo-1607153333879-c174d265f1d2?q=80&w=1600&auto=format&fit=crop',
    galeria: [
      'https://images.unsplash.com/photo-1607153333879-c174d265f1d2?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1518399681705-1c1a55e5e883?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=600&auto=format&fit=crop',
    ],
    lugarSalida: {
      nombre: 'Marina Golfito',
      descripcion: 'Salimos desde la marina principal. Llegá 15 minutos antes.',
    },
    precioBase: 320,
    personasBase: 4,
    precioPersonaAdicional: 40,
    activo: true,
    promocion: false,
  },
  {
    id: 'avistamiento-ballenas',
    nombre: 'Avistamiento de Ballenas',
    categoria: 'Temporal',
    duracionHoras: 3,
    descripcionCorta: 'Vive el espectáculo migratorio de las ballenas jorobadas del Pacífico Sur.',
    descripcionLarga: [
      'Entre diciembre y abril, y de nuevo entre julio y octubre, las ballenas jorobadas migran a las cálidas aguas del Pacífico Sur costarricense para aparearse y criar a sus ballenatos.',
      'Este tour temporal te lleva a los puntos donde suelen mostrarse, con guías capacitados para leer su comportamiento y mantener la distancia mínima recomendada por las autoridades marinas.',
    ],
    imagen: 'https://images.unsplash.com/photo-1568430328012-16442e9a0f45?q=80&w=800&auto=format&fit=crop',
    imagenHero: 'https://images.unsplash.com/photo-1568430328012-16442e9a0f45?q=80&w=1600&auto=format&fit=crop',
    galeria: [
      'https://images.unsplash.com/photo-1568430328012-16442e9a0f45?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1546026423-cc4642628d2b?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1518877593221-1f28583780b4?q=80&w=600&auto=format&fit=crop',
    ],
    lugarSalida: {
      nombre: 'Muelle de Golfito',
      descripcion: 'Punto de encuentro principal. Llegá 15 minutos antes de zarpar.',
    },
    precioBase: 280,
    personasBase: 5,
    precioPersonaAdicional: 30,
    activo: true,
    promocion: false,
  },
  {
    id: 'snorkel',
    nombre: 'Snorkel',
    categoria: 'Popular',
    duracionHoras: 3,
    descripcionCorta: 'Explorá aguas cristalinas y arrecifes rebosantes de vida marina en el Golfo Dulce.',
    descripcionLarga: [
      'Nos adentramos en las bahías más transparentes del Golfo Dulce, hogar de arrecifes rocosos y coralinos llenos de peces tropicales, estrellas de mar y, en ocasiones, tortugas marinas.',
      'Incluye equipo completo de snorkel y una breve inducción de seguridad en el muelle antes de zarpar, apta para principiantes y familias.',
    ],
    imagen: 'https://images.unsplash.com/photo-1544551763-77ef2d0cfc6c?q=80&w=800&auto=format&fit=crop',
    imagenHero: 'https://images.unsplash.com/photo-1544551763-77ef2d0cfc6c?q=80&w=1600&auto=format&fit=crop',
    galeria: [
      'https://images.unsplash.com/photo-1544551763-77ef2d0cfc6c?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1544551763-92ab472cad5d?q=80&w=600&auto=format&fit=crop',
    ],
    lugarSalida: {
      nombre: 'Muelle de Golfito',
      descripcion: 'Salida frente a nuestras oficinas. Llegá 15 minutos antes.',
    },
    precioBase: 200,
    personasBase: 5,
    precioPersonaAdicional: 20,
    activo: true,
    promocion: false,
  },
];

/**
 * Colección: lanchas
 * Cada una se puede desactivar desde el panel de admin (por ejemplo si se
 * daña) para que ese día no se le asignen tours nuevos — ver
 * context/LanchasContext.jsx. OJO: si volvés a correr este script, las dos
 * quedan "activa: true" de nuevo, así que no lo corras después de haber
 * desactivado una a mano sin querer perder ese cambio.
 */
const LANCHAS = [
  { id: 'lancha-001', nombre: 'Lancha 1', capacidadMaxima: 15, activa: true },
  { id: 'lancha-002', nombre: 'Lancha 2', capacidadMaxima: 15, activa: true },
];

/**
 * Colección: horarios
 * Un único documento compartido por todos los tours (no hay horarios por
 * tour). El admin puede agregar o quitar horas desde el panel ("Horarios"
 * en Gestión de Tours); acá solo dejo sembrada una hora inicial.
 */
const HORARIOS_INICIALES = ['08:00 AM'];

// ── función principal ─────────────────────────────────────────────────────────

// si corrés "npm run seed:lanchas" (o "node src/scripts/seedFirestore.js
// --solo-lanchas") me salto tours y horarios — sirve para recuperar solo la
// colección lanchas sin pisar cambios que ya hiciste desde el panel de admin
// (precios, promociones, horas agregadas, etc.), que el seed completo sí
// resetearía a los valores de ejemplo de acá arriba.
const soloLanchas = process.argv.includes('--solo-lanchas');

async function seed() {
  console.log('Iniciando seed de Firestore...\n');

  // ── usuario administrador ───────────────────────────────────────────────
  // esto va PRIMERO a propósito: las reglas de seguridad (firestore.rules)
  // solo dejan escribir tours/lanchas/horarios si ya estás logueado como
  // admin, así que si no inicio sesión antes de sembrar el resto, todo lo
  // demás revienta con "permission-denied".
  // la contraseña la recibe y encripta Firebase Auth, NUNCA se guarda en
  // Firestore. el documento usuarios/{uid} usa el UID de Firebase Auth como
  // ID (no la cédula), igual que el resto de la app.
  // ⚠️  ojo con subir este archivo con credenciales reales a un repo público
  console.log('── Admin ────────────────────────────');

  const ADMIN_EMAIL    = 'sequeirachavarriatourscacao@gmail.com';
  const ADMIN_PASSWORD = 'Cacao#2005';
  const ADMIN_CEDULA   = '604500960';

  let adminUid;
  try {
    const cred = await createUserWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
    adminUid = cred.user.uid;
    console.log('  ✔  Cuenta creada en Firebase Auth');
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('  ℹ️  El correo ya existía en Firebase Auth, iniciando sesión para obtener el UID...');
      const cred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
      adminUid = cred.user.uid;
    } else {
      throw err;
    }
  }

  // en modo "solo lanchas" no toco el perfil del admin — ya existe, y no
  // hace falta reescribirlo solo para poder loguearme
  if (!soloLanchas) {
    const ahora = Timestamp.now();
    await setDoc(doc(db, 'usuarios', adminUid), {
      uid: adminUid,
      correo: ADMIN_EMAIL,
      nombre: 'Admin',
      cedula: ADMIN_CEDULA,
      tipoCedula: 'cedula', // 'cedula' | 'dimex' | 'pasaporte'
      telefono: '',
      rol: 'admin', // 'cliente' | 'admin'
      fechaRegistro: ahora,
      ultimoAcceso: ahora,
    }, { merge: true });
    console.log(`  ✔  Perfil guardado en usuarios/${adminUid}`);
  }

  if (!soloLanchas) {
    // tours
    console.log('\n── Tours ──────────────────────────────');
    for (const tour of TOURS) {
      const { id, ...data } = tour;
      await setDoc(doc(db, 'tours', id), data);
      console.log(`  ✔  ${tour.nombre}`);
    }
  }

  // lanchas
  console.log('\n── Lanchas ────────────────────────────');
  for (const lancha of LANCHAS) {
    const { id, ...data } = lancha;
    await setDoc(doc(db, 'lanchas', id), data);
    console.log(`  ✔  ${lancha.nombre} (cap. ${lancha.capacidadMaxima})`);
  }

  if (!soloLanchas) {
    // horarios de salida (compartidos por todos los tours)
    console.log('\n── Horarios ────────────────────────────');
    await setDoc(doc(db, 'horarios', 'general'), { horas: HORARIOS_INICIALES });
    console.log(`  ✔  horarios/general  →  ${HORARIOS_INICIALES.join(', ')}`);
  }

  // cierro la conexión, esperando a que todas las escrituras lleguen al servidor
  await terminate(db);

  console.log('\n✅  Seed completado. Todas las colecciones están en Firestore.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌  Error durante el seed:', err);
  process.exit(1);
});
