// Convierte un archivo de imagen a un data URL (base64) comprimido, para
// guardarlo directo como campo de un documento de Firestore sin necesitar
// Firebase Storage (que en este proyecto exigiría pasar a plan Blaze).
// Firestore limita cada documento a 1 MiB, así que redimensionamos y
// comprimimos hasta que el resultado quepa cómodo (varias imágenes por
// tour comparten ese límite).
const MAX_LADO_PX = 1000
const CALIDAD_INICIAL = 0.82
const CALIDAD_MINIMA = 0.4
const TAMANO_MAXIMO_BYTES = 220 * 1024 // ~220KB por imagen, para dejar espacio a 4 por tour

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
