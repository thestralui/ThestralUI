import { Field } from 'thestralui'
import { CurrencyField, NumberField } from 'thestralui/number-field'
import { NumberFieldFixture } from '../families/NumberFieldFixture'
import { DemoFrame } from '../families/DemoFrame'

export function NumberFieldCase() {
  return (
    <DemoFrame gap={16}>
      <NumberFieldFixture />
      <Field name="distance" gap={6}>
        <Field.Label>Distance (km)</Field.Label>
        <NumberField
          testID="number-distance"
          native
          label="Distance (km)"
          locale="fr-FR"
          defaultValue="10200.25"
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
          defaultValue="-1234.567"
        />
      </Field>
    </DemoFrame>
  )
}
