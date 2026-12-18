export interface ReceiptAttachment {
  name: string
  dataUrl: string
  path?: string
}

export const maxReceiptInputBytes = 10 * 1024 * 1024
export const maxReceiptDataUrlLength = 520_000
export const receiptAccept = 'image/jpeg,image/png,image/webp'

export function isReceiptAttachment(value: unknown): value is ReceiptAttachment {
  if (!value || typeof value !== 'object') return false
  const receipt = value as ReceiptAttachment
  return typeof receipt.name === 'string' && receipt.name.trim().length > 0 && receipt.name.length <= 120
    && typeof receipt.dataUrl === 'string' && receipt.dataUrl.length <= maxReceiptDataUrlLength
    && (/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(receipt.dataUrl) || (receipt.dataUrl === '' && typeof receipt.path === 'string' && receipt.path.length > 0))
    && (receipt.path === undefined || (typeof receipt.path === 'string' && receipt.path.length <= 300))
}

