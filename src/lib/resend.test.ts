import test from 'node:test'
import assert from 'node:assert/strict'
import { DeliveryPaused, sendEbook } from './email-templates/resend.server'

test('envia somente com PDF, chave estável e confirmação do provedor', async () => {
  const key = process.env["RESEND_API_KEY"]
  const original = globalThis.fetch
  try {
    const pdf = new TextEncoder().encode('%PDF-1.7')
    const input = { pdf, key: 'ebook-doador-teste', to: 'teste@example.invalid', subject: 'Teste', text: 'Teste', html: '<p>Teste</p>' }
    let status = 200
    globalThis.fetch = async (url,opts) => {
      assert.equal(url,'https://api.resend.com/emails')
      assert.equal(new Headers(opts?.headers).get('Idempotency-Key'),input.key)
      const body = JSON.parse(String(opts?.body))
      assert.equal(body.from, '21 Days Closer to God <noreply@childrenwithlove.org>')
      assert.equal(body.attachments[0].filename,'21-days-closer-to-god.pdf')
      assert.equal(body.attachments[0].content,btoa('%PDF-1.7'))
      return Response.json(status===200 ? {id:'simulado'} : {}, {status})
    }
    delete process.env["RESEND_API_KEY"]
    await assert.rejects(sendEbook(input),DeliveryPaused)
    process.env["RESEND_API_KEY"]='teste-local'
    await assert.rejects(sendEbook({...input,pdf:new Uint8Array()}),DeliveryPaused)
    assert.deepEqual(await sendEbook(input),{sent:true,resendId:'simulado'})
    for (status of [201,401,403,429,503]) await assert.rejects(sendEbook(input),DeliveryPaused)
    status=422
    await assert.rejects(sendEbook(input),/422/)
  } finally {
    globalThis.fetch=original
    if (key===undefined) delete process.env["RESEND_API_KEY"]
    else process.env["RESEND_API_KEY"]=key
  }
})
