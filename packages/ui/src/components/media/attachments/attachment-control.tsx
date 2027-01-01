'use client'

import { useEffect, useRef, useState } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { files } from '../../../runtime/ports/files'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { FieldBoundary } from '../../forms/field/field-boundary'
import { ControlSymbol } from '../icon/control-symbol'
import { AttachmentIcon } from './attachment-icon'
import type { AttachmentProps, PickedAsset } from './asset.types'
import { SelectionList } from './selection-list'
import { useChooser } from './use-chooser'

type ControlProps<R> = {
  settings: AttachmentProps<R>
  request: R
  types: readonly string[]
  accepts: (asset: PickedAsset) => boolean
  action: string
  replace?: string
  hint?: string
  drop?: string
  adapter: string
  preview?: (asset: PickedAsset) => React.ReactNode
}

export function AttachmentControl<R extends { limit: number }>({
  settings: props,
  request,
  types,
  accepts,
  action,
  replace,
  hint,
  drop,
  adapter,
  preview,
}: ControlProps<R>) {
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const text = useControlTypography(props.typographyRole ?? 'body')
  const { label, choose, loading, error, testID } = props
  const policy = types.join(',')
  const { field, locked, pending, failure, announced, begin, remove } = useChooser(
    props,
    request,
    accepts,
    policy
  )
  const { value, controlRef, editorProps } = field
  const { name, required, onFocus, onBlur, disabled, readOnly, ...target } = editorProps
  const input = useRef<{ click(): void } | null>(null)
  const area = useRef<View>(null)
  const [hover, setHover] = useState(false)
  const FileInput = !choose && files?.Input
  const nativeInput = system && !!FileInput && !readOnly
  const format = numberFormat({}, props.locale ?? pageLanguage?.())
  const messages = {
    unavailable: useLeafMessage('pick.unavailable', 'Picker unavailable'),
    denied: useLeafMessage('pick.denied', 'Access denied'),
    type: useLeafMessage('pick.type', 'Unsupported file type'),
    size: useLeafMessage('pick.size', 'File is too large or size is unknown'),
    count: useLeafMessage('pick.count', 'Maximum files: {count}', {
      count: format.format(request.limit),
    }),
    read: useLeafMessage('pick.read', 'Could not read the file'),
  }
  const busy = useLeafMessage('kit.loading', 'Loading')
  const retry = useLeafMessage('kit.retry', 'Try again')
  const chosen = useLeafMessage('pick.chosen', 'Selected: {count}', {
    count: format.format(announced ?? 0),
  })
  const message =
    error || (pending || loading ? busy : failure ? messages[failure.code] : '')
  const status = useStatus(message || (announced === undefined ? '' : chosen))
  const canDrop = !!drop && !locked
  useEffect(() => {
    if (!canDrop || !area.current) {
      setHover(false)
      return
    }
    return files?.listen(area.current, setHover, (result) =>
      begin(() => Promise.resolve(result))
    )
  }, [canDrop, begin])

  function activate() {
    if (locked) return
    if (choose) begin(() => choose(request))
    else if (input.current) input.current.click()
    else {
      if (process.env.NODE_ENV !== 'production')
        console.warn('Pass choose from ' + adapter + ' or supply a device chooser.')
      begin(async () => ({ status: 'error', error: { code: 'unavailable' } }))
    }
  }
  const tile = !!preview && !readOnly && !nativeInput
  const title = failure ? retry : value.length && replace ? replace : action
  const button = !nativeInput && !readOnly && (
    <Button
      {...target}
      native={tile ? false : system}
      testID={testID}
      disabled={locked}
      ref={(node) => {
        controlRef.current = node
      }}
      onPress={activate}
      {...(tile && {
        variant: 'outlined',
        flexDirection: 'column',
        minHeight: 128,
        width: '100%',
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingHorizontal: 6,
      })}
    >
      {tile ? (
        <>
          <ControlSymbol name="plus" size={24} />
          <Text color="color" {...text.text} textAlign="center" overflowWrap="anywhere">
            {title}
          </Text>
        </>
      ) : (
        title
      )}
    </Button>
  )
  const list = (!!value.length || tile) && (
    <SelectionList
      assets={value}
      locale={props.locale}
      system={system}
      disabled={locked}
      readOnly={readOnly}
      remove={remove}
      preview={preview}
      add={tile ? button : undefined}
    />
  )
  return (
    <FieldBoundary>
      <View
        role="group"
        aria-label={label}
        style={props.style}
        direction={direction}
        gap={8}
        aria-busy={!error && (!!loading || pending)}
        onFocus={onFocus}
        onBlur={(event) => {
          if (!pending && !files?.containsFocus(event)) onBlur()
        }}
      >
        {preview && list}
        <View
          ref={area}
          testID={testID && testID + '-target'}
          gap={8}
          display={tile ? 'none' : 'flex'}
          alignItems={(drop || preview) && !readOnly ? 'center' : 'flex-start'}
          {...((drop || (preview && nativeInput)) &&
            !readOnly && {
              padding: 16,
              borderRadius: 12,
              borderWidth: 1,
              borderStyle: hover ? 'solid' : 'dashed',
              borderColor: hover ? 'outline-color' : 'border-color',
              backgroundColor: hover ? 'color/12' : 'transparent',
            })}
        >
          {readOnly ? (
            <Text
              color="color"
              {...target}
              ref={(node) => {
                controlRef.current = node
              }}
              tabIndex={0}
              testID={testID}
              {...text.text}
            >
              {label}
            </Text>
          ) : (
            <>
              {preview && nativeInput && <ControlSymbol name="plus" size={24} />}
              {drop && <AttachmentIcon name="upload" />}
              {drop && (
                <Text
                  color="color"
                  {...text.text}
                  textAlign="center"
                  overflowWrap="anywhere"
                >
                  {hint ? drop + ' · ' + hint : drop}
                </Text>
              )}
              {FileInput && (
                <FileInput
                  key={name}
                  aria-required={required}
                  {...(nativeInput ? target : {})}
                  begin={begin}
                  hidden={!system}
                  multiple={request.limit > 1}
                  accept={policy}
                  testID={nativeInput ? testID : undefined}
                  disabled={disabled || !!loading || !!error}
                  bind={(node) => {
                    input.current = node
                    if (nativeInput) controlRef.current = node
                  }}
                />
              )}
              {!tile && button}
              {!drop && hint && (
                <Text color="color" {...text.text} overflowWrap="anywhere">
                  {hint}
                </Text>
              )}
            </>
          )}
        </View>
        {!preview && list}
        {!value.length && props.emptyText && !message ? (
          <Text color="color" {...text.text}>
            {props.emptyText}
          </Text>
        ) : null}
        {!!message && (
          <Text color="color" {...text.text}>
            {message}
          </Text>
        )}
        {status}
      </View>
    </FieldBoundary>
  )
}
