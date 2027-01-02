import { isWeb } from 'thestralui/styling'
import { Field } from 'thestralui'
import { Picker } from 'thestralui/picker'
import { PickerFixture } from '../families/PickerFixture'
import { DemoFrame } from '../families/DemoFrame'

const meals = [
  { label: 'Standard', value: 'standard' },
  { label: 'Vegetarian', value: 'veg' },
  { label: 'Vegan', value: 'vegan', disabled: true },
]

export function PickerCase() {
  return (
    <DemoFrame scrollTestID={isWeb ? undefined : 'choice-scroll'} maxWidth={480} gap={20}>
      <PickerFixture />
      <Field name="meal" gap={8}>
        <Field.Label>Meal</Field.Label>
        <Picker native={false} label="Meal" testID="meal-menu" options={meals} />
      </Field>
      <Field name="cabin" gap={8}>
        <Field.Label>Cabin</Field.Label>
        <Picker
          native={false}
          label="Cabin"
          testID="cabin-inline"
          presentation="inline"
          inlineIndicator="radio"
          options={[
            { label: 'Economy', value: 'economy', testID: 'cabin-economy' },
            { label: 'Business', value: 'business', testID: 'cabin-business' },
          ]}
        />
      </Field>
      <Field name="mealAlternative" gap={8}>
        <Field.Label>Meal alternative</Field.Label>
        <Picker
          native
          label="Meal alternative"
          testID="meal-wheel"
          presentation="wheel"
          options={meals}
        />
      </Field>
      <Field name="bags" gap={8}>
        <Field.Label>Checked luggage</Field.Label>
        <Picker
          native
          label="Checked luggage"
          testID="bags-inline"
          presentation="inline"
          androidInlineColumns={2}
          options={[
            { label: 'No bags', value: 'none' },
            { label: 'One bag', value: 'one' },
            { label: 'Two bags', value: 'two', disabled: true },
          ]}
        />
      </Field>
      <Field name="journey" direction="rtl" gap={8}>
        <Field.Label>الرحلة</Field.Label>
        <Picker
          native={false}
          testID="journey-rtl"
          label="الرحلة"
          locale="ar-EG-u-nu-arab"
          direction="rtl"
          presentation="wheel"
          options={[
            { label: 'ذهاب', value: 'one-way' },
            { label: 'ذهاب وعودة', value: 'return' },
          ]}
        />
      </Field>
    </DemoFrame>
  )
}
