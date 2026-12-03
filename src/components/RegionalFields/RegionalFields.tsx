import type { ChangeEvent } from 'react'
import { Select } from '../Select'
import { nativeName } from '../LanguageSwitch'
import { t as defaultTranslate, useI18n, useT } from '../../lib/i18n'
import type { I18nView } from '../../types/generated'

/** Field values; empty strings (and week start "0") mean automatic. */
export interface RegionalValues {
  language: string
  time_zone: string
  date_format: string
  number_format: string
  week_start: string
}

/** IANA time zones the browser knows, or UTC alone where it cannot list them. */
export function timeZones(): string[] {
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
  return [...new Set(['UTC', ...(intl.supportedValuesOf?.('timeZone') ?? [])])]
}

const sample = new Date(Date.UTC(2026, 10, 9, 15, 30))

/** Rejected input stays in the form; an optional example must not hide its error. */
function example(format: () => string): string | undefined {
  try { return format() } catch (error) {
    if (error instanceof RangeError) return undefined
    throw error
  }
}

/** Language, time zone, date and number formats and week start, with live examples. */
interface RegionalFieldProps {
  values: RegionalValues
  errors?: Partial<Record<keyof RegionalValues, string>>
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void
  idPrefix?: string
  automatic?: boolean
  required?: boolean
}

export function RegionalFields(props: RegionalFieldProps) {
  const i18n = useI18n()
  const translate = useT()
  return <RegionalInputs {...props} preferences={i18n} translate={translate} />
}

/** The same controls for hosts that supply their own locale context. */
export function RegionalInputs({
  values, errors = {}, onChange, idPrefix = 'regional', automatic = true, required,
  preferences: i18n, translate: t = defaultTranslate,
}: RegionalFieldProps & {
  preferences: Pick<I18nView, 'locale' | 'locales' | 'timeZone' | 'numberFormat' | 'dateFormat'>
  translate?: typeof defaultTranslate
}) {
  const automaticOption = { value: '', label: t('core.region_automatic') }
  const defaults = automatic ? [automaticOption] : []
  const languages = i18n.locales.map((locale) => ({ value: locale, label: nativeName(locale) }))
  const dateExample = example(() => new Intl.DateTimeFormat(values.language || i18n.locale, {
    dateStyle: (values.date_format || i18n.dateFormat) as 'short' | 'medium' | 'long',
    timeZone: values.time_zone || i18n.timeZone,
  }).format(sample))
  const numberExample = example(() => new Intl.NumberFormat(values.number_format || values.language || i18n.numberFormat).format(1234567.89))
  const weekdays = [1, 6, 7].map((iso) => ({
    value: String(iso),
    label: new Intl.DateTimeFormat(i18n.locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, iso))),
  }))
  const id = (name: string) => `${idPrefix}-${name}`
  return (
    <>
      <Select required={required} id={id('language')} name="language" label={t('core.region_language')} value={values.language} error={errors.language} onChange={onChange} options={[...defaults, ...languages]} />
      <Select required={required}
        id={id('time_zone')}
        name="time_zone"
        label={t('core.region_time_zone')}
        value={values.time_zone}
        error={errors.time_zone}
        onChange={onChange}
        options={[...defaults, ...timeZones().map((zone) => ({ value: zone, label: zone.replace(/_/g, ' ') }))]}
      />
      <Select required={required}
        id={id('date_format')}
        name="date_format"
        label={t('core.region_date_format')}
        value={values.date_format}
        error={errors.date_format}
        onChange={onChange}
        help={dateExample ? t('core.region_example', { example: dateExample }) : undefined}
        options={[...defaults, ...['short', 'medium', 'long'].map((style) => ({ value: style, label: t(`core.region_date_${style}`) }))]}
      />
      <Select required={required}
        id={id('number_format')}
        name="number_format"
        label={t('core.region_number_format')}
        value={values.number_format}
        error={errors.number_format}
        onChange={onChange}
        help={numberExample ? t('core.region_example', { example: numberExample }) : undefined}
        options={[...defaults, ...languages]}
      />
      <Select required={required}
        id={id('week_start')}
        name="week_start"
        label={t('core.region_week_start')}
        value={values.week_start}
        error={errors.week_start}
        onChange={onChange}
        options={[...(automatic ? [{ ...automaticOption, value: '0' }] : []), ...weekdays]}
      />
    </>
  )
}
