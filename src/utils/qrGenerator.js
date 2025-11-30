import QRCode from 'qrcode'

export const qrGenerator = {
  // Generar código QR como Data URL (imagen base64)
  async generateQRDataURL(text) {
    try {
      const dataURL = await QRCode.toDataURL(text, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      })
      return { success: true, dataURL }
    } catch (error) {
      console.error('Error al generar QR:', error)
      return { success: false, error: error.message }
    }
  },

  // Generar código QR como Canvas
  async generateQRCanvas(text, canvasElement) {
    try {
      await QRCode.toCanvas(canvasElement, text, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      })
      return { success: true }
    } catch (error) {
      console.error('Error al generar QR en canvas:', error)
      return { success: false, error: error.message }
    }
  },

  // Descargar QR como imagen PNG
  downloadQR(dataURL, filename = 'entrada-qr.png') {
    const link = document.createElement('a')
    link.href = dataURL
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}