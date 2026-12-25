import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  nome?: string
}

const Email = ({ nome }: Props) => {
  const primeiro = nome?.trim().split(/\s+/)[0]
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>Your copy of 21 Days Closer to God is attached.</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={marca}>21 DAYS CLOSER TO GOD</Text>
          <Heading style={titulo}>{primeiro ? `Thank you, ${primeiro}!` : 'Thank you for your donation!'}</Heading>
          <Text style={texto}>
            As a thank-you for your donation, we have attached a copy of <em>21 Days Closer to God</em>.
          </Text>
          <Text style={caixa}>
            Open the attached PDF whenever you are ready. Each day includes a Bible passage, a short reflection,
            a prayer, and a simple way to put what you read into practice.
          </Text>
          <Text style={texto}>May these pages bring you closer to God, one day at a time.</Text>
          <Hr style={linha} />
          <Text style={rodape}>You received this email because you donated at childrenwithlove.org.</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: Email,
  subject: '21 Days Closer to God',
  displayName: 'Donor e-book',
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
