import { useState } from 'react'
import { Button, Field, Text } from 'thestralui'
import { CurrencyField, NumberField, type Decimal } from 'thestralui/number-field'
import { isWeb } from 'thestralui/styling'
import { NumberFieldFixture } from '../families/NumberFieldFixture'
import { DemoFrame } from '../families/DemoFrame'

export function NumberFieldCase() {
  const [distance, setDistance] = useState<Decimal | null>('10200.25')
  const [cost, setCost] = useState<Decimal | null>('-1234.567')
  const [approval, setApproval] = useState(false)
  const [proposal, setProposal] = useState<Decimal | null>(null)
  const [disabled, setDisabled] = useState(false)
  return (
    <DemoFrame gap={16} scrollTestID={isWeb ? undefined : 'editor-scroll'}>
      <NumberFieldFixture />
      <Field name="distance" gap={6}>
        <Field.Label>Distance (km)</Field.Label>
        <NumberField
          testID="number-distance"
          native
          label="Distance (km)"
          locale="fr-FR"
          value={distance}
          onValueChange={approval ? setProposal : setDistance}
          disabled={disabled}
          min="0"
        />
      </Field>
      <Field name="cost" gap={6} direction="rtl">
        <Field.Label>التكلفة (KWD)</Field.Label>
        <CurrencyField
          testID="number-cost"
          native={false}
          label="التكلفة (KWD)"
          locale="ar-EG-u-nu-arab"
          direction="rtl"
          currency="KWD"
          value={cost}
          onValueChange={approval ? setProposal : setCost}
          disabled={disabled}
        />
      </Field>
      {!isWeb && (
        <>
          <Button
            testID="number-approval"
            onPress={() => {
              setProposal(null)
              setApproval(!approval)
            }}
          >
            {approval ? 'Accept edits' : 'Require approval'}
          </Button>
          <Button testID="number-disable" onPress={() => setDisabled(!disabled)}>
            {disabled ? 'Enable adjustments' : 'Disable adjustments'}
          </Button>
          {proposal != null && (
            <Text testID="number-proposal">Requested: {proposal}</Text>
          )}
        </>
      )}
    </DemoFrame>
  )
}
