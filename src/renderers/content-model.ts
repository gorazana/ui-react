import type { ContentDescription, FieldDescription, RendererSchema, SectionDescription } from './types'

export function contentSections(content: ContentDescription): SectionDescription[] {
  return [...content.sections ?? [], ...(content.tabs ?? []).flatMap(tab => tab.sections ?? [])]
}

export function pageFields(schema: RendererSchema): FieldDescription[] {
  const page = schema.page
  let sections: SectionDescription[] = []
  switch (page.kind) {
    case 'form': sections = contentSections(page.form.content); break
    case 'detail': sections = contentSections(page.detail.content); break
    case 'settings': sections = (page.settings.groups ?? []).flatMap(group => contentSections(group.content)); break
    case 'wizard': sections = (page.wizard.steps ?? []).flatMap(step => contentSections(step.content)); break
    case 'list': sections = (page.list.accessories ?? []).flatMap(item => item.section ? [item.section] : []); break
  }
  return sections.flatMap(section => section.fields ?? [])
}
