import { FICHEIRO_EBOOK } from '../envio-ebook'
import { Buffer } from 'node:buffer'

export class DeliveryPaused extends Error {}

export async function sendEbook(input: {
  to: string; subject: string; html: string; text: string; key: string
  pdf: Uint8Array | ArrayBuffer | Blob
}) {
  const token = process.env["RESEND_API_KEY"]?.trim()
  if (!token) throw new DeliveryPaused('Resend não configurado')
  const bytes = input.pdf instanceof Blob ? new Uint8Array(await input.pdf.arrayBuffer()) : new Uint8Array(input.pdf)
  if (Buffer.from(bytes.subarray(0, 5)).toString() !== '%PDF-') throw new DeliveryPaused('PDF inválido')
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'Idempotency-Key': input.key },
    body: JSON.stringify({
      from: '21 Days Closer to God <noreply@childrenwithlove.org>',
      to: [input.to], subject: input.subject, html: input.html, text: input.text,
      attachments: [{ filename: FICHEIRO_EBOOK.caminho, content: Buffer.from(bytes).toString('base64') }],
    }),
  })
  if ([401,403,429].includes(response.status) || response.status >= 500) {
    throw new DeliveryPaused('Resend indisponível: ' + response.status)
  }
  if (!response.ok) throw new Error('Envio recusado: ' + response.status)
  const result = await response.json() as {id?: string}
  if (!result.id) throw new DeliveryPaused('Sem confirmação do provedor')
  return { sent: true, resendId: result.id } as const
}
