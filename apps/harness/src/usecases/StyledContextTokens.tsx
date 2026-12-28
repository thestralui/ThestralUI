import { Text, View, createStyledContext, styled, useMedia } from 'thestralui'

const layout = createStyledContext({ gap: '4', columns: 2 })
const Row = styled(View, {
  context: layout,
  flexDirection: 'row',
  flexWrap: 'wrap',
  variants: {
    spacing: { small: { gap: '2' }, medium: { gap: '4' }, large: { gap: '8' } },
  } as const,
})
const Cell = styled(View, {
  context: layout,
  height: 50,
  backgroundColor: 'blue-600',
  variants: { columns: styled.dynamic<number>() },
}).resolve(({ gap, columns = 2 }, { tokens }) => {
  const columnCount = Number(columns)
  const space = tokens.space[gap as keyof typeof tokens.space]?.val
  const gutter = typeof space === 'number' ? space : 0
  return {
    width: `calc(${100 / columnCount}% - ${(gutter * (columnCount - 1)) / columnCount}px)`,
  }
})
const Readout = styled(Text, {
  context: layout,
  color: 'black',
  fontFamily: 'monospace',
  fontSize: 12,
})
function Measurement({ name }: { name: string }) {
  const { gap } = layout.useStyledContext()
  const token = ['2', '4', '8'].includes(gap)
  return (
    <View padding="2" id={`debug-${name}`} bg={token ? 'green-200' : 'red-200'}>
      <Readout>Token lookup {String(token)}</Readout>
      <Readout id={`debug-${name}-gap-value`}>{gap}</Readout>
    </View>
  )
}

export function StyledContextTokens() {
  const media = useMedia()
  return (
    <View gap="3" p="3">
      {(['small', 'large', undefined] as const).map((spacing) => {
        const name = spacing ?? 'default'
        return (
          <Row key={name} id={`test-${name}`} {...(spacing ? { spacing } : {})}>
            <Measurement name={name} />
            {[1, 2].map((n) => (
              <Cell key={n} id={`child-${name}-${n}`} columns={2} />
            ))}
          </Row>
        )
      })}
      <Text>
        Media: sm={String(media.sm)} md={String(media.md)} lg={String(media.lg)}
      </Text>
    </View>
  )
}
