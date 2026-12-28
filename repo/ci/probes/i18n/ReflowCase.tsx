import { Anchor, Dialog, Input, Paragraph, XStack, YStack } from 'thestralui'

const copy = {
  ar: {
    path: ['الرئيسية', 'الحساب', 'الفواتير'],
    row: 'ملخص مراجعة الفواتير والمدفوعات المستحقة للفروع الإقليمية خلال السنة المالية الحالية',
    details: 'تفاصيل الحساب',
    close: 'إغلاق',
  },
  ja: {
    path: ['ホーム', '口座', '請求書'],
    row: '今期の請求書処理状況と振込予定日について地域別の担当者が確認するための詳細な業務報告書',
    details: '口座の詳細',
    close: '閉じる',
  },
  de: {
    path: ['Start', 'Konto', 'Rechnungen'],
    row: 'Die Kraftfahrzeughaftpflichtversicherungsgesellschaft prüft die Zahlungsvereinbarungen aller Niederlassungen zum Jahresabschluss.',
    details: 'Kontodetails',
    close: 'Schließen',
  },
}

export default function ReflowCase() {
  const lang = document.documentElement.lang as keyof typeof copy
  const { path, row, details, close } = copy[lang]
  return (
    <YStack>
      <nav>
        <XStack gap="2" flexWrap="wrap">
          {path.map((label, index) => (
            <Anchor key={label} href={`#path-${index}`}>
              {label}
            </Anchor>
          ))}
        </XStack>
      </nav>
      <Paragraph data-testid="localized-row">
        {row} {row}
      </Paragraph>
      <Input aria-label={path[1]} />
      <Dialog>
        <Dialog.Trigger>{details}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content width="95%" maxHeight="90%" overflow="auto">
            <Dialog.Title>{details}</Dialog.Title>
            <Dialog.Description>{row}</Dialog.Description>
            {Array.from({ length: 18 }, (_, i) => (
              <Paragraph key={i}>{row}</Paragraph>
            ))}
            <Dialog.Close aria-label={close}>{close}</Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}
