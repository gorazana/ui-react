import { describe, expect, it } from 'vitest'
import fixtures from '../../../tests/renderers/generated/fixtures.json'
import * as wire from './wire'

const responseDecoders = {
  list: wire.decodeFixtureListResponse,
  form: wire.decodeFixtureFormResponse,
  detail: wire.decodeFixtureDetailResponse,
  settings: wire.decodeFixtureSettingsResponse,
  dashboard: wire.decodeFixtureDashboardResponse,
  wizard: wire.decodeFixtureWizardResponse,
  scheduling: wire.decodeFixtureSchedulingResponse,
  timetable: wire.decodeFixtureTimetableResponse,
  task_board: wire.decodeFixtureTaskBoardResponse,
  cms: wire.decodeFixtureCMSResponse,
  document: wire.decodeFixtureDocumentResponse,
  report: wire.decodeFixtureReportResponse,
  branding: wire.decodeFixtureBrandingResponse,
} satisfies Record<keyof typeof fixtures, (raw: string) => { schemaRef: wire.SchemaRef }>

describe('React kit generated contract', () => {
  for (const name of Object.keys(responseDecoders) as Array<keyof typeof fixtures>) {
    it(`decodes the compiled ${name} schema and all matching snapshots`, () => {
      const example = fixtures[name]
      const decode = responseDecoders[name]
      const schema = wire.decodePageSchema(JSON.stringify(example.schema))
      expect(schema.kitContract).toBe(wire.clientManifest.contractDigest)
      expect(decode(JSON.stringify(example.response)).schemaRef).toEqual(schema.ref)
      if ('emptyResponse' in example) {
        expect(decode(JSON.stringify(example.emptyResponse)).schemaRef).toEqual(schema.ref)
      }
      if ('legacySchema' in example) {
        const previous = wire.decodePageSchema(JSON.stringify(example.legacySchema))
        expect(previous.ref.version).toBe(1)
        expect(previous.page).toEqual(schema.page)
        expect(decode(JSON.stringify(example.legacyResponse)).schemaRef).toEqual(previous.ref)
        expect(JSON.parse(wire.encodePageSchema(previous))).toEqual(example.legacySchema)
      }
    })
  }

  it('rejects unknown types, options and bounded values', () => {
    const field = fixtures.form.schema.page.form.content.tabs[0].sections[0].fields[0]
    expect(() => wire.decodeField(JSON.stringify({ ...field, type: { id: 'other.field', version: 1 } }))).toThrow()
    expect(() => wire.decodeField(JSON.stringify({ ...field, options: { ...field.options, style: 'inline' } }))).toThrow()
    expect(() => wire.decodeField(JSON.stringify({ ...field, options: { ...field.options, maximum: 10001 } }))).toThrow()
  })

  it('rejects a secret echoed in a form response', () => {
    const response = fixtures.form.response
    const data = { ...response.data, input: { ...response.data.input, password: 'secret' } }
    expect(() => wire.decodeFixtureFormResponse(JSON.stringify({ ...response, data }))).toThrow()
  })

  it('preserves the authorized setup destination exclusively on the empty list snapshot', () => {
    const decode = (snapshot: unknown) => wire.decodeFixtureListResponse(JSON.stringify(snapshot))
    const actions = decode(fixtures.list.response).controls.page.map(action => action.type.id)
    expect(actions).not.toContain('react.action.setup')
    const empty = decode(fixtures.list.emptyResponse)
    expect(empty.data.rows).toEqual([])
    expect(empty.controls.page.find(wire.isActionControlReactActionSetupV1)?.destination?.page).toBe(fixtures.wizard.schema.page.id)
  })
})
