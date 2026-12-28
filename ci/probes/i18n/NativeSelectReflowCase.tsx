import { Select } from 'thestralui'

export default function NativeSelectReflowCase() {
  return (
    <form>
      <label htmlFor="district">Destination</label>
      <Select native="web" id="district" name="district" defaultValue="bay">
        <Select.Group>
          <Select.Item value="bay">
            <Select.ItemText>The bay and the hills near the old port</Select.ItemText>
          </Select.Item>
          <Select.Item value="lake">
            <Select.ItemText>Lake</Select.ItemText>
          </Select.Item>
        </Select.Group>
      </Select>
    </form>
  )
}
