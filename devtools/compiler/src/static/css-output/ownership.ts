const cssShorthandConflicts: Record<string, readonly string[]> = {
  background: [
    'backgroundAttachment',
    'backgroundBlendMode',
    'backgroundClip',
    'backgroundColor',
    'backgroundImage',
    'backgroundOrigin',
    'backgroundPosition',
    'backgroundRepeat',
    'backgroundSize',
  ],
  border: [
    'borderTop',
    'borderTopColor',
    'borderTopStyle',
    'borderTopWidth',
    'borderRight',
    'borderRightColor',
    'borderRightStyle',
    'borderRightWidth',
    'borderBottom',
    'borderBottomColor',
    'borderBottomStyle',
    'borderBottomWidth',
    'borderLeft',
    'borderLeftColor',
    'borderLeftStyle',
    'borderLeftWidth',
    'borderColor',
    'borderStyle',
    'borderWidth',
    'borderImage',
    'borderImageOutset',
    'borderImageRepeat',
    'borderImageSlice',
    'borderImageSource',
    'borderImageWidth',
    'borderInlineColor',
    'borderInlineEndColor',
    'borderInlineEndStyle',
    'borderInlineEndWidth',
    'borderInlineStartColor',
    'borderInlineStartStyle',
    'borderInlineStartWidth',
    'borderInlineStyle',
    'borderInlineWidth',
  ],
  borderTop: ['borderTopColor', 'borderTopStyle', 'borderTopWidth'],
  borderRight: [
    'borderRightColor',
    'borderRightStyle',
    'borderRightWidth',
    'borderInlineColor',
    'borderInlineEndColor',
    'borderInlineEndStyle',
    'borderInlineEndWidth',
    'borderInlineStartColor',
    'borderInlineStartStyle',
    'borderInlineStartWidth',
    'borderInlineStyle',
    'borderInlineWidth',
  ],
  borderBottom: ['borderBottomColor', 'borderBottomStyle', 'borderBottomWidth'],
  borderLeft: [
    'borderLeftColor',
    'borderLeftStyle',
    'borderLeftWidth',
    'borderInlineColor',
    'borderInlineEndColor',
    'borderInlineEndStyle',
    'borderInlineEndWidth',
    'borderInlineStartColor',
    'borderInlineStartStyle',
    'borderInlineStartWidth',
    'borderInlineStyle',
    'borderInlineWidth',
  ],
  borderImage: [
    'borderImageOutset',
    'borderImageRepeat',
    'borderImageSlice',
    'borderImageSource',
    'borderImageWidth',
  ],
  outline: ['outlineColor', 'outlineStyle', 'outlineWidth'],
  gap: ['columnGap', 'rowGap'],
  gridColumn: ['gridColumnEnd', 'gridColumnStart'],
  gridRow: ['gridRowEnd', 'gridRowStart'],
  marginInline: [
    'marginInlineEnd',
    'marginInlineStart',
    'marginEnd',
    'marginStart',
    'marginLeft',
    'marginRight',
  ],
  paddingInline: [
    'paddingInlineEnd',
    'paddingInlineStart',
    'paddingEnd',
    'paddingStart',
    'paddingLeft',
    'paddingRight',
  ],
  insetInline: ['insetInlineEnd', 'insetInlineStart', 'end', 'start', 'left', 'right'],
  borderInlineColor: [
    'borderInlineEndColor',
    'borderInlineStartColor',
    'borderEndColor',
    'borderStartColor',
    'borderLeftColor',
    'borderRightColor',
  ],
  borderInlineStyle: [
    'borderInlineEndStyle',
    'borderInlineStartStyle',
    'borderEndStyle',
    'borderStartStyle',
    'borderLeftStyle',
    'borderRightStyle',
  ],
  borderInlineWidth: [
    'borderInlineEndWidth',
    'borderInlineStartWidth',
    'borderEndWidth',
    'borderStartWidth',
    'borderLeftWidth',
    'borderRightWidth',
  ],
  mask: [
    'maskBorder',
    'maskBorderMode',
    'maskBorderOutset',
    'maskBorderRepeat',
    'maskBorderSlice',
    'maskBorderSource',
    'maskBorderWidth',
    'maskClip',
    'maskComposite',
    'maskImage',
    'maskMode',
    'maskOrigin',
    'maskPosition',
    'maskRepeat',
    'maskSize',
  ],
  maskBorder: [
    'maskBorderMode',
    'maskBorderOutset',
    'maskBorderRepeat',
    'maskBorderSlice',
    'maskBorderSource',
    'maskBorderWidth',
  ],
}

const cssConflictFamilies = [
  new Set(['width', 'inlineSize']),
  new Set(['minWidth', 'minInlineSize']),
  new Set(['maxWidth', 'maxInlineSize']),
  new Set(['height', 'blockSize']),
  new Set(['minHeight', 'minBlockSize']),
  new Set(['maxHeight', 'maxBlockSize']),
  new Set([
    'marginInline',
    'marginInlineEnd',
    'marginInlineStart',
    'marginEnd',
    'marginStart',
    'marginLeft',
    'marginRight',
  ]),
  new Set([
    'paddingInline',
    'paddingInlineEnd',
    'paddingInlineStart',
    'paddingEnd',
    'paddingStart',
    'paddingLeft',
    'paddingRight',
  ]),
  new Set([
    'insetInline',
    'insetInlineEnd',
    'insetInlineStart',
    'end',
    'start',
    'left',
    'right',
  ]),
  new Set([
    'borderInlineColor',
    'borderInlineEndColor',
    'borderInlineStartColor',
    'borderEndColor',
    'borderStartColor',
    'borderLeftColor',
    'borderRightColor',
  ]),
  new Set([
    'borderInlineStyle',
    'borderInlineEndStyle',
    'borderInlineStartStyle',
    'borderEndStyle',
    'borderStartStyle',
    'borderLeftStyle',
    'borderRightStyle',
  ]),
  new Set([
    'borderInlineWidth',
    'borderInlineEndWidth',
    'borderInlineStartWidth',
    'borderEndWidth',
    'borderStartWidth',
    'borderLeftWidth',
    'borderRightWidth',
  ]),
]

export function cssOwnersConflict(left: Set<string>, right: Set<string>): boolean {
  for (const leftOwner of left) {
    for (const rightOwner of right) {
      if (
        leftOwner === rightOwner ||
        cssShorthandConflicts[leftOwner]?.includes(rightOwner) ||
        cssShorthandConflicts[rightOwner]?.includes(leftOwner) ||
        cssConflictFamilies.some(
          (family) => family.has(leftOwner) && family.has(rightOwner)
        )
      ) {
        return true
      }
    }
  }
  return false
}

// a static value and an inline dynamic one interact unless the dynamic
// one is a style member on the very same property
export const conflictsWithInline = (
  owners: Set<string>,
  dynamicOwners: Set<string>,
  memberOwners: Set<string>
) =>
  [...owners].some(
    (owner) =>
      !memberOwners.has(owner) && cssOwnersConflict(new Set([owner]), dynamicOwners)
  )
