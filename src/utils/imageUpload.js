// convierte una imagen a data URL (base64) comprimido, para guardarla
// directo en un campo de Firestore sin necesitar Firebase Storage (eso me
// obligaría a pasarme al plan Blaze). Firestore no deja pasar de 1 MiB por
// documento, así que redimensiono y comprimo hasta que quepa bien
// (recordar que varias fotos por tour comparten ese mismo límite)
const MAX_LADO_PX = 1000
const CALIDAD_INICIAL = 0.82
const CALIDAD_MINIMA = 0.4
const TAMANO_MAXIMO_BYTES = 220 * 1024 // ~220KB por imagen, para que alcancen 4 por tour

export async function fileToCompressedDataUrl(file) {
  const imagen = await cargarImagen(file)

  const escala = Math.min(1, MAX_LADO_PX / Math.max(imagen.width, imagen.height))
  const ancho = Math.round(imagen.width * escala)
  const alto = Math.round(imagen.height * escala)

  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  canvas.getContext('2d').drawImage(imagen, 0, 0, ancho, alto)

  let calidad = CALIDAD_INICIAL
  let dataUrl = canvas.toDataURL('image/jpeg', calidad)

  while (dataUrl.length > TAMANO_MAXIMO_BYTES * 1.37 && calidad > CALIDAD_MINIMA) {
    calidad -= 0.1
    dataUrl = canvas.toDataURL('image/jpeg', calidad)
  }

  if (dataUrl.length > TAMANO_MAXIMO_BYTES * 1.37) {
    throw new Error('La imagen sigue siendo muy pesada incluso comprimida. Probá con otra más simple o de menor resolución.')
  }

  return dataUrl
}

// convierte el archivo que subió el usuario en un objeto Image que se pueda
// dibujar en el canvas de arriba (necesario antes de poder comprimirlo)
function cargarImagen(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen.'))
    }
    img.src = url
  })
}
