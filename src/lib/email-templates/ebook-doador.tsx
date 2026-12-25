import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  nome?: string
}

const Email = ({ nome }: Props) => {
  const primeiro = nome?.trim().split(/\s+/)[0]
  return (
    <Html lang="pt" dir="ltr">
      <Head />
      <Preview>O seu ebook «21 Dias Mais Perto de Deus» segue em anexo, com a nossa gratidão.</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={marca}>21 DIAS COM DEUS</Text>
          <Heading style={titulo}>{primeiro ? `Obrigado, ${primeiro}.` : 'Obrigado pelo seu donativo.'}</Heading>
          <Text style={texto}>
            Agradecemos a sua contribuição com um presente, o ebook «21 Dias Mais Perto de Deus».
          </Text>
          <Text style={caixa}>
            O ebook segue em anexo a este email, em PDF. São 21 dias de leitura, oração e reflexão, um por dia, ao seu
            ritmo.
          </Text>
          <Text style={texto}>Que estas páginas lhe façam bem.</Text>
          <Hr style={linha} />
          <Text style={rodape}>Recebeu este email porque fez um donativo em childrenwithlove.org.</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: Email,
  subject: 'O seu ebook «21 Dias Mais Perto de Deus»',
  displayName: 'Ebook para doadores',
  previewData: { nome: 'Maria Silva' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Georgia, "Times New Roman", serif' }
const container = { padding: '32px 28px', maxWidth: '520px' }
const marca = { fontFamily: 'Arial, sans-serif', fontSize: '11px', letterSpacing: '2px', color: '#A9772B', fontWeight: 700, margin: '0 0 18px' }
const titulo = { fontSize: '26px', lineHeight: '32px', color: '#1E2F4A', margin: '0 0 16px' }
const texto = { fontSize: '16px', lineHeight: '26px', color: '#1E2F4A', margin: '0 0 16px' }
const caixa = { ...texto, backgroundColor: '#FBF6EC', borderRadius: '12px', padding: '16px 18px' }
const linha = { borderColor: '#EADFCB', margin: '24px 0 16px' }
const rodape = { fontFamily: 'Arial, sans-serif', fontSize: '12px', lineHeight: '18px', color: '#7A6F63', margin: 0 }
