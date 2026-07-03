// segunda tanda de reservas de prueba: una cancelación con 50% de
// reembolso, y dos tours DISTINTOS reservados el mismo día (para probar
// que cada uno ocupa su propia lancha sin chocar entre sí)
const { initializeApp } = require('firebase/app');
const {
  getFirestore, collection, doc, getDocs, addDoc, runTransaction, Timestamp,
} = require('firebase/firestore');
const { initializeAuth, inMemoryPersistence, signInWithEmailAndPassword } = require('firebase/auth');

const firebaseConfig = {
  apiKey: 'AIzaSyDs6DNoUazENbn9HdzvFQXOKhr0IFdak6k',
  authDomain: 'sequeirachavarriatours2026.firebaseapp.com',
  projectId: 'sequeirachavarriatours2026',
  storageBucket: 'sequeirachavarriatours2026.firebasestorage.app',
  messagingSenderId: '236184136650',
  appId: '1:236184136650:web:22e8aef803713ce0adfd33',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = initializeAuth(app, { persistence: inMemoryPersistence });

const CUPO_POR_LANCHA = 15;
const LANCHA_VACIA = { tourId: null, personas: 0, horario: null };

function calcularMontoTour(tour, personas) {
  const extra = Math.max(0, personas - tour.personasBase);
  return tour.precioBase + extra * tour.precioPersonaAdicional;
}

async function registrarOcupacion({ fecha, tourId, personas, horario }) {
  const ref = doc(db, 'disponibilidad', fecha);
  let horarioAsignado = horario ?? null;
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data();
    const lanchas = [data?.lancha1 || LANCHA_VACIA, data?.lancha2 || LANCHA_VACIA];

    let idx = lanchas.findIndex((l) => l.tourId === tourId && CUPO_POR_LANCHA - l.personas >= personas);
    if (idx !== -1) {
      horarioAsignado = lanchas[idx].horario || horarioAsignado;
      lanchas[idx] = { ...lanchas[idx], personas: lanchas[idx].personas + personas };
    } else {
      idx = lanchas.findIndex((l) => !l.tourId);
      if (idx === -1) throw new Error('sin cupo para ' + tourId + ' el ' + fecha);
      lanchas[idx] = { tourId, personas: lanchas[idx].personas + personas, horario: horarioAsignado };
    }
    tx.set(ref, { lancha1: lanchas[0], lancha2: lanchas[1] }, { merge: true });
  });
  return horarioAsignado;
}

async function main() {
  await signInWithEmailAndPassword(auth, 'sequeirachavarriatourscacao@gmail.com', 'Cacao#2005');
  console.log('logueado como admin');

  const toursSnap = await getDocs(collection(db, 'tours'));
  const tours = {};
  toursSnap.docs.forEach((d) => { tours[d.id] = { id: d.id, ...d.data() }; });

  const CLIENTES = {
    francini: { uid: 'JFIKAhmt8XYfgM9eGJ1VzTYNbZI2', nombre: 'Francini Vindas', correo: 'francinivindas5@gmail.com', telefono: '88073700', cedula: '604920724' },
    jordy: { uid: 'UubMLL90bgPPg14klZIppEldsd32', nombre: 'Jordy vindas', correo: 'jordy@gmail.com', telefono: '890347890', cedula: '608920456' },
    daniel: { uid: 'gX8iclO0iSaD2qi7G3tkns4SYoS2', nombre: 'Daniel', correo: 'daniel@gmail.com', telefono: '88008800', cedula: '101110111' },
  };

  // dos tours distintos, mismo día: cada uno debería quedarse con su propia
  // lancha sin pisarse
  const reservasMismoDia = [
    { cliente: 'daniel', tourId: 'avistamiento-ballenas', fecha: '2026-07-22', horario: '08:00 AM', personas: 3, estado: 'pagado' },
    { cliente: 'francini', tourId: 'snorkel', fecha: '2026-07-22', horario: '09:00 AM', personas: 2, estado: 'pendiente' },
  ];

  for (const r of reservasMismoDia) {
    const tour = tours[r.tourId];
    const cliente = CLIENTES[r.cliente];
    const total = calcularMontoTour(tour, r.personas);
    const horarioReal = await registrarOcupacion({ fecha: r.fecha, tourId: r.tourId, personas: r.personas, horario: r.horario });

    await addDoc(collection(db, 'reservas'), {
      uid: cliente.uid,
      tourId: r.tourId,
      tourNombre: tour.nombre,
      fecha: r.fecha,
      horario: horarioReal,
      personas: r.personas,
      nombre: cliente.nombre,
      correo: cliente.correo,
      telefono: cliente.telefono,
      cedula: cliente.cedula,
      notas: '',
      total,
      metodoPago: 'transferencia',
      referenciaTransferencia: null,
      comprobanteUrl: null,
      comprobanteNombre: null,
      estado: r.estado,
      creado: Timestamp.now(),
    });
    console.log('creada:', cliente.nombre, '-', tour.nombre, '-', r.fecha, '-', horarioReal, '- estado:', r.estado);
  }

  // cancelación con 50% de reembolso (entre 48 y 72 horas de anticipación)
  const canceladaMedio = {
    cliente: 'jordy', tourId: 'monos-por-la-jungla', fecha: '2026-06-20', horario: '08:00 AM', personas: 2,
    estadoAntesDeCancelar: 'pagado', anticipacionCancelacionHoras: 60, reembolsoPorcentaje: 50, reembolsoProcesado: false,
  };
  {
    const r = canceladaMedio;
    const tour = tours[r.tourId];
    const cliente = CLIENTES[r.cliente];
    const total = calcularMontoTour(tour, r.personas);
    const montoRetenido = total * (1 - r.reembolsoPorcentaje / 100);

    await addDoc(collection(db, 'reservas'), {
      uid: cliente.uid,
      tourId: r.tourId,
      tourNombre: tour.nombre,
      fecha: r.fecha,
      horario: r.horario,
      personas: r.personas,
      nombre: cliente.nombre,
      correo: cliente.correo,
      telefono: cliente.telefono,
      cedula: cliente.cedula,
      notas: '',
      total,
      metodoPago: 'transferencia',
      referenciaTransferencia: 'SINPE-33221100',
      comprobanteUrl: null,
      comprobanteNombre: null,
      estado: 'cancelada',
      estadoAntesDeCancelar: r.estadoAntesDeCancelar,
      motivoCancelacion: null,
      anticipacionCancelacionHoras: r.anticipacionCancelacionHoras,
      reembolsoPorcentaje: r.reembolsoPorcentaje,
      montoRetenido,
      reembolsoProcesado: r.reembolsoProcesado,
      canceladoEn: Timestamp.now(),
      creado: Timestamp.now(),
    });
    console.log('creada (cancelada):', cliente.nombre, '-', tour.nombre, '-', r.fecha, '- reembolso:', r.reembolsoPorcentaje + '%');
  }

  console.log('\nListo, segunda tanda insertada.');
  process.exit(0);
}

main().catch((err) => {
  console.error('ERROR:', err.code || '', err.message);
  process.exit(1);
});
