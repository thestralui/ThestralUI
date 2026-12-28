import { Check } from '@thestralui/local-icons'
import { ScrollView, View } from 'react-native'
import { Checkbox, ListItem, RadioGroup, Slider, Text, ToggleGroup } from 'thestralui'

export function ControlBoundsCase() {
  return (
    <ScrollView>
      <View style={{ width: 180 }}>
        <ToggleGroup type="single" defaultValue="one" orientation="vertical">
          <ToggleGroup.Item testID="localized-toggle" value="one">
            <Text>
              احفظ التغييرات التي أجريتها على إعدادات الإشعارات لجميع أعضاء الفريق
            </Text>
          </ToggleGroup.Item>
          <ToggleGroup.Item testID="short-toggle" value="two">
            <Text>Details</Text>
          </ToggleGroup.Item>
        </ToggleGroup>
        <RadioGroup native orientation="horizontal" defaultValue="one">
          <RadioGroup.Item testID="first-radio" value="one" aria-label="Save" />
          <RadioGroup.Item testID="second-radio" value="two" aria-label="Details" />
        </RadioGroup>
        <Checkbox native disabled testID="disabled-checkbox" aria-label="Save" />
        <Slider
          native
          testID="vertical-slider"
          orientation="vertical"
          defaultValue={[50]}
        />
      </View>
      <View style={{ width: 80 }}>
        <ListItem
          native
          testID="checked-row"
          title={<ListItem.Title testID="checked-title">Save</ListItem.Title>}
          subTitle="Details"
          icon={Check}
          checked={false}
          onPress={() => {}}
        />
        <View testID="list-slot" style={{ maxHeight: 1018 }}>
          <ListItem
            testID="localized-row"
            title="Änderungen der Benachrichtigungseinstellungen für alle Teammitglieder speichern"
            subTitle="Details"
            icon={Check}
            onPress={() => {}}
          />
        </View>
      </View>
    </ScrollView>
  )
}
