import { Field } from 'thestralui'
import { SignaturePad } from 'thestralui/signature-pad'
import { isWeb, MessageProvider } from 'thestralui/styling'
import { SignaturePadFixture } from '../families/SignaturePadFixture'
import { DemoFrame } from '../families/DemoFrame'

export function SignaturePadCase() {
  return (
    <DemoFrame
      scrollTestID={isWeb ? undefined : 'sign-scroll'}
      gap={16}
      padding={12}
      maxWidth={500}
    >
      <SignaturePadFixture />
      <Field name="witness" gap={6}>
        <Field.Label>Witness</Field.Label>
        <SignaturePad native testID="sign-system" label="Witness" height={110} />
      </Field>
      <MessageProvider messages={{ 'signature.count': 'عدد الخطوط: {count}' }}>
        <SignaturePad
          readOnly
          testID="sign-copy"
          direction="rtl"
          locale="ar-EG-u-nu-arab"
          label="المستلم"
          height={100}
          value={{
            kind: 'ink',
            strokes: [
              [
                { x: 0.2, y: 0.7 },
                { x: 0.4, y: 0.2 },
                { x: 0.36, y: 0.8 },
                { x: 0.52, y: 0.4 },
                { x: 0.55, y: 0.67 },
                { x: 0.8, y: 0.55 },
              ],
            ],
          }}
        />
      </MessageProvider>
    </DemoFrame>
  )
}
